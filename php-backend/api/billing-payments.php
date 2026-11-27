<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));
$methodRaw = (string) ($body['method'] ?? 'bank_transfer');
$method = in_array($methodRaw, ['cash', 'manual'], true) ? $methodRaw : 'bank_transfer';
$reference = trim((string) ($body['reference'] ?? ''));

$pdo = db();
$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$iStmt->execute([$invoiceId, strtolower($user['email'])]);
$invoice = $iStmt->fetch();

if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}
if ($reference === '') {
    json_response(['error' => 'Please enter your transfer or receipt reference.'], 400);
}

$payId = uuid_short('pay-');
$now = iso_now();
$ins = $pdo->prepare(
    'INSERT INTO payments (id, invoice_id, invoice_number, customer_email, method, reference, amount_usd, status, whatsapp_status, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, "pending_review", "none", ?)'
);
$ins->execute([
    $payId,
    $invoice['id'],
    $invoice['invoice_number'],
    $user['email'],
    $method,
    $reference,
    $invoice['amount_usd'],
    $now,
]);

$upd = $pdo->prepare('UPDATE invoices SET status = "pending_review" WHERE id = ?');
$upd->execute([$invoice['id']]);

record_audit(
    $user['email'],
    'payment_submitted',
    'payment',
    $payId,
    get_customer_workspace_name($user['email']),
    [
        'invoice_number' => $invoice['invoice_number'],
        'amount_usd' => (float) $invoice['amount_usd'],
        'method' => $method,
    ]
);

json_response([
    'ok' => true,
    'payment' => [
        'id' => $payId,
        'invoice_id' => $invoice['id'],
        'invoice_number' => $invoice['invoice_number'],
        'customer_email' => $user['email'],
        'method' => $method,
        'reference' => $reference,
        'amount_usd' => (float) $invoice['amount_usd'],
        'status' => 'pending_review',
        'whatsapp_status' => 'none',
        'submitted_at' => $now,
    ],
]);
