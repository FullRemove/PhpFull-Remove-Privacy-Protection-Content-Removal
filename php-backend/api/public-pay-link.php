<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';

$method = require_method('GET', 'POST');
$pdo = db();
ensure_payment_links_schema($pdo);

if ($method === 'GET') {
    if (!check_rate_limit('public_paylink_get', 40, 60)) {
        json_response(['error' => 'Too many requests. Please wait a minute.'], 429);
    }
    $token = trim((string) ($_GET['token'] ?? ''));
    if ($token === '') {
        json_response(['error' => 'Missing payment link token.'], 400);
    }
    $lStmt = $pdo->prepare('SELECT * FROM payment_links WHERE token = ? LIMIT 1');
    $lStmt->execute([$token]);
    $linkRow = $lStmt->fetch();
    if (!$linkRow) {
        json_response(['error' => 'Payment link not found or revoked.'], 404);
    }
    $iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
    $iStmt->execute([$linkRow['invoice_id']]);
    $invoice = $iStmt->fetch();
    if (!$invoice) {
        json_response(['error' => 'Associated invoice no longer exists.'], 404);
    }

    $wallets = fetch_clinic_wallets($pdo);
    $summary = compute_invoice_balance_summary($pdo, $invoice);
    $effectiveStatus = $linkRow['status'];
    if ($effectiveStatus === 'pending' && !empty($linkRow['expires_at'])) {
        $expTs = strtotime((string) $linkRow['expires_at']);
        if ($expTs !== false && $expTs < time()) {
            $effectiveStatus = 'expired';
        }
    }

    json_response([
        'ok' => true,
        'link' => [
            'id' => $linkRow['id'],
            'token' => $linkRow['token'],
            'invoice_number' => $linkRow['invoice_number'],
            'customer_name' => $linkRow['customer_name'] ?: 'Verified Client',
            'provider' => $linkRow['provider'],
            'wallet_address' => $linkRow['wallet_address'],
            'wallet_label' => $linkRow['provider'] === 'zaincash'
                ? $wallets['zaincash_label']
                : ($linkRow['provider'] === 'fib' ? $wallets['fib_label'] : $wallets['qicard_label']),
            'payment_type' => $linkRow['payment_type'],
            'installment_number' => $linkRow['installment_number'] !== null ? (int) $linkRow['installment_number'] : null,
            'installment_total' => $linkRow['installment_total'] !== null ? (int) $linkRow['installment_total'] : null,
            'amount_usd' => (float) $linkRow['amount_usd'],
            'currency' => $linkRow['currency'] ?: 'USD',
            'status' => $effectiveStatus,
            'note' => $linkRow['note'] ?? '',
            'created_at' => $linkRow['created_at'],
            'expires_at' => $linkRow['expires_at'],
            'paid_at' => $linkRow['paid_at'],
            'payment_id' => $linkRow['payment_id'],
            'transaction_ref' => $linkRow['transaction_ref'],
            'instructions' => $wallets['instructions'] ?? '',
            'provider_enabled' => is_payment_method_enabled(fetch_system_controls($pdo), (string) $linkRow['provider']),
        ],
        'invoice_summary' => array_merge([
            'invoice_number' => $invoice['invoice_number'],
            'case_number' => $invoice['case_number'],
            'service_name' => $invoice['service_name'],
            'status' => $invoice['status'],
        ], $summary),
    ]);
}

if (!check_rate_limit('public_paylink_post', 12, 60)) {
    json_response(['error' => 'Too many confirmation attempts. Please wait a minute.'], 429);
}

$body = read_json_body();
$token = trim((string) ($body['token'] ?? ''));
$rawRef = strip_safe_text($body['transaction_ref'] ?? '', 120);
$payerName = strip_safe_text($body['payer_name'] ?? '', 80);

if ($token === '') {
    json_response(['error' => 'Missing payment link token.'], 400);
}

$lStmt = $pdo->prepare('SELECT * FROM payment_links WHERE token = ? LIMIT 1');
$lStmt->execute([$token]);
$linkRow = $lStmt->fetch();
if (!$linkRow) {
    json_response(['error' => 'Payment link not found.'], 404);
}
$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
$iStmt->execute([$linkRow['invoice_id']]);
$invoice = $iStmt->fetch();
if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}

if ($linkRow['status'] === 'cancelled') {
    json_response(['error' => 'This payment link has been cancelled.'], 409);
}
if (!is_payment_method_enabled(fetch_system_controls($pdo), (string) $linkRow['provider'])) {
    $provLabel = get_provider_display_name((string) $linkRow['provider']);
    json_response(['error' => "{$provLabel} payments are currently disabled by Core Administration."], 403);
}
if (!empty($linkRow['expires_at'])) {
    $expTs = strtotime((string) $linkRow['expires_at']);
    if ($expTs !== false && $expTs < time() && $linkRow['status'] !== 'paid') {
        json_response(['error' => 'This payment link has expired. Request a new link from billing.'], 410);
    }
}
if (strlen($rawRef) < 4) {
    json_response(['error' => 'Enter a valid ZainCash, QiCard, or FIB transaction reference (at least 4 characters).'], 400);
}

