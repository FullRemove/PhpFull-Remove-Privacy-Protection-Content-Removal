<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('GET');

$expectedTables = [
    'users',
    'sessions',
    'auth_codes',
    'rate_limits',
    'inquiries',
    'cases',
    'case_evidence',
    'case_activity',
    'case_messages',
    'case_submissions',
    'case_verifications',
    'notifications',
    'invoices',
    'payments',
    'support_tickets',
    'support_messages',
    'data_requests',
    'staff_members',
    'staff_invitations',
    'platform_roles',
    'audit_logs',
    'visitor_sessions',
];

$extensions = [
    'pdo_mysql' => extension_loaded('pdo_mysql'),
    'openssl' => extension_loaded('openssl'),
    'json' => extension_loaded('json'),
    'mbstring' => extension_loaded('mbstring'),
    'curl' => extension_loaded('curl'),
];

$rootDir = dirname(__DIR__);
$vaultDir = get_vault_dir();
$storageWritable = is_dir($vaultDir) && is_writable($vaultDir);
$configConfigured = !is_config_placeholder();
$htaccessPresent = is_file($rootDir . '/.htaccess');
$cipherReady = extension_loaded('openssl') && in_array('aes-256-gcm', openssl_get_cipher_methods(), true);

$dbConnected = false;
$schemaReady = false;
$missingTables = $expectedTables;
$totalCases = 0;
$dbHint = null;

try {
    $pdo = db();
    $dbConnected = true;
    $existingTables = array_map(
        static fn($name): string => strtolower((string) $name),
        $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN)
    );
    $missingTables = array_values(array_diff($expectedTables, $existingTables));
    $schemaReady = count($missingTables) === 0;
    if ($schemaReady || in_array('cases', $existingTables, true)) {
        $totalCases = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
    }
} catch (Throwable $e) {
    if ($e instanceof PDOException && (string) ($e->getCode() ?? '') === '42S02') {
        $dbHint = 'Database connected, but schema tables are missing. Import schema.sql via Hostinger phpMyAdmin.';
    } elseif (!$configConfigured) {
        $dbHint = 'Update DB_NAME, DB_USER, and DB_PASS in public_html/config.php (still using placeholder values).';
    } else {
        $dbHint = 'Database connection failed. Verify DB_HOST, DB_NAME, DB_USER, and DB_PASS in config.php.';
    }
}

$allReady = version_compare(PHP_VERSION, '8.0.0', '>=')
    && $extensions['pdo_mysql']
    && $extensions['openssl']
    && $extensions['json']
    && $dbConnected
    && $schemaReady
    && $storageWritable;

$posture = compute_security_posture();

json_response([
    'ok' => $allReady,
    'status' => $allReady ? 'healthy' : 'degraded',
    'runtime' => 'php-mysql',
    'php_version' => PHP_VERSION,
    'php_supported' => version_compare(PHP_VERSION, '8.0.0', '>='),
    'extensions' => $extensions,
    'config_configured' => $configConfigured,
    'config_local_present' => $posture['config_local_present'],
    'db_connected' => $dbConnected,
    'schema_ready' => $schemaReady,
    'missing_tables' => $missingTables,
    'vault_writable' => $storageWritable,
    'storage_writable' => $storageWritable,
    'cipher_ready' => $cipherReady,
    'htaccess_present' => $htaccessPresent,
    'smtp_configured' => $posture['smtp_configured'],
    'cron_secret_configured' => $posture['cron_secret_configured'],
    'demo_login_enabled' => $posture['demo_login_enabled'],
    'dev_login_code_enabled' => $posture['dev_login_code_enabled'],
    'security_posture' => $posture,
    'realtime_mode' => 'polling',
    'total_cases' => $totalCases,
    'hint' => $allReady ? null : ($dbHint ?? (!$schemaReady ? 'Import schema.sql into your Hostinger MySQL database.' : (!$storageWritable ? 'Ensure public_html/vault/ has 755 permissions.' : null))),
    'timestamp' => iso_now(),
], $allReady ? 200 : 500);
