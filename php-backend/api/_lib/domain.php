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
        'reviewing' => ['request_information', 'approve', 'finish_process', 'reject'],
        'needs_information' => ['start_review', 'reject'],
        'approved' => ['mark_submitted', 'finish_process', 'request_information', 'reject'],
        'submitted_to_platform' => ['mark_action_taken', 'finish_process', 'request_information', 'reject'],
        'action_taken' => ['finish_process', 'resolve', 'request_information'],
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
        'finish_process' => 'resolved',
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
    if (function_exists('is_core_admin_email') && is_core_admin_email((string) ($user['email'] ?? ''))) {
        return 'operations_admin';
    }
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
        if (!empty($r['authorization_accepted'])) {
            $caseObj['authorization_accepted'] = true;
            if (!empty($r['authorization_accepted_at'])) {
                $caseObj['authorization_accepted_at'] = $r['authorization_accepted_at'];
            }
            if (!empty($r['authorization_signer_name'])) {
                $caseObj['authorization_signer_name'] = $r['authorization_signer_name'];
            }
        }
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
    if (!empty($r['payment_type'])) $out['payment_type'] = $r['payment_type'];
    if (!empty($r['payment_link_id'])) $out['payment_link_id'] = $r['payment_link_id'];
    if (!empty($r['receipt_vault_id'])) {
        $out['has_encrypted_receipt'] = true;
        if (!empty($r['receipt_file_name'])) $out['receipt_file_name'] = $r['receipt_file_name'];
        if (!empty($r['receipt_mime_type'])) $out['receipt_mime_type'] = $r['receipt_mime_type'];
        if (isset($r['receipt_size_bytes']) && $r['receipt_size_bytes'] !== null) {
            $out['receipt_size_bytes'] = (int) $r['receipt_size_bytes'];
        }
        if (!empty($r['receipt_sha256_preview'])) $out['receipt_sha256_preview'] = $r['receipt_sha256_preview'];
    }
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

function build_reappearance_alert_email(array $caseRow, array $probe): array
{
    $caseNumber = str_replace(["\r", "\n"], '', trim((string) ($caseRow['case_number'] ?? 'CASE')));
    $title = str_replace(["\r", "\n"], ' ', trim((string) ($caseRow['title'] ?? 'Monitored Content')));
    $platform = trim((string) ($caseRow['platform'] ?? 'Platform'));
    $sourceUrl = trim((string) ($caseRow['source_url'] ?? ''));
    $previousStatus = str_replace('_', ' ', (string) ($caseRow['status'] ?? 'resolved'));
    $diagnostic = trim((string) ($probe['diagnostic_note'] ?? 'URL returned accessible HTTP status'));
    $checkedAt = iso_now();

    $esc = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
    $subject = "[Full Remove Watchlist Alert] {$caseNumber}: Previously removed content may be back online";

    $html = '<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #FCA5A5;border-radius:12px;background:#FFFFFF;color:#041E4A;">'
        . '<p style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:#B91C1C;margin:0 0 8px;">FULL REMOVE · WATCHLIST REAPPEARANCE ALERT</p>'
        . '<h2 style="margin:0 0 12px;font-size:20px;color:#041E4A;">Monitored URL detected active again</h2>'
        . '<p style="font-size:14px;line-height:1.55;color:#334155;margin:0 0 16px;">Automated watchlist monitoring checked case <strong>' . $esc($caseNumber) . '</strong> (previously marked <em>' . $esc($previousStatus) . '</em>) and found that the reported URL appears accessible again.</p>'
        . '<div style="padding:14px 16px;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;margin-bottom:16px;font-size:13px;line-height:1.6;color:#1E293B;">'
        . '<div><strong>Case:</strong> ' . $esc($caseNumber) . ' — ' . $esc($title) . '</div>'
        . '<div><strong>Platform:</strong> ' . $esc($platform) . '</div>'
        . '<div><strong>Monitored URL:</strong> ' . $esc($sourceUrl) . '</div>'
        . '<div><strong>Probe Result:</strong> ' . $esc($diagnostic) . '</div>'
        . '<div><strong>Checked (UTC):</strong> ' . $esc($checkedAt) . '</div>'
        . '</div>'
        . '<p style="font-size:13px;line-height:1.5;color:#475569;margin:0;">Log in to your Full Remove portal to review the verification probe and initiate a follow-up takedown or re-check.</p>'
        . '</div>';

    return [
        'subject' => $subject,
        'html' => $html,
    ];
}

function resolve_watchlist_alert_recipients(array $caseRow): array
{
    $candidates = [];
    if (!empty($caseRow['customer_email'])) {
        $candidates[] = strtolower(trim((string) $caseRow['customer_email']));
    }
    if (!empty($caseRow['assigned_to'])) {
        $candidates[] = strtolower(trim((string) $caseRow['assigned_to']));
    }

    $configuredRaw = trim((string) cfg('ALERT_STAFF_EMAILS', ''));
    if ($configuredRaw !== '') {
        foreach (explode(',', $configuredRaw) as $em) {
            $clean = strtolower(trim($em));
            if ($clean !== '') {
                $candidates[] = $clean;
            }
        }
    } else {
        try {
            $pdo = db();
            $rows = $pdo->query(
                "SELECT email FROM staff_members WHERE status = 'active' AND role IN ('owner', 'admin')"
            )->fetchAll();
            foreach ($rows as $r) {
                $clean = strtolower(trim((string) ($r['email'] ?? '')));
                if ($clean !== '') {
                    $candidates[] = $clean;
                }
            }
        } catch (Throwable) {
            // Ignore fallback staff lookup error
        }
    }

    $unique = [];
    foreach ($candidates as $email) {
        if (validate_email_addr($email) && !in_array($email, $unique, true)) {
            $unique[] = $email;
        }
    }
    return $unique;
}

function execute_watchlist_sweep(string $actorEmail, ?array $targetIds = null, bool $sendEmailAlerts = true, int $limit = 20): array
{
    $pdo = db();
    $rows = $pdo->query('SELECT * FROM cases WHERE monitoring_enabled = 1 ORDER BY submitted_at DESC')->fetchAll();
    if (is_array($targetIds) && count($targetIds) > 0) {
        $idMap = array_flip(array_map('strval', $targetIds));
        $rows = array_values(array_filter($rows, static fn($r) => isset($idMap[$r['id']])));
    }
    $safeLimit = max(1, min(50, $limit));
    $watched = array_slice($rows, 0, $safeLimit);
    $now = iso_now();
    $results = [];
    $emailsSentCount = 0;
    $emailErrorsCount = 0;
    $smtpReady = $sendEmailAlerts && is_smtp_configured();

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

        $caseEmailsSent = 0;
        if ($reappearedAlert) {
            add_notification(
                (string) $c['customer_email'],
                'Watchlist alert on ' . $c['case_number'],
                'Automated check detected the link may still be accessible (' . $probe['diagnostic_note'] . ').'
            );

            if ($smtpReady) {
                $emailPayload = build_reappearance_alert_email($c, $probe);
                $recipients = resolve_watchlist_alert_recipients($c);
                $deliveredRecipients = [];
                foreach ($recipients as $recipient) {
                    try {
                        if (send_smtp_email_if_configured($recipient, $emailPayload['subject'], $emailPayload['html'])) {
                            $emailsSentCount++;
                            $caseEmailsSent++;
                            $deliveredRecipients[] = $recipient;
                        }
                    } catch (Throwable $mailErr) {
                        $emailErrorsCount++;
                        error_log('[Full Remove Cron Alert] Failed sending to ' . $recipient . ': ' . $mailErr->getMessage());
                    }
                }
                if ($caseEmailsSent > 0) {
                    write_audit_log(
                        $actorEmail,
                        'watchlist_reappearance_alerted',
                        'case',
                        (string) $c['case_number'],
                        get_customer_workspace_name((string) $c['customer_email']),
                        [
                            'previous_status' => $previousStatus,
                            'result' => $resultType,
                            'http_status' => $probe['http_status'],
                            'emails_sent' => $caseEmailsSent,
                            'recipients' => $deliveredRecipients,
                        ],
                        [
                            'category' => 'case_workflow',
                            'severity' => 'warning',
                            'outcome' => 'success',
                        ]
                    );
                }
            }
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
            'emailAlertSent' => $caseEmailsSent > 0,
        ];
    }

    $summary = summarize_watchlist_sweep($results);
    $summary['emailsSentCount'] = $emailsSentCount;
    $summary['emailErrorsCount'] = $emailErrorsCount;
    $summary['smtpConfigured'] = is_smtp_configured();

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
        'emails_sent' => $emailsSentCount,
        'email_errors' => $emailErrorsCount,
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

function extract_lookup_hostname(string $rawInput): array
{
    $trimmed = trim($rawInput);
    if ($trimmed === '' || preg_match('/\s/', $trimmed)) {
        return ['ok' => false, 'error' => 'Enter a valid public domain name or http(s) URL.'];
    }

    $candidateUrl = preg_match('/^[a-z][a-z0-9+.-]*:\/\//i', $trimmed) ? $trimmed : ('https://' . $trimmed);
    $guard = is_public_http_url_safe($candidateUrl);
    if (empty($guard['ok']) || empty($guard['url']) || empty($guard['host'])) {
        return ['ok' => false, 'error' => $guard['error'] ?? 'Target domain is not valid or public.'];
    }

    $host = rtrim(strtolower((string) $guard['host']), '.');
    if ($host === '' || !str_contains($host, '.') || preg_match('/^[0-9.]+$/', $host) || str_contains($host, ':')) {
        return ['ok' => false, 'error' => 'Please enter a valid public domain hostname (for example, fake-brand.com).'];
    }
    foreach (['.internal', '.arpa', '.home', '.lan'] as $suffix) {
        if (str_ends_with($host, $suffix)) {
            return ['ok' => false, 'error' => 'Internal and reserved domain suffixes are blocked.'];
        }
    }
    if (!preg_match('/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/', $host)) {
        return ['ok' => false, 'error' => 'Hostname contains invalid domain characters.'];
    }

    $multiPartSuffixes = [
        'co.uk', 'org.uk', 'me.uk', 'ac.uk', 'gov.uk',
        'com.au', 'net.au', 'org.au', 'co.jp', 'or.jp', 'ne.jp',
        'com.br', 'com.tr', 'co.za', 'com.iq', 'net.iq', 'org.iq',
        'edu.iq', 'gov.iq', 'co.in', 'com.mx', 'com.cn', 'com.sg',
        'co.nz', 'com.my', 'com.pk',
    ];
    $labels = explode('.', $host);
    $registrable = $host;
    if (count($labels) >= 3) {
        $lastTwo = $labels[count($labels) - 2] . '.' . $labels[count($labels) - 1];
        if (in_array($lastTwo, $multiPartSuffixes, true)) {
            $registrable = implode('.', array_slice($labels, -3));
        } else {
            $registrable = $lastTwo;
        }
    }

    return [
        'ok' => true,
        'hostname' => $host,
        'registrableDomain' => $registrable,
    ];
}

