<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$type = ($body['type'] ?? '') === 'deletion' ? 'deletion' : 'export';
$notes = trim((string) ($body['notes'] ?? ''));

$id = uuid_short('dr-');
$now = iso_now();

$pdo = db();
$ins = $pdo->prepare(
    'INSERT INTO data_requests (id, user_email, type, notes, status, created_at)
     VALUES (?, ?, ?, ?, "received", ?)'
);
$ins->execute([$id, $user['email'], $type, $notes, $now]);

record_audit(
    $user['email'],
    "privacy_{$type}_requested",
    'data_request',
    $id,
    get_customer_workspace_name($user['email']),
    ['type' => $type]
);

json_response([
    'ok' => true,
    'request' => [
        'id' => $id,
        'user_email' => $user['email'],
        'type' => $type,
        'notes' => $notes,
        'status' => 'received',
        'created_at' => $now,
    ],
]);
