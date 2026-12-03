<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('GET');

$user = require_staff();
$pdo = db();

$cases = fetch_all_cases(false);
$stats = compute_case_stats($cases);
$inquiries = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll();
$staff = $pdo->query('SELECT * FROM staff_members')->fetchAll();
$invitations = $pdo->query('SELECT * FROM staff_invitations ORDER BY created_at DESC')->fetchAll();
$customerRows = $pdo->query('SELECT * FROM users WHERE role = "customer"')->fetchAll();
$customerKyc = [];
foreach ($customerRows as $custRow) {
    $emKey = strtolower((string) ($custRow['email'] ?? ''));
    if ($emKey !== '') {
        $customerKyc[$emKey] = format_kyc_summary($custRow);
    }
}

$invRows = $pdo->query('SELECT * FROM invoices ORDER BY created_at DESC')->fetchAll();
$payRows = $pdo->query('SELECT * FROM payments ORDER BY submitted_at DESC')->fetchAll();

json_response([
    'organization' => ['name' => 'Full Remove Operations'],
    'current_role' => $user['role'],
    'user' => $user,
    'totals' => [
        'total' => $stats['total'],
        'open' => $stats['inProgress'],
        'needs_information' => $stats['needsAttention'],
        'resolved' => $stats['resolved'],
    ],
    'cases' => $cases,
    'inquiries' => $inquiries,
    'staff' => $staff,
    'invitations' => $invitations,
    'invoices' => array_map('format_invoice_row', $invRows),
    'payments' => array_map('format_payment_row', $payRows),
    'customer_kyc' => empty($customerKyc) ? (object) [] : $customerKyc,
]);
