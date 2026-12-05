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
$result = trim((string) ($body['result'] ?? 'confirmed_removed')) ?: 'confirmed_removed';
$checkedUrl = trim((string) ($body['checked_url'] ?? ''));
$notes = trim((string) ($body['notes'] ?? ''));
if ($checkedUrl === '') {
    json_response(['error' => 'Checked URL is required.'], 400);
}

$now = iso_now();
$pdo = db();
$ins = $pdo->prepare(
    'INSERT INTO case_verifications (id, case_id, result, checked_url, notes, checked_at)
     VALUES (?, ?, ?, ?, ?, ?)'
);
$ins->execute([
    uuid_short('ver-'),
    $caseId,
    $result,
    $checkedUrl,
    $notes !== '' ? $notes : null,
    $now,
]);

$upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
$upd->execute([$now, $caseId]);

record_audit(
    $user['email'],
    'removal_verification_logged',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    ['result' => $result, 'checked_url' => $checkedUrl]
);

$updatedCase = fetch_case_by_id($caseId, false) ?: $target;
if ($result === 'confirmed_removed') {
    $verSummary = $notes !== '' ? $notes : "Live verification confirmed content removal on {$checkedUrl}.";
    add_notification(
        $target['customer_email'],
        'Removal verified on ' . $target['case_number'],
        $verSummary
    );
    notify_client_case_resolution_or_certificate($updatedCase, 'content_removed', $verSummary);
}

json_response(['ok' => true, 'case' => $updatedCase]);
