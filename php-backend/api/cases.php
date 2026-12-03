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
$invCount = (int) $pdo->query('SELECT COUNT(*) FROM invoices')->fetchColumn();
$nextNum = 1042 + $count;
$nextInvNum = 1003 + $invCount;

$caseId = uuid_short('case-');
$caseNumber = 'FR-2026-' . $nextNum;
$title = trim((string) ($body['title'] ?? ''));
$platform = trim((string) ($body['platform'] ?? ''));
$sourceUrl = trim((string) ($body['source_url'] ?? ''));
$complaintType = trim((string) ($body['complaint_type'] ?? 'privacy')) ?: 'privacy';
$description = trim((string) ($body['description'] ?? ''));
$serviceCode = trim((string) ($body['service_code'] ?? ''));
$pkg = resolve_service_package_for_case($serviceCode, $complaintType);

$invId = uuid_short('inv-');
$invNumber = 'INV-2026-' . $nextInvNum;

$stmt = $pdo->prepare(
    'INSERT INTO cases (id, case_number, customer_email, customer_name, title, platform, source_url, complaint_type, description, status, service_code, monitoring_enabled, submitted_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "submitted", ?, 0, ?, ?)'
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
    $pkg['code'],
    $now,
    $now,
]);

$insInv = $pdo->prepare(
    'INSERT INTO invoices (id, invoice_number, case_id, case_number, customer_email, service_code, service_name, amount_usd, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, "unpaid", ?)'
);
$insInv->execute([
    $invId,
    $invNumber,
    $caseId,
    $caseNumber,
    $user['email'],
    $pkg['code'],
    $pkg['name'],
    $pkg['priceUsd'],
    $now,
]);

$actMsg = "Case submitted ({$pkg['name']}). Invoice {$invNumber} (\${$pkg['priceUsd']}) issued — pay invoice to unlock staff processing.";
$actStmt = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, "submitted", ?, "customer", ?)'
);
$actStmt->execute([uuid_short('act-'), $caseId, $actMsg, $now]);

add_notification(
    $user['email'],
    "Case {$caseNumber} & Invoice {$invNumber} ready",
    "Please pay invoice {$invNumber} (\${$pkg['priceUsd']}) so staff can begin processing \"{$title}\"."
);
record_audit(
    $user['email'],
    'case_submitted',
    'case',
    $caseNumber,
    get_customer_workspace_name($user['email']),
    [
        'platform' => $platform,
        'complaint_type' => $complaintType,
        'service_code' => $pkg['code'],
        'invoice_number' => $invNumber,
        'amount_usd' => $pkg['priceUsd'],
    ]
);
record_audit(
    $user['email'],
    'invoice_generated',
    'invoice',
    $invNumber,
    get_customer_workspace_name($user['email']),
    [
        'case_number' => $caseNumber,
        'service_code' => $pkg['code'],
        'amount_usd' => $pkg['priceUsd'],
    ]
);

$safeNewCase = fetch_case_by_id($caseId, true);
$invStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
$invStmt->execute([$invId]);
$invRow = $invStmt->fetch();

json_response([
    'ok' => true,
    'case' => $safeNewCase,
    'invoice' => $invRow ? format_invoice_row($invRow) : null,
]);

