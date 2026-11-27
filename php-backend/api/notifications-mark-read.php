<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('POST');

$user = require_active_user();
$id = trim((string) ($_GET['id'] ?? ''));
$pdo = db();
$email = strtolower($user['email']);

if ($id !== '') {
    $stmt = $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND LOWER(user_email) = ?');
    $stmt->execute([$id, $email]);
} else {
    $stmt = $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE LOWER(user_email) = ?');
    $stmt->execute([$email]);
}

json_response(['ok' => true]);
