<?php
declare(strict_types=1);

/**
 * Gammal Tech Payment Helpers (RS256 JWT Verification, Remote Token Verify, Idempotent Settlement)
 * Compatible with PHP 8.0+ and Hostinger shared hosting.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'gammal.php') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . '/domain.php';

function gammal_base64url_decode(string $segment): ?string
{
    if ($segment === '' || !preg_match('/^[A-Za-z0-9_-]+$/', $segment)) {
        return null;
    }
    $padLen = (4 - (strlen($segment) % 4)) % 4;
    $padded = $segment . str_repeat('=', $padLen);
    $b64 = strtr($padded, '-_', '+/');
    $decoded = base64_decode($b64, true);
    return $decoded === false ? null : $decoded;
}

function gammal_detect_origin(): string
{
    $scheme = is_https_request() ? 'https' : 'http';
    $hostRaw = trim((string) ($_SERVER['HTTP_X_FORWARDED_HOST'] ?? $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? ''));
    $host = preg_replace('/[^a-zA-Z0-9.\-:]/', '', $hostRaw);
    if ($host === '') {
        $host = 'fremove.com';
    }
    if (!str_starts_with($host, 'localhost') && !str_starts_with($host, '127.0.0.1')) {
        $scheme = 'https';
    }
    return $scheme . '://' . $host;
}

function gammal_dashboard_setup_values(?string $origin = null): array
{
    $resolvedOrigin = $origin && trim($origin) !== '' ? rtrim(trim($origin), '/') : gammal_detect_origin();
    $parts = @parse_url($resolvedOrigin);
    $hostname = strtolower((string) ($parts['host'] ?? 'fremove.com'));
    $bareDomain = str_starts_with($hostname, 'www.') ? substr($hostname, 4) : $hostname;
    $isIp = (bool) filter_var($bareDomain, FILTER_VALIDATE_IP);
    $wwwDomain = ($bareDomain !== 'localhost' && !$isIp && str_contains($bareDomain, '.'))
        ? ('www.' . $bareDomain)
        : '';

    return [
        'project_name' => 'Fremove',
        'public_project_name' => 'Fremove',
        'primary_domain' => $bareDomain,
        'www_domain' => $wwwDomain,
        'verification_file_name' => 'gammal-tech.html',
        'verification_file_url' => $resolvedOrigin . '/gammal-tech.html',
        'login_callback_url' => $resolvedOrigin . '/auth/callback',
        'payment_callback_url' => $resolvedOrigin . '/payment-success',
        'webhook_url' => $resolvedOrigin . '/api/gammal-webhook',
    ];
}

function gammal_normalize_project_id(string $projectId): string
{
    $cleaned = preg_replace('/^#+\s*/', '', trim($projectId));
    return trim((string) ($cleaned ?? ''));
}

function gammal_build_checkout_url(string $invoiceNumber, float $amountUsd, string $callbackUrl): string
{
    $projectId = gammal_normalize_project_id((string) cfg('GAMMAL_PROJECT_ID', ''));
    if ($projectId === '') {
        throw new RuntimeException('GAMMAL_PROJECT_ID is not configured on this server.');
    }
    if ($amountUsd <= 0) {
        throw new RuntimeException('Invoice amount must be greater than zero.');
    }

    $noFees = (bool) cfg('GAMMAL_NO_FEES', false);
    $base = $noFees
        ? 'https://api.gammal.tech/sdk/pay/link-no-fees/'
        : 'https://api.gammal.tech/sdk/pay/link/';

    $formattedAmount = fmod($amountUsd, 1.0) === 0.0
        ? (string) (int) round($amountUsd)
        : number_format($amountUsd, 2, '.', '');

    $params = [
        'pid' => $projectId,
        'amount' => $formattedAmount,
        'desc' => 'Full Remove Invoice ' . $invoiceNumber,
    ];

    $currency = strtoupper(trim((string) cfg('GAMMAL_CURRENCY', 'USD')));
    if ($currency !== '' && $currency !== 'EGP' && $currency !== 'NONE') {
        $params['currency'] = $currency;
    }

    $params['callback'] = $callbackUrl;
    return $base . '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
}

