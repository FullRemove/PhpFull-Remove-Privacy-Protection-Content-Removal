<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$valid = validate_case_input($body);
if (!$valid['ok']) {
    json_response(['error' => $valid['error']], 400);
}

$pdo = db();
$now = iso_now();
$count = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
$nextNum = 1042 + $count;

$caseId = uuid_short('case-');
$caseNumber = 'FR-2026-' . $nextNum;
$title = trim((string) ($body['title'] ?? ''));
$platform = trim((string) ($body['platform'] ?? ''));
$sourceUrl = trim((string) ($body['source_url'] ?? ''));
$complaintType = trim((string) ($body['complaint_type'] ?? 'privacy')) ?: 'privacy';
$description = trim((string) ($body['description'] ?? ''));

$stmt = $pdo->prepare(
    'INSERT INTO cases (id, case_number, customer_email, customer_name, title, platform, source_url, complaint_type, description, status, monitoring_enabled, submitted_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "submitted", 0, ?, ?)'
);
$stmt->execute([
    $caseId,
    $caseNumber,
    $user['email'],
    $user['name'] ?: $user['email'],
    $title,
    $platform,
    $sourceUrl,
    $complaintType,
    $description,
    $now,
    $now,
]);

$actStmt = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, "submitted", "Case submitted for analyst review.", "customer", ?)'
);
$actStmt->execute([uuid_short('act-'), $caseId, $now]);

add_notification(
    $user['email'],
    "Case {$caseNumber} received",
    "We received \"{$title}\" and queued it for human review."
);
record_audit(
    $user['email'],
    'case_submitted',
    'case',
    $caseNumber,
    get_customer_workspace_name($user['email']),
    ['platform' => $platform, 'complaint_type' => $complaintType]
);

$safeNewCase = fetch_case_by_id($caseId, true);
json_response(['ok' => true, 'case' => $safeNewCase]);
