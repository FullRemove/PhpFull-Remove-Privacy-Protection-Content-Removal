<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

if (!check_rate_limit('public_inquiry', 12, 60)) {
    json_response(['ok' => false, 'error' => 'Rate limit exceeded. Please try again shortly.'], 429);
}

$body = read_json_body();
$check = validate_inquiry_input($body);
if (!$check['ok']) {
    json_response(['ok' => false, 'error' => $check['error']], 400);
}

$pdo = db();
$id = uuid_short('inq-');
$name = trim((string) ($body['name'] ?? ''));
$email = strtolower(trim((string) ($body['email'] ?? '')));
$interest = trim((string) ($body['interest'] ?? 'Other privacy or content issue'));
if ($interest === '') {
    $interest = 'Other privacy or content issue';
}
$message = trim((string) ($body['message'] ?? ''));
$language = substr(trim((string) ($body['language'] ?? 'en')), 0, 16) ?: 'en';
$sessionKey = trim((string) ($body['session_key'] ?? ''));
$now = iso_now();

$stmt = $pdo->prepare(
    'INSERT INTO inquiries (id, name, email, interest, message, language, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, "new", ?)'
);
$stmt->execute([$id, $name, $email, $interest, $message, $language, $now]);

if ($sessionKey !== '') {
    $upd = $pdo->prepare('UPDATE visitor_sessions SET inquiry_submitted = 1, last_seen_at = ? WHERE session_key = ?');
    $upd->execute([$now, $sessionKey]);
}

record_audit($email, 'public_inquiry_submitted', 'inquiry', $id, $name, [
    'interest' => $interest,
    'language' => $language,
]);

json_response([
    'ok' => true,
    'id' => $id,
    'tracking_code' => get_inquiry_tracking_code($id),
    'message' => 'Inquiry sent successfully.',
]);
