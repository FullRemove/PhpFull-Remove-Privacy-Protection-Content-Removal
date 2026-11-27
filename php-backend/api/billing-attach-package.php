<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$caseId = trim((string) ($body['case_id'] ?? ''));
$serviceCode = trim((string) ($body['service_code'] ?? ''));

$pdo = db();
$cStmt = $pdo->prepare('SELECT * FROM cases WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$cStmt->execute([$caseId, strtolower($user['email'])]);
$targetCase = $cStmt->fetch();
$pkg = get_service_by_code($serviceCode);

if (!$targetCase || !$pkg) {
    json_response(['error' => 'Please select both a valid case and service package.'], 400);
}

$upd = $pdo->prepare('UPDATE cases SET service_code = ? WHERE id = ?');
$upd->execute([$pkg['code'], $targetCase['id']]);

$invCount = (int) $pdo->query('SELECT COUNT(*) FROM invoices')->fetchColumn();
$invId = uuid_short('inv-');
$invNum = 'INV-2026-' . (1003 + $invCount);
$now = iso_now();

$ins = $pdo->prepare(
    'INSERT INTO invoices (id, invoice_number, case_id, case_number, customer_email, service_code, service_name, amount_usd, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, "unpaid", ?)'
);
$ins->execute([
    $invId,
    $invNum,
    $targetCase['id'],
    $targetCase['case_number'],
    $user['email'],
    $pkg['code'],
    $pkg['name'],
    $pkg['priceUsd'],
    $now,
]);

record_audit(
    $user['email'],
    'invoice_generated',
    'invoice',
    $invNum,
    get_customer_workspace_name($user['email']),
    [
        'case_number' => $targetCase['case_number'],
        'service_code' => $pkg['code'],
        'amount_usd' => $pkg['priceUsd'],
    ]
);

json_response([
    'ok' => true,
    'invoice' => [
        'id' => $invId,
        'invoice_number' => $invNum,
        'case_id' => $targetCase['id'],
        'case_number' => $targetCase['case_number'],
        'customer_email' => $user['email'],
        'service_code' => $pkg['code'],
        'service_name' => $pkg['name'],
        'amount_usd' => (float) $pkg['priceUsd'],
        'status' => 'unpaid',
        'created_at' => $now,
    ],
]);
