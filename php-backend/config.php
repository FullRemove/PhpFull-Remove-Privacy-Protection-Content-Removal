<?php
declare(strict_types=1);

/**
 * Full Remove — Server Configuration (Hostinger PHP 8+ & MySQL)
 *
 * SECURITY:
 * - Never expose this file to the browser (blocked via .htaccess and direct-access guard below).
 * - Fill in your Hostinger MySQL credentials from hPanel -> Databases -> Management.
 * - Tip: you may place overrides in a sibling `config.local.php` (also blocked by .htaccess)
 *   so future `dist/` uploads never overwrite your live credentials.
 * - Keep GEMINI_API_KEY, VAULT_KEY, and SMTP_PASS strictly server-side here.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'config.php') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Direct access to config.php is forbidden.');
}

return [
    // MySQL Database Credentials (Hostinger hPanel -> Databases)
    'DB_HOST' => 'localhost',
    'DB_PORT' => '3306',
    'DB_NAME' => 'u356028330_fremove',
    'DB_USER' => 'u356028330_fremove',
    'DB_PASS' => '',
    'DB_CHARSET' => 'utf8mb4',

    // Server-side API Keys (never exposed to frontend JavaScript)
    'GEMINI_API_KEY' => '',

    // AES-256-GCM Evidence Vault Passphrase (recommended: 32+ random characters)
    // If left blank, a random master key is automatically generated in /vault/.master.key
    'VAULT_KEY' => '',

    // Optional SMTP Settings for Email OTP Codes & Reappearance Alerts (Hostinger Email: smtp.hostinger.com:465)
    'SMTP_HOST' => '',
    'SMTP_PORT' => 465,
    'SMTP_SECURE' => true,
    'SMTP_USER' => '',
    'SMTP_PASS' => '',
    'FROM_EMAIL' => '',

    // Automated Watchlist Cron Security & Staff Alert Recipients
    // Set CRON_SECRET (32+ random characters) if triggering /api/cron/watchlist-sweep.php via HTTP/cURL.
    // CLI execution via Hostinger hPanel Cron Jobs runs directly without HTTP tokens.
    'CRON_SECRET' => '',
    // Optional comma-separated staff emails notified alongside fullremove2026@gmail.com and contact@fremove.com
    'ALERT_STAFF_EMAILS' => '',
    // Optional public base URL for transactional email deep links (auto-detected from domain when empty)
    'APP_URL' => '',

    // Set to false before launching publicly in production
    'ALLOW_DEV_LOGIN_CODE' => true,

    // Gammal Tech Payment Gateway (my.gammal.tech -> Edit Project)
    'GAMMAL_PROJECT_ID' => '',
    'GAMMAL_CURRENCY' => 'USD',
    'GAMMAL_NO_FEES' => false,
    'GAMMAL_VERIFY_URL' => 'https://api.gammal.tech/sdk/pay/link/verify.php',
    'GAMMAL_PUBLIC_KEY_URL' => 'https://api.gammal.tech/api/token/public-key.php',
    'GAMMAL_PUBLIC_KEY_PEM' => '',

    // Encrypted evidence vault directory (absolute path or relative to public_html)
    'VAULT_DIR' => __DIR__ . '/vault',
];
