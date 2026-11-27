<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$ticketId = trim((string) ($_GET['id'] ?? ''));
$ticket = $ticketId !== '' ? fetch_ticket_by_id($ticketId) : null;

if (!$ticket || ($ticket['customer_email'] !== $user['email'] && $user['role'] === 'customer')) {
    json_response(['error' => 'Support ticket not found.'], 404);
}

$body = read_json_body();
$message = trim((string) ($body['message'] ?? ''));
if ($message === '') {
    json_response(['error' => 'Reply message cannot be empty.'], 400);
}

$pdo = db();
$now = iso_now();
$senderRole = $user['role'] === 'customer' ? 'customer' : 'staff';
$nextStatus = $user['role'] === 'customer' ? 'open' : 'awaiting_customer';

$ins = $pdo->prepare(
    'INSERT INTO support_messages (id, ticket_id, sender_role, sender_email, visibility, message, created_at)
     VALUES (?, ?, ?, ?, "customer", ?, ?)'
);
$ins->execute([uuid_short('smsg-'), $ticketId, $senderRole, $user['email'], $message, $now]);

$upd = $pdo->prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?');
$upd->execute([$nextStatus, $now, $ticketId]);

if ($user['role'] !== 'customer') {
    add_notification(
        $ticket['customer_email'],
        'Support reply on ' . $ticket['ticket_number'],
        mb_substr($message, 0, 140)
    );
}

record_audit(
    $user['email'],
    $user['role'] === 'customer' ? 'support_customer_reply' : 'support_staff_reply',
    'support',
    $ticket['ticket_number'],
    get_customer_workspace_name($ticket['customer_email'])
);

json_response(['ok' => true, 'ticket' => fetch_ticket_by_id($ticketId)]);
