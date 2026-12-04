<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('POST');

if (!check_rate_limit('auth_verify', 15, 60)) {
    write_audit_log(
        get_client_ip(),
        'login_rate_limited',
        'auth',
        'auth_verify',
        'Authentication Gateway',
        ['bucket' => 'auth_verify'],
        ['actor_role' => 'anonymous', 'outcome' => 'denied', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'Too many verification attempts. Wait a minute.'], 429);
}

$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));
$code = trim((string) ($body['code'] ?? ''));

$pdo = db();
ensure_auth_codes_attempt_column($pdo);
$maxOtpAttempts = 5;

$stmt = $pdo->prepare('SELECT code, expires_at, failed_attempts FROM auth_codes WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$pending = $stmt->fetch();

if (!$pending || (int) $pending['expires_at'] < (time() * 1000)) {
    if ($pending) {
        $pdo->prepare('DELETE FROM auth_codes WHERE email = ?')->execute([$email]);
    }
    $reason = !$pending ? 'no_pending_code' : 'expired_code';
    write_audit_log(
        $email !== '' ? $email : get_client_ip(),
        'user_login_failed',
        'auth',
        $email !== '' ? $email : 'unknown',
        $email !== '' ? get_customer_workspace_name($email) : 'Authentication Gateway',
        ['method' => 'otp', 'reason' => $reason],
        ['outcome' => 'failure', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'That verification code is invalid or expired.'], 400);
}

if ($code === '' || !hash_equals((string) $pending['code'], $code)) {
    $nextAttempts = ((int) ($pending['failed_attempts'] ?? 0)) + 1;
    if ($nextAttempts >= $maxOtpAttempts) {
        $pdo->prepare('DELETE FROM auth_codes WHERE email = ?')->execute([$email]);
        write_audit_log(
            $email !== '' ? $email : get_client_ip(),
            'otp_invalidated_max_attempts',
            'auth',
            $email !== '' ? $email : 'unknown',
            $email !== '' ? get_customer_workspace_name($email) : 'Authentication Gateway',
            ['method' => 'otp', 'failed_attempts' => $nextAttempts, 'max_attempts' => $maxOtpAttempts],
            ['outcome' => 'denied', 'severity' => 'warning']
        );
        json_response([
            'ok' => false,
            'error' => 'Too many incorrect verification attempts. This code has been invalidated; please request a new one.',
        ], 429);
    }

    $pdo->prepare('UPDATE auth_codes SET failed_attempts = ? WHERE email = ?')->execute([$nextAttempts, $email]);
    write_audit_log(
        $email !== '' ? $email : get_client_ip(),
        'user_login_failed',
        'auth',
        $email !== '' ? $email : 'unknown',
        $email !== '' ? get_customer_workspace_name($email) : 'Authentication Gateway',
        ['method' => 'otp', 'reason' => 'invalid_code', 'failed_attempts' => $nextAttempts],
        ['outcome' => 'failure', 'severity' => 'warning']
    );
    $remaining = $maxOtpAttempts - $nextAttempts;
    json_response([
        'ok' => false,
        'error' => "That verification code is invalid. {$remaining} attempt(s) remaining.",
    ], 400);
}

$uStmt = $pdo->prepare('SELECT access_status FROM users WHERE email = ? LIMIT 1');
$uStmt->execute([$email]);
$uRow = $uStmt->fetch();
if ($uRow && ($uRow['access_status'] ?? 'active') === 'suspended') {
    write_audit_log(
        $email,
        'login_blocked_suspended',
        'auth',
        $email,
        get_customer_workspace_name($email),
        ['stage' => 'otp_verify'],
        ['outcome' => 'denied', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'This workspace account is suspended.'], 403);
}

$del = $pdo->prepare('DELETE FROM auth_codes WHERE email = ?');
$del->execute([$email]);

$session = create_session_for_email($email);
$user = $session['user'];
$token = $session['token'];

$reqName = strip_safe_text($body['name'] ?? '', 80);
$reqPhone = strip_safe_text($body['phone'] ?? '', 40);
if (($user['role'] ?? 'customer') === 'customer' && ($reqName !== '' || $reqPhone !== '')) {
    $nextName = mb_strlen($reqName) >= 2 ? $reqName : ($user['name'] ?? '');
    $nextPhone = mb_strlen($reqPhone) >= 4 ? $reqPhone : ($user['phone'] ?? '');
    $updUser = $pdo->prepare('UPDATE users SET name = ?, phone = ?, workspace_name = ? WHERE email = ?');
    $updUser->execute([
        $nextName,
        $nextPhone,
        $nextName !== '' ? ($nextName . ' Protection') : ($user['workspace_name'] ?? $user['email']),
        $user['email'],
    ]);
    $user['name'] = $nextName;
    $user['phone'] = $nextPhone;
}

write_audit_log(
    $user['email'],
    'user_authenticated',
    'auth',
    $user['role'],
    get_customer_workspace_name($user['email']),
    ['method' => 'otp'],
    ['actor_role' => $user['role'], 'outcome' => 'success', 'severity' => 'info']
);

set_session_cookie($token);
json_response(['ok' => true, 'user' => $user, 'token' => $token]);
