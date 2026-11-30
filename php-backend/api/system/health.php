<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('GET');

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$token = get_bearer_or_cookie_token();
$sessionValid = false;
$sessionStatus = 'none';
$statusCode = 200;
$healthy = true;

try {
    $pdo = db();
    if ($token !== '') {
        $stmt = $pdo->prepare(
            'SELECT s.expires_at, u.access_status
             FROM sessions s
             INNER JOIN users u ON u.email = s.user_email
             WHERE s.token = ?
             LIMIT 1'
        );
        $stmt->execute([$token]);
        $row = $stmt->fetch();
        if (!$row || (int) $row['expires_at'] <= time()) {
            $sessionStatus = 'expired';
        } elseif (($row['access_status'] ?? 'active') === 'suspended') {
            $sessionStatus = 'suspended';
        } else {
            $sessionValid = true;
            $sessionStatus = 'active';
        }
    } else {
        $pdo->query('SELECT 1');
    }
} catch (Throwable) {
    $healthy = false;
    $statusCode = 503;
    $sessionStatus = 'unknown';
}

json_response([
    'ok' => $healthy,
    'status' => $healthy ? 'healthy' : 'degraded',
    'runtime' => 'php-mysql',
    'server_time' => iso_now(),
    'unix_ms' => (int) round(microtime(true) * 1000),
    'session_valid' => $sessionValid,
    'session_status' => $sessionStatus,
], $statusCode);
