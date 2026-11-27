<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('POST');

$body = read_json_body();
$now = iso_now();
$sKey = substr(trim((string) ($body['session_key'] ?? uuid_short())), 0, 16);
$vKey = substr(trim((string) ($body['visitor_key'] ?? uuid_short())), 0, 16);
$page = substr(trim((string) ($body['page'] ?? '/')) ?: '/', 0, 80);

$pdo = db();
$stmt = $pdo->prepare('SELECT id FROM visitor_sessions WHERE session_key = ? LIMIT 1');
$stmt->execute([$sKey]);
$existing = $stmt->fetch();

if ($existing) {
    $upd = $pdo->prepare('UPDATE visitor_sessions SET last_page = ?, page_views = page_views + 1, last_seen_at = ? WHERE id = ?');
    $upd->execute([$page, $now, $existing['id']]);
} else {
    $deviceRaw = (string) ($body['device_type'] ?? 'desktop');
    $device = ($deviceRaw === 'mobile' || $deviceRaw === 'tablet') ? $deviceRaw : 'desktop';
    $country = strtoupper(substr((string) ($_SERVER['HTTP_CF_IPCOUNTRY'] ?? 'IQ'), 0, 2));
    $browser = substr(trim((string) ($body['browser'] ?? 'Web browser')), 0, 40);
    $os = substr(trim((string) ($body['operating_system'] ?? 'Unknown')), 0, 40);
    $referrer = substr(trim((string) ($body['referrer'] ?? 'Direct')) ?: 'Direct', 0, 80);

    $ins = $pdo->prepare(
        'INSERT INTO visitor_sessions (id, visitor_key, session_key, ip_address, country_code, region, city, device_type, browser, operating_system, referrer_domain, landing_page, last_page, page_views, inquiry_submitted, started_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, "", "", ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)'
    );
    $ins->execute([
        uuid_short('vis-'),
        $vKey,
        $sKey,
        get_client_ip(),
        $country,
        $device,
        $browser,
        $os,
        $referrer,
        $page,
        $page,
        $now,
        $now,
    ]);
}

json_response(['ok' => true]);
