<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

$user = require_active_user();
$email = strtolower($user['email']);
$pdo = db();

$cases = fetch_all_cases(true, $email);
$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE LOWER(customer_email) = ? ORDER BY created_at DESC');
$iStmt->execute([$email]);
$invoices = array_map('format_invoice_row', $iStmt->fetchAll());
$tickets = fetch_support_tickets($email);

$payload = [
    'exported_at' => iso_now(),
    'account' => $user,
    'cases' => $cases,
    'invoices' => $invoices,
    'support_tickets' => $tickets,
];

send_security_headers();
header('Content-Type: application/json; charset=utf-8');
header('Content-Disposition: attachment; filename="full-remove-account-export.json"');
echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
exit;
