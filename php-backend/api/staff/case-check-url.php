<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
$caseId = trim((string) ($_GET['id'] ?? ''));
$target = $caseId !== '' ? fetch_case_by_id($caseId, false) : null;
if (!$target) {
    json_response(['error' => 'Case not found.'], 404);
}

$body = read_json_body();
$checkedUrl = trim((string) ($body['checked_url'] ?? $target['source_url'] ?? ''));
$probe = check_url_availability_safe($checkedUrl);
if (!$probe['ok']) {
    json_response(['error' => $probe['diagnostic_note']], 400);
}

$now = iso_now();
$verId = uuid_short('ver-');
$verification = [
    'id' => $verId,
    'result' => $probe['result'],
    'checked_url' => $checkedUrl,
    'notes' => $probe['diagnostic_note'],
    'checked_at' => $now,
];

$pdo = db();
$ins = $pdo->prepare(
    'INSERT INTO case_verifications (id, case_id, result, checked_url, notes, checked_at)
     VALUES (?, ?, ?, ?, ?, ?)'
);
$ins->execute([$verId, $caseId, $probe['result'], $checkedUrl, $probe['diagnostic_note'], $now]);

$upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
$upd->execute([$now, $caseId]);

if ($probe['result'] === 'confirmed_removed') {
    add_notification(
        $target['customer_email'],
        'Live check confirmed removal on ' . $target['case_number'],
        $probe['diagnostic_note']
    );
}

record_audit(
    $user['email'],
    'removal_verification_checked',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    [
        'result' => $probe['result'],
        'http_status' => $probe['http_status'],
        'checked_url' => $checkedUrl,
    ]
);

$updatedCase = fetch_case_by_id($caseId, false) ?: $target;
if ($probe['result'] === 'confirmed_removed') {
    notify_client_case_resolution_or_certificate($updatedCase, 'content_removed', (string) $probe['diagnostic_note']);
}

json_response([
    'ok' => true,
    'verification' => $verification,
    'http_status' => $probe['http_status'],
    'diagnostic_note' => $probe['diagnostic_note'],
    'case' => $updatedCase,
]);
