<?php
declare(strict_types=1);

/**
 * Full Remove — Centralized Security & Administrative Audit Logging (MySQL `audit_logs`)
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'audit.php') {
    http_response_code(403);
    exit('Forbidden');
}

function sanitize_audit_details(array $details): array
{
    $sensitiveKeys = [
        'password',
        'pass',
        'token',
        'secret',
        'code',
        'otp',
        'api_key',
        'gemini_api_key',
        'vault_key',
        'smtp_pass',
        'card_number',
        'cvv',
    ];

    $clean = [];
    foreach ($details as $k => $v) {
        $keyLower = strtolower((string) $k);
        $isSensitive = false;
        foreach ($sensitiveKeys as $needle) {
            if ($keyLower === $needle || str_contains($keyLower, $needle)) {
                $isSensitive = true;
                break;
            }
        }
        if ($isSensitive) {
            $clean[$k] = '[REDACTED]';
        } elseif (is_array($v)) {
            $clean[$k] = sanitize_audit_details($v);
        } else {
            $clean[$k] = $v;
        }
    }
    return $clean;
}

function infer_audit_category(string $action, string $entityType): string
{
    $a = strtolower($action);
    $e = strtolower($entityType);

    if (
        $e === 'auth' ||
        str_contains($a, 'login') ||
        str_contains($a, 'authenticated') ||
        str_contains($a, 'signed_out') ||
        str_contains($a, 'session')
    ) {
        return 'auth';
    }
    if (
        str_contains($a, 'deleted') ||
        str_contains($a, 'revoked') ||
        str_contains($a, 'erasure') ||
        str_contains($a, 'purged')
    ) {
        return 'deletion';
    }
    if ($e === 'payment' || str_contains($a, 'payment') || str_contains($a, 'invoice') || str_contains($a, 'package')) {
        return 'payment_billing';
    }
    if (
        $e === 'platform_role' ||
        $e === 'staff_member' ||
        $e === 'staff_invitation' ||
        $e === 'customer' ||
        str_contains($a, 'role') ||
        str_contains($a, 'access_') ||
        str_contains($a, 'permission_denied') ||
        str_contains($a, 'suspended')
    ) {
        return 'security_role';
    }
    if ($e === 'support' || $e === 'data_request' || $e === 'user' || str_contains($a, 'privacy') || str_contains($a, 'support')) {
        return 'support_privacy';
    }
    if ($e === 'case' || $e === 'inquiry') {
        return 'case_workflow';
    }
    return 'system_modification';
}

function infer_audit_severity(string $action, string $outcome): string
{
    $a = strtolower($action);
    if (
        str_contains($a, 'deleted') ||
        str_contains($a, 'purged') ||
        str_contains($a, 'erasure') ||
        str_contains($a, 'sessions_revoked') ||
        str_contains($a, 'suspended') ||
        str_contains($a, 'platform_role_granted') ||
        str_contains($a, 'staff_role_updated') ||
        str_contains($a, 'privacy_deletion_completed')
    ) {
        return 'critical';
    }
    if (
        $outcome !== 'success' ||
        str_contains($a, 'failed') ||
        str_contains($a, 'blocked') ||
        str_contains($a, 'denied') ||
        str_contains($a, 'rejected') ||
        str_contains($a, 'disputed') ||
        str_contains($a, 'revoked')
    ) {
        return 'warning';
    }
    return 'info';
}

function resolve_audit_actor_role(string $actor, ?string $explicitRole = null): string
{
    if ($explicitRole !== null && trim($explicitRole) !== '') {
        return substr(trim($explicitRole), 0, 64);
    }

    $normalizedActor = strtolower(trim($actor));
    if ($normalizedActor === '' || $normalizedActor === 'anonymous') {
        return 'anonymous';
    }
    if ($normalizedActor === 'system' || $normalizedActor === 'gateway-auto') {
        return 'system';
    }

    try {
        $pdo = db();
        $prStmt = $pdo->prepare('SELECT role FROM platform_roles WHERE LOWER(email) = ? AND status = "active" LIMIT 1');
        $prStmt->execute([$normalizedActor]);
        $pr = $prStmt->fetch();
        if ($pr && !empty($pr['role'])) {
            return substr((string) $pr['role'], 0, 64);
        }

        $uStmt = $pdo->prepare('SELECT role FROM users WHERE LOWER(email) = ? LIMIT 1');
        $uStmt->execute([$normalizedActor]);
        $u = $uStmt->fetch();
        if ($u && !empty($u['role'])) {
            return substr((string) $u['role'], 0, 64);
        }
    } catch (Throwable) {
        // Fall through safely if DB lookup fails during early auth error logging
    }

    return 'anonymous';
}

function write_audit_log(
    string $actor,
    string $action,
    string $entityType,
    string $entityId,
    string $organizationName,
    array $details = [],
    array $options = []
): array {
    $outcome = in_array($options['outcome'] ?? 'success', ['success', 'failure', 'denied'], true)
        ? (string) $options['outcome']
        : 'success';
    $category = isset($options['category']) && trim((string) $options['category']) !== ''
        ? substr(trim((string) $options['category']), 0, 48)
        : infer_audit_category($action, $entityType);
    $severity = in_array($options['severity'] ?? '', ['info', 'warning', 'critical'], true)
        ? (string) $options['severity']
        : infer_audit_severity($action, $outcome);
    $actorRole = resolve_audit_actor_role($actor, isset($options['actor_role']) ? (string) $options['actor_role'] : null);

    $ipAddress = substr(get_client_ip(), 0, 64);
    $userAgent = substr(trim((string) ($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 255);
    $requestMethod = substr(strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? '')), 0, 12);
    $rawPath = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
    $requestPath = substr($rawPath, 0, 191);

    $sanitizedDetails = sanitize_audit_details($details);
    $createdAt = iso_now();
    $id = uuid_short('aud-');

    $event = [
        'id' => $id,
        'actor' => substr($actor !== '' ? $actor : 'anonymous', 0, 255),
        'actor_role' => $actorRole,
        'action' => substr($action, 0, 120),
        'category' => $category,
        'severity' => $severity,
        'outcome' => $outcome,
        'entity_type' => substr($entityType, 0, 64),
        'entity_id' => substr($entityId, 0, 120),
        'organization_name' => mb_substr($organizationName, 0, 200),
        'ip_address' => $ipAddress,
        'user_agent' => $userAgent,
        'request_method' => $requestMethod,
        'request_path' => $requestPath,
        'details' => empty($sanitizedDetails) ? (object) [] : $sanitizedDetails,
        'created_at' => $createdAt,
    ];

    try {
        $pdo = db();
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs (
                id, actor, actor_role, action, category, severity, outcome,
                entity_type, entity_id, organization_name,
                ip_address, user_agent, request_method, request_path,
                details_json, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $event['id'],
            $event['actor'],
            $event['actor_role'],
            $event['action'],
            $event['category'],
            $event['severity'],
            $event['outcome'],
            $event['entity_type'],
            $event['entity_id'],
            $event['organization_name'],
            $event['ip_address'],
            $event['user_agent'],
            $event['request_method'],
            $event['request_path'],
            json_encode($sanitizedDetails, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $event['created_at'],
        ]);
    } catch (Throwable $e) {
        error_log('Audit log write failed: ' . $e->getMessage());
    }

    return $event;
}

function record_audit(
    string $actor,
    string $action,
    string $entityType,
    string $entityId,
    string $organizationName,
    array $details = [],
    array $options = []
): array {
    return write_audit_log($actor, $action, $entityType, $entityId, $organizationName, $details, $options);
}

function query_audit_logs(array $filters = [], int $limit = 500, int $offset = 0): array
{
    $pdo = db();
    $where = [];
    $params = [];

    $strFilters = [
        'actor' => 'LOWER(actor) = LOWER(?)',
        'action' => 'action = ?',
        'category' => 'category = ?',
        'severity' => 'severity = ?',
        'outcome' => 'outcome = ?',
        'entity_type' => 'entity_type = ?',
        'entity_id' => 'entity_id = ?',
    ];

    foreach ($strFilters as $paramKey => $sqlClause) {
        $val = trim((string) ($filters[$paramKey] ?? ''));
        if ($val !== '' && $val !== 'all') {
            $where[] = $sqlClause;
            $params[] = $val;
        }
    }

    $dateFrom = trim((string) ($filters['date_from'] ?? ''));
    if ($dateFrom !== '') {
        $where[] = 'created_at >= ?';
        $params[] = $dateFrom;
    }

    $dateTo = trim((string) ($filters['date_to'] ?? ''));
    if ($dateTo !== '') {
        $where[] = 'created_at <= ?';
        $params[] = strlen($dateTo) === 10 ? ($dateTo . 'T23:59:59.999Z') : $dateTo;
    }

    $search = trim((string) ($filters['q'] ?? ''));
    if ($search !== '') {
        $like = '%' . $search . '%';
        $where[] = '(actor LIKE ? OR action LIKE ? OR entity_type LIKE ? OR entity_id LIKE ? OR organization_name LIKE ? OR ip_address LIKE ? OR details_json LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like, $like, $like);
    }

    $whereSql = empty($where) ? '' : ('WHERE ' . implode(' AND ', $where));
    $safeLimit = max(1, min(1000, $limit));
    $safeOffset = max(0, $offset);

    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM audit_logs {$whereSql}");
    $countStmt->execute($params);
    $total = (int) $countStmt->fetchColumn();

    $sql = "SELECT * FROM audit_logs {$whereSql} ORDER BY created_at DESC LIMIT {$safeLimit} OFFSET {$safeOffset}";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    return [
        'total' => $total,
        'rows' => $rows,
    ];
}
