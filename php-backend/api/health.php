<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('GET');

try {
    $pdo = db();
    $totalCases = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
    $vaultDir = get_vault_dir();
    $storageWritable = is_writable($vaultDir);

    json_response([
        'ok' => true,
        'status' => 'healthy',
        'runtime' => 'php-mysql',
        'realtime_mode' => 'polling',
        'storage_writable' => $storageWritable,
        'smtp_configured' => is_smtp_configured(),
        'demo_login_enabled' => (bool) cfg('ALLOW_DEMO_LOGIN', true),
        'total_cases' => $totalCases,
        'timestamp' => iso_now(),
    ]);
} catch (Throwable $e) {
    json_response([
        'ok' => false,
        'status' => 'degraded',
        'error' => 'Database connection check failed. Verify config.php credentials.',
    ], 500);
}