function fetch_rdap_json_safe(string $startUrl, int $maxRedirects = 3): ?array
{
    if (!function_exists('curl_init')) {
        return null;
    }

    $currentUrl = $startUrl;
    for ($hop = 0; $hop <= $maxRedirects; $hop++) {
        $guard = is_public_http_url_safe($currentUrl);
        if (empty($guard['ok']) || empty($guard['url'])) {
            return null;
        }
        $scheme = strtolower((string) (@parse_url($guard['url'], PHP_URL_SCHEME) ?? ''));
        if ($scheme !== 'https') {
            return null;
        }

        $ch = curl_init($guard['url']);
        if ($ch === false) {
            return null;
        }

        $redirectLocation = '';
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_TIMEOUT => 7,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_HTTPHEADER => [
                'Accept: application/rdap+json, application/json',
            ],
            CURLOPT_USERAGENT => 'FullRemove-DomainIntel/1.0 (+https://www.fremove.com)',
            CURLOPT_HEADERFUNCTION => static function ($curl, $headerLine) use (&$redirectLocation) {
                if (stripos($headerLine, 'location:') === 0) {
                    $redirectLocation = trim(substr($headerLine, 9));
                }
                return strlen($headerLine);
            },
        ]);

        $body = curl_exec($ch);
        $errno = curl_errno($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);

        if ($errno !== 0) {
            return null;
        }

        if ($status >= 300 && $status < 400) {
            if ($redirectLocation === '') {
                return null;
            }
            if (preg_match('/^https?:\/\//i', $redirectLocation)) {
                $currentUrl = $redirectLocation;
            } elseif (str_starts_with($redirectLocation, '/')) {
                $p = @parse_url($guard['url']);
                $currentUrl = ($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '') . $redirectLocation;
            } else {
                return null;
            }
            continue;
        }

        if ($status < 200 || $status >= 300 || !is_string($body) || strlen($body) > 512 * 1024) {
            return null;
        }

        $decoded = json_decode($body, true);
        if (!is_array($decoded)) {
            return null;
        }

        return ['data' => $decoded, 'finalUrl' => $guard['url']];
    }

    return null;
}

function collect_rdap_entities_recursive($entities): array
{
    $collected = [];
    if (!is_array($entities)) {
        return $collected;
    }
    foreach ($entities as $item) {
        if (!is_array($item)) {
            continue;
        }
        $collected[] = $item;
        if (!empty($item['entities']) && is_array($item['entities'])) {
            foreach (collect_rdap_entities_recursive($item['entities']) as $child) {
                $collected[] = $child;
            }
        }
    }
    return $collected;
}

function extract_rdap_vcard_field($vcardArray, string $fieldName): ?string
{
    if (!is_array($vcardArray) || count($vcardArray) < 2 || !is_array($vcardArray[1])) {
        return null;
    }
    foreach ($vcardArray[1] as $prop) {
        if (!is_array($prop) || count($prop) < 4) {
            continue;
        }
        if (strtolower((string) ($prop[0] ?? '')) !== $fieldName) {
            continue;
        }
        $raw = $prop[3] ?? null;
        if (is_string($raw) && trim($raw) !== '') {
            return trim(str_replace(["\r", "\n", "\0"], ' ', $raw));
        }
        if (is_array($raw)) {
            $parts = array_filter(array_map('strval', $raw), static fn($v) => trim($v) !== '');
            if (!empty($parts)) {
                return trim(str_replace(["\r", "\n", "\0"], ' ', implode(' ', $parts)));
            }
        }
    }
    return null;
}

function extract_rdap_vcard_emails($vcardArray): array
{
    $emails = [];
    if (!is_array($vcardArray) || count($vcardArray) < 2 || !is_array($vcardArray[1])) {
        return $emails;
    }
    foreach ($vcardArray[1] as $prop) {
        if (!is_array($prop) || count($prop) < 4) {
            continue;
        }
        if (strtolower((string) ($prop[0] ?? '')) !== 'email') {
            continue;
        }
        $val = strtolower(trim(str_replace(["\r", "\n", "\0"], '', (string) ($prop[3] ?? ''))));
        if (validate_email_addr($val) && !in_array($val, $emails, true)) {
            $emails[] = $val;
        }
    }
    return $emails;
}

function parse_rdap_domain_response(?array $data): array
{
    $empty = [
        'registrarName' => null,
        'registrarIanaId' => null,
        'registrarAbuseEmail' => null,
        'registrarAbusePhone' => null,
        'nameservers' => [],
        'statusFlags' => [],
        'relatedRdapUrl' => null,
    ];
    if (!is_array($data)) {
        return $empty;
    }

    $nameservers = [];
    if (!empty($data['nameservers']) && is_array($data['nameservers'])) {
        foreach ($data['nameservers'] as $ns) {
            if (!is_array($ns)) continue;
            $ldh = rtrim(strtolower(trim((string) ($ns['ldhName'] ?? ''))), '.');
            if ($ldh !== '' && !in_array($ldh, $nameservers, true)) {
                $nameservers[] = $ldh;
            }
        }
    }

    $statusFlags = [];
    if (!empty($data['status']) && is_array($data['status'])) {
        foreach ($data['status'] as $st) {
            if (is_string($st) && trim($st) !== '') {
                $statusFlags[] = trim($st);
            }
        }
    }

    $relatedRdapUrl = null;
    if (!empty($data['links']) && is_array($data['links'])) {
        foreach ($data['links'] as $l) {
            if (!is_array($l)) continue;
            $rel = strtolower((string) ($l['rel'] ?? ''));
            $href = trim((string) ($l['href'] ?? ''));
            $type = strtolower((string) ($l['type'] ?? ''));
            if ($rel === 'related' && str_starts_with($href, 'https://') && (str_contains($type, 'rdap') || str_contains($href, '/domain/'))) {
                $relatedRdapUrl = $href;
                break;
            }
        }
    }

    $allEntities = collect_rdap_entities_recursive($data['entities'] ?? []);
    $registrarName = null;
    $registrarIanaId = null;
    $registrarAbuseEmail = null;
    $registrarAbusePhone = null;

    foreach ($allEntities as $ent) {
        $roles = array_map(static fn($r) => strtolower((string) $r), is_array($ent['roles'] ?? null) ? $ent['roles'] : []);
        $emails = extract_rdap_vcard_emails($ent['vcardArray'] ?? null);

        if (in_array('registrar', $roles, true)) {
            if ($registrarName === null) {
                $registrarName = extract_rdap_vcard_field($ent['vcardArray'] ?? null, 'fn')
                    ?? extract_rdap_vcard_field($ent['vcardArray'] ?? null, 'org');
            }
            if ($registrarIanaId === null && !empty($ent['publicIds']) && is_array($ent['publicIds'])) {
                foreach ($ent['publicIds'] as $pid) {
                    if (!is_array($pid)) continue;
                    if (str_contains(strtolower((string) ($pid['type'] ?? '')), 'iana') && !empty($pid['identifier'])) {
                        $registrarIanaId = trim((string) $pid['identifier']);
                        break;
                    }
                }
            }
            if ($registrarAbuseEmail === null && !empty($emails) && in_array('abuse', $roles, true)) {
                $registrarAbuseEmail = $emails[0];
            }
        }

        if (in_array('abuse', $roles, true)) {
            if ($registrarAbuseEmail === null && !empty($emails)) {
                $registrarAbuseEmail = $emails[0];
            }
            if ($registrarAbusePhone === null) {
                $tel = extract_rdap_vcard_field($ent['vcardArray'] ?? null, 'tel');
                if ($tel !== null) {
                    $registrarAbusePhone = trim((string) preg_replace('/^tel:/i', '', $tel));
                }
            }
        }
    }

    if ($registrarAbuseEmail === null) {
        foreach ($allEntities as $ent) {
            $roles = array_map(static fn($r) => strtolower((string) $r), is_array($ent['roles'] ?? null) ? $ent['roles'] : []);
            if (!in_array('registrar', $roles, true)) continue;
            $emails = extract_rdap_vcard_emails($ent['vcardArray'] ?? null);
            if (!empty($emails)) {
                foreach ($emails as $em) {
                    if (str_contains($em, 'abuse')) {
                        $registrarAbuseEmail = $em;
                        break 2;
                    }
                }
                $registrarAbuseEmail = $emails[0];
                break;
            }
        }
    }

    return [
        'registrarName' => $registrarName,
        'registrarIanaId' => $registrarIanaId,
        'registrarAbuseEmail' => $registrarAbuseEmail,
        'registrarAbusePhone' => $registrarAbusePhone,
        'nameservers' => $nameservers,
        'statusFlags' => $statusFlags,
        'relatedRdapUrl' => $relatedRdapUrl,
    ];
}

function parse_rdap_ip_response(?array $data): array
{
    if (!is_array($data)) {
        return ['ipAsn' => null, 'ipOrg' => null, 'ipCountry' => null, 'hostingAbuseEmail' => null, 'allEmails' => []];
    }

    $ipAsn = null;
    if (!empty($data['arin_originas0_originautnums']) && is_array($data['arin_originas0_originautnums'])) {
        $first = trim((string) ($data['arin_originas0_originautnums'][0] ?? ''));
        if ($first !== '') {
            $ipAsn = str_starts_with(strtoupper($first), 'AS') ? strtoupper($first) : 'AS' . $first;
        }
    } elseif (!empty($data['asn'])) {
        $raw = trim((string) $data['asn']);
        if ($raw !== '') {
            $ipAsn = str_starts_with(strtoupper($raw), 'AS') ? strtoupper($raw) : 'AS' . $raw;
        }
    }

    $netName = is_string($data['name'] ?? null) ? trim($data['name']) : '';
    $ipCountry = is_string($data['country'] ?? null) ? strtoupper(trim($data['country'])) : null;

    $allEntities = collect_rdap_entities_recursive($data['entities'] ?? []);
    $ipOrg = null;
    $hostingAbuseEmail = null;
    $allEmails = [];
    $genericRoles = ['abuse', 'admin', 'noc', 'technical', 'hostmaster', 'security', 'postmaster'];
    $pickEntityOrg = static function ($vcard) use ($genericRoles): ?string {
        $orgVal = extract_rdap_vcard_field($vcard, 'org');
        $fnVal = extract_rdap_vcard_field($vcard, 'fn');
        if ($fnVal !== null && !in_array(strtolower($fnVal), $genericRoles, true)) {
            return $fnVal;
        }
        if ($orgVal !== null) {
            return $orgVal;
        }
        if ($fnVal !== null && !in_array(strtolower($fnVal), $genericRoles, true)) {
            return $fnVal;
        }
        return null;
    };

    foreach ($allEntities as $ent) {
        $roles = array_map(static fn($r) => strtolower((string) $r), is_array($ent['roles'] ?? null) ? $ent['roles'] : []);
        $emails = extract_rdap_vcard_emails($ent['vcardArray'] ?? null);
        foreach ($emails as $em) {
            if (!in_array($em, $allEmails, true)) {
                $allEmails[] = $em;
            }
        }

        if (in_array('registrant', $roles, true) && $ipOrg === null) {
            $ipOrg = $pickEntityOrg($ent['vcardArray'] ?? null);
        }

        if (in_array('abuse', $roles, true)) {
            if ($hostingAbuseEmail === null && !empty($emails)) {
                foreach ($emails as $em) {
                    if (str_contains($em, 'abuse')) {
                        $hostingAbuseEmail = $em;
                        break;
                    }
                }
                if ($hostingAbuseEmail === null) {
                    $hostingAbuseEmail = $emails[0];
                }
            }
            if ($ipOrg === null) {
                $ipOrg = $pickEntityOrg($ent['vcardArray'] ?? null);
            }
        } elseif ($ipOrg === null && (in_array('technical', $roles, true) || in_array('noc', $roles, true) || in_array('administrative', $roles, true))) {
            $ipOrg = $pickEntityOrg($ent['vcardArray'] ?? null);
        }
    }

    if ($hostingAbuseEmail === null && !empty($allEmails)) {
        foreach ($allEmails as $em) {
            if (str_contains($em, 'abuse')) {
                $hostingAbuseEmail = $em;
                break;
            }
        }
        if ($hostingAbuseEmail === null) {
            $hostingAbuseEmail = $allEmails[0];
        }
    }

    if ($ipOrg === null && $netName !== '') {
        $ipOrg = $netName;
    } elseif ($ipOrg !== null && $netName !== '' && !str_contains(strtolower($ipOrg), strtolower($netName))) {
        $ipOrg = $ipOrg . ' (' . $netName . ')';
    }

    return [
        'ipAsn' => $ipAsn,
        'ipOrg' => $ipOrg,
        'ipCountry' => $ipCountry,
        'hostingAbuseEmail' => $hostingAbuseEmail,
        'allEmails' => $allEmails,
    ];
}

