<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));
$rawRole = (string) ($body['role'] ?? 'analyst');
$role = ($rawRole === 'admin' || $rawRole === 'viewer') ? $rawRole : 'analyst';

if (!validate_email_addr($email)) {
    json_response(['error' => 'Valid staff email required.'], 400);
}

$id = uuid_short('inv-');
$now = iso_now();
$expiresAt = iso_now(time() + 7 * 86400);

$pdo = db();
$ins = $pdo->prepare(
    'INSERT INTO staff_invitations (id, invited_email, role, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)'
);
$ins->execute([$id, $email, $role, $expiresAt, $now]);

record_audit(
    $user['email'],
    'staff_invitation_created',
    'staff_invitation',
    $email,
    'Full Remove Operations',
    ['role' => $role]
);

json_response([
    'ok' => true,
    'invitation' => [
        'id' => $id,
        'invited_email' => $email,
        'role' => $role,
        'expires_at' => $expiresAt,
        'created_at' => $now,
    ],
]);