function gammal_fetch_public_key(int $timeoutSec = 7): ?string
{
    $override = trim((string) cfg('GAMMAL_PUBLIC_KEY_PEM', ''));
    if ($override !== '' && str_contains($override, 'BEGIN PUBLIC KEY')) {
        return $override;
    }

    $cacheFile = rtrim(sys_get_temp_dir(), '/\\') . '/fullremove-gammal-public-key.pem';
    if (is_file($cacheFile) && (time() - (int) @filemtime($cacheFile)) < 21600) {
        $cached = @file_get_contents($cacheFile);
        if (is_string($cached) && str_contains($cached, 'BEGIN PUBLIC KEY')) {
            return trim($cached);
        }
    }

    $url = trim((string) cfg('GAMMAL_PUBLIC_KEY_URL', 'https://api.gammal.tech/api/token/public-key.php'));
    $guard = is_public_http_url_safe($url);
    if (!$guard['ok'] || !function_exists('curl_init')) {
        return is_file($cacheFile) ? (trim((string) @file_get_contents($cacheFile)) ?: null) : null;
    }

    $ch = curl_init($guard['url']);
    if ($ch === false) {
        return null;
    }
    $safeTimeout = max(1, min(15, $timeoutSec));
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => $safeTimeout,
        CURLOPT_CONNECTTIMEOUT => min(5, $safeTimeout),
        CURLOPT_USERAGENT => 'FullRemove-GammalVerify/1.0',
    ]);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if (is_string($raw) && $status >= 200 && $status < 300) {
        $trimmed = trim($raw);
        if (str_contains($trimmed, 'BEGIN PUBLIC KEY')) {
            @file_put_contents($cacheFile, $trimmed);
            return $trimmed;
        }
        $decoded = json_decode($trimmed, true);
        if (is_array($decoded)) {
            $pem = trim((string) ($decoded['public_key'] ?? $decoded['publicKey'] ?? $decoded['key'] ?? ''));
            if (str_contains($pem, 'BEGIN PUBLIC KEY')) {
                @file_put_contents($cacheFile, $pem);
                return $pem;
            }
        }
    }

    if (is_file($cacheFile)) {
        $stale = trim((string) @file_get_contents($cacheFile));
        if (str_contains($stale, 'BEGIN PUBLIC KEY')) {
            return $stale;
        }
    }
    return null;
}

function gammal_normalize_payload(array $raw): array
{
    $layer = (isset($raw['data']) && is_array($raw['data'])) ? $raw['data'] : $raw;
    $txn = trim((string) ($layer['txn'] ?? $layer['transaction_id'] ?? $layer['tx_id'] ?? $raw['txn'] ?? $raw['transaction_id'] ?? ''));
    $amount = (float) ($layer['amount'] ?? $layer['paid_amount'] ?? $raw['amount'] ?? 0);
    $currency = strtoupper(trim((string) ($layer['currency'] ?? $raw['currency'] ?? '')));
    if ($currency === '') {
        $currency = 'EGP';
    }
    $desc = trim((string) ($layer['desc'] ?? $layer['description'] ?? $raw['desc'] ?? ''));
    $email = strtolower(trim((string) ($layer['email'] ?? $layer['user_email'] ?? $raw['email'] ?? '')));
    $status = strtolower(trim((string) ($layer['status'] ?? $raw['status'] ?? '')));

    return [
        'txn' => $txn,
        'amount' => $amount,
        'currency' => $currency,
        'desc' => $desc,
        'email' => $email,
        'status' => $status,
        'raw' => $raw,
    ];
}

function gammal_verify_rs256_jwt(string $token): array
{
    $cleanToken = trim($token);
    $parts = explode('.', $cleanToken);
    if (count($parts) !== 3) {
        return ['ok' => false, 'code' => 'malformed_jwt', 'error' => 'Invalid payment token format.'];
    }

    [$headerB64, $payloadB64, $sigB64] = $parts;
    $headerJson = gammal_base64url_decode($headerB64);
    $payloadJson = gammal_base64url_decode($payloadB64);
    $sigBin = gammal_base64url_decode($sigB64);

    if ($headerJson === null || $payloadJson === null || $sigBin === null || $sigBin === '') {
        return ['ok' => false, 'code' => 'malformed_jwt', 'error' => 'Invalid Base64URL encoding in payment token.'];
    }

    $header = json_decode($headerJson, true);
    $payload = json_decode($payloadJson, true);
    if (!is_array($header) || !is_array($payload)) {
        return ['ok' => false, 'code' => 'malformed_jwt', 'error' => 'Payment token JSON payload is unreadable.'];
    }

    if ((string) ($header['alg'] ?? '') !== 'RS256') {
        return ['ok' => false, 'code' => 'unsupported_alg', 'error' => 'Unsupported JWT algorithm; RS256 is required.'];
    }

    $pem = gammal_fetch_public_key();
    if ($pem === null || !function_exists('openssl_verify')) {
        return ['ok' => false, 'code' => 'missing_public_key', 'error' => 'Gammal Tech RSA public key unavailable.'];
    }

    $pubKey = @openssl_pkey_get_public($pem);
    if ($pubKey === false) {
        return ['ok' => false, 'code' => 'missing_public_key', 'error' => 'Invalid Gammal Tech RSA public key PEM.'];
    }

    $ok = openssl_verify($headerB64 . '.' . $payloadB64, $sigBin, $pubKey, OPENSSL_ALGO_SHA256);
    if ($ok !== 1) {
        return ['ok' => false, 'code' => 'invalid_signature', 'error' => 'Payment JWT cryptographic signature is invalid.'];
    }

    $now = time();
    if (isset($payload['exp']) && is_numeric($payload['exp']) && ($now - 60) > (int) $payload['exp']) {
        return ['ok' => false, 'code' => 'expired_token', 'error' => 'Payment token has expired.'];
    }
    if (isset($payload['nbf']) && is_numeric($payload['nbf']) && ($now + 60) < (int) $payload['nbf']) {
        return ['ok' => false, 'code' => 'token_not_yet_valid', 'error' => 'Payment token is not yet active.'];
    }

    return [
        'ok' => true,
        'payload' => gammal_normalize_payload($payload),
    ];
}