function lookup_asn_via_dns_cymru(string $ipv4): ?string
{
    $parts = explode('.', trim($ipv4));
    if (count($parts) !== 4) {
        return null;
    }
    $queryName = $parts[3] . '.' . $parts[2] . '.' . $parts[1] . '.' . $parts[0] . '.origin.asn.cymru.com';
    $records = @dns_get_record($queryName, DNS_TXT);
    if (!is_array($records)) {
        return null;
    }
    foreach ($records as $rec) {
        $txt = trim((string) ($rec['txt'] ?? ''));
        if ($txt === '') continue;
        $firstPipe = trim(explode('|', $txt)[0] ?? '');
        $digits = preg_replace('/[^0-9]/', '', explode(' ', $firstPipe)[0] ?? '');
        if ($digits !== '') {
            return 'AS' . $digits;
        }
    }
    return null;
}

function find_rdap_base_url_from_dns_bootstrap(string $tld, ?array $bootstrapJson): ?string
{
    $cleanTld = ltrim(strtolower(trim($tld)), '.');
    if ($cleanTld === '' || !is_array($bootstrapJson) || !is_array($bootstrapJson['services'] ?? null)) {
        return null;
    }
    foreach ($bootstrapJson['services'] as $entry) {
        if (!is_array($entry) || count($entry) < 2) continue;
        $tlds = is_array($entry[0] ?? null) ? $entry[0] : [];
        $urls = is_array($entry[1] ?? null) ? $entry[1] : [];
        $matched = false;
        foreach ($tlds as $t) {
            if (strtolower(trim((string) $t)) === $cleanTld) {
                $matched = true;
                break;
            }
        }
        if ($matched) {
            foreach ($urls as $u) {
                if (is_string($u) && str_starts_with($u, 'https://')) {
                    return str_ends_with($u, '/') ? $u : ($u . '/');
                }
            }
        }
    }
    return null;
}

function find_rdap_base_url_from_ip_bootstrap(string $ip, ?array $bootstrapJson): ?string
{
    if (!filter_var(trim($ip), FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        return null;
    }
    if (!is_array($bootstrapJson) || !is_array($bootstrapJson['services'] ?? null)) {
        return null;
    }
    $targetPacked = @inet_pton(trim($ip));
    if ($targetPacked === false || strlen($targetPacked) !== 4) {
        return null;
    }
    $targetInt = (int) unpack('N', $targetPacked)[1];

    $bestMaskBits = -1;
    $bestUrl = null;
    foreach ($bootstrapJson['services'] as $entry) {
        if (!is_array($entry) || count($entry) < 2) continue;
        $cidrs = is_array($entry[0] ?? null) ? $entry[0] : [];
        $urls = is_array($entry[1] ?? null) ? $entry[1] : [];
        $httpsUrl = null;
        foreach ($urls as $u) {
            if (is_string($u) && str_starts_with($u, 'https://')) {
                $httpsUrl = $u;
                break;
            }
        }
        if ($httpsUrl === null) continue;

        foreach ($cidrs as $cidr) {
            $parts = explode('/', trim((string) $cidr));
            if (count($parts) !== 2) continue;
            $netPacked = @inet_pton($parts[0]);
            if ($netPacked === false || strlen($netPacked) !== 4) continue;
            if (!ctype_digit($parts[1])) continue;
            $prefixLen = (int) $parts[1];
            if ($prefixLen < 0 || $prefixLen > 32) continue;

            $netInt = (int) unpack('N', $netPacked)[1];
            $mask = $prefixLen === 0 ? 0 : ((0xFFFFFFFF << (32 - $prefixLen)) & 0xFFFFFFFF);
            if (($targetInt & $mask) === ($netInt & $mask) && $prefixLen > $bestMaskBits) {
                $bestMaskBits = $prefixLen;
                $bestUrl = str_ends_with($httpsUrl, '/') ? $httpsUrl : ($httpsUrl . '/');
            }
        }
    }
    return $bestUrl;
}

function get_iana_rdap_bootstrap_cached(string $kind): ?array
{
    $url = $kind === 'dns'
        ? 'https://data.iana.org/rdap/dns.json'
        : 'https://data.iana.org/rdap/ipv4.json';
    $cacheFile = rtrim(sys_get_temp_dir(), '/\\') . '/fullremove_iana_rdap_' . ($kind === 'dns' ? 'dns' : 'ipv4') . '.json';

    if (is_file($cacheFile) && (time() - (int) @filemtime($cacheFile)) < 43200) {
        $raw = @file_get_contents($cacheFile);
        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }
    }

    $fetched = fetch_rdap_json_safe($url, 2);
    if ($fetched !== null && is_array($fetched['data'] ?? null)) {
        @file_put_contents($cacheFile, json_encode($fetched['data']));
        return $fetched['data'];
    }

    if (is_file($cacheFile)) {
        $raw = @file_get_contents($cacheFile);
        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }
    }
    return null;
}

function resolve_authoritative_domain_rdap(string $registrableDomain): ?array
{
    $parts = explode('.', strtolower($registrableDomain));
    $tld = (string) end($parts);
    $dnsBootstrap = get_iana_rdap_bootstrap_cached('dns');
    $fromBootstrap = $dnsBootstrap ? find_rdap_base_url_from_dns_bootstrap($tld, $dnsBootstrap) : null;
    $fallbackMap = [
        'com' => 'https://rdap.verisign.com/com/v1/',
        'net' => 'https://rdap.verisign.com/net/v1/',
        'org' => 'https://rdap.publicinterestregistry.org/rdap/',
        'info' => 'https://rdap.identitydigital.services/rdap/',
        'biz' => 'https://rdap.nic.biz/',
        'io' => 'https://rdap.nic.io/',
        'co' => 'https://rdap.nic.co/',
        'xyz' => 'https://rdap.centralnic.com/xyz/',
    ];
    $candidates = array_values(array_unique(array_filter([
        $fromBootstrap,
        $fallbackMap[$tld] ?? null,
        'https://rdap.org/',
    ])));

    foreach ($candidates as $base) {
        $url = (str_ends_with($base, '/') ? $base : ($base . '/')) . 'domain/' . rawurlencode($registrableDomain);
        $res = fetch_rdap_json_safe($url);
        if ($res !== null) {
            return $res;
        }
    }
    return null;
}

