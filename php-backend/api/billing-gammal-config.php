<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/gammal.php';
require_method('GET');

$projectId = gammal_normalize_project_id((string) cfg('GAMMAL_PROJECT_ID', ''));
$currency = strtoupper(trim((string) cfg('GAMMAL_CURRENCY', 'USD')));
$noFees = (bool) cfg('GAMMAL_NO_FEES', false);
$publicKeyUrl = trim((string) cfg('GAMMAL_PUBLIC_KEY_URL', 'https://api.gammal.tech/api/token/public-key.php'));
$verifyUrl = trim((string) cfg('GAMMAL_VERIFY_URL', 'https://api.gammal.tech/sdk/pay/link/verify.php'));
$publicKeyPem = $projectId !== '' ? (string) (gammal_fetch_public_key(2) ?? '') : '';
$controls = fetch_system_controls(db());

json_response([
    'ok' => true,
    'configured' => $projectId !== '',
    'enabled' => !empty($controls['payment_methods']['gammal_tech']),
    'project_id' => $projectId,
    'currency' => $currency === '' ? 'EGP' : $currency,
    'no_fees' => $noFees,
    'public_key' => $publicKeyPem,
    'public_key_url' => $publicKeyUrl !== '' ? $publicKeyUrl : 'https://api.gammal.tech/api/token/public-key.php',
    'verify_url' => $verifyUrl !== '' ? $verifyUrl : 'https://api.gammal.tech/sdk/pay/link/verify.php',
    'setup' => gammal_dashboard_setup_values(),
]);
