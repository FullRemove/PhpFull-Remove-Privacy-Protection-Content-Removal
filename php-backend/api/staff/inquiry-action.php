<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
$inqId = trim((string) ($_GET['id'] ?? ''));

$pdo = db();
$stmt = $pdo->prepare('SELECT * FROM inquiries WHERE id = ? LIMIT 1');
$stmt->execute([$inqId]);
$inq = $stmt->fetch();
if (!$inq) {
    json_response(['error' => 'Inquiry not found.'], 404);
}

$body = read_json_body();
$action = (string) ($body['action'] ?? 'mark_reviewed');

if ($action === 'convert_to_case') {
    if ($inq['status'] === 'converted' && !empty($inq['converted_case_id'])) {
        $existing = fetch_case_by_id((string) $inq['converted_case_id'], false);
        json_response(['ok' => true, 'inquiry' => $inq, 'case' => $existing]);
    }
    $created = convert_inquiry_to_case($inq, $user['email']);
    $stmt->execute([$inqId]);
    $updatedInq = $stmt->fetch();
    json_response(['ok' => true, 'inquiry' => $updatedInq, 'case' => $created]);
}

$previousStatus = (string) $inq['status'];
$nextStatus = $action === 'archive' ? 'archived' : 'reviewed';
$upd = $pdo->prepare('UPDATE inquiries SET status = ? WHERE id = ?');
$upd->execute([$nextStatus, $inqId]);
$inq['status'] = $nextStatus;

record_audit(
    $user['email'],
    "inquiry_{$nextStatus}",
    'inquiry',
    $inq['id'],
    $inq['name'],
    ['previous_status' => $previousStatus, 'new_status' => $nextStatus]
);
json_response(['ok' => true, 'inquiry' => $inq]);
