<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/gammal.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$paymentToken = trim((string) ($body['payment_token'] ?? ''));
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));

if ($paymentToken === '') {
    json_response(['error' => 'Missing payment_token from Gammal Tech callback.'], 400);
}

// 1. Cryptographic RS256 verification against Gammal Tech's official public key
$localVerify = gammal_verify_rs256_jwt($paymentToken);
$remoteVerify = null;
$verifiedPayload = null;

if ($localVerify['ok']) {
    $verifiedPayload = $localVerify['payload'];
    // Double-check against remote verify endpoint when public key is not overridden for tests
    if (trim((string) cfg('GAMMAL_PUBLIC_KEY_PEM', '')) === '') {
        $remoteVerify = gammal_remote_verify_token($paymentToken);
        if (!empty($remoteVerify['rejected'])) {
            json_response(['error' => $remoteVerify['error'] ?? 'Payment token rejected by Gammal Tech.'], 401);
        }
    }
} else {
    if (in_array($localVerify['code'] ?? '', ['malformed_jwt', 'unsupported_alg', 'invalid_signature', 'expired_token', 'token_not_yet_valid'], true)) {
        // Explicit crypto/JWT failure (not merely missing key) must reject immediately unless key was missing
        json_response(['error' => $localVerify['error'] ?? 'Invalid payment token.'], 401);
    }
    $remoteVerify = gammal_remote_verify_token($paymentToken);
    if (!$remoteVerify['ok']) {
        json_response(['error' => $remoteVerify['error'] ?? 'Unable to verify Gammal Tech payment token.'], 401);
    }
    $verifiedPayload = $remoteVerify['payload'];
}

$pdo = db();
$emailLower = strtolower($user['email']);
$invoiceRow = null;

if ($invoiceId !== '') {
    $stmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
    $stmt->execute([$invoiceId, $emailLower]);
    $invoiceRow = $stmt->fetch() ?: null;
}

if (!$invoiceRow) {
    $invNum = gammal_extract_invoice_number((string) ($verifiedPayload['desc'] ?? ''));
    if ($invNum !== null) {
        $stmt = $pdo->prepare('SELECT * FROM invoices WHERE invoice_number = ? AND LOWER(customer_email) = ? LIMIT 1');
        $stmt->execute([$invNum, $emailLower]);
        $invoiceRow = $stmt->fetch() ?: null;
    }
}

if (!$invoiceRow) {
    json_response(['error' => 'Matching customer invoice not found for this verified payment token.'], 404);
}

$result = gammal_settle_invoice(
    $pdo,
    $invoiceRow,
    $verifiedPayload,
    'gammal-tech',
    'payment_gammal_settled'
);

if (!$result['ok']) {
    json_response(['error' => $result['error'] ?? 'Settlement failed.'], (int) ($result['status_code'] ?? 400));
}

json_response([
    'ok' => true,
    'already_processed' => (bool) ($result['already_processed'] ?? false),
    'payment' => $result['payment'],
    'invoice' => $result['invoice'],
]);
