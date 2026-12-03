<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';

$method = require_method('GET', 'POST');
$user = require_active_user();
$pdo = db();
ensure_payment_links_schema($pdo);

if ($method === 'GET') {
    $emailLower = strtolower($user['email']);
    $pStmt = $pdo->prepare('SELECT * FROM payments WHERE LOWER(customer_email) = ? ORDER BY submitted_at DESC');
    $pStmt->execute([$emailLower]);
    $allCustomerPayments = array_map('format_payment_row', $pStmt->fetchAll());

    $invoiceFilter = trim((string) ($_GET['invoice_id'] ?? ''));
    $methodFilter = strtolower(trim((string) ($_GET['method'] ?? 'all')));
    $statusFilter = strtolower(trim((string) ($_GET['status'] ?? 'all')));
    $q = strtolower(trim((string) ($_GET['q'] ?? '')));

    $scopedByInvoice = $invoiceFilter !== ''
        ? array_values(array_filter($allCustomerPayments, static fn($p) => $p['invoice_id'] === $invoiceFilter))
        : $allCustomerPayments;

    $approvedTotal = 0.0;
    $pendingTotal = 0.0;
    foreach ($scopedByInvoice as $p) {
        if ($p['status'] === 'approved') {
            $approvedTotal += (float) $p['amount_usd'];
        } elseif ($p['status'] === 'pending_review') {
            $pendingTotal += (float) $p['amount_usd'];
        }
    }

    $filtered = array_values(array_filter($scopedByInvoice, static function (array $p) use ($methodFilter, $statusFilter, $q): bool {
        if ($methodFilter !== '' && $methodFilter !== 'all' && strtolower((string) $p['method']) !== $methodFilter) {
            return false;
        }
        if ($statusFilter !== '' && $statusFilter !== 'all' && strtolower((string) $p['status']) !== $statusFilter) {
            return false;
        }
        if ($q !== '') {
            $haystack = strtolower(
                ($p['invoice_number'] ?? '') . ' ' .
                ($p['reference'] ?? '') . ' ' .
                ($p['method'] ?? '') . ' ' .
                ($p['admin_note'] ?? '')
            );
            if (!str_contains($haystack, $q)) {
                return false;
            }
        }
        return true;
    }));

    $iStmt = $pdo->prepare('SELECT * FROM invoices WHERE LOWER(customer_email) = ? ORDER BY created_at DESC');
    $iStmt->execute([$emailLower]);
    $invoicesOut = [];
    foreach ($iStmt->fetchAll() as $inv) {
        $formatted = format_invoice_row($inv);
        $formatted['balance'] = compute_invoice_balance_summary($pdo, $inv);
        $invoicesOut[] = $formatted;
    }

    json_response([
        'ok' => true,
        'payments' => $filtered,
        'summary' => [
            'count' => count($filtered),
            'approvedUsd' => round($approvedTotal, 2),
            'pendingUsd' => round($pendingTotal, 2),
        ],
        'invoices' => $invoicesOut,
    ]);
}

$body = read_json_body();
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));
$methodRaw = (string) ($body['method'] ?? 'bank_transfer');
$payMethod = in_array($methodRaw, ['cash', 'manual'], true) ? $methodRaw : 'bank_transfer';
$reference = trim((string) ($body['reference'] ?? ''));

$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$iStmt->execute([$invoiceId, strtolower($user['email'])]);
$invoice = $iStmt->fetch();

if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}
if ($reference === '') {
    json_response(['error' => 'Please enter your transfer or receipt reference.'], 400);
}

$payId = uuid_short('pay-');
$now = iso_now();
$ins = $pdo->prepare(
    'INSERT INTO payments (id, invoice_id, invoice_number, customer_email, method, reference, amount_usd, status, payment_type, whatsapp_status, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, "pending_review", "full", "none", ?)'
);
$ins->execute([
    $payId,
    $invoice['id'],
    $invoice['invoice_number'],
    $user['email'],
    $payMethod,
    $reference,
    $invoice['amount_usd'],
    $now,
]);

$upd = $pdo->prepare('UPDATE invoices SET status = "pending_review" WHERE id = ?');
$upd->execute([$invoice['id']]);

record_audit(
    $user['email'],
    'payment_submitted',
    'payment',
    $payId,
    get_customer_workspace_name($user['email']),
    [
        'invoice_number' => $invoice['invoice_number'],
        'amount_usd' => (float) $invoice['amount_usd'],
        'method' => $payMethod,
    ]
);

json_response([
    'ok' => true,
    'payment' => [
        'id' => $payId,
        'invoice_id' => $invoice['id'],
        'invoice_number' => $invoice['invoice_number'],
        'customer_email' => $user['email'],
        'method' => $payMethod,
        'reference' => $reference,
        'amount_usd' => (float) $invoice['amount_usd'],
        'status' => 'pending_review',
        'payment_type' => 'full',
        'whatsapp_status' => 'none',
        'submitted_at' => $now,
    ],
]);