function gammal_remote_verify_token(string $token): array
{
    $url = trim((string) cfg('GAMMAL_VERIFY_URL', 'https://api.gammal.tech/sdk/pay/link/verify.php'));
    $guard = is_public_http_url_safe($url);
    if (!$guard['ok'] || !function_exists('curl_init')) {
        return ['ok' => false, 'reachable' => false, 'error' => 'Remote Gammal verify endpoint unreachable.'];
    }

    $ch = curl_init($guard['url']);
    if ($ch === false) {
        return ['ok' => false, 'reachable' => false, 'error' => 'Failed to initialize verify request.'];
    }

    $body = json_encode(['payment_token' => trim($token)], JSON_UNESCAPED_SLASHES);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body === false ? '{}' : $body,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json',
        ],
        CURLOPT_TIMEOUT => 8,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_USERAGENT => 'FullRemove-GammalVerify/1.0',
    ]);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if (!is_string($raw) || $status === 0) {
        return ['ok' => false, 'reachable' => false, 'error' => 'Could not reach Gammal Tech verification API.'];
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return ['ok' => false, 'reachable' => true, 'error' => 'Unexpected response from Gammal Tech verification API.'];
    }

    $isValid = ($decoded['valid'] ?? false) === true || ($decoded['ok'] ?? false) === true || ($decoded['status'] ?? '') === 'success';
    if ($status >= 400 || !$isValid) {
        return [
            'ok' => false,
            'reachable' => true,
            'rejected' => true,
            'error' => (string) ($decoded['error'] ?? $decoded['message'] ?? 'Payment token verification failed.'),
        ];
    }

    return [
        'ok' => true,
        'reachable' => true,
        'payload' => gammal_normalize_payload($decoded),
    ];
}

function gammal_extract_invoice_number(string $text): ?string
{
    if (preg_match('/\b(INV-\d{4}-\d{1,10})\b/i', $text, $m)) {
        return strtoupper($m[1]);
    }
    return null;
}

function gammal_format_payment_row(array $row): array
{
    return [
        'id' => (string) $row['id'],
        'invoice_id' => (string) $row['invoice_id'],
        'invoice_number' => (string) $row['invoice_number'],
        'customer_email' => (string) $row['customer_email'],
        'method' => (string) $row['method'],
        'reference' => (string) $row['reference'],
        'amount_usd' => (float) $row['amount_usd'],
        'status' => (string) $row['status'],
        'reviewed_by' => (string) ($row['reviewed_by'] ?? ''),
        'reviewed_at' => (string) ($row['reviewed_at'] ?? ''),
        'submitted_at' => (string) $row['submitted_at'],
    ];
}

