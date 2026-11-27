<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('POST');

$token = get_bearer_or_cookie_token();
if ($token !== '') {
    $sessionUser = get_session_user();
    $pdo = db();
    $del = $pdo->prepare('DELETE FROM sessions WHERE token = ?');
    $del->execute([$token]);
    if ($sessionUser) {
        write_audit_log(
            $sessionUser['email'],
            'user_signed_out',
            'auth',
            $sessionUser['role'],
            get_customer_workspace_name($sessionUser['email']),
            ['session_revoked' => true],
            ['actor_role' => $sessionUser['role'], 'outcome' => 'success', 'severity' => 'info']
        );
    }
}
clear_session_cookie();
json_response(['ok' => true]);
