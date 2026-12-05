<?php
declare(strict_types=1);

/**
 * Full Remove — Core PHP 8+ Bootstrap, PDO MySQL, Auth Sessions, Vault & Security Helpers
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'bootstrap.php') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . '/audit.php';

if (!function_exists('mb_strlen')) {
    function mb_strlen(string $string, ?string $encoding = null): int
    {
        return strlen($string);
    }
}

if (!function_exists('mb_substr')) {
    function mb_substr(string $string, int $start, ?int $length = null, ?string $encoding = null): string
    {
        return $length === null ? substr($string, $start) : substr($string, $start, $length);
    }
}

if (!function_exists('mb_strtolower')) {
    function mb_strtolower(string $string, ?string $encoding = null): string
    {
        return strtolower($string);
    }
}

function app_config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $baseDir = dirname(__DIR__, 2);
        $parentDir = dirname($baseDir);
        $rootConfig = $baseDir . '/config.php';
        $localConfig = $baseDir . '/config.local.php';
        $webRootLocalConfig = basename($baseDir) === 'php-backend' ? ($parentDir . '/config.local.php') : '';
        $cfg = file_exists($rootConfig) ? require $rootConfig : [];
        if (!is_array($cfg)) {
            $cfg = [];
        }
        if (file_exists($localConfig)) {
            $override = require $localConfig;
            if (is_array($override)) {
                $cfg = array_merge($cfg, $override);
            }
        }
        if ($webRootLocalConfig !== '' && file_exists($webRootLocalConfig)) {
            $rootOverride = require $webRootLocalConfig;
            if (is_array($rootOverride)) {
                $cfg = array_merge($cfg, $rootOverride);
            }
        }
        $envKeys = [
            'DB_HOST',
            'DB_PORT',
            'DB_NAME',
            'DB_USER',
            'DB_PASS',
            'DB_CHARSET',
            'GEMINI_API_KEY',
            'VAULT_KEY',
            'SMTP_HOST',
            'SMTP_PORT',
            'SMTP_SECURE',
            'SMTP_USER',
            'SMTP_PASS',
            'FROM_EMAIL',
            'CRON_SECRET',
            'ALERT_STAFF_EMAILS',
            'APP_URL',
            'GAMMAL_PROJECT_ID',
            'GAMMAL_CURRENCY',
        ];
        foreach ($envKeys as $envKey) {
            $envVal = getenv($envKey);
            if ($envVal !== false && trim((string) $envVal) !== '') {
                $cfg[$envKey] = trim((string) $envVal);
            }
        }
    }
    return $cfg;
}

function cfg(string $key, mixed $default = ''): mixed
{
    $all = app_config();
    return $all[$key] ?? $default;
}

function is_config_placeholder(): bool
{
    $dbName = trim((string) cfg('DB_NAME', ''));
    $dbUser = trim((string) cfg('DB_USER', ''));
    $dbPass = (string) cfg('DB_PASS', '');
    return $dbName === ''
        || $dbName === 'u000000000_fullremove'
        || $dbUser === ''
        || $dbUser === 'u000000000_admin'
        || trim($dbPass) === '';
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (!extension_loaded('pdo_mysql')) {
        throw new RuntimeException('PHP pdo_mysql extension is not enabled on this server.');
    }

    $host = (string) cfg('DB_HOST', 'localhost');
    $port = (string) cfg('DB_PORT', '3306');
    $name = (string) cfg('DB_NAME', '');
    $user = (string) cfg('DB_USER', '');
    $pass = (string) cfg('DB_PASS', '');
    $charset = (string) cfg('DB_CHARSET', 'utf8mb4');

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $host, $port, $name, $charset);
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function send_security_headers(): void
{
    if (!headers_sent()) {
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: strict-origin-when-cross-origin');
    }
}

function json_response(array $payload, int $status = 200): void
{
    send_security_headers();
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store, no-cache, must-revalidate');
    }
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

set_exception_handler(static function (Throwable $e): void {
    error_log('[Full Remove PHP] ' . $e->getMessage());
    $msg = 'Server error while processing request.';
    if ($e instanceof PDOException) {
        $sqlState = (string) ($e->getCode() ?? '');
        if ($sqlState === '42S02' || str_contains($e->getMessage(), '42S02')) {
            $msg = 'Database tables are not initialized. Import schema.sql into Hostinger phpMyAdmin.';
        } elseif (is_config_placeholder()) {
            $msg = 'Database credentials in config.php are still set to placeholder values.';
        } else {
            $msg = 'Database connection failed. Verify DB_HOST, DB_NAME, DB_USER, and DB_PASS in config.php.';
        }
    } elseif ($e instanceof RuntimeException && str_contains($e->getMessage(), 'pdo_mysql')) {
        $msg = $e->getMessage();
    }
    json_response(['ok' => false, 'error' => $msg], 500);
});

function require_method(string ...$allowed): string
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($method === 'OPTIONS') {
        send_security_headers();
        http_response_code(204);
        exit;
    }
    if (!in_array($method, $allowed, true)) {
        json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }
    return $method;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function iso_now(?int $timestamp = null): string
{
    $ts = $timestamp ?? time();
    return gmdate('Y-m-d\TH:i:s.000\Z', $ts);
}

function uuid_short(string $prefix = ''): string
{
    return $prefix . substr(bin2hex(random_bytes(8)), 0, 8);
}

function get_client_ip(): string
{
    $forwarded = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
    $parts = explode(',', $forwarded);
    return trim($parts[0]);
}

function is_https_request(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    $proto = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    return str_contains($proto, 'https');
}

function check_rate_limit(string $bucket, int $maxRequests, int $windowSeconds): bool
{
    $ip = get_client_ip();
    $key = substr($bucket . ':' . ($ip !== '' ? $ip : 'unknown'), 0, 191);
    $now = time();

    try {
        $pdo = db();
        $stmt = $pdo->prepare('SELECT timestamps_json FROM rate_limits WHERE bucket_key = ?');
        $stmt->execute([$key]);
        $row = $stmt->fetch();

        $timestamps = [];
        if ($row && is_string($row['timestamps_json'])) {
            $decoded = json_decode($row['timestamps_json'], true);
            if (is_array($decoded)) {
                foreach ($decoded as $ts) {
                    if (is_int($ts) && ($now - $ts) < $windowSeconds) {
                        $timestamps[] = $ts;
                    }
                }
            }
        }

        if (count($timestamps) >= $maxRequests) {
            return false;
        }

        $timestamps[] = $now;
        $upsert = $pdo->prepare(
            'INSERT INTO rate_limits (bucket_key, timestamps_json, updated_at)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE timestamps_json = VALUES(timestamps_json), updated_at = VALUES(updated_at)'
        );
        $upsert->execute([$key, json_encode($timestamps), $now]);
        return true;
    } catch (Throwable) {
        return true;
    }
}

function get_header_value(string $headerName): string
{
    $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $headerName));
    $val = (string) ($_SERVER[$serverKey] ?? $_SERVER['REDIRECT_' . $serverKey] ?? '');
    if ($val === '' && function_exists('getallheaders')) {
        $needle = strtolower($headerName);
        foreach (getallheaders() as $name => $headerVal) {
            if (strtolower((string) $name) === $needle) {
                $val = (string) $headerVal;
                break;
            }
        }
    }
    return trim($val);
}

function get_bearer_or_cookie_token(): string
{
    if (!empty($_COOKIE['fr_session'])) {
        return trim((string) $_COOKIE['fr_session']);
    }
    $authHeader = get_header_value('Authorization');
    if ($authHeader === '') {
        $authHeader = get_header_value('X-Authorization');
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($authHeader), $m)) {
        return trim($m[1]);
    }
    return '';
}

function set_session_cookie(string $token): void
{
    $secure = is_https_request();
    $options = [
        'expires' => time() + (7 * 86400),
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => $secure ? 'None' : 'Lax',
    ];
    setcookie('fr_session', $token, $options);
}

function clear_session_cookie(): void
{
    $secure = is_https_request();
    $options = [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => $secure ? 'None' : 'Lax',
    ];
    setcookie('fr_session', '', $options);
}

function normalize_kyc_status(?string $raw): string
{
    $clean = strtolower(trim((string) $raw));
    if ($clean === 'verified' || $clean === 'rejected' || $clean === 'pending') {
        return $clean;
    }
    return 'pending';
}

function format_kyc_summary(array $row): array
{
    $out = [
        'email' => (string) ($row['email'] ?? ''),
        'kyc_status' => normalize_kyc_status($row['kyc_status'] ?? 'pending'),
        'kyc_note' => (string) ($row['kyc_note'] ?? ''),
        'kyc_reviewed_by' => (string) ($row['kyc_reviewed_by'] ?? ''),
        'kyc_reviewed_at' => (string) ($row['kyc_reviewed_at'] ?? ''),
        'id_document_name' => (string) ($row['id_document_name'] ?? ''),
        'id_document_uploaded_at' => (string) ($row['id_document_uploaded_at'] ?? ''),
        'has_id_document_file' => !empty($row['id_document_vault_id']),
        'id_document_mime' => (string) ($row['id_document_mime'] ?? ''),
        'id_document_size_bytes' => isset($row['id_document_size_bytes']) && $row['id_document_size_bytes'] !== null ? (int) $row['id_document_size_bytes'] : null,
        'face_photo_name' => (string) ($row['face_photo_name'] ?? ''),
        'face_photo_uploaded_at' => (string) ($row['face_photo_uploaded_at'] ?? ''),
        'has_face_photo_file' => !empty($row['face_photo_vault_id']),
        'face_photo_mime' => (string) ($row['face_photo_mime'] ?? ''),
        'face_photo_size_bytes' => isset($row['face_photo_size_bytes']) && $row['face_photo_size_bytes'] !== null ? (int) $row['face_photo_size_bytes'] : null,
    ];
    return $out;
}

function format_user_row(?array $row): ?array
{
    if (!$row) {
        return null;
    }
    $user = [
        'email' => $row['email'],
        'name' => $row['name'],
        'phone' => $row['phone'] ?? '',
        'role' => $row['role'],
        'access_status' => $row['access_status'] ?? 'active',
        'kyc_status' => normalize_kyc_status($row['kyc_status'] ?? 'pending'),
        'has_id_document_file' => !empty($row['id_document_vault_id']),
        'has_face_photo_file' => !empty($row['face_photo_vault_id']),
        'created_at' => $row['created_at'],
    ];
    if (!empty($row['workspace_name'])) {
        $user['workspace_name'] = $row['workspace_name'];
    }
    if (!empty($row['id_document_name'])) {
        $user['id_document_name'] = $row['id_document_name'];
    }
    if (!empty($row['id_document_uploaded_at'])) {
        $user['id_document_uploaded_at'] = $row['id_document_uploaded_at'];
    }
    if (!empty($row['id_document_mime'])) {
        $user['id_document_mime'] = $row['id_document_mime'];
    }
    if (isset($row['id_document_size_bytes']) && $row['id_document_size_bytes'] !== null) {
        $user['id_document_size_bytes'] = (int) $row['id_document_size_bytes'];
    }
    if (!empty($row['face_photo_name'])) {
        $user['face_photo_name'] = $row['face_photo_name'];
    }
    if (!empty($row['face_photo_uploaded_at'])) {
        $user['face_photo_uploaded_at'] = $row['face_photo_uploaded_at'];
    }
    if (!empty($row['face_photo_mime'])) {
        $user['face_photo_mime'] = $row['face_photo_mime'];
    }
    if (isset($row['face_photo_size_bytes']) && $row['face_photo_size_bytes'] !== null) {
        $user['face_photo_size_bytes'] = (int) $row['face_photo_size_bytes'];
    }
    if (!empty($row['kyc_note'])) {
        $user['kyc_note'] = $row['kyc_note'];
    }
    if (!empty($row['kyc_reviewed_by'])) {
        $user['kyc_reviewed_by'] = $row['kyc_reviewed_by'];
    }
    if (!empty($row['kyc_reviewed_at'])) {
        $user['kyc_reviewed_at'] = $row['kyc_reviewed_at'];
    }
    return $user;
}

function get_session_user(): ?array
{
    $token = get_bearer_or_cookie_token();
    if ($token === '') {
        return null;
    }
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT u.* FROM sessions s
         INNER JOIN users u ON u.email = s.user_email
         WHERE s.token = ? AND s.expires_at > ?
         LIMIT 1'
    );
    $stmt->execute([$token, time()]);
    $row = $stmt->fetch();
    return format_user_row($row ?: null);
}

function require_active_user(): array
{
    $user = get_session_user();
    if (!$user) {
        json_response(['error' => 'Authentication required.'], 401);
    }
    if (($user['access_status'] ?? 'active') === 'suspended') {
        write_audit_log(
            $user['email'],
            'access_denied_suspended',
            'auth',
            $user['email'],
            get_customer_workspace_name($user['email']),
            ['reason' => 'account_suspended'],
            ['actor_role' => $user['role'], 'outcome' => 'denied', 'severity' => 'warning']
        );
        json_response(['error' => 'Workspace access is currently suspended by Central Operations.'], 403);
    }
    return $user;
}

function require_staff(): array
{
    $user = get_session_user();
    if (!$user) {
        json_response(['error' => 'Authentication required.'], 401);
    }
    if (!in_array($user['role'], ['owner', 'admin', 'analyst', 'viewer'], true)) {
        write_audit_log(
            $user['email'],
            'staff_access_denied',
            'security_role',
            $user['email'],
            get_customer_workspace_name($user['email']),
            ['role' => $user['role']],
            ['actor_role' => $user['role'], 'outcome' => 'denied', 'severity' => 'warning']
        );
        json_response(['error' => 'Staff authorization required.'], 403);
    }
    return $user;
}

function is_core_admin_email(string $rawEmail): bool
{
    $email = strtolower(trim($rawEmail));
    return $email === 'fullremove2026@gmail.com';
}

function create_session_for_email(string $rawEmail): array
{
    $email = strtolower(trim($rawEmail));
    $pdo = db();
    $isCoreAdmin = is_core_admin_email($email);

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
    $uStmt->execute([$email]);
    $userRow = $uStmt->fetch();

    if (!$userRow) {
        $sStmt = $pdo->prepare('SELECT display_name, role FROM staff_members WHERE LOWER(email) = ? LIMIT 1');
        $sStmt->execute([$email]);
        $staffMatch = $sStmt->fetch();

        $isStaffDomain = str_ends_with($email, '@fremove.com');
        $role = $isCoreAdmin ? 'owner' : ($staffMatch ? $staffMatch['role'] : ($isStaffDomain ? 'admin' : 'customer'));
        $localPart = explode('@', $email)[0] ?? $email;
        $displayName = $staffMatch['display_name'] ?? ($isCoreAdmin ? 'Full Remove Core Admin' : str_replace(['.', '_', '-'], ' ', $localPart));
        $now = iso_now();

        $ins = $pdo->prepare(
            'INSERT INTO users (email, name, phone, workspace_name, access_status, role, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->execute([
            $email,
            $displayName,
            '',
            $role === 'customer' ? ($displayName . ' Protection') : 'Full Remove Operations',
            'active',
            $role,
            $now,
        ]);

        $uStmt->execute([$email]);
        $userRow = $uStmt->fetch();
    } elseif ($isCoreAdmin && (($userRow['role'] ?? '') !== 'owner' || ($userRow['access_status'] ?? 'active') !== 'active')) {
        $upd = $pdo->prepare('UPDATE users SET role = ?, access_status = ? WHERE email = ?');
        $upd->execute(['owner', 'active', $email]);
        $uStmt->execute([$email]);
        $userRow = $uStmt->fetch();
    }

    if ($isCoreAdmin) {
        $staffId = 'staff-core-admin';
        $roleId = 'pr-core-admin';
        $displayName = (string) ($userRow['name'] ?? 'Full Remove Core Admin');
        $pdo->prepare(
            'INSERT INTO staff_members (id, email, display_name, role, status)
             VALUES (?, ?, ?, "owner", "active")
             ON DUPLICATE KEY UPDATE role = "owner", status = "active"'
        )->execute([$staffId, $email, $displayName]);
        $pdo->prepare(
            'INSERT INTO platform_roles (id, email, role, status, granted_by, created_at)
             VALUES (?, ?, "operations_admin", "active", "system", ?)
             ON DUPLICATE KEY UPDATE role = "operations_admin", status = "active"'
        )->execute([$roleId, $email, iso_now()]);
    }

    $token = bin2hex(random_bytes(24));
    $now = iso_now();
    $expiresAt = time() + (7 * 86400);

    $sessStmt = $pdo->prepare(
        'INSERT INTO sessions (token, user_email, expires_at, created_at) VALUES (?, ?, ?, ?)'
    );
    $sessStmt->execute([$token, $email, $expiresAt, $now]);

    return [
        'token' => $token,
        'user' => format_user_row($userRow),
    ];
}

function get_customer_workspace_name(string $email): string
{
    $pdo = db();
    $stmt = $pdo->prepare('SELECT workspace_name, name FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([strtolower(trim($email))]);
    $row = $stmt->fetch();
    if (!$row) {
        return $email;
    }
    return (string) ($row['workspace_name'] ?: $row['name'] ?: $email);
}


function add_notification(string $userEmail, string $title, string $body): array
{
    $notif = [
        'id' => uuid_short('not-'),
        'user_email' => strtolower(trim($userEmail)),
        'title' => $title,
        'body' => $body,
        'read' => false,
        'created_at' => iso_now(),
    ];
    $pdo = db();
    $stmt = $pdo->prepare(
        'INSERT INTO notifications (id, user_email, title, body, is_read, created_at)
         VALUES (?, ?, ?, ?, 0, ?)'
    );
    $stmt->execute([
        $notif['id'],
        $notif['user_email'],
        $notif['title'],
        $notif['body'],
        $notif['created_at'],
    ]);
    return $notif;
}

function get_vault_dir(): string
{
    $dir = (string) cfg('VAULT_DIR', dirname(__DIR__, 2) . '/vault');
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    return rtrim($dir, '/\\');
}

function get_vault_master_key(): string
{
    $vaultDir = get_vault_dir();
    $envSecret = trim((string) cfg('VAULT_KEY', ''));
    if ($envSecret !== '') {
        return hash('sha256', $envSecret, true);
    }
    $keyPath = $vaultDir . '/.master.key';
    if (file_exists($keyPath)) {
        $hex = trim((string) file_get_contents($keyPath));
        if (preg_match('/^[0-9a-f]{64}$/i', $hex)) {
            $bin = hex2bin($hex);
            if ($bin !== false) {
                return $bin;
            }
        }
    }
    $generated = random_bytes(32);
    file_put_contents($keyPath, bin2hex($generated));
    @chmod($keyPath, 0600);
    return $generated;
}

function resolve_vault_file_path(string $evidenceId): ?string
{
    $safeId = preg_replace('/[^a-zA-Z0-9_-]/', '', basename($evidenceId));
    if ($safeId === '') {
        return null;
    }
    $vaultDir = realpath(get_vault_dir());
    if ($vaultDir === false) {
        return null;
    }
    $target = $vaultDir . DIRECTORY_SEPARATOR . $safeId . '.enc';
    $parentReal = realpath(dirname($target));
    if ($parentReal !== $vaultDir) {
        return null;
    }
    return $target;
}

function encrypt_and_store_vault_file(string $evidenceId, string $plainBytes): bool
{
    $targetPath = resolve_vault_file_path($evidenceId);
    if ($targetPath === null) {
        return false;
    }
    $key = get_vault_master_key();
    $iv = random_bytes(12);
    $tag = '';
    $ciphertext = openssl_encrypt($plainBytes, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, '', 16);
    if ($ciphertext === false || strlen($tag) !== 16) {
        return false;
    }
    $combined = $iv . $tag . $ciphertext;
    $tmpPath = $targetPath . '.tmp';
    if (file_put_contents($tmpPath, $combined) === false) {
        return false;
    }
    return rename($tmpPath, $targetPath);
}

function read_and_decrypt_vault_file(string $evidenceId): ?string
{
    $targetPath = resolve_vault_file_path($evidenceId);
    if ($targetPath === null || !is_file($targetPath)) {
        return null;
    }
    $combined = file_get_contents($targetPath);
    if (!is_string($combined) || strlen($combined) < 28) {
        return null;
    }
    $iv = substr($combined, 0, 12);
    $tag = substr($combined, 12, 16);
    $ciphertext = substr($combined, 28);
    $key = get_vault_master_key();
    $plain = openssl_decrypt($ciphertext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    return $plain === false ? null : $plain;
}

function delete_vault_file(string $evidenceId): bool
{
    $targetPath = resolve_vault_file_path($evidenceId);
    if ($targetPath === null || !is_file($targetPath)) {
        return false;
    }
    return @unlink($targetPath);
}

const MAX_EVIDENCE_UPLOAD_BYTES = 26214400; // 25 MB
const MAX_KYC_UPLOAD_BYTES = 10485760; // 10 MB
const MAX_RECEIPT_UPLOAD_BYTES = 15728640; // 15 MB

function sanitize_upload_filename(string $rawName, string $fallback = 'upload.bin'): string
{
    $base = trim(basename(str_replace('\\', '/', $rawName)));
    $cleaned = ltrim((string) preg_replace('/[^a-zA-Z0-9._-]/', '_', $base), '_');
    if ($cleaned === '' || $cleaned === '.' || $cleaned === '..') {
        return $fallback;
    }
    return substr($cleaned, 0, 160);
}

function detect_upload_mime(string $bytes, string $clientMime): string
{
    if (function_exists('finfo_open')) {
        $finfo = @finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $detected = @finfo_buffer($finfo, $bytes);
            @finfo_close($finfo);
            if (is_string($detected) && $detected !== '' && $detected !== 'application/octet-stream') {
                return strtolower(trim($detected));
            }
        }
    }
    return strtolower(trim($clientMime));
}

function validate_evidence_upload(string $fileName, string $mime, int $size): array
{
    $cleanName = strtolower(trim($fileName));
    $ext = str_contains($cleanName, '.') ? strtolower((string) pathinfo($cleanName, PATHINFO_EXTENSION)) : '';
    $m = strtolower(trim($mime));

    $normalizedMime = null;
    if ($m === 'application/pdf' || $ext === 'pdf') {
        $normalizedMime = 'application/pdf';
    } elseif ($m === 'image/png' || $ext === 'png') {
        $normalizedMime = 'image/png';
    } elseif ($m === 'image/jpeg' || $m === 'image/jpg' || $ext === 'jpg' || $ext === 'jpeg') {
        $normalizedMime = 'image/jpeg';
    } elseif ($m === 'video/mp4' || $ext === 'mp4') {
        $normalizedMime = 'video/mp4';
    } elseif ($m === 'video/webm' || $ext === 'webm') {
        $normalizedMime = 'video/webm';
    } elseif ($m === 'video/quicktime' || $ext === 'mov') {
        $normalizedMime = 'video/quicktime';
    }

    if ($normalizedMime === null) {
        return ['ok' => false, 'error' => 'Unsupported evidence file type. Upload PDF, JPEG, PNG, MP4, WebM, or MOV.'];
    }
    if ($size < 0 || $size > MAX_EVIDENCE_UPLOAD_BYTES) {
        return ['ok' => false, 'error' => 'Uploaded evidence file exceeds 25 MB maximum limit.'];
    }
    return ['ok' => true, 'mime' => $normalizedMime];
}

function validate_receipt_upload(string $fileName, string $mime, int $size): array
{
    $cleanName = strtolower(trim($fileName));
    $ext = str_contains($cleanName, '.') ? strtolower((string) pathinfo($cleanName, PATHINFO_EXTENSION)) : '';
    $m = strtolower(trim($mime));

    $normalizedMime = null;
    if ($m === 'application/pdf' || $ext === 'pdf') {
        $normalizedMime = 'application/pdf';
    } elseif ($m === 'image/png' || $ext === 'png') {
        $normalizedMime = 'image/png';
    } elseif ($m === 'image/jpeg' || $m === 'image/jpg' || $ext === 'jpg' || $ext === 'jpeg') {
        $normalizedMime = 'image/jpeg';
    } elseif ($m === 'image/webp' || $ext === 'webp') {
        $normalizedMime = 'image/webp';
    }

    if ($normalizedMime === null) {
        return ['ok' => false, 'error' => 'Receipt must be a PNG, JPG, WebP image or PDF document.'];
    }
    if ($size <= 0 || $size > MAX_RECEIPT_UPLOAD_BYTES) {
        return ['ok' => false, 'error' => 'Uploaded receipt file must be between 1 byte and 15 MB.'];
    }
    return ['ok' => true, 'mime' => $normalizedMime];
}

function validate_kyc_upload(string $fileName, string $mime, int $size, string $slot): array
{
    $cleanName = strtolower(trim($fileName));
    $ext = str_contains($cleanName, '.') ? strtolower((string) pathinfo($cleanName, PATHINFO_EXTENSION)) : '';
    $m = strtolower(trim($mime));

    $normalizedMime = null;
    if ($slot === 'id_document' && ($m === 'application/pdf' || $ext === 'pdf')) {
        $normalizedMime = 'application/pdf';
    } elseif ($m === 'image/png' || $ext === 'png') {
        $normalizedMime = 'image/png';
    } elseif ($m === 'image/jpeg' || $m === 'image/jpg' || $ext === 'jpg' || $ext === 'jpeg') {
        $normalizedMime = 'image/jpeg';
    } elseif ($slot === 'face_photo' && ($m === 'image/webp' || $ext === 'webp')) {
        $normalizedMime = 'image/webp';
    }

    if ($normalizedMime === null) {
        $hint = $slot === 'id_document' ? 'PDF, JPEG, or PNG' : 'JPEG, PNG, or WebP';
        return ['ok' => false, 'error' => "Unsupported KYC file format. Allowed formats: {$hint}."];
    }
    if ($size <= 0 || $size > MAX_KYC_UPLOAD_BYTES) {
        return ['ok' => false, 'error' => 'KYC file exceeds 10 MB maximum limit.'];
    }
    return ['ok' => true, 'mime' => $normalizedMime];
}

function sanitize_config_str(mixed $rawValue): string
{
    $val = trim((string) ($rawValue ?? ''));
    if (
        (str_starts_with($val, '"') && str_ends_with($val, '"') && strlen($val) >= 2)
        || (str_starts_with($val, "'") && str_ends_with($val, "'") && strlen($val) >= 2)
    ) {
        $val = trim(substr($val, 1, -1));
    }
    if ($val === '' || preg_match('/^[*•]{4,}$/', $val)) {
        return '';
    }
    if (preg_match('/^(?:secret value|changeme|placeholder|replace[-_]?me|none|null|undefined)$/i', $val)) {
        return '';
    }
    if (preg_match('/^(?:my|your)[-_]/i', $val)) {
        return '';
    }
    if (preg_match('/^(?:<[^>]+>|\[[^\]]+\]|\{\{[^}]+\}\})$/', $val)) {
        return '';
    }
    if (preg_match('/^(?:smtp\.example\.com|mail\.example\.com|example\.com)$/i', $val)) {
        return '';
    }
    if (preg_match('/^(?:user|you|admin|noreply|test)@example\.com$/i', $val)) {
        return '';
    }
    return $val;
}

function is_smtp_configured(): bool
{
    return sanitize_config_str(cfg('SMTP_HOST', '')) !== ''
        && sanitize_config_str(cfg('SMTP_USER', '')) !== ''
        && sanitize_config_str(cfg('SMTP_PASS', '')) !== '';
}

function smtp_expect($fp, int $expectedCode): void
{
    $response = '';
    while (($line = fgets($fp, 515)) !== false) {
        $response .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    $code = (int) substr($response, 0, 3);
    if ($code !== $expectedCode) {
        throw new RuntimeException('SMTP error (' . $code . '): ' . trim($response));
    }
}

function send_smtp_attempt(
    string $host,
    int $port,
    bool $useSsl,
    string $user,
    string $pass,
    string $fromEmail,
    string $cleanRecipient,
    string $cleanSubject,
    string $htmlBody
): bool {
    $transportHost = ($useSsl ? 'ssl://' : 'tcp://') . $host;
    $fp = @stream_socket_client($transportHost . ':' . $port, $errno, $errstr, 5);
    if (!$fp) {
        throw new RuntimeException("SMTP connection failed: $errstr ($errno)");
    }
    stream_set_timeout($fp, 7);

    try {
        smtp_expect($fp, 220);
        $serverName = preg_replace('/[^a-zA-Z0-9.-]/', '', (string) ($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost';
        fwrite($fp, "EHLO {$serverName}\r\n");
        smtp_expect($fp, 250);

        if (!$useSsl) {
            fwrite($fp, "STARTTLS\r\n");
            smtp_expect($fp, 220);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('Failed to enable TLS on SMTP connection.');
            }
            fwrite($fp, "EHLO {$serverName}\r\n");
            smtp_expect($fp, 250);
        }

        fwrite($fp, "AUTH LOGIN\r\n");
        smtp_expect($fp, 334);
        fwrite($fp, base64_encode($user) . "\r\n");
        smtp_expect($fp, 334);
        fwrite($fp, base64_encode($pass) . "\r\n");
        smtp_expect($fp, 235);

        fwrite($fp, "MAIL FROM:<{$fromEmail}>\r\n");
        smtp_expect($fp, 250);
        fwrite($fp, "RCPT TO:<{$cleanRecipient}>\r\n");
        smtp_expect($fp, 250);
        fwrite($fp, "DATA\r\n");
        smtp_expect($fp, 354);

        $headers = [
            "From: \"Full Remove Portal\" <{$fromEmail}>",
            "To: <{$cleanRecipient}>",
            "Subject: {$cleanSubject}",
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
        ];
        // Escape leading dot lines per SMTP RFC 5321 dot-stuffing
        $safeBody = preg_replace('/^\./m', '..', str_replace("\r\n.", "\r\n..", $htmlBody)) ?? $htmlBody;
        $payload = implode("\r\n", $headers) . "\r\n\r\n" . $safeBody . "\r\n.\r\n";
        fwrite($fp, $payload);
        smtp_expect($fp, 250);
        fwrite($fp, "QUIT\r\n");
        return true;
    } finally {
        fclose($fp);
    }
}

function send_smtp_email_if_configured(string $recipientEmail, string $subject, string $htmlBody): bool
{
    $host = sanitize_config_str(cfg('SMTP_HOST', ''));
    $user = sanitize_config_str(cfg('SMTP_USER', ''));
    $pass = sanitize_config_str(cfg('SMTP_PASS', ''));
    if ($host === '' || $user === '' || $pass === '') {
        return false;
    }

    $cleanRecipient = str_replace(["\r", "\n"], '', trim($recipientEmail));
    if (!filter_var($cleanRecipient, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('Invalid recipient email address.');
    }
    $cleanSubject = str_replace(["\r", "\n"], ' ', trim($subject));

    $port = (int) cfg('SMTP_PORT', 465);
    if ($port <= 0 || $port > 65535) {
        $port = 465;
    }
    $secureVal = cfg('SMTP_SECURE', $port === 465);
    $rawSsl = is_bool($secureVal) ? $secureVal : strtolower((string) $secureVal) === 'true';
    $primarySsl = $port === 587 ? false : ($port === 465 ? ($secureVal === false || $secureVal === 'false' ? false : true) : $rawSsl);
    $fromEmail = str_replace(["\r", "\n"], '', sanitize_config_str(cfg('FROM_EMAIL', '')) ?: $user);

    $attempts = [['port' => $port, 'ssl' => $primarySsl]];
    if ($port === 465) {
        $attempts[] = ['port' => 587, 'ssl' => false];
    }

    $passCandidates = [$pass];
    $lowerHost = strtolower($host);
    if (($lowerHost === 'smtp.gmail.com' || $lowerHost === 'smtp.googlemail.com' || str_ends_with($lowerHost, '.gmail.com'))
        && preg_match('/^[a-zA-Z0-9]{4}(?:\s+[a-zA-Z0-9]{4}){3}$/', $pass)) {
        $compact = preg_replace('/\s+/', '', $pass) ?? $pass;
        if ($compact !== '' && $compact !== $pass) {
            $passCandidates = [$compact, $pass];
        }
    }

    $lastEx = null;
    foreach ($attempts as $idx => $attempt) {
        $sawAuthErr = false;
        foreach ($passCandidates as $candidatePass) {
            try {
                return send_smtp_attempt(
                    $host,
                    $attempt['port'],
                    $attempt['ssl'],
                    $user,
                    $candidatePass,
                    $fromEmail,
                    $cleanRecipient,
                    $cleanSubject,
                    $htmlBody
                );
            } catch (Throwable $e) {
                $lastEx = $e;
                if (str_contains($e->getMessage(), '(535)')) {
                    $sawAuthErr = true;
                    continue;
                }
                break;
            }
        }
        if ($sawAuthErr || $idx === count($attempts) - 1) {
            throw $lastEx;
        }
    }
    throw $lastEx ?? new RuntimeException('SMTP send failed');
}

function send_otp_email_if_configured(string $recipientEmail, string $code): void
{
    $subject = "Your Full Remove verification code: {$code}";
    $html = '<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #DCE7F2;border-radius:12px;color:#041E4A;">'
        . '<p style="font-size:12px;font-weight:700;color:#00758A;margin:0 0 8px;">FULL REMOVE · CLIENT PORTAL</p>'
        . '<h2 style="margin:0 0 12px;font-size:20px;">Your sign-in verification code</h2>'
        . '<p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 18px;">Enter this one-time code to access your private case workspace. It expires in 15 minutes.</p>'
        . '<div style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 18px;background:#EFF5FA;border:1px solid #DCE7F2;border-radius:8px;text-align:center;color:#041E4A;">'
        . htmlspecialchars($code, ENT_QUOTES, 'UTF-8')
        . '</div>'
        . '<p style="font-size:12px;color:#64748b;margin:18px 0 0;">If you did not request this login code, no action is needed.</p>'
        . '</div>';

    send_smtp_email_if_configured($recipientEmail, $subject, $html);
}

function is_private_or_reserved_ip(string $ip): bool
{
    return filter_var(
        $ip,
        FILTER_VALIDATE_IP,
        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
    ) === false;
}

function is_public_http_url_safe(string $rawUrl): array
{
    $trimmed = trim($rawUrl);
    $parts = @parse_url($trimmed);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return ['ok' => false, 'error' => 'Invalid URL format.'];
    }
    $scheme = strtolower($parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') {
        return ['ok' => false, 'error' => 'Only http:// and https:// URLs can be checked.'];
    }
    $host = strtolower(trim($parts['host'], '[]'));
    if (
        $host === '' ||
        $host === 'localhost' ||
        str_ends_with($host, '.localhost') ||
        str_ends_with($host, '.local') ||
        $host === '0.0.0.0' ||
        $host === '::1'
    ) {
        return ['ok' => false, 'error' => 'Internal and loopback hostnames are blocked.'];
    }
    if (filter_var($host, FILTER_VALIDATE_IP)) {
        if (is_private_or_reserved_ip($host)) {
            return ['ok' => false, 'error' => 'Private and link-local IP ranges are blocked.'];
        }
        return ['ok' => true, 'url' => $trimmed, 'host' => $host];
    }
    $resolvedIps = @gethostbynamel($host);
    if (is_array($resolvedIps)) {
        foreach ($resolvedIps as $resolvedIp) {
            if (is_private_or_reserved_ip($resolvedIp)) {
                return ['ok' => false, 'error' => 'Target hostname resolves to a restricted IP address.'];
            }
        }
    }
    return ['ok' => true, 'url' => $trimmed, 'host' => $host];
}

function classify_http_check_result(int $statusCode): string
{
    if ($statusCode === 404 || $statusCode === 410 || $statusCode === 451) {
        return 'confirmed_removed';
    }
    if ($statusCode === 401 || $statusCode === 403) {
        return 'login_required';
    }
    if ($statusCode >= 300 && $statusCode < 400) {
        return 'redirected';
    }
    if ($statusCode >= 200 && $statusCode < 300) {
        return 'still_accessible';
    }
    return 'not_found_unclear';
}

function check_url_availability_safe(string $rawUrl): array
{
    $guard = is_public_http_url_safe($rawUrl);
    if (!$guard['ok']) {
        return [
            'ok' => false,
            'error' => $guard['error'] ?? 'Unsafe URL blocked.',
            'result' => 'not_found_unclear',
            'http_status' => null,
            'diagnostic_note' => $guard['error'] ?? 'Blocked URL',
        ];
    }

    if (!function_exists('curl_init')) {
        return [
            'ok' => true,
            'result' => 'not_found_unclear',
            'http_status' => null,
            'diagnostic_note' => 'Live probe unavailable (cURL extension disabled on server)',
        ];
    }

    $ch = curl_init($guard['url']);
    if ($ch === false) {
        return [
            'ok' => true,
            'result' => 'not_found_unclear',
            'http_status' => null,
            'diagnostic_note' => 'Live probe failed to initialize',
        ];
    }

    $redirectLocation = '';
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 7,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_USERAGENT => 'FullRemove-VerificationProbe/1.0 (+https://www.fremove.com)',
        CURLOPT_HEADERFUNCTION => static function ($curl, $headerLine) use (&$redirectLocation) {
            if (stripos($headerLine, 'location:') === 0) {
                $redirectLocation = trim(substr($headerLine, 9));
            }
            return strlen($headerLine);
        },
    ]);

    curl_exec($ch);
    $errno = curl_errno($ch);
    $err = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if ($errno !== 0 || $status === 0) {
        return [
            'ok' => true,
            'result' => 'not_found_unclear',
            'http_status' => null,
            'diagnostic_note' => 'Live probe inconclusive (' . substr($err ?: 'Network timeout or DNS failure', 0, 120) . ')',
        ];
    }

    $result = classify_http_check_result($status);
    $note = sprintf(
        'Live HTTP %d probe (%s)%s',
        $status,
        $guard['host'],
        $redirectLocation !== '' ? ' -> ' . substr($redirectLocation, 0, 80) : ''
    );
    return [
        'ok' => true,
        'result' => $result,
        'http_status' => $status,
        'diagnostic_note' => $note,
    ];
}

function ensure_auth_codes_attempt_column(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;
    try {
        $col = $pdo->query("SHOW COLUMNS FROM `auth_codes` LIKE 'failed_attempts'")->fetch();
        if (!$col) {
            $pdo->exec('ALTER TABLE `auth_codes` ADD COLUMN `failed_attempts` INT UNSIGNED NOT NULL DEFAULT 0');
        }
    } catch (Throwable) {
        // Safe no-op if schema lacks permission to inspect/alter at runtime
    }
}

function is_production_host(): bool
{
    $host = strtolower(trim((string) ($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? '')));
    if ($host === '') {
        return false;
    }
    $hostOnly = explode(':', $host)[0];
    if ($hostOnly === 'localhost' || $hostOnly === '127.0.0.1' || $hostOnly === '::1') {
        return false;
    }
    if (str_ends_with($hostOnly, '.local') || str_ends_with($hostOnly, '.test')) {
        return false;
    }
    return true;
}

function compute_security_posture(): array
{
    $baseDir = dirname(__DIR__, 2);
    $parentDir = dirname($baseDir);
    $devLoginCodeEnabled = (bool) cfg('ALLOW_DEV_LOGIN_CODE', true);
    $smtpConfigured = is_smtp_configured();
    $cronSecretConfigured = trim((string) cfg('CRON_SECRET', '')) !== '';
    $configLocalPresent = is_file($baseDir . '/config.local.php')
        || (basename($baseDir) === 'php-backend' && is_file($parentDir . '/config.local.php'));
    $isProdEnv = is_production_host();

    $alerts = [];
    if ($devLoginCodeEnabled) {
        $alerts[] = 'dev_login_code_active';
    }
    if (!$smtpConfigured) {
        $alerts[] = 'smtp_unconfigured';
    }
    if (!$cronSecretConfigured) {
        $alerts[] = 'cron_secret_missing';
    }

    return [
        'runtime' => 'php-mysql',
        'is_production_env' => $isProdEnv,
        'dev_login_code_enabled' => $devLoginCodeEnabled,
        'smtp_configured' => $smtpConfigured,
        'cron_secret_configured' => $cronSecretConfigured,
        'config_local_present' => $configLocalPresent,
        'alerts' => $alerts,
        'needs_attention' => count($alerts) > 0,
        'critical_production_warning' => $isProdEnv && $devLoginCodeEnabled,
    ];
}

