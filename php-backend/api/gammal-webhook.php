<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/gammal.php';
require_method('POST');

$body = read_json_body();
if (empty($body) && !empty($_POST)) {
    $body = $_POST;
}

$paymentToken = trim((string) ($body['payment_token'] ?? $body['token'] ?? ''));
if ($paymentToken === '') {
    json_response(['ok' => false, 'error' => 'Missing payment_token in webhook payload.'], 400);
}

$verified = gammal_verify_rs256_jwt($paymentToken);
if (!$verified['ok']) {
    json_response([
        'ok' => false,
        'code' => $verified['code'] ?? 'invalid_token',
        'error' => $verified['error'] ?? 'Invalid webhook signature.',
    ], 401);
}

$payload = $verified['payload'];
$txn = trim((string) ($payload['txn'] ?? ''));
if ($txn === '') {
    json_response(['ok' => false, 'error' => 'Webhook token is missing txn identifier.'], 400);
}

$pdo = db();

// Fast idempotency check by unique Gammal transaction ID before scanning invoices
$dupStmt = $pdo->prepare('SELECT * FROM payments WHERE reference = ? AND status = "approved" LIMIT 1');
$dupStmt->execute([$txn]);
$existingPay = $dupStmt->fetch();
if ($existingPay) {
    json_response([
        'ok' => true,
        'status' => 'already_processed',
        'txn' => $txn,
        'invoice_number' => $existingPay['invoice_number'],
    ], 200);
}

$invoiceRow = null;
$invNum = gammal_extract_invoice_number((string) ($payload['desc'] ?? ''));
if ($invNum !== null) {
    $stmt = $pdo->prepare('SELECT * FROM invoices WHERE invoice_number = ? LIMIT 1');
    $stmt->execute([$invNum]);
    $invoiceRow = $stmt->fetch() ?: null;
}

// Fallback match: payer email + exact unpaid USD amount (only if unambiguous single match)
if (!$invoiceRow && !empty($payload['email']) && (float) ($payload['amount'] ?? 0) > 0) {
    $stmt = $pdo->prepare(
        'SELECT * FROM invoices
         WHERE LOWER(customer_email) = ? AND status != "paid" AND ABS(amount_usd - ?) < 0.02
         ORDER BY created_at DESC LIMIT 2'
    );
    $stmt->execute([strtolower((string) $payload['email']), (float) $payload['amount']]);
    $matches = $stmt->fetchAll();
    if (count($matches) === 1) {
        $invoiceRow = $matches[0];
    }
}

if (!$invoiceRow) {
    json_response(['ok' => false, 'error' => 'No matching invoice found for verified webhook token.'], 404);
}

$result = gammal_settle_invoice(
    $pdo,
    $invoiceRow,
    $payload,
    'gammal-webhook',
    'payment_gammal_webhook_settled'
);

if (!$result['ok']) {
    json_response(['ok' => false, 'error' => $result['error'] ?? 'Webhook settlement failed.'], (int) ($result['status_code'] ?? 400));
}

json_response([
    'ok' => true,
    'status' => !empty($result['already_processed']) ? 'already_processed' : 'settled',
    'txn' => $txn,
    'invoice_number' => $result['invoice']['invoice_number'] ?? $invoiceRow['invoice_number'],
]);
