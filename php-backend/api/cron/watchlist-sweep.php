<?php
declare(strict_types=1);

/**
 * Full Remove — Secret-Token-Protected Automated Watchlist Cron Endpoint
 *
 * Supports two Hostinger execution modes:
 *   1. Hostinger hPanel Cron Jobs (PHP CLI):
 *        /usr/bin/php /home/USER/domains/YOURDOMAIN/public_html/api/cron/watchlist-sweep.php
 *   2. External / Scheduled HTTP Trigger (GET or POST):
 *        curl -fsS -X POST "https://YOURDOMAIN/api/cron/watchlist-sweep.php" -H "X-Cron-Token: YOUR_CRON_SECRET"
 *
 * Security:
 *   - HTTP calls require non-empty CRON_SECRET in config.php / config.local.php and constant-time header matching.
 *   - Secret tokens in URL query strings are intentionally rejected so credentials never enter access logs.
 *   - Probes only public http(s) URLs through SSRF-hardened check_url_availability_safe().
 *   - Dispatches SMTP reappearance email alerts when previously removed content returns online.
 */

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';

$isCli = PHP_SAPI === 'cli';
$limit = 50;

if ($isCli) {
    $actor = 'cron@cli';
    $triggerMode = 'cli';
} else {
    $method = require_method('GET', 'POST');

    $configuredSecret = trim((string) cfg('CRON_SECRET', ''));
    if ($configuredSecret === '') {
        json_response([
            'ok' => false,
            'error' => 'Cron HTTP trigger is disabled until CRON_SECRET is configured in config.php or config.local.php.',
        ], 503);
    }

    $providedToken = get_header_value('X-Cron-Token');
    if ($providedToken === '') {
        $authHeader = get_header_value('Authorization');
        if (preg_match('/^Bearer\s+(.+)$/i', $authHeader, $m)) {
            $providedToken = trim($m[1]);
        }
    }

    if ($providedToken === '' || !hash_equals($configuredSecret, $providedToken)) {
        write_audit_log(
            get_client_ip(),
            'cron_auth_denied',
            'cron',
            'watchlist_sweep',
            'Watchlist Cron',
            ['method' => $method],
            ['actor_role' => 'anonymous', 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
        );
        json_response([
            'ok' => false,
            'error' => 'Invalid or missing X-Cron-Token / Authorization Bearer credential.',
        ], 403);
    }

    if (isset($_GET['limit'])) {
        $limit = max(1, min(50, (int) $_GET['limit']));
    }
    $actor = 'cron@http';
    $triggerMode = 'http';
}

$sweep = execute_watchlist_sweep($actor, null, true, $limit);

$payload = [
    'ok' => true,
    'trigger' => $triggerMode,
    'summary' => $sweep['summary'],
    'emails_sent' => $sweep['emails_sent'],
    'email_errors' => $sweep['email_errors'],
    'checked_at' => $sweep['checked_at'],
    'results' => $sweep['results'],
];

if ($isCli) {
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . PHP_EOL;
    exit(0);
}

json_response($payload, 200);
