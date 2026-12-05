<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/gammal.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));

$projectId = gammal_normalize_project_id((string) cfg('GAMMAL_PROJECT_ID', ''));
if ($projectId === '') {
    json_response([
        'error' => 'Gammal Tech payment gateway is not configured yet. Set GAMMAL_PROJECT_ID in config.local.php.',
    ], 503);
}

$pdo = db();
$controls = fetch_system_controls($pdo);
if (empty($controls['payment_methods']['gammal_tech'])) {
    write_audit_log(
        $user['email'],
        'payment_method_disabled_blocked',
        'payment',
        $invoiceId ?: 'gammal_tech',
        get_customer_workspace_name($user['email']),
        ['attempted_method' => 'gammal_tech'],
        ['actor_role' => (string) ($user['role'] ?? 'customer'), 'category' => 'payment_billing', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response([
        'error' => 'Gammal Tech payment gateway is currently disabled by Core Administration.',
        'code' => 'PAYMENT_METHOD_DISABLED',
    ], 403);
}

$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$iStmt->execute([$invoiceId, strtolower($user['email'])]);
$invoice = $iStmt->fetch();

if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}
if (($invoice['status'] ?? '') === 'paid') {
    json_response(['error' => 'This invoice is already paid.'], 400);
}

$origin = gammal_detect_origin();
$callbackUrl = $origin . '/payment-success?invoice_id=' . rawurlencode((string) $invoice['id']);
$checkoutUrl = gammal_build_checkout_url(
    (string) $invoice['invoice_number'],
    (float) $invoice['amount_usd'],
    $callbackUrl
);

$currency = strtoupper(trim((string) cfg('GAMMAL_CURRENCY', 'USD')));
if ($currency === '') {
    $currency = 'USD';
}
$noFees = (bool) cfg('GAMMAL_NO_FEES', false);

record_audit(
    $user['email'],
    'gammal_checkout_initiated',
    'invoice',
    (string) $invoice['invoice_number'],
    get_customer_workspace_name($user['email']),
    [
        'invoice_id' => $invoice['id'],
        'amount_usd' => (float) $invoice['amount_usd'],
        'currency' => $currency,
    ]
);

json_response([
    'ok' => true,
    'project_id' => $projectId,
    'currency' => $currency,
    'no_fees' => $noFees,
    'checkout_url' => $checkoutUrl,
    'callback_url' => $callbackUrl,
    'invoice' => format_invoice_row($invoice),
]);