if ($linkRow['status'] === 'paid') {
    if (!empty($linkRow['transaction_ref']) && strtolower((string) $linkRow['transaction_ref']) === strtolower($rawRef)) {
        $pStmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
        $pStmt->execute([$linkRow['payment_id']]);
        $existingPay = $pStmt->fetch();
        json_response([
            'ok' => true,
            'already_processed' => true,
            'payment' => $existingPay ? format_payment_row($existingPay) : null,
            'link' => format_payment_link_row($linkRow),
            'invoice_summary' => array_merge([
                'invoice_number' => $invoice['invoice_number'],
                'case_number' => $invoice['case_number'],
                'service_name' => $invoice['service_name'],
                'status' => $invoice['status'],
            ], compute_invoice_balance_summary($pdo, $invoice)),
        ]);
    }
    json_response(['error' => 'This payment link has already been settled.'], 409);
}

$dupStmt = $pdo->prepare('SELECT id FROM payments WHERE LOWER(reference) = ? AND status != "rejected" LIMIT 1');
$dupStmt->execute([strtolower($rawRef)]);
if ($dupStmt->fetch()) {
    json_response(['error' => 'This transaction reference has already been used on another receipt.'], 409);
}

$balance = compute_invoice_balance_summary($pdo, $invoice);
$linkAmount = (float) $linkRow['amount_usd'];
if ($balance['remainingUsd'] <= 0.0 || $linkAmount > $balance['remainingUsd'] + 0.01) {
    json_response(['error' => 'Invoice balance has already been satisfied or changed.'], 409);
}

$now = iso_now();
$providerLabel = get_provider_display_name((string) $linkRow['provider']);
$payId = uuid_short('pay-');
$whatsappStatus = ((int) ($linkRow['whatsapp_sent_count'] ?? 0)) > 0 ? 'sent_confirmed' : 'none';
$adminNote = "Auto-receipt posted via {$providerLabel} {$linkRow['payment_type']} link" . ($payerName !== '' ? " ({$payerName})" : '');

$newRemaining = max(0.0, round($balance['remainingUsd'] - $linkAmount, 2));
$nextInvStatus = $newRemaining <= 0.01 ? 'paid' : 'pending_review';

$pdo->beginTransaction();
try {
    $insPay = $pdo->prepare(
        'INSERT INTO `payments`
         (`id`, `invoice_id`, `invoice_number`, `customer_email`, `method`, `reference`, `amount_usd`, `status`, `payment_type`, `payment_link_id`, `whatsapp_status`, `admin_note`, `reviewed_by`, `reviewed_at`, `submitted_at`)
         VALUES (?, ?, ?, ?, ?, ?, ?, "approved", ?, ?, ?, ?, "paylink-auto", ?, ?)'
    );
    $insPay->execute([
        $payId,
        $invoice['id'],
        $invoice['invoice_number'],
        $invoice['customer_email'],
        $linkRow['provider'],
        $rawRef,
        $linkAmount,
        $linkRow['payment_type'],
        $linkRow['id'],
        $whatsappStatus,
        $adminNote,
        $now,
        $now,
    ]);

    $updLink = $pdo->prepare('UPDATE payment_links SET status = "paid", paid_at = ?, payment_id = ?, transaction_ref = ? WHERE id = ?');
    $updLink->execute([$now, $payId, $rawRef, $linkRow['id']]);

    $updInv = $pdo->prepare('UPDATE invoices SET status = ? WHERE id = ?');
    $updInv->execute([$nextInvStatus, $invoice['id']]);

    record_case_payment_unlock_activity(
        $pdo,
        (string) ($invoice['case_id'] ?? ''),
        "Payment settled via {$providerLabel} QR ({$rawRef}) for {$invoice['invoice_number']} — case unlocked for staff processing.",
        $now
    );

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}

add_notification(
    (string) $invoice['customer_email'],
    "Auto-receipt posted for {$invoice['invoice_number']}",
    "{$providerLabel} {$linkRow['payment_type']} payment ($" . number_format($linkAmount, 2) . " USD, Ref {$rawRef}) was posted automatically." .
        ($newRemaining > 0 ? ' Remaining balance: $' . number_format($newRemaining, 2) . '.' : ' Invoice paid in full.')
);

write_audit_log(
    (string) $invoice['customer_email'],
    'payment_link_auto_settled',
    'payment',
    $payId,
    get_customer_workspace_name((string) $invoice['customer_email']),
    [
        'invoice_number' => $invoice['invoice_number'],
        'provider' => $linkRow['provider'],
        'payment_type' => $linkRow['payment_type'],
        'amount_usd' => $linkAmount,
        'reference' => $rawRef,
        'next_invoice_status' => $nextInvStatus,
    ],
    ['actor_role' => 'customer', 'category' => 'payment_billing']
);

notify_client_payment_decision((string) $invoice['customer_email'], [
    'decision' => 'approved',
    'invoice_number' => $invoice['invoice_number'],
    'case_number' => $invoice['case_number'] ?? '',
    'reference' => $rawRef,
    'method' => $linkRow['provider'],
    'payment_type' => $linkRow['payment_type'],
    'amount_usd' => $linkAmount,
    'remaining_balance_usd' => $newRemaining,
    'admin_note' => $adminNote,
]);

$pStmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
$pStmt->execute([$payId]);
$lStmt->execute([$token]);
$iStmt->execute([$invoice['id']]);
$updatedInv = $iStmt->fetch();

json_response([
    'ok' => true,
    'already_processed' => false,
    'payment' => format_payment_row($pStmt->fetch()),
    'link' => format_payment_link_row($lStmt->fetch()),
    'invoice' => format_invoice_row($updatedInv),
    'invoice_summary' => array_merge([
        'invoice_number' => $updatedInv['invoice_number'],
        'case_number' => $updatedInv['case_number'],
        'service_name' => $updatedInv['service_name'],
        'status' => $updatedInv['status'],
    ], compute_invoice_balance_summary($pdo, $updatedInv)),
]);