function gammal_settle_invoice(
    PDO $pdo,
    array $invoiceRow,
    array $verifiedPayload,
    string $reviewedBy,
    string $auditAction
): array {
    $txn = trim((string) ($verifiedPayload['txn'] ?? ''));
    if ($txn === '') {
        return ['ok' => false, 'status_code' => 400, 'error' => 'Verified payment token is missing a transaction ID.'];
    }

    $dupStmt = $pdo->prepare('SELECT * FROM payments WHERE reference = ? AND status = "approved" LIMIT 1');
    $dupStmt->execute([$txn]);
    $existingPay = $dupStmt->fetch();
    if ($existingPay) {
        $iRefresh = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
        $iRefresh->execute([$existingPay['invoice_id']]);
        $invRow = $iRefresh->fetch() ?: $invoiceRow;
        return [
            'ok' => true,
            'already_processed' => true,
            'payment' => gammal_format_payment_row($existingPay),
            'invoice' => format_invoice_row($invRow),
        ];
    }

    $paidAmount = (float) ($verifiedPayload['amount'] ?? 0);
    $paidCurrency = strtoupper(trim((string) ($verifiedPayload['currency'] ?? 'EGP')));
    $invoiceUsd = (float) $invoiceRow['amount_usd'];

    if ($paidAmount <= 0) {
        return ['ok' => false, 'status_code' => 400, 'error' => 'Verified payment amount must be positive.'];
    }
    if ($paidCurrency === 'USD' && ($paidAmount + 0.01) < $invoiceUsd) {
        record_audit(
            $invoiceRow['customer_email'],
            'gammal_amount_mismatch',
            'invoice',
            (string) $invoiceRow['invoice_number'],
            get_customer_workspace_name((string) $invoiceRow['customer_email']),
            ['txn' => $txn, 'paid_amount' => $paidAmount, 'currency' => $paidCurrency, 'expected_usd' => $invoiceUsd]
        );
        return [
            'ok' => false,
            'status_code' => 400,
            'error' => 'Paid USD amount does not cover invoice total.',
        ];
    }

    if (($invoiceRow['status'] ?? '') === 'paid') {
        $invPayStmt = $pdo->prepare('SELECT * FROM payments WHERE invoice_id = ? AND status = "approved" ORDER BY submitted_at DESC LIMIT 1');
        $invPayStmt->execute([$invoiceRow['id']]);
        $prevPay = $invPayStmt->fetch();
        if ($prevPay) {
            return [
                'ok' => true,
                'already_processed' => true,
                'payment' => gammal_format_payment_row($prevPay),
                'invoice' => format_invoice_row($invoiceRow),
            ];
        }
    }

    $now = iso_now();
    $payId = uuid_short('pay-');
    $ins = $pdo->prepare(
        'INSERT INTO payments (id, invoice_id, invoice_number, customer_email, method, reference, amount_usd, status, whatsapp_status, reviewed_by, reviewed_at, submitted_at)
         VALUES (?, ?, ?, ?, "gammal_tech", ?, ?, "approved", "none", ?, ?, ?)'
    );
    $ins->execute([
        $payId,
        $invoiceRow['id'],
        $invoiceRow['invoice_number'],
        $invoiceRow['customer_email'],
        $txn,
        $invoiceUsd,
        $reviewedBy,
        $now,
        $now,
    ]);

    $upd = $pdo->prepare('UPDATE invoices SET status = "paid" WHERE id = ?');
    $upd->execute([$invoiceRow['id']]);

    record_case_payment_unlock_activity(
        $pdo,
        (string) ($invoiceRow['case_id'] ?? ''),
        "Gammal Tech payment confirmed ({$txn}) for {$invoiceRow['invoice_number']} — case unlocked for staff processing.",
        $now
    );

    add_notification(
        (string) $invoiceRow['customer_email'],
        'Gammal Tech payment settled for ' . $invoiceRow['invoice_number'],
        "Online payment ({$txn}) verified via Gammal Tech for \${$invoiceUsd}. Your case is unlocked for staff processing."
    );

    record_audit(
        (string) $invoiceRow['customer_email'],
        $auditAction,
        'payment',
        $payId,
        get_customer_workspace_name((string) $invoiceRow['customer_email']),
        [
            'invoice_number' => (string) $invoiceRow['invoice_number'],
            'amount_usd' => $invoiceUsd,
            'gateway_amount' => $paidAmount,
            'gateway_currency' => $paidCurrency,
            'reference' => $txn,
            'verified_by' => $reviewedBy,
        ]
    );

    notify_client_payment_decision((string) $invoiceRow['customer_email'], [
        'decision' => 'approved',
        'invoice_number' => (string) $invoiceRow['invoice_number'],
        'case_number' => (string) ($invoiceRow['case_id'] ?? ''),
        'reference' => $txn,
        'method' => 'gammal_tech',
        'payment_type' => 'full',
        'amount_usd' => $invoiceUsd,
        'remaining_balance_usd' => 0.0,
    ]);

    $pStmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
    $pStmt->execute([$payId]);
    $payRow = $pStmt->fetch();

    $iRefresh = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
    $iRefresh->execute([$invoiceRow['id']]);
    $updatedInvRow = $iRefresh->fetch();

    return [
        'ok' => true,
        'already_processed' => false,
        'payment' => gammal_format_payment_row($payRow ?: [
            'id' => $payId,
            'invoice_id' => $invoiceRow['id'],
            'invoice_number' => $invoiceRow['invoice_number'],
            'customer_email' => $invoiceRow['customer_email'],
            'method' => 'gammal_tech',
            'reference' => $txn,
            'amount_usd' => $invoiceUsd,
            'status' => 'approved',
            'reviewed_by' => $reviewedBy,
            'reviewed_at' => $now,
            'submitted_at' => $now,
        ]),
        'invoice' => format_invoice_row($updatedInvRow ?: $invoiceRow),
    ];
}
