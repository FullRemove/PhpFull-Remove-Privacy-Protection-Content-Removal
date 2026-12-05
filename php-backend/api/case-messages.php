<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$caseId = trim((string) ($_GET['id'] ?? ''));
$target = $caseId !== '' ? fetch_case_by_id($caseId, false) : null;
if (!$target || ($target['customer_email'] !== $user['email'] && $user['role'] === 'customer')) {
    json_response(['error' => 'Case not found.'], 404);
}

$body = read_json_body();
$text = trim((string) ($body['message'] ?? ''));
if ($text === '') {
    json_response(['error' => 'Please enter a message.'], 400);
}

$pdo = db();
$now = iso_now();
$senderRole = $user['role'] === 'customer' ? 'customer' : 'staff';

$ins = $pdo->prepare(
    'INSERT INTO case_messages (id, case_id, sender_role, sender_email, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?)'
);
$ins->execute([uuid_short('msg-'), $caseId, $senderRole, $user['email'], $text, $now]);

$upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
$upd->execute([$now, $caseId]);

record_audit(
    $user['email'],
    $user['role'] === 'customer' ? 'customer_case_message' : 'staff_case_message',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email'])
);

if ($senderRole === 'staff') {
    add_notification(
        $target['customer_email'],
        'New team reply on ' . $target['case_number'],
        mb_substr($text, 0, 140)
    );
    notify_client_staff_reply($target, $user['email'], $text);
}

$updated = fetch_case_by_id($caseId, $user['role'] === 'customer');
json_response(['ok' => true, 'case' => $updated]);
