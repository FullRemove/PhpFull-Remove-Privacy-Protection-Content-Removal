<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

$user = require_active_user();
$pdo = db();
$email = strtolower($user['email']);

$userCases = fetch_all_cases(true, $email);

$nStmt = $pdo->prepare('SELECT * FROM notifications WHERE LOWER(user_email) = ? ORDER BY created_at DESC');
$nStmt->execute([$email]);
$notices = array_map(static function (array $r): array {
    return [
        'id' => $r['id'],
        'user_email' => $r['user_email'],
        'title' => $r['title'],
        'body' => $r['body'],
        'read' => (bool) $r['is_read'],
        'created_at' => $r['created_at'],
    ];
}, $nStmt->fetchAll());

$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE LOWER(customer_email) = ? ORDER BY created_at DESC');
$iStmt->execute([$email]);
$invoices = array_map('format_invoice_row', $iStmt->fetchAll());

$pStmt = $pdo->prepare('SELECT * FROM payments WHERE LOWER(customer_email) = ? ORDER BY submitted_at DESC');
$pStmt->execute([$email]);
$payments = array_map('format_payment_row', $pStmt->fetchAll());

$supportTickets = fetch_support_tickets($email);

$dStmt = $pdo->prepare('SELECT * FROM data_requests WHERE LOWER(user_email) = ? ORDER BY created_at DESC');
$dStmt->execute([$email]);
$dataRequests = array_map(static function (array $r): array {
    $out = [
        'id' => $r['id'],
        'user_email' => $r['user_email'],
        'type' => $r['type'],
        'notes' => $r['notes'],
        'status' => $r['status'],
        'created_at' => $r['created_at'],
    ];
    if (!empty($r['admin_note'])) {
        $out['admin_note'] = $r['admin_note'];
    }
    return $out;
}, $dStmt->fetchAll());

$recentActivity = [];
foreach ($userCases as $c) {
    foreach ($c['activity'] as $a) {
        $a['case_number'] = $c['case_number'];
        $a['case_title'] = $c['title'];
        $recentActivity[] = $a;
    }
}
usort($recentActivity, static fn($a, $b) => strcmp($b['created_at'], $a['created_at']));
$recentActivity = array_slice($recentActivity, 0, 8);

json_response([
    'user' => $user,
    'stats' => compute_case_stats($userCases),
    'cases' => $userCases,
    'recentActivity' => $recentActivity,
    'notifications' => $notices,
    'invoices' => $invoices,
    'payments' => $payments,
    'supportTickets' => $supportTickets,
    'dataRequests' => $dataRequests,
    'system_controls' => fetch_system_controls($pdo),
]);
