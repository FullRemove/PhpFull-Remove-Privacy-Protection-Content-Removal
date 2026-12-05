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
        'system_controls' => fetch_system_controls($pdo),
    ]);
}

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
$isMultipart = str_contains($contentType, 'multipart/form-data') || !empty($_FILES) || !empty($_POST);
$body = $isMultipart ? $_POST : read_json_body();

$invoiceId = trim((string) ($body['invoice_id'] ?? ''));
$methodRaw = strtolower(trim((string) ($body['method'] ?? 'bank_transfer')));
$allowedMethods = ['zaincash', 'qicard', 'fib', 'bank_transfer', 'cash', 'card_transfer', 'manual'];
$payMethod = in_array($methodRaw, $allowedMethods, true) ? $methodRaw : 'bank_transfer';

$controls = fetch_system_controls($pdo);
if (!is_payment_method_enabled($controls, $payMethod)) {
    write_audit_log(
        $user['email'],
        'payment_method_disabled_blocked',
        'payment',
        $invoiceId ?: 'payment',
        get_customer_workspace_name($user['email']),
        ['attempted_method' => $payMethod],
        ['actor_role' => (string) ($user['role'] ?? 'customer'), 'category' => 'payment_billing', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response([
        'error' => 'Selected payment method is currently disabled by Core Administration. Please choose another available payment method.',
        'code' => 'PAYMENT_METHOD_DISABLED',
    ], 403);
}

$reference = strip_safe_text($body['reference'] ?? '', 120);
$payerName = strip_safe_text($body['payer_name'] ?? '', 80);
$proofNotes = strip_safe_text($body['notes'] ?? '', 240);
$paymentPlan = strtolower(trim((string) ($body['payment_plan'] ?? 'full')));
$requestedLinkId = trim((string) ($body['payment_link_id'] ?? ''));

$iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
$iStmt->execute([$invoiceId, strtolower($user['email'])]);
$invoice = $iStmt->fetch();

if (!$invoice) {
    json_response(['error' => 'Invoice not found.'], 404);
}
if ($reference === '') {
    json_response(['error' => 'Please enter your transfer or receipt reference.'], 400);
}

$balanceSummary = compute_invoice_balance_summary($pdo, $invoice);
$remainingUsd = $balanceSummary['remainingUsd'] > 0 ? $balanceSummary['remainingUsd'] : (float) $invoice['amount_usd'];

$activePayLink = null;
if ($paymentPlan === 'pay_link' && $requestedLinkId !== '') {
    $plStmt = $pdo->prepare('SELECT * FROM payment_links WHERE id = ? AND invoice_id = ? AND LOWER(customer_email) = ? AND status = "pending" LIMIT 1');
    $plStmt->execute([$requestedLinkId, $invoice['id'], strtolower($user['email'])]);
    $plRow = $plStmt->fetch();
    if ($plRow) {
        $activePayLink = $plRow;
    }
}

$allocation = compute_guided_payment_allocation($remainingUsd, $paymentPlan, $activePayLink);

$receiptVaultId = null;
$receiptFileName = null;
$receiptMime = null;
$receiptSizeBytes = null;
$receiptDigest = null;
$receiptBytes = null;

if (!empty($_FILES['receipt'])) {
    $upload = $_FILES['receipt'];
    $errCode = (int) ($upload['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errCode !== UPLOAD_ERR_NO_FILE) {
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            json_response(['error' => 'Uploaded receipt file exceeds the 15 MB limit.'], 400);
        }
        if ($errCode !== UPLOAD_ERR_OK) {
            json_response(['error' => 'Receipt upload failed on server (code ' . $errCode . ').'], 400);
        }
        $tmpPath = (string) ($upload['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            json_response(['error' => 'Invalid receipt upload payload.'], 400);
        }
        $rawBytes = @file_get_contents($tmpPath);
        if (!is_string($rawBytes)) {
            json_response(['error' => 'Could not read uploaded receipt file.'], 400);
        }
        $origName = sanitize_upload_filename((string) ($upload['name'] ?? 'receipt.png'), 'receipt.png');
        $detectedMime = detect_upload_mime($rawBytes, (string) ($upload['type'] ?? ''));
        $check = validate_receipt_upload($origName, $detectedMime, strlen($rawBytes));
        if (!$check['ok']) {
            json_response(['error' => $check['error']], 400);
        }
        $receiptBytes = $rawBytes;
        $receiptFileName = $origName;
        $receiptMime = $check['mime'];
    }
} elseif (!empty($body['receipt_content_base64'])) {
    $cleaned = preg_replace('/^data:[^;]+;base64,/', '', trim((string) $body['receipt_content_base64']));
    $decoded = base64_decode((string) $cleaned, true);
    if ($decoded === false || $decoded === '') {
        json_response(['error' => 'Invalid base64 receipt image or PDF.'], 400);
    }
    $origName = sanitize_upload_filename((string) ($body['receipt_file_name'] ?? 'receipt.png'), 'receipt.png');
    $detectedMime = detect_upload_mime($decoded, (string) ($body['receipt_mime_type'] ?? ''));
    $check = validate_receipt_upload($origName, $detectedMime, strlen($decoded));
    if (!$check['ok']) {
        json_response(['error' => $check['error']], 400);
    }
    $receiptBytes = $decoded;
    $receiptFileName = $origName;
    $receiptMime = $check['mime'];
}

$payId = uuid_short('pay-');
$now = iso_now();

if ($receiptBytes !== null) {
    $receiptVaultId = 'payrcpt-' . substr($payId, 4);
    if (!encrypt_and_store_vault_file($receiptVaultId, $receiptBytes)) {
        json_response(['error' => 'Failed to encrypt and archive receipt file in vault.'], 500);
    }
    $receiptSizeBytes = strlen($receiptBytes);
    $receiptDigest = substr(hash('sha256', $receiptBytes), 0, 16);
}

$planSummaryTag = $allocation['payment_type'] !== 'full'
    ? ($allocation['plan'] === 'deposit_50' ? '50% Deposit' : ($allocation['plan'] === 'deposit_30' ? '30% Deposit' : ($allocation['plan'] === 'installment_3' ? 'Installment 1/3' : 'Partial Payment')))
    : '';
$summaryParts = array_filter([
    $planSummaryTag,
    $payerName !== '' ? ('Payer: ' . $payerName) : '',
    $proofNotes !== '' ? $proofNotes : '',
]);
$proofSummary = implode(' · ', $summaryParts);

$ins = $pdo->prepare(
    'INSERT INTO payments (id, invoice_id, invoice_number, customer_email, method, reference, amount_usd, status, payment_type, payment_link_id, whatsapp_status, receipt_vault_id, receipt_file_name, receipt_mime_type, receipt_size_bytes, receipt_sha256_preview, admin_note, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, "pending_review", ?, ?, "none", ?, ?, ?, ?, ?, ?, ?)'
);
$ins->execute([
    $payId,
    $invoice['id'],
    $invoice['invoice_number'],
    $user['email'],
    $payMethod,
    $reference,
    $allocation['amount_usd'],
    $allocation['payment_type'],
    $allocation['payment_link_id'],
    $receiptVaultId,
    $receiptFileName,
    $receiptMime,
    $receiptSizeBytes,
    $receiptDigest,
    $proofSummary !== '' ? $proofSummary : null,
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
        'amount_usd' => (float) $allocation['amount_usd'],
        'payment_type' => $allocation['payment_type'],
        'method' => $payMethod,
        'has_encrypted_receipt' => $receiptVaultId !== null,
    ]
);

notify_core_admin_pending_payment([
    'payment_id' => $payId,
    'invoice_number' => $invoice['invoice_number'],
    'case_number' => $invoice['case_number'] ?? '',
    'customer_name' => $user['name'] ?: $user['email'],
    'customer_email' => $user['email'],
    'method' => $payMethod,
    'payment_type' => $allocation['payment_type'],
    'reference' => $reference,
    'amount_usd' => (float) $allocation['amount_usd'],
    'admin_note' => $proofSummary,
    'has_encrypted_receipt' => $receiptVaultId !== null,
    'receipt_file_name' => $receiptFileName ?? '',
    'submitted_at' => $now,
]);

$pOutStmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
$pOutStmt->execute([$payId]);
$savedPayment = $pOutStmt->fetch();

json_response([
    'ok' => true,
    'payment' => $savedPayment ? format_payment_row($savedPayment) : [
        'id' => $payId,
        'invoice_id' => $invoice['id'],
        'invoice_number' => $invoice['invoice_number'],
        'customer_email' => $user['email'],
        'method' => $payMethod,
        'reference' => $reference,
        'amount_usd' => (float) $allocation['amount_usd'],
        'status' => 'pending_review',
        'payment_type' => $allocation['payment_type'],
        'payment_link_id' => $allocation['payment_link_id'],
        'has_encrypted_receipt' => $receiptVaultId !== null,
        'receipt_file_name' => $receiptFileName,
        'receipt_mime_type' => $receiptMime,
        'receipt_size_bytes' => $receiptSizeBytes,
        'receipt_sha256_preview' => $receiptDigest,
        'whatsapp_status' => 'none',
        'admin_note' => $proofSummary !== '' ? $proofSummary : null,
        'submitted_at' => $now,
    ],
]);
