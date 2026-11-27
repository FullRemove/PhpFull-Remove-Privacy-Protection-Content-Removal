<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
if ($user['role'] === 'viewer') {
    json_response(['error' => 'Read-only role cannot submit re-check requests.'], 403);
}

$caseId = trim((string) ($_GET['id'] ?? ''));
$target = $caseId !== '' ? fetch_case_by_id($caseId, false) : null;
if (!$target || ($target['customer_email'] !== $user['email'] && $user['role'] === 'customer')) {
    json_response(['error' => 'Case not found.'], 404);
}

if (!can_customer_request_recheck($target['status'])) {
    json_response(['error' => 'Only resolved, closed, actioned, or rejected cases can be submitted for a re-check.'], 400);
}

$body = read_json_body();
$check = validate_recheck_request_input((string) ($body['reason'] ?? ''), (string) ($body['reappeared_url'] ?? ''));
if (!$check['ok']) {
    json_response(['error' => $check['error']], 400);
}

$now = iso_now();
$noteText = !empty($check['reappearedUrl'])
    ? "Re-check requested: {$check['reason']} (Reported URL: {$check['reappearedUrl']})"
    : "Re-check requested: {$check['reason']}";

$pdo = db();
$upd = $pdo->prepare('UPDATE cases SET status = "disputed", monitoring_enabled = 1, updated_at = ? WHERE id = ?');
$upd->execute([$now, $caseId]);

$insAct = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, "disputed", ?, "customer", ?)'
);
$insAct->execute([uuid_short('act-'), $caseId, $noteText, $now]);

$insMsg = $pdo->prepare(
    'INSERT INTO case_messages (id, case_id, sender_role, sender_email, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?)'
);
$insMsg->execute([
    uuid_short('msg-'),
    $caseId,
    $user['role'] === 'customer' ? 'customer' : 'staff',
    $user['email'],
    $noteText,
    $now,
]);

add_notification(
    $target['customer_email'],
    'Re-check opened for ' . $target['case_number'],
    'Our team received your re-check request and placed this link under priority monitoring.'
);

record_audit(
    $user['email'],
    'customer_recheck_requested',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    ['reappeared_url' => $check['reappearedUrl']]
);

$updated = fetch_case_by_id($caseId, $user['role'] === 'customer');
json_response(['ok' => true, 'case' => $updated]);
