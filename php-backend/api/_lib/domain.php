<?php
declare(strict_types=1);

/**
 * Full Remove — Domain Logic, Case Hydration, Validators, SLA & RBAC Helpers
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'domain.php') {
    http_response_code(403);
    exit('Forbidden');
}

function validate_email_addr(string $email): bool
{
    return (bool) filter_var(trim($email), FILTER_VALIDATE_EMAIL);
}

function validate_inquiry_input(array $input): array
{
    if (!empty(trim((string) ($input['website'] ?? '')))) {
        return ['ok' => false, 'error' => 'Invalid submission.'];
    }
    if (mb_strlen(trim((string) ($input['name'] ?? ''))) < 2) {
        return ['ok' => false, 'error' => 'Please enter your full name.'];
    }
    if (!validate_email_addr((string) ($input['email'] ?? ''))) {
        return ['ok' => false, 'error' => 'Please enter a valid email address.'];
    }
    if (mb_strlen(trim((string) ($input['message'] ?? ''))) < 5) {
        return ['ok' => false, 'error' => 'Please briefly describe how we can help.'];
    }
    return ['ok' => true];
}

function validate_case_input(array $input): array
{
    if (mb_strlen(trim((string) ($input['title'] ?? ''))) < 3) {
        return ['ok' => false, 'error' => 'Please provide a descriptive case title.'];
    }
    if (mb_strlen(trim((string) ($input['platform'] ?? ''))) < 2) {
        return ['ok' => false, 'error' => 'Please specify the affected platform or website.'];
    }
    $url = trim((string) ($input['source_url'] ?? ''));
    $parts = @parse_url($url);
    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    if (!in_array($scheme, ['http', 'https'], true) || empty($parts['host'])) {
        return ['ok' => false, 'error' => 'Content link must start with http:// or https://.'];
    }
    return ['ok' => true];
}

function validate_recheck_request_input(string $reason, string $url): array
{
    $cleanReason = trim($reason);
    if (mb_strlen($cleanReason) < 5) {
        return ['ok' => false, 'error' => 'Please explain why this case needs a re-check (at least 5 characters).'];
    }
    $cleanUrl = trim($url);
    if ($cleanUrl !== '') {
        $parts = @parse_url($cleanUrl);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        if (!in_array($scheme, ['http', 'https'], true) || empty($parts['host'])) {
            return ['ok' => false, 'error' => 'Reappeared URL must start with http:// or https://.'];
        }
    }
    return ['ok' => true, 'reason' => $cleanReason, 'reappearedUrl' => $cleanUrl !== '' ? $cleanUrl : null];
}

function service_packages_catalog(): array
{
    return [
        'fake_website' => ['code' => 'fake_website', 'name' => 'Fake Website & Brand Impersonation Removal', 'priceUsd' => 1500, 'slaHours' => 48],
        'deepfake_video' => ['code' => 'deepfake_video', 'name' => 'Deepfake & AI-Generated Video Removal', 'priceUsd' => 1000, 'slaHours' => 24],
        'copyright_protection' => ['code' => 'copyright_protection', 'name' => 'Copyright & Content Protection', 'priceUsd' => 900, 'slaHours' => 72],
        'news_reputation' => ['code' => 'news_reputation', 'name' => 'News Article Removal & Reputation Support', 'priceUsd' => 1400, 'slaHours' => 96],
        'image_removal' => ['code' => 'image_removal', 'name' => 'Image Removal', 'priceUsd' => 100, 'slaHours' => 48],
        'impostor_account' => ['code' => 'impostor_account', 'name' => 'Impostor Account Removal', 'priceUsd' => 150, 'slaHours' => 48],
        'video_extortion' => ['code' => 'video_extortion', 'name' => 'Video Takedown (Extortion/Blackmail)', 'priceUsd' => 1000, 'slaHours' => 12],
        'page_takedown' => ['code' => 'page_takedown', 'name' => 'Page Takedown', 'priceUsd' => 1250, 'slaHours' => 72],
    ];
}

function get_service_by_code(string $code): ?array
{
    $catalog = service_packages_catalog();
    return $catalog[$code] ?? null;
}

function apply_case_transition(string $currentStatus, string $action): ?string
{
    $transitions = [
        'submitted' => ['start_review', 'request_information', 'approve', 'reject'],
        'reviewing' => ['request_information', 'approve', 'reject'],
        'needs_information' => ['start_review', 'reject'],
        'approved' => ['mark_submitted', 'request_information', 'reject'],
        'submitted_to_platform' => ['mark_action_taken', 'request_information', 'reject'],
        'action_taken' => ['resolve', 'request_information'],
        'resolved' => ['close', 'reopen_dispute'],
        'rejected' => ['close', 'reopen_dispute'],
        'disputed' => ['start_review', 'close'],
        'closed' => [],
    ];
    $targets = [
        'start_review' => 'reviewing',
        'request_information' => 'needs_information',
        'approve' => 'approved',
        'reject' => 'rejected',
        'mark_submitted' => 'submitted_to_platform',
        'mark_action_taken' => 'action_taken',
        'resolve' => 'resolved',
        'close' => 'closed',
        'reopen_dispute' => 'disputed',
    ];
    $allowed = $transitions[$currentStatus] ?? [];
    if (!in_array($action, $allowed, true)) {
        return null;
    }
    return $targets[$action] ?? null;
}

function can_customer_request_recheck(string $status): bool
{
    return in_array($status, ['resolved', 'closed', 'action_taken', 'rejected'], true);
}

function compute_case_stats(array $cases): array
{
    $inProgress = 0;
    $resolved = 0;
    $needsAttention = 0;

    foreach ($cases as $item) {
        $st = $item['status'] ?? 'submitted';
        if ($st === 'resolved' || $st === 'closed') {
            $resolved++;
        } elseif ($st === 'needs_information') {
            $needsAttention++;
            $inProgress++;
        } elseif ($st !== 'rejected') {
            $inProgress++;
        }
    }

    return [
        'total' => count($cases),
        'inProgress' => $inProgress,
        'resolved' => $resolved,
        'needsAttention' => $needsAttention,
    ];
}

function compute_case_sla(array $c): array
{
    $nowMs = time() * 1000;
    $status = (string) ($c['status'] ?? 'submitted');
    $startSec = strtotime((string) ($c['submitted_at'] ?? '')) ?: time();
    $startMs = $startSec * 1000;

    if (in_array($status, ['resolved', 'closed', 'rejected'], true)) {
        $elapsed = max(1, (int) round(($nowMs - $startMs) / 3600000));
        return ['health' => 'completed', 'targetHours' => 48, 'elapsedHours' => $elapsed, 'remainingHours' => 0, 'label' => 'Closed / completed'];
    }
    if (in_array($status, ['submitted_to_platform', 'action_taken'], true)) {
        $elapsed = max(1, (int) round(($nowMs - $startMs) / 3600000));
        return ['health' => 'on_track', 'targetHours' => 72, 'elapsedHours' => $elapsed, 'remainingHours' => 48, 'label' => 'With platform queue'];
    }

    $pkg = !empty($c['service_code']) ? get_service_by_code((string) $c['service_code']) : null;
    $targetHours = $pkg ? (int) $pkg['slaHours'] : 48;
    $ctype = (string) ($c['complaint_type'] ?? '');
    if ($ctype === 'extortion') {
        $targetHours = min($targetHours, 12);
    }
    if ($ctype === 'deepfake') {
        $targetHours = min($targetHours, 24);
    }

    $elapsed = max(0, (int) round(($nowMs - $startMs) / 3600000));
    $remaining = $targetHours - $elapsed;

    if ($remaining < 0) {
        return ['health' => 'overdue', 'targetHours' => $targetHours, 'elapsedHours' => $elapsed, 'remainingHours' => $remaining, 'label' => abs($remaining) . 'h overdue'];
    }
    if ($remaining <= max(6, (int) round($targetHours * 0.25))) {
        return ['health' => 'due_soon', 'targetHours' => $targetHours, 'elapsedHours' => $elapsed, 'remainingHours' => $remaining, 'label' => $remaining . 'h remaining'];
    }
    return ['health' => 'on_track', 'targetHours' => $targetHours, 'elapsedHours' => $elapsed, 'remainingHours' => $remaining, 'label' => $remaining . 'h SLA window'];
}

function get_inquiry_tracking_code(string $inquiryId): string
{
    $cleaned = strtoupper(trim((string) preg_replace('/^inq-/i', '', $inquiryId)));
    return 'INQ-' . $cleaned;
}

function normalize_tracking_code(string $code): string
{
    return strtoupper(trim($code));
}

function compute_verification_seal_code(string $caseNumber): string
{
    $clean = strtoupper(trim($caseNumber));
    $hash = 2166136261;
    $len = strlen($clean);
    for ($i = 0; $i < $len; $i++) {
        $hash ^= ord($clean[$i]);
        $hash = ($hash * 16777619) & 0xFFFFFFFF;
    }
    $suffix = strtoupper(str_pad(base_convert((string) $hash, 10, 36), 6, '0', STR_PAD_LEFT));
    $suffix = substr($suffix, 0, 6);
    $compact = preg_replace('/[^A-Z0-9]/', '', $clean);
    return 'SEAL-' . $compact . '-' . $suffix;
}

function compute_mirror_summary(array $caseItem): array
{
    $mirrors = is_array($caseItem['mirrors'] ?? null) ? $caseItem['mirrors'] : [];
    $removed = 0;
    $active = 0;
    $pending = 0;
    foreach ($mirrors as $m) {
        $st = $m['status'] ?? 'pending';
        if ($st === 'removed') {
            $removed++;
        } elseif ($st === 'active') {
            $active++;
        } else {
            $pending++;
        }
    }
    return [
        'total' => count($mirrors),
        'removed' => $removed,
        'active' => $active,
        'pending' => $pending,
    ];
}

function is_reappeared_sweep_finding(string $status, string $result): bool
{
    return in_array($status, ['resolved', 'closed', 'action_taken'], true)
        && in_array($result, ['still_accessible', 'redirected'], true);
}

function summarize_watchlist_sweep(array $results): array
{
    $confirmedRemovedCount = 0;
    $stillAccessibleCount = 0;
    $reappearedCount = 0;
    $inconclusiveCount = 0;

    foreach ($results as $r) {
        if (($r['result'] ?? '') === 'confirmed_removed') {
            $confirmedRemovedCount++;
        } elseif (in_array($r['result'] ?? '', ['still_accessible', 'redirected'], true)) {
            $stillAccessibleCount++;
        } else {
            $inconclusiveCount++;
        }
        if (!empty($r['reappearedAlert'])) {
            $reappearedCount++;
        }
    }

    return [
        'checkedCount' => count($results),
        'confirmedRemovedCount' => $confirmedRemovedCount,
        'stillAccessibleCount' => $stillAccessibleCount,
        'reappearedCount' => $reappearedCount,
        'inconclusiveCount' => $inconclusiveCount,
    ];
}

function role_permissions_map(): array
{
    return [
        'operations_admin' => [
            'overview', 'customers', 'payments', 'cases', 'support', 'requests', 'audit', 'reports', 'visitors', 'roles',
            'write_cases', 'write_payments', 'write_support', 'write_requests', 'write_roles', 'broadcast',
        ],
        'case_manager' => [
            'overview', 'customers', 'cases', 'support', 'audit', 'reports',
            'write_cases', 'write_support',
        ],
        'support_agent' => [
            'overview', 'customers', 'cases', 'support', 'audit',
            'write_support',
        ],
        'privacy_officer' => [
            'overview', 'customers', 'requests', 'audit', 'reports',
            'write_requests',
        ],
        'auditor' => [
            'overview', 'customers', 'payments', 'cases', 'support', 'requests', 'audit', 'reports', 'visitors',
        ],
    ];
}

function has_platform_permission(string $role, string $permission): bool
{
    $map = role_permissions_map();
    $perms = $map[$role] ?? null;
    if (!$perms) {
        return false;
    }
    return in_array($permission, $perms, true);
}

function resolve_platform_role(array $user): string
{
    $pdo = db();
    $stmt = $pdo->prepare('SELECT role FROM platform_roles WHERE LOWER(email) = ? AND status = "active" LIMIT 1');
    $stmt->execute([strtolower($user['email'])]);
    $row = $stmt->fetch();
    if ($row && !empty($row['role'])) {
        return (string) $row['role'];
    }
    return in_array($user['role'], ['owner', 'admin'], true) ? 'operations_admin' : 'case_manager';
}

function hydrate_cases(array $caseRows, bool $customerSanitized = false): array
{
    if (empty($caseRows)) {
        return [];
    }
    $pdo = db();
    $caseIds = array_column($caseRows, 'id');
    $placeholders = implode(',', array_fill(0, count($caseIds), '?'));

    $evMap = [];
    $evStmt = $pdo->prepare("SELECT * FROM case_evidence WHERE case_id IN ($placeholders) ORDER BY created_at DESC");
    $evStmt->execute($caseIds);
    foreach ($evStmt->fetchAll() as $r) {
        $item = [
            'id' => $r['id'],
            'title' => $r['title'],
            'category' => $r['category'],
            'uploaded_by_role' => $r['uploaded_by_role'],
            'uploaded_by_email' => $r['uploaded_by_email'],
            'created_at' => $r['created_at'],
        ];
        if (!empty($r['reference_url'])) $item['reference_url'] = $r['reference_url'];
        if (!empty($r['file_name'])) $item['file_name'] = $r['file_name'];
        if (!empty($r['sha256_preview'])) $item['sha256_preview'] = $r['sha256_preview'];
        if ((int) $r['has_encrypted_file'] === 1) $item['has_encrypted_file'] = true;
        if (!empty($r['mime_type'])) $item['mime_type'] = $r['mime_type'];
        if ($r['file_size_bytes'] !== null) $item['file_size_bytes'] = (int) $r['file_size_bytes'];
        if (!empty($r['notes'])) $item['notes'] = $r['notes'];
        $evMap[$r['case_id']][] = $item;
    }

    $actMap = [];
    $actStmt = $pdo->prepare("SELECT * FROM case_activity WHERE case_id IN ($placeholders) ORDER BY created_at ASC");
    $actStmt->execute($caseIds);
    foreach ($actStmt->fetchAll() as $r) {
        if ($customerSanitized && $r['visibility'] !== 'customer') {
            continue;
        }
        $actMap[$r['case_id']][] = [
            'id' => $r['id'],
            'activity_type' => $r['activity_type'],
            'message' => $r['message'],
            'visibility' => $r['visibility'],
            'created_at' => $r['created_at'],
        ];
    }

    $msgMap = [];
    $msgStmt = $pdo->prepare("SELECT * FROM case_messages WHERE case_id IN ($placeholders) ORDER BY created_at ASC");
    $msgStmt->execute($caseIds);
    foreach ($msgStmt->fetchAll() as $r) {
        $msgMap[$r['case_id']][] = [
            'id' => $r['id'],
            'sender_role' => $r['sender_role'],
            'sender_email' => $r['sender_email'],
            'message' => $r['message'],
            'created_at' => $r['created_at'],
        ];
    }

    $subMap = [];
    $subStmt = $pdo->prepare("SELECT * FROM case_submissions WHERE case_id IN ($placeholders) ORDER BY submitted_at ASC");
    $subStmt->execute($caseIds);
    foreach ($subStmt->fetchAll() as $r) {
        $sub = [
            'id' => $r['id'],
            'platform' => $r['platform'],
            'submission_channel' => $r['submission_channel'],
            'status' => $r['status'],
            'submitted_at' => $r['submitted_at'],
        ];
        if (!empty($r['external_reference'])) $sub['external_reference'] = $r['external_reference'];
        if (!empty($r['response_summary'])) $sub['response_summary'] = $r['response_summary'];
        $subMap[$r['case_id']][] = $sub;
    }

    $verMap = [];
    $verStmt = $pdo->prepare("SELECT * FROM case_verifications WHERE case_id IN ($placeholders) ORDER BY checked_at ASC");
    $verStmt->execute($caseIds);
    foreach ($verStmt->fetchAll() as $r) {
        $ver = [
            'id' => $r['id'],
            'result' => $r['result'],
            'checked_url' => $r['checked_url'],
            'checked_at' => $r['checked_at'],
        ];
        if (!empty($r['notes'])) $ver['notes'] = $r['notes'];
        $verMap[$r['case_id']][] = $ver;
    }

    $out = [];
    foreach ($caseRows as $r) {
        $cid = $r['id'];
        $caseObj = [
            'id' => $cid,
            'case_number' => $r['case_number'],
            'customer_email' => $r['customer_email'],
            'customer_name' => $r['customer_name'],
            'title' => $r['title'],
            'platform' => $r['platform'],
            'source_url' => $r['source_url'],
            'complaint_type' => $r['complaint_type'],
            'description' => $r['description'],
            'status' => $r['status'],
            'submitted_at' => $r['submitted_at'],
            'updated_at' => $r['updated_at'],
            'monitoring_enabled' => (bool) $r['monitoring_enabled'],
            'evidence' => $evMap[$cid] ?? [],
            'activity' => $actMap[$cid] ?? [],
            'messages' => $msgMap[$cid] ?? [],
            'submissions' => $subMap[$cid] ?? [],
            'verifications' => $verMap[$cid] ?? [],
        ];
        if (!empty($r['service_code'])) $caseObj['service_code'] = $r['service_code'];
        if (!empty($r['assigned_to'])) $caseObj['assigned_to'] = $r['assigned_to'];
        if (!empty($r['last_monitored_at'])) $caseObj['last_monitored_at'] = $r['last_monitored_at'];
        if (!empty($r['mirrors_json'])) {
            $decodedMirrors = json_decode((string) $r['mirrors_json'], true);
            if (is_array($decodedMirrors)) {
                $caseObj['mirrors'] = $decodedMirrors;
            }
        }
        $out[] = $caseObj;
    }
    return $out;
}

function fetch_all_cases(bool $customerSanitized = false, ?string $customerEmail = null): array
{
    $pdo = db();
    if ($customerEmail !== null) {
        $stmt = $pdo->prepare('SELECT * FROM cases WHERE LOWER(customer_email) = ? ORDER BY submitted_at DESC');
        $stmt->execute([strtolower($customerEmail)]);
    } else {
        $stmt = $pdo->query('SELECT * FROM cases ORDER BY submitted_at DESC');
    }
    return hydrate_cases($stmt->fetchAll(), $customerSanitized);
}

function fetch_case_by_id(string $id, bool $customerSanitized = false): ?array
{
    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM cases WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $list = hydrate_cases([$row], $customerSanitized);
    return $list[0] ?? null;
}

function fetch_support_tickets(?string $customerEmail = null): array
{
    $pdo = db();
    if ($customerEmail !== null) {
        $stmt = $pdo->prepare('SELECT * FROM support_tickets WHERE LOWER(customer_email) = ? ORDER BY updated_at DESC');
        $stmt->execute([strtolower($customerEmail)]);
    } else {
        $stmt = $pdo->query('SELECT * FROM support_tickets ORDER BY updated_at DESC');
    }
    $tickets = $stmt->fetchAll();
    if (empty($tickets)) {
        return [];
    }
    $ids = array_column($tickets, 'id');
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $msgStmt = $pdo->prepare("SELECT * FROM support_messages WHERE ticket_id IN ($placeholders) ORDER BY created_at ASC");
    $msgStmt->execute($ids);
    $msgMap = [];
    foreach ($msgStmt->fetchAll() as $m) {
        $msgMap[$m['ticket_id']][] = [
            'id' => $m['id'],
            'sender_role' => $m['sender_role'],
            'sender_email' => $m['sender_email'],
            'visibility' => $m['visibility'],
            'message' => $m['message'],
            'created_at' => $m['created_at'],
        ];
    }
    $out = [];
    foreach ($tickets as $t) {
        $out[] = [
            'id' => $t['id'],
            'ticket_number' => $t['ticket_number'],
            'customer_email' => $t['customer_email'],
            'subject' => $t['subject'],
            'category' => $t['category'],
            'priority' => $t['priority'],
            'status' => $t['status'],
            'created_at' => $t['created_at'],
            'updated_at' => $t['updated_at'],
            'messages' => $msgMap[$t['id']] ?? [],
        ];
    }
    return $out;
}

function fetch_ticket_by_id(string $id): ?array
{
    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM support_tickets WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $t = $stmt->fetch();
    if (!$t) {
        return null;
    }
    $msgStmt = $pdo->prepare('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC');
    $msgStmt->execute([$id]);
    $messages = [];
    foreach ($msgStmt->fetchAll() as $m) {
        $messages[] = [
            'id' => $m['id'],
            'sender_role' => $m['sender_role'],
            'sender_email' => $m['sender_email'],
            'visibility' => $m['visibility'],
            'message' => $m['message'],
            'created_at' => $m['created_at'],
        ];
    }
    return [
        'id' => $t['id'],
        'ticket_number' => $t['ticket_number'],
        'customer_email' => $t['customer_email'],
        'subject' => $t['subject'],
        'category' => $t['category'],
        'priority' => $t['priority'],
        'status' => $t['status'],
        'created_at' => $t['created_at'],
        'updated_at' => $t['updated_at'],
        'messages' => $messages,
    ];
}

function format_invoice_row(array $r): array
{
    return [
        'id' => $r['id'],
        'invoice_number' => $r['invoice_number'],
        'case_id' => $r['case_id'],
        'case_number' => $r['case_number'],
        'customer_email' => $r['customer_email'],
        'service_code' => $r['service_code'],
        'service_name' => $r['service_name'],
        'amount_usd' => (float) $r['amount_usd'],
        'status' => $r['status'],
        'created_at' => $r['created_at'],
    ];
}

function format_payment_row(array $r): array
{
    $out = [
        'id' => $r['id'],
        'invoice_id' => $r['invoice_id'],
        'invoice_number' => $r['invoice_number'],
        'customer_email' => $r['customer_email'],
        'method' => $r['method'],
        'reference' => $r['reference'],
        'amount_usd' => (float) $r['amount_usd'],
        'status' => $r['status'],
        'whatsapp_status' => $r['whatsapp_status'] ?? 'none',
        'submitted_at' => $r['submitted_at'],
    ];
    if (!empty($r['admin_note'])) $out['admin_note'] = $r['admin_note'];
    if (!empty($r['reviewed_by'])) $out['reviewed_by'] = $r['reviewed_by'];
    if (!empty($r['reviewed_at'])) $out['reviewed_at'] = $r['reviewed_at'];
    return $out;
}

function format_audit_row(array $r): array
{
    $details = [];
    if (!empty($r['details_json'])) {
        $decoded = json_decode((string) $r['details_json'], true);
        if (is_array($decoded)) {
            $details = $decoded;
        }
    }
    return [
        'id' => $r['id'],
        'actor' => $r['actor'],
        'actor_role' => $r['actor_role'] ?? 'anonymous',
        'action' => $r['action'],
        'category' => $r['category'] ?? 'system_modification',
        'severity' => $r['severity'] ?? 'info',
        'outcome' => $r['outcome'] ?? 'success',
        'entity_type' => $r['entity_type'],
        'entity_id' => $r['entity_id'],
        'organization_name' => $r['organization_name'],
        'ip_address' => $r['ip_address'] ?? '',
        'user_agent' => $r['user_agent'] ?? '',
        'request_method' => $r['request_method'] ?? '',
        'request_path' => $r['request_path'] ?? '',
        'details' => empty($details) ? (object) [] : $details,
        'created_at' => $r['created_at'],
    ];
}

function convert_inquiry_to_case(array $inq, string $actorEmail): array
{
    $pdo = db();
    $now = iso_now();
    $customerEmail = strtolower(trim((string) $inq['email']));

    $uStmt = $pdo->prepare('SELECT email FROM users WHERE email = ? LIMIT 1');
    $uStmt->execute([$customerEmail]);
    if (!$uStmt->fetch()) {
        $insUser = $pdo->prepare(
            'INSERT INTO users (email, name, phone, workspace_name, access_status, role, created_at)
             VALUES (?, ?, "", ?, "active", "customer", ?)'
        );
        $insUser->execute([$customerEmail, $inq['name'], $inq['name'] . ' Protection', $now]);
    }

    $count = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
    $nextNum = 1042 + $count;
    $interestLow = strtolower((string) $inq['interest']);
    $complaintType = str_contains($interestLow, 'deepfake')
        ? 'deepfake'
        : ((str_contains($interestLow, 'extortion') || str_contains($interestLow, 'blackmail'))
            ? 'extortion'
            : ((str_contains($interestLow, 'copyright') || str_contains($interestLow, 'image'))
                ? 'copyright'
                : ((str_contains($interestLow, 'website') || str_contains($interestLow, 'impostor') || str_contains($interestLow, 'account'))
                    ? 'impersonation'
                    : 'privacy')));

    $caseId = uuid_short('case-');
    $caseNumber = 'FR-2026-' . $nextNum;
    $title = mb_substr($inq['interest'] . ' (' . $inq['name'] . ')', 0, 120);

    $insCase = $pdo->prepare(
        'INSERT INTO cases (id, case_number, customer_email, customer_name, title, platform, source_url, complaint_type, description, status, monitoring_enabled, submitted_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "reviewing", 0, ?, ?)'
    );
    $insCase->execute([
        $caseId,
        $caseNumber,
        $customerEmail,
        $inq['name'],
        $title,
        'Submitted via Web Inquiry',
        'https://www.fremove.com/intake-pending-url',
        $complaintType,
        $inq['message'],
        $now,
        $now,
    ]);

    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "reviewing", ?, "customer", ?)'
    );
    $insAct->execute([
        uuid_short('act-'),
        $caseId,
        'Converted from public inquiry ' . $inq['id'] . ' by ' . $actorEmail . '.',
        $now,
    ]);

    $updInq = $pdo->prepare('UPDATE inquiries SET status = "converted", converted_case_id = ? WHERE id = ?');
    $updInq->execute([$caseId, $inq['id']]);

    add_notification(
        $customerEmail,
        'Inquiry opened as ' . $caseNumber,
        'Our operations team opened case ' . $caseNumber . ' from your confidential inquiry.'
    );
    record_audit(
        $actorEmail,
        'inquiry_converted_to_case',
        'case',
        $caseNumber,
        get_customer_workspace_name($customerEmail),
        ['inquiry_id' => $inq['id']]
    );

    return fetch_case_by_id($caseId, false) ?? [];
}

function execute_watchlist_sweep(string $actorEmail, ?array $targetIds = null): array
{
    $pdo = db();
    $rows = $pdo->query('SELECT * FROM cases WHERE monitoring_enabled = 1 ORDER BY submitted_at DESC')->fetchAll();
    if (is_array($targetIds) && count($targetIds) > 0) {
        $idMap = array_flip(array_map('strval', $targetIds));
        $rows = array_values(array_filter($rows, static fn($r) => isset($idMap[$r['id']])));
    }
    $watched = array_slice($rows, 0, 20);
    $now = iso_now();
    $results = [];

    $insVer = $pdo->prepare(
        'INSERT INTO case_verifications (id, case_id, result, checked_url, notes, checked_at)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $updCase = $pdo->prepare('UPDATE cases SET last_monitored_at = ?, updated_at = ? WHERE id = ?');

    foreach ($watched as $c) {
        $probe = check_url_availability_safe((string) $c['source_url']);
        $previousStatus = (string) $c['status'];
        $resultType = (string) $probe['result'];
        $reappearedAlert = is_reappeared_sweep_finding($previousStatus, $resultType);

        $insVer->execute([
            uuid_short('ver-'),
            $c['id'],
            $resultType,
            $c['source_url'],
            '[Watchlist sweep] ' . $probe['diagnostic_note'],
            $now,
        ]);
        $updCase->execute([$now, $now, $c['id']]);

        if ($reappearedAlert) {
            add_notification(
                (string) $c['customer_email'],
                'Watchlist alert on ' . $c['case_number'],
                'Automated check detected the link may still be accessible (' . $probe['diagnostic_note'] . ').'
            );
        }

        $results[] = [
            'caseId' => $c['id'],
            'caseNumber' => $c['case_number'],
            'previousStatus' => $previousStatus,
            'checkedUrl' => $c['source_url'],
            'result' => $resultType,
            'httpStatus' => $probe['http_status'],
            'diagnosticNote' => $probe['diagnostic_note'],
            'reappearedAlert' => $reappearedAlert,
        ];
    }

    $summary = summarize_watchlist_sweep($results);
    record_audit(
        $actorEmail,
        'watchlist_sweep_completed',
        'case',
        $summary['checkedCount'] . ' watched links',
        'Watchlist Monitor',
        $summary
    );

    return [
        'summary' => $summary,
        'results' => $results,
        'checked_at' => $now,
    ];
}

function compute_platform_analytics_breakdown(array $cases): array
{
    $byStatus = [];
    $byPlatform = [];
    $byComplaint = [];

    foreach ($cases as $c) {
        $st = $c['status'] ?? 'submitted';
        $pl = $c['platform'] ?? 'Other';
        $ct = $c['complaint_type'] ?? 'other';
        $byStatus[$st] = ($byStatus[$st] ?? 0) + 1;
        $byPlatform[$pl] = ($byPlatform[$pl] ?? 0) + 1;
        $byComplaint[$ct] = ($byComplaint[$ct] ?? 0) + 1;
    }

    arsort($byStatus);
    arsort($byPlatform);
    arsort($byComplaint);

    $mapEntries = static function (array $counts): array {
        $out = [];
        foreach ($counts as $k => $v) {
            $out[] = ['key' => (string) $k, 'count' => (int) $v];
        }
        return $out;
    };

    return [
        'byStatus' => $mapEntries($byStatus),
        'byPlatform' => $mapEntries($byPlatform),
        'byComplaintType' => $mapEntries($byComplaint),
    ];
}
