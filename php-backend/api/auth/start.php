<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

if (!check_rate_limit('auth_start', 10, 60)) {
    write_audit_log(
        get_client_ip(),
        'login_rate_limited',
        'auth',
        'auth_start',
        'Authentication Gateway',
        ['bucket' => 'auth_start'],
        ['actor_role' => 'anonymous', 'outcome' => 'denied', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'Too many sign-in attempts. Please wait a minute.'], 429);
}

$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));
if (!validate_email_addr($email)) {
    json_response(['ok' => false, 'error' => 'Please enter a valid email address.'], 400);
}

$pdo = db();
ensure_auth_codes_attempt_column($pdo);
$uStmt = $pdo->prepare('SELECT access_status FROM users WHERE email = ? LIMIT 1');
$uStmt->execute([$email]);
$existing = $uStmt->fetch();
if ($existing && ($existing['access_status'] ?? 'active') === 'suspended') {
    write_audit_log(
        $email,
        'login_blocked_suspended',
        'auth',
        $email,
        get_customer_workspace_name($email),
        ['stage' => 'otp_request'],
        ['outcome' => 'denied', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'This workspace account is currently suspended.'], 403);
}

$code = (string) random_int(100000, 999999);
$expiresAt = (time() * 1000) + (15 * 60 * 1000);

$up = $pdo->prepare(
    'INSERT INTO auth_codes (email, code, expires_at, failed_attempts)
     VALUES (?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE code = VALUES(code), expires_at = VALUES(expires_at), failed_attempts = 0'
);
$up->execute([$email, $code, $expiresAt]);

$smtpActive = is_smtp_configured();
$smtpSent = false;
if ($smtpActive) {
    try {
        send_otp_email_if_configured($email, $code);
        $smtpSent = true;
    } catch (Throwable $e) {
        error_log('SMTP email send failed: ' . $e->getMessage());
    }
}

$allowDevLoginCode = (bool) cfg('ALLOW_DEV_LOGIN_CODE', true);
$isProdEnv = is_production_host();

if ($smtpActive && !$smtpSent) {
    $canFallbackToPreview = $allowDevLoginCode && !$isProdEnv;
    if (!$canFallbackToPreview) {
        write_audit_log(
            $email,
            'otp_delivery_failed',
            'auth',
            $email,
            get_customer_workspace_name($email),
            ['delivery' => 'email'],
            ['outcome' => 'failure', 'severity' => 'warning']
        );
        json_response([
            'ok' => false,
            'error' => 'Unable to send verification email. Please verify your SMTP configuration.',
        ], 503);
    }

    write_audit_log(
        $email,
        'otp_delivery_fallback',
        'auth',
        $email,
        get_customer_workspace_name($email),
        ['delivery' => 'preview', 'fallback_used' => true],
        ['outcome' => 'success', 'severity' => 'warning']
    );
    json_response([
        'ok' => true,
        'email' => $email,
        'delivery' => 'preview',
        'email_fallback' => true,
        'dev_code' => $code,
    ]);
}

$allowDevCode = !$smtpActive && $allowDevLoginCode;
write_audit_log(
    $email,
    'otp_login_requested',
    'auth',
    $email,
    get_customer_workspace_name($email),
    ['delivery' => $smtpActive ? 'email' : 'preview']
);

$response = [
    'ok' => true,
    'email' => $email,
    'delivery' => $smtpActive ? 'email' : 'preview',
];
if ($allowDevCode) {
    $response['dev_code'] = $code;
}
json_response($response);