function resolve_authoritative_ip_rdap(string $ipAddress): ?array
{
    $bootstrapBase = null;
    if (filter_var($ipAddress, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        $ipBootstrap = get_iana_rdap_bootstrap_cached('ipv4');
        if ($ipBootstrap) {
            $bootstrapBase = find_rdap_base_url_from_ip_bootstrap($ipAddress, $ipBootstrap);
        }
    }
    $candidates = array_values(array_unique(array_filter([
        $bootstrapBase,
        'https://rdap.arin.net/registry/',
        'https://rdap.db.ripe.net/',
        'https://rdap.apnic.net/',
        'https://rdap.org/',
    ])));

    foreach ($candidates as $base) {
        $url = (str_ends_with($base, '/') ? $base : ($base . '/')) . 'ip/' . rawurlencode($ipAddress);
        $res = fetch_rdap_json_safe($url);
        if ($res !== null) {
            return $res;
        }
    }
    return null;
}

function lookup_domain_intel_safe(string $rawTarget): array
{
    $checkedAt = iso_now();
    $parsed = extract_lookup_hostname($rawTarget);
    if (empty($parsed['ok']) || empty($parsed['hostname']) || empty($parsed['registrableDomain'])) {
        return [
            'ok' => false,
            'domain' => '',
            'registrableDomain' => '',
            'registrarName' => null,
            'registrarIanaId' => null,
            'registrarAbuseEmail' => null,
            'registrarAbusePhone' => null,
            'nameservers' => [],
            'resolvedIps' => [],
            'ipAsn' => null,
            'ipOrg' => null,
            'ipCountry' => null,
            'hostingAbuseEmail' => null,
            'allAbuseEmails' => [],
            'rdapSourceUrl' => null,
            'ipRdapSourceUrl' => null,
            'statusFlags' => [],
            'checkedAt' => $checkedAt,
            'error' => $parsed['error'] ?? 'Invalid target domain.',
        ];
    }

    $domain = (string) $parsed['hostname'];
    $registrableDomain = (string) $parsed['registrableDomain'];

    $resolvedIps = [];
    $ipv4First = null;
    $aRecords = @dns_get_record($domain, DNS_A);
    if (is_array($aRecords)) {
        foreach ($aRecords as $rec) {
            $ip = trim((string) ($rec['ip'] ?? ''));
            if ($ip !== '' && !is_private_or_reserved_ip($ip) && !in_array($ip, $resolvedIps, true)) {
                $resolvedIps[] = $ip;
                if ($ipv4First === null) {
                    $ipv4First = $ip;
                }
            }
        }
    }
    if (empty($resolvedIps)) {
        $fallbackIps = @gethostbynamel($domain);
        if (is_array($fallbackIps)) {
            foreach ($fallbackIps as $ip) {
                if (!is_private_or_reserved_ip($ip) && !in_array($ip, $resolvedIps, true)) {
                    $resolvedIps[] = $ip;
                    if ($ipv4First === null) {
                        $ipv4First = $ip;
                    }
                }
            }
        }
    }
    $aaaaRecords = @dns_get_record($domain, DNS_AAAA);
    if (is_array($aaaaRecords)) {
        foreach ($aaaaRecords as $rec) {
            $ipv6 = trim((string) ($rec['ipv6'] ?? ''));
            if ($ipv6 !== '' && !is_private_or_reserved_ip($ipv6) && !in_array($ipv6, $resolvedIps, true)) {
                $resolvedIps[] = $ipv6;
            }
        }
    }
    $resolvedIps = array_slice($resolvedIps, 0, 8);

    $dnsNs = [];
    foreach (array_unique([$domain, $registrableDomain]) as $nsHost) {
        $nsRecords = @dns_get_record($nsHost, DNS_NS);
        if (is_array($nsRecords)) {
            foreach ($nsRecords as $rec) {
                $targetNs = rtrim(strtolower(trim((string) ($rec['target'] ?? ''))), '.');
                if ($targetNs !== '' && !in_array($targetNs, $dnsNs, true)) {
                    $dnsNs[] = $targetNs;
                }
            }
        }
    }

    $rdapSourceUrl = null;
    $rdapParsed = parse_rdap_domain_response(null);
    $domainRdap = resolve_authoritative_domain_rdap($registrableDomain);
    if ($domainRdap !== null) {
        $rdapSourceUrl = $domainRdap['finalUrl'];
        $rdapParsed = parse_rdap_domain_response($domainRdap['data']);
        if (($rdapParsed['registrarAbuseEmail'] === null || $rdapParsed['registrarName'] === null) && !empty($rdapParsed['relatedRdapUrl'])) {
            $relFetch = fetch_rdap_json_safe((string) $rdapParsed['relatedRdapUrl']);
            if ($relFetch !== null) {
                $relParsed = parse_rdap_domain_response($relFetch['data']);
                $rdapParsed['registrarName'] = $relParsed['registrarName'] ?? $rdapParsed['registrarName'];
                $rdapParsed['registrarIanaId'] = $relParsed['registrarIanaId'] ?? $rdapParsed['registrarIanaId'];
                $rdapParsed['registrarAbuseEmail'] = $relParsed['registrarAbuseEmail'] ?? $rdapParsed['registrarAbuseEmail'];
                $rdapParsed['registrarAbusePhone'] = $relParsed['registrarAbusePhone'] ?? $rdapParsed['registrarAbusePhone'];
                if (!empty($relParsed['nameservers'])) {
                    $rdapParsed['nameservers'] = $relParsed['nameservers'];
                }
                if (!empty($relParsed['statusFlags'])) {
                    $rdapParsed['statusFlags'] = $relParsed['statusFlags'];
                }
            }
        }
    }

    foreach ($rdapParsed['nameservers'] as $ns) {
        if (!in_array($ns, $dnsNs, true)) {
            $dnsNs[] = $ns;
        }
    }
    $nameservers = array_slice($dnsNs, 0, 8);

    $ipAsn = null;
    $ipOrg = null;
    $ipCountry = null;
    $hostingAbuseEmail = null;
    $ipRdapSourceUrl = null;
    $ipEmails = [];

    if (!empty($resolvedIps[0])) {
        $ipRdap = resolve_authoritative_ip_rdap((string) $resolvedIps[0]);
        if ($ipRdap !== null) {
            $ipRdapSourceUrl = $ipRdap['finalUrl'];
            $parsedIp = parse_rdap_ip_response($ipRdap['data']);
            $ipAsn = $parsedIp['ipAsn'];
            $ipOrg = $parsedIp['ipOrg'];
            $ipCountry = $parsedIp['ipCountry'];
            $hostingAbuseEmail = $parsedIp['hostingAbuseEmail'];
            $ipEmails = $parsedIp['allEmails'];
        }
        if ($ipAsn === null && $ipv4First !== null) {
            $ipAsn = lookup_asn_via_dns_cymru($ipv4First);
        }
    }

    $allAbuseEmails = [];
    $emailCandidates = array_merge(
        [$rdapParsed['registrarAbuseEmail'], $hostingAbuseEmail],
        array_values(array_filter($ipEmails, static fn($e) => str_contains($e, 'abuse')))
    );
    foreach ($emailCandidates as $candidate) {
        if (is_string($candidate) && validate_email_addr($candidate) && !in_array($candidate, $allAbuseEmails, true)) {
            $allAbuseEmails[] = $candidate;
        }
    }

    return [
        'ok' => true,
        'domain' => $domain,
        'registrableDomain' => $registrableDomain,
        'registrarName' => $rdapParsed['registrarName'],
        'registrarIanaId' => $rdapParsed['registrarIanaId'],
        'registrarAbuseEmail' => $rdapParsed['registrarAbuseEmail'],
        'registrarAbusePhone' => $rdapParsed['registrarAbusePhone'],
        'nameservers' => $nameservers,
        'resolvedIps' => $resolvedIps,
        'ipAsn' => $ipAsn,
        'ipOrg' => $ipOrg,
        'ipCountry' => $ipCountry,
        'hostingAbuseEmail' => $hostingAbuseEmail,
        'allAbuseEmails' => $allAbuseEmails,
        'rdapSourceUrl' => $rdapSourceUrl,
        'ipRdapSourceUrl' => $ipRdapSourceUrl,
        'statusFlags' => array_slice($rdapParsed['statusFlags'], 0, 6),
        'checkedAt' => $checkedAt,
    ];
}

function get_provider_display_name(string $provider): string
{
    $p = strtolower(trim($provider));
    if ($p === 'qicard') return 'QiCard';
    if ($p === 'fib') return 'FIB';
    return 'ZainCash';
}

function default_clinic_wallets(): array
{
    return [
        'zaincash_wallet' => '0780 558 6584',
        'zaincash_label' => 'Full Remove ZainCash Merchant',
        'qicard_wallet' => '6218 0041 9204 8812',
        'qicard_label' => 'Full Remove QiCard Settlement',
        'fib_wallet' => '4490 1280 0031 7742',
        'fib_label' => 'Full Remove FIB (First Iraqi Bank)',
        'default_currency' => 'USD',
        'instructions' => 'Transfer the exact USD deposit or installment amount to the wallet shown above, then enter the wallet transaction reference to auto-post your receipt.',
        'updated_by' => 'system',
        'updated_at' => '2026-01-01T00:00:00.000Z',
    ];
}

function can_manage_clinic_wallets(string $accountRole): bool
{
    $clean = strtolower(trim($accountRole));
    return in_array($clean, ['owner', 'admin'], true);
}

function can_create_payment_links(string $accountRole): bool
{
    $clean = strtolower(trim($accountRole));
    return in_array($clean, ['owner', 'admin', 'analyst'], true);
}

function strip_safe_text(mixed $raw, int $maxLen): string
{
    $s = preg_replace('/[\x00-\x1F\x7F<>]/u', ' ', (string) ($raw ?? '')) ?? '';
    $s = preg_replace('/\s+/u', ' ', $s) ?? '';
    return mb_substr(trim($s), 0, $maxLen);
}

function validate_wallet_address_input(string $provider, string $raw): array
{
    $cleaned = strip_safe_text($raw, 64);
    if ($cleaned === '') {
        if ($provider === 'zaincash') {
            return ['ok' => false, 'error' => 'ZainCash wallet number or merchant ID is required.'];
        }
        if ($provider === 'fib') {
            return ['ok' => false, 'error' => 'FIB account number, IBAN, or card identifier is required.'];
        }
        return ['ok' => false, 'error' => 'QiCard wallet, card, or account identifier is required.'];
    }
    if (!preg_match('/^[A-Za-z0-9+\s._-]+$/', $cleaned)) {
        return ['ok' => false, 'error' => 'Wallet address contains unsupported characters.'];
    }
    if ($provider === 'zaincash') {
        $digits = preg_replace('/\D/', '', $cleaned) ?? '';
        if (strlen($digits) < 7 || strlen($digits) > 20) {
            return ['ok' => false, 'error' => 'ZainCash wallet must contain 7 to 20 digits.'];
        }
        return ['ok' => true, 'normalized' => $cleaned];
    }
    $alnum = preg_replace('/[^A-Za-z0-9]/', '', $cleaned) ?? '';
    if (strlen($alnum) < 6 || strlen($alnum) > 34) {
        $label = $provider === 'fib' ? 'FIB' : 'QiCard';
        return ['ok' => false, 'error' => "{$label} wallet or account must contain 6 to 34 alphanumeric characters."];
    }
    return ['ok' => true, 'normalized' => $cleaned];
}

function sanitize_wallet_config_input(array $input): array
{
    $rawZain = strip_safe_text($input['zaincash_wallet'] ?? '', 64);
    $rawQi = strip_safe_text($input['qicard_wallet'] ?? '', 64);
    $rawFib = strip_safe_text($input['fib_wallet'] ?? '', 64);
    if ($rawZain === '' && $rawQi === '' && $rawFib === '') {
        return ['ok' => false, 'error' => 'Provide at least one active ZainCash, QiCard, or FIB wallet address.'];
    }
    $zainNormalized = '';
    if ($rawZain !== '') {
        $checkZ = validate_wallet_address_input('zaincash', $rawZain);
        if (empty($checkZ['ok'])) return $checkZ;
        $zainNormalized = $checkZ['normalized'];
    }
    $qiNormalized = '';
    if ($rawQi !== '') {
        $checkQ = validate_wallet_address_input('qicard', $rawQi);
        if (empty($checkQ['ok'])) return $checkQ;
        $qiNormalized = $checkQ['normalized'];
    }
    $fibNormalized = '';
    if ($rawFib !== '') {
        $checkF = validate_wallet_address_input('fib', $rawFib);
        if (empty($checkF['ok'])) return $checkF;
        $fibNormalized = $checkF['normalized'];
    }
    $curr = strtoupper(strip_safe_text($input['default_currency'] ?? 'USD', 12));
    if (!preg_match('/^[A-Z]{3}$/', $curr)) {
        $curr = 'USD';
    }
    return [
        'ok' => true,
        'config' => [
            'zaincash_wallet' => $zainNormalized,
            'zaincash_label' => strip_safe_text($input['zaincash_label'] ?? '', 120) ?: 'ZainCash Wallet',
            'qicard_wallet' => $qiNormalized,
            'qicard_label' => strip_safe_text($input['qicard_label'] ?? '', 120) ?: 'QiCard Wallet',
            'fib_wallet' => $fibNormalized,
            'fib_label' => strip_safe_text($input['fib_label'] ?? '', 120) ?: 'FIB (First Iraqi Bank)',
            'default_currency' => $curr,
            'instructions' => strip_safe_text($input['instructions'] ?? '', 500),
        ],
    ];
}

function normalize_whatsapp_phone(?string $raw): string
{
    $digits = preg_replace('/\D/', '', (string) ($raw ?? '')) ?? '';
    if ($digits === '') return '';
    if (str_starts_with($digits, '00')) {
        $digits = substr($digits, 2);
    }
    if (strlen($digits) === 11 && str_starts_with($digits, '07')) {
        $digits = '964' . substr($digits, 1);
    }
    if (strlen($digits) < 8 || strlen($digits) > 15) {
        return '';
    }
    return $digits;
}

function ensure_payment_links_schema(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;
    try {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `clinic_wallets` (
                `id` VARCHAR(32) NOT NULL,
                `zaincash_wallet` VARCHAR(64) NOT NULL DEFAULT "",
                `zaincash_label` VARCHAR(120) NOT NULL DEFAULT "ZainCash Wallet",
                `qicard_wallet` VARCHAR(64) NOT NULL DEFAULT "",
                `qicard_label` VARCHAR(120) NOT NULL DEFAULT "QiCard Wallet",
                `fib_wallet` VARCHAR(64) NOT NULL DEFAULT "",
                `fib_label` VARCHAR(120) NOT NULL DEFAULT "FIB (First Iraqi Bank)",
                `default_currency` VARCHAR(12) NOT NULL DEFAULT "USD",
                `instructions` TEXT DEFAULT NULL,
                `updated_by` VARCHAR(191) NOT NULL DEFAULT "system",
                `updated_at` VARCHAR(40) NOT NULL,
                PRIMARY KEY (`id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        if (!$pdo->query("SHOW COLUMNS FROM `clinic_wallets` LIKE 'fib_wallet'")->fetch()) {
            $pdo->exec('ALTER TABLE `clinic_wallets` ADD COLUMN `fib_wallet` VARCHAR(64) NOT NULL DEFAULT "" AFTER `qicard_label`');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `clinic_wallets` LIKE 'fib_label'")->fetch()) {
            $pdo->exec('ALTER TABLE `clinic_wallets` ADD COLUMN `fib_label` VARCHAR(120) NOT NULL DEFAULT "FIB (First Iraqi Bank)" AFTER `fib_wallet`');
        }
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `payment_links` (
                `id` VARCHAR(64) NOT NULL,
                `token` VARCHAR(96) NOT NULL,
                `invoice_id` VARCHAR(64) NOT NULL,
                `invoice_number` VARCHAR(64) NOT NULL,
                `customer_email` VARCHAR(191) NOT NULL,
                `customer_name` VARCHAR(160) NOT NULL DEFAULT "",
                `customer_phone` VARCHAR(40) NOT NULL DEFAULT "",
                `provider` VARCHAR(32) NOT NULL,
                `wallet_address` VARCHAR(64) NOT NULL,
                `payment_type` VARCHAR(24) NOT NULL DEFAULT "full",
                `installment_number` INT UNSIGNED DEFAULT NULL,
                `installment_total` INT UNSIGNED DEFAULT NULL,
                `amount_usd` DECIMAL(10, 2) NOT NULL,
                `currency` VARCHAR(12) NOT NULL DEFAULT "USD",
                `status` VARCHAR(24) NOT NULL DEFAULT "pending",
                `note` VARCHAR(255) DEFAULT NULL,
                `whatsapp_phone` VARCHAR(40) DEFAULT NULL,
                `whatsapp_sent_count` INT UNSIGNED NOT NULL DEFAULT 0,
                `last_reminded_at` VARCHAR(40) DEFAULT NULL,
                `created_by` VARCHAR(191) NOT NULL,
                `created_at` VARCHAR(40) NOT NULL,
                `paid_at` VARCHAR(40) DEFAULT NULL,
                `payment_id` VARCHAR(64) DEFAULT NULL,
                `transaction_ref` VARCHAR(160) DEFAULT NULL,
                `expires_at` VARCHAR(40) DEFAULT NULL,
                PRIMARY KEY (`id`),
                UNIQUE KEY `uniq_paylink_token` (`token`),
                KEY `idx_paylink_customer` (`customer_email`),
                KEY `idx_paylink_invoice` (`invoice_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'payment_type'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `payment_type` VARCHAR(24) NOT NULL DEFAULT "full"');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'payment_link_id'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `payment_link_id` VARCHAR(64) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'receipt_vault_id'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `receipt_vault_id` VARCHAR(100) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'receipt_file_name'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `receipt_file_name` VARCHAR(255) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'receipt_mime_type'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `receipt_mime_type` VARCHAR(120) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'receipt_size_bytes'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `receipt_size_bytes` BIGINT DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `payments` LIKE 'receipt_sha256_preview'")->fetch()) {
            $pdo->exec('ALTER TABLE `payments` ADD COLUMN `receipt_sha256_preview` VARCHAR(64) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `cases` LIKE 'authorization_accepted'")->fetch()) {
            $pdo->exec('ALTER TABLE `cases` ADD COLUMN `authorization_accepted` TINYINT(1) NOT NULL DEFAULT 0');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `cases` LIKE 'authorization_accepted_at'")->fetch()) {
            $pdo->exec('ALTER TABLE `cases` ADD COLUMN `authorization_accepted_at` VARCHAR(40) DEFAULT NULL');
        }
        if (!$pdo->query("SHOW COLUMNS FROM `cases` LIKE 'authorization_signer_name'")->fetch()) {
            $pdo->exec('ALTER TABLE `cases` ADD COLUMN `authorization_signer_name` VARCHAR(160) DEFAULT NULL');
        }
        $defaults = default_clinic_wallets();
        $ins = $pdo->prepare(
            'INSERT IGNORE INTO `clinic_wallets`
             (`id`, `zaincash_wallet`, `zaincash_label`, `qicard_wallet`, `qicard_label`, `fib_wallet`, `fib_label`, `default_currency`, `instructions`, `updated_by`, `updated_at`)
             VALUES ("default", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->execute([
            $defaults['zaincash_wallet'],
            $defaults['zaincash_label'],
            $defaults['qicard_wallet'],
            $defaults['qicard_label'],
            $defaults['fib_wallet'],
            $defaults['fib_label'],
            $defaults['default_currency'],
            $defaults['instructions'],
            $defaults['updated_by'],
            iso_now(),
        ]);
        $backfill = $pdo->prepare(
            'UPDATE `clinic_wallets` SET `fib_wallet` = ?, `fib_label` = ? WHERE `id` = "default" AND (`fib_wallet` = "" OR `fib_wallet` IS NULL) AND `updated_by` = "system"'
        );
        $backfill->execute([$defaults['fib_wallet'], $defaults['fib_label']]);

        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `system_controls` (
                `id` VARCHAR(32) NOT NULL,
                `zaincash_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `qicard_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `fib_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `gammal_tech_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `bank_transfer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `card_transfer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `cash_enabled` TINYINT(1) NOT NULL DEFAULT 1,
                `case_submissions_paused` TINYINT(1) NOT NULL DEFAULT 0,
                `case_pause_message` VARCHAR(400) NOT NULL DEFAULT "",
                `updated_by` VARCHAR(191) NOT NULL DEFAULT "system",
                `updated_at` VARCHAR(40) NOT NULL,
                PRIMARY KEY (`id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        $insCtrl = $pdo->prepare(
            'INSERT IGNORE INTO `system_controls`
             (`id`, `zaincash_enabled`, `qicard_enabled`, `fib_enabled`, `gammal_tech_enabled`, `bank_transfer_enabled`, `card_transfer_enabled`, `cash_enabled`, `case_submissions_paused`, `case_pause_message`, `updated_by`, `updated_at`)
             VALUES ("default", 1, 1, 1, 1, 1, 1, 1, 0, "", "system", ?)'
        );
        $insCtrl->execute([iso_now()]);
    } catch (Throwable) {
        // Safe no-op if schema already imported and runtime DB user lacks DDL privilege
    }
}

function default_system_controls(): array
{
    return [
        'payment_methods' => [
            'zaincash' => true,
            'qicard' => true,
            'fib' => true,
            'gammal_tech' => true,
            'bank_transfer' => true,
            'card_transfer' => true,
            'cash' => true,
        ],
        'case_submissions_paused' => false,
        'case_pause_message' => '',
        'updated_by' => 'system',
        'updated_at' => '2026-01-01T00:00:00.000Z',
    ];
}

function can_manage_system_controls(string $accountRole, string $platformRole = ''): bool
{
    $cleanAcc = strtolower(trim($accountRole));
    if ($cleanAcc === '' || $cleanAcc === 'customer') {
        return false;
    }
    if (in_array($cleanAcc, ['owner', 'admin'], true)) {
        return true;
    }
    return strtolower(trim($platformRole)) === 'operations_admin';
}

function coerce_control_bool(mixed $raw, bool $fallback): bool
{
    if (is_bool($raw)) {
        return $raw;
    }
    if (is_int($raw) || is_float($raw)) {
        return ((int) $raw) !== 0;
    }
    if (is_string($raw)) {
        $clean = strtolower(trim($raw));
        if (in_array($clean, ['true', '1', 'yes', 'on'], true)) {
            return true;
        }
        if (in_array($clean, ['false', '0', 'no', 'off'], true)) {
            return false;
        }
    }
    return $fallback;
}

function normalize_system_controls_input(array $input, ?array $existing = null): array
{
    $base = $existing ?? default_system_controls();
    $baseMethods = is_array($base['payment_methods'] ?? null) ? $base['payment_methods'] : default_system_controls()['payment_methods'];
    $srcMethods = is_array($input['payment_methods'] ?? null) ? $input['payment_methods'] : $input;

    $keys = [
        'zaincash' => 'zaincash_enabled',
        'qicard' => 'qicard_enabled',
        'fib' => 'fib_enabled',
        'gammal_tech' => 'gammal_tech_enabled',
        'bank_transfer' => 'bank_transfer_enabled',
        'card_transfer' => 'card_transfer_enabled',
        'cash' => 'cash_enabled',
    ];

    $methods = [];
    foreach ($keys as $key => $col) {
        $rawVal = $srcMethods[$key] ?? $input[$col] ?? null;
        $methods[$key] = $rawVal !== null
            ? coerce_control_bool($rawVal, (bool) ($baseMethods[$key] ?? true))
            : (bool) ($baseMethods[$key] ?? true);
    }

    $paused = array_key_exists('case_submissions_paused', $input)
        ? coerce_control_bool($input['case_submissions_paused'], (bool) ($base['case_submissions_paused'] ?? false))
        : (bool) ($base['case_submissions_paused'] ?? false);

    $pauseMessage = array_key_exists('case_pause_message', $input)
        ? strip_safe_text($input['case_pause_message'], 400)
        : (string) ($base['case_pause_message'] ?? '');

    return [
        'payment_methods' => $methods,
        'case_submissions_paused' => $paused,
        'case_pause_message' => $pauseMessage,
        'updated_by' => (string) ($base['updated_by'] ?? 'system'),
        'updated_at' => (string) ($base['updated_at'] ?? iso_now()),
    ];
}

function fetch_system_controls(PDO $pdo): array
{
    ensure_payment_links_schema($pdo);
    $defaults = default_system_controls();
    try {
        $row = $pdo->query('SELECT * FROM `system_controls` WHERE `id` = "default" LIMIT 1')->fetch();
        if (is_array($row)) {
            return [
                'payment_methods' => [
                    'zaincash' => coerce_control_bool($row['zaincash_enabled'] ?? 1, true),
                    'qicard' => coerce_control_bool($row['qicard_enabled'] ?? 1, true),
                    'fib' => coerce_control_bool($row['fib_enabled'] ?? 1, true),
                    'gammal_tech' => coerce_control_bool($row['gammal_tech_enabled'] ?? 1, true),
                    'bank_transfer' => coerce_control_bool($row['bank_transfer_enabled'] ?? 1, true),
                    'card_transfer' => coerce_control_bool($row['card_transfer_enabled'] ?? 1, true),
                    'cash' => coerce_control_bool($row['cash_enabled'] ?? 1, true),
                ],
                'case_submissions_paused' => coerce_control_bool($row['case_submissions_paused'] ?? 0, false),
                'case_pause_message' => strip_safe_text($row['case_pause_message'] ?? '', 400),
                'updated_by' => (string) ($row['updated_by'] ?? 'system'),
                'updated_at' => (string) ($row['updated_at'] ?? iso_now()),
            ];
        }
    } catch (Throwable) {
        // Fallback below
    }
    return $defaults;
}

function get_public_system_controls(PDO $pdo): array
{
    $full = fetch_system_controls($pdo);
    return [
        'payment_methods' => $full['payment_methods'],
        'case_submissions_paused' => $full['case_submissions_paused'],
        'case_pause_message' => $full['case_pause_message'],
    ];
}

function is_payment_method_enabled(array $controls, string $method): bool
{
    $methods = is_array($controls['payment_methods'] ?? null)
        ? $controls['payment_methods']
        : default_system_controls()['payment_methods'];
    $key = strtolower(trim($method));
    if ($key === 'card_gateway') {
        return !empty($methods['card_transfer']);
    }
    if ($key === 'manual') {
        foreach (['zaincash', 'qicard', 'fib', 'bank_transfer', 'card_transfer', 'cash'] as $k) {
            if (!empty($methods[$k])) {
                return true;
            }
        }
        return false;
    }
    if (array_key_exists($key, $methods)) {
        return !empty($methods[$key]);
    }
    return true;
}

function fetch_clinic_wallets(PDO $pdo): array
{
    ensure_payment_links_schema($pdo);
    $defaults = default_clinic_wallets();
    try {
        $row = $pdo->query('SELECT * FROM clinic_wallets WHERE id = "default" LIMIT 1')->fetch();
        if ($row) {
            return [
                'zaincash_wallet' => (string) ($row['zaincash_wallet'] ?? ''),
                'zaincash_label' => (string) ($row['zaincash_label'] ?? 'ZainCash Wallet'),
                'qicard_wallet' => (string) ($row['qicard_wallet'] ?? ''),
                'qicard_label' => (string) ($row['qicard_label'] ?? 'QiCard Wallet'),
                'fib_wallet' => array_key_exists('fib_wallet', $row) ? (string) ($row['fib_wallet'] ?? '') : $defaults['fib_wallet'],
                'fib_label' => !empty($row['fib_label']) ? (string) $row['fib_label'] : $defaults['fib_label'],
                'default_currency' => (string) ($row['default_currency'] ?? 'USD'),
                'instructions' => (string) ($row['instructions'] ?? ''),
                'updated_by' => (string) ($row['updated_by'] ?? 'system'),
                'updated_at' => (string) ($row['updated_at'] ?? iso_now()),
            ];
        }
    } catch (Throwable) {
        // Fallback below
    }
    return $defaults;
}

function compute_invoice_balance_summary(PDO $pdo, array $invoiceRow): array
{
    $totalUsd = max(0.0, round((float) ($invoiceRow['amount_usd'] ?? 0), 2));
    $stmt = $pdo->prepare('SELECT amount_usd, status FROM payments WHERE invoice_id = ?');
    $stmt->execute([$invoiceRow['id']]);
    $approved = 0.0;
    $pending = 0.0;
    foreach ($stmt->fetchAll() as $p) {
        $amt = max(0.0, (float) ($p['amount_usd'] ?? 0));
        if (($p['status'] ?? '') === 'approved') {
            $approved += $amt;
        } elseif (($p['status'] ?? '') === 'pending_review') {
            $pending += $amt;
        }
    }
    $approved = round($approved, 2);
    $pending = round($pending, 2);
    if (($invoiceRow['status'] ?? '') === 'paid' && $approved < $totalUsd) {
        $approved = $totalUsd;
    }
    $remaining = max(0.0, round($totalUsd - $approved, 2));
    return [
        'totalUsd' => $totalUsd,
        'approvedPaidUsd' => $approved,
        'pendingUsd' => $pending,
        'remainingUsd' => $remaining,
    ];
}

function compute_guided_payment_allocation(float $remainingUsd, string $rawPlan, ?array $activePayLink = null): array
{
    $remaining = max(0.0, round($remainingUsd, 2));
    $plan = strtolower(trim($rawPlan ?: 'full'));

    if ($plan === 'pay_link' && is_array($activePayLink) && (float) ($activePayLink['amount_usd'] ?? 0) > 0 && $remaining > 0) {
        $linkAmt = min($remaining, max(1.0, round((float) $activePayLink['amount_usd'], 2)));
        $remAfter = max(0.0, round($remaining - $linkAmt, 2));
        $pt = $remAfter <= 0.01 ? 'full' : ((string) ($activePayLink['payment_type'] ?? 'deposit') ?: 'deposit');
        if (!in_array($pt, ['full', 'deposit', 'installment'], true)) {
            $pt = 'deposit';
        }
        return [
            'plan' => 'pay_link',
            'payment_type' => $pt,
            'amount_usd' => $linkAmt,
            'remaining_after_usd' => $remAfter,
            'payment_link_id' => (string) $activePayLink['id'],
        ];
    }

    if (($plan === 'deposit_50' || $plan === 'deposit_30') && $remaining > 1.0) {
        $pct = $plan === 'deposit_30' ? 30 : 50;
        $rawAmt = round(($remaining * $pct) / 100.0, 2);
        $amount = min($remaining, max(1.0, $rawAmt));
        $remAfter = max(0.0, round($remaining - $amount, 2));
        return [
            'plan' => $plan,
            'payment_type' => $remAfter <= 0.01 ? 'full' : 'deposit',
            'amount_usd' => $amount,
            'remaining_after_usd' => $remAfter,
            'payment_link_id' => null,
        ];
    }

    if ($plan === 'installment_3' && $remaining > 1.0) {
        $rawAmt = round($remaining / 3.0, 2);
        $amount = min($remaining, max(1.0, $rawAmt));
        $remAfter = max(0.0, round($remaining - $amount, 2));
        return [
            'plan' => 'installment_3',
            'payment_type' => $remAfter <= 0.01 ? 'full' : 'installment',
            'amount_usd' => $amount,
            'remaining_after_usd' => $remAfter,
            'payment_link_id' => null,
        ];
    }

    return [
        'plan' => 'full',
        'payment_type' => 'full',
        'amount_usd' => $remaining,
        'remaining_after_usd' => 0.0,
        'payment_link_id' => null,
    ];
}

function format_payment_link_row(array $r): array
{
    $out = [
        'id' => $r['id'],
        'token' => $r['token'],
        'invoice_id' => $r['invoice_id'],
        'invoice_number' => $r['invoice_number'],
        'customer_email' => $r['customer_email'],
        'customer_name' => $r['customer_name'] ?? '',
        'customer_phone' => $r['customer_phone'] ?? '',
        'provider' => $r['provider'],
        'wallet_address' => $r['wallet_address'],
        'payment_type' => $r['payment_type'],
        'amount_usd' => (float) $r['amount_usd'],
        'currency' => $r['currency'] ?? 'USD',
        'status' => $r['status'],
        'whatsapp_sent_count' => (int) ($r['whatsapp_sent_count'] ?? 0),
        'created_by' => $r['created_by'],
        'created_at' => $r['created_at'],
    ];
    if ($r['installment_number'] !== null) $out['installment_number'] = (int) $r['installment_number'];
    if ($r['installment_total'] !== null) $out['installment_total'] = (int) $r['installment_total'];
    if (!empty($r['note'])) $out['note'] = $r['note'];
    if (!empty($r['whatsapp_phone'])) $out['whatsapp_phone'] = $r['whatsapp_phone'];
    if (!empty($r['last_reminded_at'])) $out['last_reminded_at'] = $r['last_reminded_at'];
    if (!empty($r['paid_at'])) $out['paid_at'] = $r['paid_at'];
    if (!empty($r['payment_id'])) $out['payment_id'] = $r['payment_id'];
    if (!empty($r['transaction_ref'])) $out['transaction_ref'] = $r['transaction_ref'];
    if (!empty($r['expires_at'])) $out['expires_at'] = $r['expires_at'];
    return $out;
}

function resolve_service_package_for_case(?string $serviceCode, ?string $complaintType): array
{
    $catalog = service_packages_catalog();
    $cleanCode = trim((string) ($serviceCode ?? ''));
    if ($cleanCode !== '' && isset($catalog[$cleanCode])) {
        return $catalog[$cleanCode];
    }
    $map = [
        'impersonation' => 'impostor_account',
        'deepfake' => 'deepfake_video',
        'copyright' => 'copyright_protection',
        'extortion' => 'video_extortion',
        'privacy' => 'page_takedown',
        'harassment' => 'news_reputation',
        'other' => 'image_removal',
    ];
    $mappedCode = $map[trim((string) ($complaintType ?? ''))] ?? 'image_removal';
    return $catalog[$mappedCode] ?? reset($catalog);
}

function is_staff_processing_action(string $action): bool
{
    return in_array($action, [
        'start_review',
        'approve',
        'mark_submitted',
        'mark_action_taken',
        'resolve',
        'finish_process',
        'close',
    ], true);
}

function is_staff_processing_target_status(string $status): bool
{
    return in_array($status, [
        'reviewing',
        'approved',
        'submitted_to_platform',
        'action_taken',
        'resolved',
        'closed',
    ], true);
}

function evaluate_case_workflow_pipeline(PDO $pdo, array $caseRow): array
{
    $caseId = (string) ($caseRow['id'] ?? '');
    $caseNum = (string) ($caseRow['case_number'] ?? '');
    $caseStatus = (string) ($caseRow['status'] ?? 'submitted');

    $invStmt = $pdo->prepare('SELECT * FROM invoices WHERE case_id = ? ORDER BY created_at DESC');
    $invStmt->execute([$caseId]);
    $caseInvoices = $invStmt->fetchAll();
    $primaryInvoice = !empty($caseInvoices) ? $caseInvoices[0] : null;

    $totalBilled = 0.0;
    $approvedPaid = 0.0;
    $pendingReview = 0.0;
    $anyPaid = false;
    $anyPending = false;

    if (!empty($caseInvoices)) {
        $invIds = array_map(static fn($i) => (string) $i['id'], $caseInvoices);
        foreach ($caseInvoices as $inv) {
            $totalBilled += max(0.0, (float) ($inv['amount_usd'] ?? 0));
            if (($inv['status'] ?? '') === 'paid') $anyPaid = true;
            if (($inv['status'] ?? '') === 'pending_review') $anyPending = true;
        }
        $placeholders = implode(',', array_fill(0, count($invIds), '?'));
        $payStmt = $pdo->prepare("SELECT invoice_id, amount_usd, status FROM payments WHERE invoice_id IN ({$placeholders})");
        $payStmt->execute($invIds);
        foreach ($payStmt->fetchAll() as $p) {
            if (($p['status'] ?? '') === 'approved') {
                $approvedPaid += max(0.0, (float) ($p['amount_usd'] ?? 0));
            } elseif (($p['status'] ?? '') === 'pending_review') {
                $pendingReview += max(0.0, (float) ($p['amount_usd'] ?? 0));
            }
        }
    }

    $remainingUsd = max(0.0, round($totalBilled - $approvedPaid, 2));
    $isFinished = in_array($caseStatus, ['resolved', 'closed'], true);
    $isRejected = $caseStatus === 'rejected';
    $isProcessingStarted = in_array($caseStatus, [
        'reviewing',
        'approved',
        'submitted_to_platform',
        'action_taken',
        'resolved',
        'closed',
    ], true);

    $paymentCleared = !empty($caseInvoices)
        ? ($anyPaid || $approvedPaid > 0.0)
        : in_array($caseStatus, ['resolved', 'closed', 'action_taken', 'submitted_to_platform'], true);
    $paymentPendingReview = !$paymentCleared && ($anyPending || $pendingReview > 0.0);

    $stage3State = 'locked';
    if ($isFinished) {
        $stage3State = 'completed';
    } elseif ($isRejected) {
        $stage3State = 'rejected';
    } elseif (!$paymentCleared) {
        $stage3State = 'locked';
    } elseif ($isProcessingStarted || in_array($caseStatus, ['needs_information', 'disputed'], true)) {
        $stage3State = 'current';
    } else {
        $stage3State = 'ready';
    }

    return [
        'caseId' => $caseId,
        'caseNumber' => $caseNum,
        'invoiceId' => $primaryInvoice['id'] ?? null,
        'invoiceNumber' => $primaryInvoice['invoice_number'] ?? null,
        'serviceCode' => $primaryInvoice['service_code'] ?? ($caseRow['service_code'] ?? null),
        'serviceName' => $primaryInvoice['service_name'] ?? null,
        'totalBilledUsd' => round($totalBilled, 2),
        'approvedPaidUsd' => round($approvedPaid, 2),
        'pendingReviewUsd' => round($pendingReview, 2),
        'remainingUsd' => $remainingUsd,
        'invoiceStatus' => $primaryInvoice['status'] ?? 'none',
        'paymentCleared' => $paymentCleared,
        'paymentPendingReview' => $paymentPendingReview,
        'isProcessingStarted' => $isProcessingStarted,
        'isFinished' => $isFinished,
        'isRejected' => $isRejected,
        'activeStep' => $isFinished ? 4 : ($paymentCleared ? 3 : 2),
        'stages' => [
            ['id' => 'submitted', 'stepNumber' => 1, 'state' => 'completed'],
            ['id' => 'payment', 'stepNumber' => 2, 'state' => $paymentCleared ? 'completed' : ($paymentPendingReview ? 'pending_review' : 'current')],
            ['id' => 'processing', 'stepNumber' => 3, 'state' => $stage3State],
            ['id' => 'finished', 'stepNumber' => 4, 'state' => $isFinished ? 'completed' : ($isRejected ? 'rejected' : 'upcoming')],
        ],
    ];
}

function check_staff_processing_payment_gate(
    PDO $pdo,
    array $caseRow,
    string $actionOrTargetStatus,
    string $mode = 'action'
): array {
    $needsGate = $mode === 'action'
        ? is_staff_processing_action($actionOrTargetStatus)
        : is_staff_processing_target_status($actionOrTargetStatus);

    $summary = evaluate_case_workflow_pipeline($pdo, $caseRow);
    if (!$needsGate || $summary['paymentCleared']) {
        return [
            'allowed' => true,
            'invoiceNumber' => $summary['invoiceNumber'],
            'remainingUsd' => $summary['remainingUsd'],
        ];
    }

    $invLabel = $summary['invoiceNumber'] ?: (string) ($caseRow['case_number'] ?? '');
    return [
        'allowed' => false,
        'code' => 'PAYMENT_REQUIRED',
        'invoiceNumber' => $summary['invoiceNumber'],
        'remainingUsd' => $summary['remainingUsd'],
        'error' => $summary['paymentPendingReview']
            ? "Client payment for {$invLabel} is awaiting Core Admin approval before staff can process this case."
            : "Client invoice {$invLabel} must be paid before staff can process this case.",
    ];
}

function record_case_payment_unlock_activity(PDO $pdo, string $caseId, string $message, string $now): void
{
    if ($caseId === '') {
        return;
    }
    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "payment_confirmed", ?, "customer", ?)'
    );
    $insAct->execute([uuid_short('act-'), $caseId, $message, $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $caseId]);
}

function normalize_public_app_base_url(?string $candidate = null): string
{
    $raw = trim((string) ($candidate ?? ''));
    if ($raw === '' || preg_match('/[\r\n\0\s]/', $raw)) {
        return 'https://fremove.com';
    }
    $parts = @parse_url($raw);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return 'https://fremove.com';
    }
    $scheme = strtolower((string) $parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') {
        return 'https://fremove.com';
    }
    $host = strtolower((string) $parts['host']);
    if ($host === '' || !preg_match('/^[a-z0-9.-]+$/i', $host)) {
        return 'https://fremove.com';
    }
    $port = isset($parts['port']) ? ':' . (int) $parts['port'] : '';
    return "{$scheme}://{$host}{$port}";
}

function detect_public_app_base_url(): string
{
    $configured = sanitize_config_str(cfg('APP_URL', ''));
    if ($configured !== '') {
        return normalize_public_app_base_url($configured);
    }
    $origin = trim((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        return normalize_public_app_base_url($origin);
    }
    $hostHeader = str_replace(["\r", "\n", "\0"], '', trim((string) ($_SERVER['HTTP_HOST'] ?? '')));
    if ($hostHeader !== '' && preg_match('/^[a-z0-9.-]+(?::\d{1,5})?$/i', $hostHeader)) {
        $fwdProto = strtolower(trim((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')));
        $isHttps = $fwdProto === 'https'
            || (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off');
        $scheme = $isHttps ? 'https' : 'http';
        return normalize_public_app_base_url("{$scheme}://{$hostHeader}");
    }
    return 'https://fremove.com';
}

function resolve_core_admin_alert_recipients(): array
{
    $candidates = [
        'fullremove2026@gmail.com',
        'contact@fremove.com',
    ];
    $configuredRaw = trim((string) cfg('ALERT_STAFF_EMAILS', ''));
    if ($configuredRaw !== '') {
        foreach (explode(',', $configuredRaw) as $em) {
            $clean = strtolower(str_replace(["\r", "\n", "\0"], '', trim($em)));
            if ($clean !== '') {
                $candidates[] = $clean;
            }
        }
    }
    $unique = [];
    foreach ($candidates as $email) {
        $clean = strtolower(str_replace(["\r", "\n", "\0"], '', trim((string) $email)));
        if ($clean !== '' && validate_email_addr($clean) && !in_array($clean, $unique, true)) {
            $unique[] = $clean;
        }
    }
    return $unique;
}

function dispatch_transactional_email(array $recipients, string $subject, string $htmlBody): void
{
    if (!is_smtp_configured()) {
        return;
    }
    $cleanSubject = str_replace(["\r", "\n", "\0"], ' ', trim($subject));
    $seen = [];
    foreach ($recipients as $recipient) {
        $cleanRecipient = strtolower(str_replace(["\r", "\n", "\0"], '', trim((string) $recipient)));
        if ($cleanRecipient === '' || isset($seen[$cleanRecipient]) || !validate_email_addr($cleanRecipient)) {
            continue;
        }
        $seen[$cleanRecipient] = true;
        try {
            send_smtp_email_if_configured($cleanRecipient, $cleanSubject, $htmlBody);
        } catch (Throwable $mailErr) {
            error_log('[Full Remove Transactional Mail] Failed sending to ' . $cleanRecipient . ': ' . $mailErr->getMessage());
        }
    }
}

function render_full_remove_branded_email_html(array $opts): string
{
    $esc = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
    $safeUrl = static function (string $url) use ($esc): string {
        $trimmed = str_replace(["\r", "\n", "\0"], '', trim($url));
        return preg_match('/^https?:\/\//i', $trimmed) ? $esc($trimmed) : 'https://fremove.com';
    };

    $accentHex = (string) ($opts['accentHex'] ?? '#0B4EA2');
    $rowsHtml = '';
    foreach (($opts['rows'] ?? []) as $row) {
        $val = trim((string) ($row['value'] ?? ''));
        if ($val === '') {
            continue;
        }
        $rowsHtml .= '<tr>'
            . '<td style="padding:7px 10px 7px 0;font-size:12px;font-weight:700;color:#64748B;vertical-align:top;white-space:nowrap;">' . $esc((string) ($row['label'] ?? '')) . '</td>'
            . '<td style="padding:7px 0;font-size:13px;color:#0F172A;word-break:break-word;">' . $esc($val) . '</td>'
            . '</tr>';
    }

    $highlightHtml = '';
    if (!empty($opts['highlightBox']) && is_array($opts['highlightBox'])) {
        $box = $opts['highlightBox'];
        $highlightHtml = '<div style="margin:16px 0;padding:14px 16px;background:' . $esc((string) ($box['bgHex'] ?? '#EFF6FF'))
            . ';border:1px solid ' . $esc((string) ($box['borderHex'] ?? '#BFDBFE')) . ';border-radius:10px;">'
            . '<div style="font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:' . $esc((string) ($box['titleColorHex'] ?? '#1D4ED8')) . ';margin-bottom:5px;">'
            . $esc((string) ($box['title'] ?? '')) . '</div>'
            . '<div style="font-size:13px;line-height:1.55;color:#1E293B;white-space:pre-line;">'
            . $esc((string) ($box['body'] ?? '')) . '</div></div>';
    }

    $secondaryHtml = '';
    if (!empty($opts['secondaryCta']) && is_array($opts['secondaryCta'])) {
        $secondaryHtml = '<a href="' . $safeUrl((string) ($opts['secondaryCta']['url'] ?? '')) . '" style="display:inline-block;margin-left:10px;padding:11px 18px;border-radius:10px;border:1px solid #CBD5E1;background:#FFFFFF;color:#081121;font-size:13px;font-weight:700;text-decoration:none;">'
            . $esc((string) ($opts['secondaryCta']['label'] ?? '')) . '</a>';
    }

    return '<div style="font-family:\'Segoe UI\',Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F9FC;padding:20px;">'
        . '<div style="background:#FFFFFF;border:1px solid #DCE7F2;border-radius:16px;overflow:hidden;">'
        . '<div style="background:#081121;padding:18px 24px;color:#FFFFFF;">'
        . '<div style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:#38BDF8;text-transform:uppercase;">FULL REMOVE · PRIVACY &amp; CONTENT REMOVAL</div>'
        . '</div>'
        . '<div style="padding:24px;">'
        . '<span style="display:inline-block;padding:4px 10px;border-radius:6px;background:#F1F5F9;border:1px solid #E2E8F0;font-size:11px;font-weight:700;letter-spacing:0.04em;color:' . $esc($accentHex) . ';text-transform:uppercase;">' . $esc((string) ($opts['badgeText'] ?? '')) . '</span>'
        . '<h2 style="margin:12px 0 8px;font-size:21px;line-height:1.3;color:#081121;">' . $esc((string) ($opts['headline'] ?? '')) . '</h2>'
        . '<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">' . $esc((string) ($opts['introText'] ?? '')) . '</p>'
        . '<div style="padding:14px 16px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:16px;">'
        . '<table style="width:100%;border-collapse:collapse;">' . $rowsHtml . '</table>'
        . '</div>'
        . $highlightHtml
        . '<div style="margin-top:20px;">'
        . '<a href="' . $safeUrl((string) ($opts['ctaUrl'] ?? '')) . '" style="display:inline-block;padding:12px 20px;border-radius:10px;background:' . $esc($accentHex) . ';color:#FFFFFF;font-size:13px;font-weight:700;text-decoration:none;">' . $esc((string) ($opts['ctaLabel'] ?? '')) . '</a>'
        . $secondaryHtml
        . '</div>'
        . '<p style="margin:22px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.5;color:#64748B;">' . $esc((string) ($opts['footerNote'] ?? '')) . '</p>'
        . '</div></div></div>';
}

function notify_core_admin_new_case(array $input): void
{
    $baseUrl = detect_public_app_base_url();
    $opsUrl = $baseUrl . '/platform-ops';
    $caseNumber = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['case_number'] ?? 'CASE')));
    $platform = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['platform'] ?? 'Platform')));
    $title = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['title'] ?? 'New removal request')));
    $customerName = trim((string) ($input['customer_name'] ?? ''));
    $customerEmail = trim((string) ($input['customer_email'] ?? ''));
    $customerLabel = ($customerName !== '' && $customerName !== $customerEmail)
        ? "{$customerName} ({$customerEmail})"
        : $customerEmail;
    $amountLabel = '$' . number_format((float) ($input['amount_usd'] ?? 0), 2) . ' USD';
    $invNum = (string) ($input['invoice_number'] ?? '');
    $serviceName = (string) ($input['service_name'] ?? '');
    $authLabel = !empty($input['signer_name']) ? 'Signed by ' . (string) $input['signer_name'] : 'Recorded on file';
    $proofLabel = !empty($input['has_initial_proof'])
        ? 'Attached & AES-256-GCM encrypted in Vault'
        : 'None attached at intake';

    $subject = "[Full Remove Admin Alert] New case {$caseNumber} submitted ({$platform})";
    $html = render_full_remove_branded_email_html([
        'accentHex' => '#0B4EA2',
        'badgeText' => 'Admin Alert · New Case Submitted',
        'headline' => "New intake case {$caseNumber} ready for ops tracking",
        'introText' => "A client submitted a new takedown case ({$caseNumber}) and received invoice {$invNum} for {$amountLabel}.",
        'rows' => [
            ['label' => 'Case Number', 'value' => "{$caseNumber} — {$title}"],
            ['label' => 'Client', 'value' => $customerLabel],
            ['label' => 'Platform / Category', 'value' => "{$platform} · " . (string) ($input['complaint_type'] ?? 'privacy')],
            ['label' => 'Target URL', 'value' => (string) ($input['source_url'] ?? '')],
            ['label' => 'Package & Invoice', 'value' => "{$serviceName} ({$invNum} · {$amountLabel})"],
            ['label' => 'Authority to Act', 'value' => $authLabel],
            ['label' => 'Initial Proof', 'value' => $proofLabel],
            ['label' => 'Submitted (UTC)', 'value' => (string) ($input['submitted_at'] ?? iso_now())],
        ],
        'ctaLabel' => 'Open Central Admin (/platform-ops)',
        'ctaUrl' => $opsUrl,
        'footerNote' => "Direct admin link: {$opsUrl} — Case processing remains locked until payment proof is approved.",
    ]);

    dispatch_transactional_email(resolve_core_admin_alert_recipients(), $subject, $html);
}

function notify_core_admin_pending_payment(array $input): void
{
    $baseUrl = detect_public_app_base_url();
    $opsUrl = $baseUrl . '/platform-ops';
    $invNum = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['invoice_number'] ?? 'INV')));
    $caseNum = trim((string) ($input['case_number'] ?? ''));
    $amountLabel = '$' . number_format((float) ($input['amount_usd'] ?? 0), 2) . ' USD';
    $methodLabel = strtoupper(str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['method'] ?? 'manual'))));
    $typeLabel = strtoupper(str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['payment_type'] ?? 'full'))));
    $customerName = trim((string) ($input['customer_name'] ?? ''));
    $customerEmail = trim((string) ($input['customer_email'] ?? ''));
    $customerLabel = ($customerName !== '' && $customerName !== $customerEmail)
        ? "{$customerName} ({$customerEmail})"
        : $customerEmail;
    $receiptLabel = !empty($input['has_encrypted_receipt'])
        ? 'Encrypted receipt attached (' . ((string) ($input['receipt_file_name'] ?? 'receipt')) . ') — preview in Central Admin'
        : 'Reference-only submission (no receipt file uploaded)';

    $subject = "[Full Remove Billing Alert] Payment proof pending review · {$invNum} ({$amountLabel})";
    $adminNote = trim((string) ($input['admin_note'] ?? ''));
    $html = render_full_remove_branded_email_html([
        'accentHex' => '#B45309',
        'badgeText' => 'Billing Alert · Pending Review',
        'headline' => "Payment proof awaiting approval ({$amountLabel})",
        'introText' => "A client payment submission for {$invNum} has entered pending review and requires verification before the client workspace unlocks.",
        'rows' => [
            ['label' => 'Payment ID', 'value' => (string) ($input['payment_id'] ?? '')],
            ['label' => 'Invoice / Case', 'value' => $caseNum !== '' ? "{$invNum} · {$caseNum}" : $invNum],
            ['label' => 'Client', 'value' => $customerLabel],
            ['label' => 'Method & Plan', 'value' => "{$methodLabel} · {$typeLabel}"],
            ['label' => 'Amount Due', 'value' => $amountLabel],
            ['label' => 'Reference', 'value' => (string) ($input['reference'] ?? '')],
            ['label' => 'Receipt File', 'value' => $receiptLabel],
            ['label' => 'Submitted (UTC)', 'value' => (string) ($input['submitted_at'] ?? iso_now())],
        ],
        'highlightBox' => $adminNote !== '' ? [
            'bgHex' => '#FFFBEB',
            'borderHex' => '#FDE68A',
            'titleColorHex' => '#92400E',
            'title' => 'Submission Notes',
            'body' => $adminNote,
        ] : null,
        'ctaLabel' => 'Review Receipt in Central Admin',
        'ctaUrl' => $opsUrl,
        'footerNote' => "Direct link to review & approve or reject: {$opsUrl}",
    ]);

    dispatch_transactional_email(resolve_core_admin_alert_recipients(), $subject, $html);
}

function notify_client_payment_decision(string $recipientEmail, array $input): void
{
    $baseUrl = detect_public_app_base_url();
    $workspaceUrl = $baseUrl . '/workspace';
    $stage3Url = $baseUrl . '/workspace?stage=payment';
    $decision = ($input['decision'] ?? '') === 'approved' ? 'approved' : 'rejected';
    $invNum = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['invoice_number'] ?? 'INV')));
    $caseNum = trim((string) ($input['case_number'] ?? ''));
    $reference = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['reference'] ?? 'N/A')));
    $methodLabel = strtoupper(str_replace(["\r", "\n", "\0"], ' ', trim((string) ($input['method'] ?? 'manual'))));
    $payType = trim((string) ($input['payment_type'] ?? ''));
    $amountLabel = '$' . number_format((float) ($input['amount_usd'] ?? 0), 2) . ' USD';
    $adminNote = trim((string) ($input['admin_note'] ?? ''));

    if ($decision === 'approved') {
        $remaining = max(0.0, (float) ($input['remaining_balance_usd'] ?? 0));
        $balanceLabel = $remaining > 0.01
            ? '$' . number_format($remaining, 2) . ' USD remaining on your payment plan'
            : '$0.00 USD — Paid in full';
        $subject = "[Full Remove] Payment Approved · Your workspace is unlocked ({$invNum})";
        $html = render_full_remove_branded_email_html([
            'accentHex' => '#047857',
            'badgeText' => 'Payment Approved · Workspace Unlocked',
            'headline' => 'Your workspace is unlocked—track your case live',
            'introText' => "We have verified your {$methodLabel} payment ({$reference}) for invoice {$invNum}. Your removal specialists can now begin case execution, and you have full access to your live tracking workspace.",
            'rows' => [
                ['label' => 'Invoice / Case', 'value' => $caseNum !== '' ? "{$invNum} · {$caseNum}" : $invNum],
                ['label' => 'Approved Amount', 'value' => $amountLabel],
                ['label' => 'Payment Method', 'value' => $payType !== '' ? "{$methodLabel} ({$payType})" : $methodLabel],
                ['label' => 'Reference', 'value' => $reference],
                ['label' => 'Balance Status', 'value' => $balanceLabel],
            ],
            'highlightBox' => $adminNote !== '' ? [
                'bgHex' => '#ECFDF5',
                'borderHex' => '#A7F3D0',
                'titleColorHex' => '#065F46',
                'title' => 'Billing Desk Note',
                'body' => $adminNote,
            ] : null,
            'ctaLabel' => 'Open Live Workspace',
            'ctaUrl' => $workspaceUrl,
            'footerNote' => "Sign in anytime at {$workspaceUrl} to upload additional evidence, message your removal analyst, and monitor live status updates.",
        ]);
        dispatch_transactional_email([$recipientEmail], $subject, $html);
        return;
    }

    $reason = $adminNote !== ''
        ? $adminNote
        : 'The payment reference or transfer receipt could not be matched against our settlement ledger. Please double-check your reference and upload a clear receipt screenshot or PDF.';
    $subject = "[Full Remove] Payment Proof Rejected · Action required for {$invNum}";
    $html = render_full_remove_branded_email_html([
        'accentHex' => '#B91C1C',
        'badgeText' => 'Payment Rejected · Action Required',
        'headline' => 'Payment verification requires resubmission',
        'introText' => "Your recent {$methodLabel} payment submission ({$reference}) for invoice {$invNum} could not be approved. Please review the reason below and submit updated payment details in Stage 3.",
        'rows' => [
            ['label' => 'Invoice / Case', 'value' => $caseNum !== '' ? "{$invNum} · {$caseNum}" : $invNum],
            ['label' => 'Submitted Amount', 'value' => $amountLabel],
            ['label' => 'Method', 'value' => $methodLabel],
            ['label' => 'Reference', 'value' => $reference],
        ],
        'highlightBox' => [
            'bgHex' => '#FEF2F2',
            'borderHex' => '#FECACA',
            'titleColorHex' => '#991B1B',
            'title' => 'Reason from Billing Review',
            'body' => $reason,
        ],
        'ctaLabel' => 'Return to Stage 3 & Resubmit Payment',
        'ctaUrl' => $stage3Url,
        'footerNote' => "Open {$stage3Url} to upload a clearer receipt or choose another payment method.",
    ]);
    dispatch_transactional_email([$recipientEmail], $subject, $html);
}

function notify_client_staff_reply(array $caseRow, string $senderEmail, string $message): void
{
    $recipient = (string) ($caseRow['customer_email'] ?? '');
    if ($recipient === '') {
        return;
    }
    $baseUrl = detect_public_app_base_url();
    $workspaceUrl = $baseUrl . '/workspace';
    $caseNumber = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['case_number'] ?? 'CASE')));
    $title = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['title'] ?? 'Active case')));
    $platform = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['platform'] ?? 'Platform')));
    $subject = "[Full Remove] New team message on case {$caseNumber}";

    $html = render_full_remove_branded_email_html([
        'accentHex' => '#0E7490',
        'badgeText' => 'Team Update · Case Message',
        'headline' => "Your removal team replied on {$caseNumber}",
        'introText' => 'A specialist on your case sent a new message in your private Full Remove workspace.',
        'rows' => [
            ['label' => 'Case', 'value' => "{$caseNumber} — {$title}"],
            ['label' => 'Platform', 'value' => $platform],
            ['label' => 'From', 'value' => $senderEmail],
            ['label' => 'Sent (UTC)', 'value' => iso_now()],
        ],
        'highlightBox' => [
            'bgHex' => '#EFF6FF',
            'borderHex' => '#BFDBFE',
            'titleColorHex' => '#1D4ED8',
            'title' => 'Message from Specialist',
            'body' => $message,
        ],
        'ctaLabel' => 'Reply in Case Workspace',
        'ctaUrl' => $workspaceUrl,
        'footerNote' => "Respond securely inside your encrypted case thread at {$workspaceUrl}.",
    ]);

    dispatch_transactional_email([$recipient], $subject, $html);
}

function notify_client_case_resolution_or_certificate(
    array $caseRow,
    string $eventKind = 'case_resolved',
    string $diagnosticNote = ''
): void {
    $recipient = (string) ($caseRow['customer_email'] ?? '');
    if ($recipient === '') {
        return;
    }
    $baseUrl = detect_public_app_base_url();
    $workspaceUrl = $baseUrl . '/workspace';
    $caseNumber = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['case_number'] ?? 'CASE')));
    $title = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['title'] ?? 'Takedown case')));
    $platform = str_replace(["\r", "\n", "\0"], ' ', trim((string) ($caseRow['platform'] ?? 'Platform')));
    $sealCode = compute_verification_seal_code($caseNumber);
    $verifyUrl = $baseUrl . '/verify?code=' . urlencode($sealCode);
    $statusLabel = str_replace('_', ' ', (string) ($caseRow['status'] ?? 'resolved'));

    $badgeText = 'Removal Confirmed';
    $subject = "[Full Remove] Content Removed on {$caseNumber} · {$platform}";
    $headline = "Content confirmed removed for {$caseNumber}";
    $introText = "Our takedown verification recorded confirmed removal of the reported content on {$platform}. Your verification seal is active for public and legal verification.";

    if ($eventKind === 'case_resolved') {
        $badgeText = 'Case Resolved · Certificate Ready';
        $subject = "[Full Remove] Case {$caseNumber} Resolved · Final Removal Certificate Ready";
        $headline = "Case {$caseNumber} is resolved—your Final Removal Certificate is ready";
        $introText = "Processing on case {$caseNumber} is complete. Your official Final Removal Certificate and verification seal ({$sealCode}) are ready in your workspace.";
    } elseif ($eventKind === 'certificate_issued') {
        $badgeText = 'Official Final Removal Certificate';
        $subject = "[Full Remove] Final Removal Certificate Issued · {$caseNumber} ({$sealCode})";
        $headline = "Official Final Removal Certificate issued for {$caseNumber}";
        $introText = "Your removal specialist issued your official Final Removal Certificate for {$platform}. Use the verification link below to validate authenticity or download your PDF dossier in the workspace.";
    }

    $cleanNote = trim($diagnosticNote);
    $html = render_full_remove_branded_email_html([
        'accentHex' => '#047857',
        'badgeText' => $badgeText,
        'headline' => $headline,
        'introText' => $introText,
        'rows' => [
            ['label' => 'Case Number', 'value' => "{$caseNumber} — {$title}"],
            ['label' => 'Platform', 'value' => $platform],
            ['label' => 'Reported URL', 'value' => (string) ($caseRow['source_url'] ?? '')],
            ['label' => 'Case Status', 'value' => $statusLabel],
            ['label' => 'Verification Seal', 'value' => $sealCode],
            ['label' => 'Updated (UTC)', 'value' => iso_now()],
        ],
        'highlightBox' => $cleanNote !== '' ? [
            'bgHex' => '#ECFDF5',
            'borderHex' => '#A7F3D0',
            'titleColorHex' => '#065F46',
            'title' => 'Verification & Resolution Summary',
            'body' => $cleanNote,
        ] : null,
        'ctaLabel' => 'Verify Final Removal Certificate',
        'ctaUrl' => $verifyUrl,
        'secondaryCta' => [
            'label' => 'Download Certificate in Workspace',
            'url' => $workspaceUrl,
        ],
        'footerNote' => "Public verification link: {$verifyUrl} · Workspace: {$workspaceUrl}",
    ]);

    dispatch_transactional_email([$recipient], $subject, $html);
}



