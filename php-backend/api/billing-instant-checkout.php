<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));
$cleanName = trim((string) ($body['cardholder_name'] ?? ''));
$digits = preg_replace('/\D/', '', (string) ($body['card_last4'] ?? ''));
$cleanLast4 = substr((string) $digits, -4);

$pdo = db();
$controls = fetch_system_controls($pdo);
if (!is_payment_method_enabled($controls, 'card_transfer')) {
    write_audit_log(
        $user['email'],
        'payment_method_disabled_blocked',
        'payment',
        $invoiceId ?: 'card_gateway',
        get_customer_workspace_name($user['email']),
        ['attempted_method' => 'card_transfer'],
        ['actor_role' => (string) ($user['role'] ?? 'customer'), 'category' => 'payment_billing', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response([
        'error' => 'Direct card checkout is currently disabled by Core Administration.',
        'code' => 'PAYMENT_METHOD_DISABLED',
    ], 403);
}

$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$iStmt->execute([$invoiceId, strtolower($user['email'])]);
$invoice = $iStmt->fetch();

if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}
if ($invoice['status'] === 'paid') {
    json_response(['error' => 'This invoice is already paid.'], 400);
}
if (mb_strlen($cleanName) < 2 || strlen($cleanLast4) !== 4) {
    json_response(['error' => 'Valid cardholder name and 4-digit card ending are required.'], 400);
}

$now = iso_now();
$txRef = 'CARD-' . $cleanLast4 . '-' . strtoupper(substr(bin2hex(random_bytes(2)), 0, 4));
$payId = uuid_short('pay-');

$ins = $pdo->prepare(
    'INSERT INTO payments (id, invoice_id, invoice_number, customer_email, method, reference, amount_usd, status, whatsapp_status, reviewed_by, reviewed_at, submitted_at)
     VALUES (?, ?, ?, ?, "card_gateway", ?, ?, "approved", "none", "gateway-auto", ?, ?)'
);
$ins->execute([
    $payId,
    $invoice['id'],
    $invoice['invoice_number'],
    $user['email'],
    $txRef,
    $invoice['amount_usd'],
    $now,
    $now,
]);

$upd = $pdo->prepare('UPDATE invoices SET status = "paid" WHERE id = ?');
$upd->execute([$invoice['id']]);

record_case_payment_unlock_activity(
    $pdo,
    (string) ($invoice['case_id'] ?? ''),
    "Invoice {$invoice['invoice_number']} paid by card ({$txRef}) — case unlocked for staff processing.",
    $now
);

add_notification(
    $user['email'],
    'Instant payment settled for ' . $invoice['invoice_number'],
    "Online card payment ({$txRef}) approved for \${$invoice['amount_usd']}. Your case is unlocked for staff processing."
);
record_audit(
    $user['email'],
    'payment_instant_settled',
    'payment',
    $payId,
    get_customer_workspace_name($user['email']),
    [
        'invoice_number' => $invoice['invoice_number'],
        'amount_usd' => (float) $invoice['amount_usd'],
        'reference' => $txRef,
        'cardholder_name' => $cleanName,
    ]
);

notify_client_payment_decision($user['email'], [
    'decision' => 'approved',
    'invoice_number' => $invoice['invoice_number'],
    'case_number' => $invoice['case_number'] ?? '',
    'reference' => $txRef,
    'method' => 'card_gateway',
    'payment_type' => 'full',
    'amount_usd' => (float) $invoice['amount_usd'],
    'remaining_balance_usd' => 0.0,
]);

$iStmt->execute([$invoice['id'], strtolower($user['email'])]);
$updatedInv = format_invoice_row($iStmt->fetch());

json_response([
    'ok' => true,
    'payment' => [
        'id' => $payId,
        'invoice_id' => $invoice['id'],
        'invoice_number' => $invoice['invoice_number'],
        'customer_email' => $user['email'],
        'method' => 'card_gateway',
        'reference' => $txRef,
        'amount_usd' => (float) $invoice['amount_usd'],
        'status' => 'approved',
        'reviewed_by' => 'gateway-auto',
        'reviewed_at' => $now,
        'submitted_at' => $now,
    ],
    'invoice' => $updatedInv,
]);
