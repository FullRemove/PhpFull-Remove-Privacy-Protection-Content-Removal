<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$body = read_json_body();
$subject = trim((string) ($body['subject'] ?? ''));
$category = trim((string) ($body['category'] ?? 'general')) ?: 'general';
$priority = trim((string) ($body['priority'] ?? 'normal')) ?: 'normal';
$message = trim((string) ($body['message'] ?? ''));

if ($subject === '' || $message === '') {
    json_response(['error' => 'Subject and message are required.'], 400);
}

$pdo = db();
$count = (int) $pdo->query('SELECT COUNT(*) FROM support_tickets')->fetchColumn();
$ticketId = uuid_short('sup-');
$ticketNum = 'SUP-' . (410 + $count);
$now = iso_now();

$ins = $pdo->prepare(
    'INSERT INTO support_tickets (id, ticket_number, customer_email, subject, category, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, "open", ?, ?)'
);
$ins->execute([$ticketId, $ticketNum, $user['email'], $subject, $category, $priority, $now, $now]);

$msgId = uuid_short('smsg-');
$insMsg = $pdo->prepare(
    'INSERT INTO support_messages (id, ticket_id, sender_role, sender_email, visibility, message, created_at)
     VALUES (?, ?, "customer", ?, "customer", ?, ?)'
);
$insMsg->execute([$msgId, $ticketId, $user['email'], $message, $now]);

record_audit(
    $user['email'],
    'support_ticket_opened',
    'support',
    $ticketNum,
    get_customer_workspace_name($user['email']),
    ['category' => $category, 'priority' => $priority]
);

json_response(['ok' => true, 'ticket' => fetch_ticket_by_id($ticketId)]);
