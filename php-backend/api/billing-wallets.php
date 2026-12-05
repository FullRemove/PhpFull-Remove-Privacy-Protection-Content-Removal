<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';

$method = require_method('GET', 'POST');
$user = require_active_user();
$pdo = db();
ensure_payment_links_schema($pdo);

if ($method === 'GET') {
    json_response([
        'ok' => true,
        'wallets' => fetch_clinic_wallets($pdo),
        'system_controls' => fetch_system_controls($pdo),
        'can_manage' => can_manage_clinic_wallets((string) ($user['role'] ?? 'customer')),
        'can_manage_system_controls' => can_manage_system_controls((string) ($user['role'] ?? 'customer'), resolve_platform_role($user)),
    ]);
}

$role = (string) ($user['role'] ?? 'customer');
if (!can_manage_clinic_wallets($role)) {
    write_audit_log(
        $user['email'],
        'wallet_config_denied',
        'clinic_wallets',
        'default',
        'Central Operations',
        ['role' => $role],
        ['actor_role' => $role, 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response([
        'error' => 'Only core administrators (Owner or Admin) may update ZainCash, QiCard, and FIB wallets.',
    ], 403);
}

$body = read_json_body();
$validated = sanitize_wallet_config_input($body);
if (empty($validated['ok'])) {
    json_response(['error' => (string) ($validated['error'] ?? 'Invalid wallet configuration.')], 400);
}

$cfg = $validated['config'];
$now = iso_now();

$upsert = $pdo->prepare(
    'INSERT INTO `clinic_wallets`
     (`id`, `zaincash_wallet`, `zaincash_label`, `qicard_wallet`, `qicard_label`, `fib_wallet`, `fib_label`, `default_currency`, `instructions`, `updated_by`, `updated_at`)
     VALUES ("default", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       zaincash_wallet = VALUES(zaincash_wallet),
       zaincash_label = VALUES(zaincash_label),
       qicard_wallet = VALUES(qicard_wallet),
       qicard_label = VALUES(qicard_label),
       fib_wallet = VALUES(fib_wallet),
       fib_label = VALUES(fib_label),
       default_currency = VALUES(default_currency),
       instructions = VALUES(instructions),
       updated_by = VALUES(updated_by),
       updated_at = VALUES(updated_at)'
);
$upsert->execute([
    $cfg['zaincash_wallet'],
    $cfg['zaincash_label'],
    $cfg['qicard_wallet'],
    $cfg['qicard_label'],
    $cfg['fib_wallet'],
    $cfg['fib_label'],
    $cfg['default_currency'],
    $cfg['instructions'],
    $user['email'],
    $now,
]);

write_audit_log(
    $user['email'],
    'clinic_wallets_updated',
    'clinic_wallets',
    'default',
    'Full Remove Billing',
    [
        'has_zaincash' => $cfg['zaincash_wallet'] !== '',
        'has_qicard' => $cfg['qicard_wallet'] !== '',
        'has_fib' => $cfg['fib_wallet'] !== '',
    ],
    ['actor_role' => $role, 'category' => 'payment_billing', 'severity' => 'warning', 'outcome' => 'success']
);

json_response([
    'ok' => true,
    'wallets' => fetch_clinic_wallets($pdo),
]);
