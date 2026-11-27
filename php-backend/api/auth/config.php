<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('GET');

json_response([
    'ok' => true,
    'demo_login_enabled' => (bool) cfg('ALLOW_DEMO_LOGIN', true),
    'smtp_configured' => is_smtp_configured(),
    'realtime_mode' => 'polling',
]);
