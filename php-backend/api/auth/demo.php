<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('POST');

if (!(bool) cfg('ALLOW_DEMO_LOGIN', true)) {
    write_audit_log(
        get_client_ip(),
        'demo_login_blocked',
        'auth',
        'demo',
        'Authentication Gateway',
        ['reason' => 'disabled_in_config'],
        ['actor_role' => 'anonymous', 'outcome' => 'denied', 'severity' => 'warning']
    );
    json_response(['ok' => false, 'error' => 'Demo access is disabled in production mode.'], 403);
}

$body = read_json_body();
$role = (($body['role'] ?? '') === 'staff') ? 'staff' : 'customer';
$email = $role === 'staff' ? 'ops@fremove.com' : 'sara@example.com';

$session = create_session_for_email($email);
$user = $session['user'];
$token = $session['token'];

write_audit_log(
    $user['email'],
    'user_authenticated',
    'auth',
    $user['role'],
    get_customer_workspace_name($user['email']),
    ['method' => 'demo'],
    ['actor_role' => $user['role'], 'outcome' => 'success', 'severity' => 'info']
);

set_session_cookie($token);
json_response(['ok' => true, 'user' => $user, 'token' => $token]);
