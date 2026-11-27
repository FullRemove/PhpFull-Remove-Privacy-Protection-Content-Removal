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
$platform = trim((string) ($body['platform'] ?? ''));
if ($platform === '') {
    json_response(['error' => 'Platform name is required.'], 400);
}

$channel = trim((string) ($body['submission_channel'] ?? 'web_form')) ?: 'web_form';
$status = trim((string) ($body['status'] ?? 'submitted')) ?: 'submitted';
$extRef = trim((string) ($body['external_reference'] ?? ''));
$respSummary = trim((string) ($body['response_summary'] ?? ''));
$now = iso_now();

$pdo = db();
$ins = $pdo->prepare(
    'INSERT INTO case_submissions (id, case_id, platform, submission_channel, status, external_reference, response_summary, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
$ins->execute([
    uuid_short('sub-'),
    $caseId,
    $platform,
    $channel,
    $status,
    $extRef !== '' ? $extRef : null,
    $respSummary !== '' ? $respSummary : null,
    $now,
]);

$upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
$upd->execute([$now, $caseId]);

record_audit(
    $user['email'],
    'platform_submission_logged',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    ['platform' => $platform, 'external_reference' => $extRef]
);

json_response(['ok' => true, 'case' => fetch_case_by_id($caseId, false)]);
