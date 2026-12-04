<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

$user = require_active_user();
$paymentId = trim((string) ($_GET['payment_id'] ?? $_GET['id'] ?? ''));
if ($paymentId === '') {
    json_response(['error' => 'Payment ID is required.'], 400);
}

$pdo = db();
ensure_payment_links_schema($pdo);

$stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
$stmt->execute([$paymentId]);
$payment = $stmt->fetch();
if (!$payment) {
    json_response(['error' => 'Payment record not found.'], 404);
}

$isStaff = in_array(strtolower((string) ($user['role'] ?? 'customer')), ['owner', 'admin', 'analyst', 'viewer'], true);
if (!$isStaff && strtolower((string) $payment['customer_email']) !== strtolower((string) $user['email'])) {
    json_response(['error' => 'Not authorized to access this payment receipt.'], 403);
}

$vaultId = trim((string) ($payment['receipt_vault_id'] ?? ''));
if ($vaultId === '') {
    json_response(['error' => 'No encrypted receipt attachment stored for this payment.'], 404);
}

$plain = read_and_decrypt_vault_file($vaultId);
if ($plain === null) {
    json_response(['error' => 'Receipt vault binary file is missing or corrupted.'], 404);
}

$fileName = sanitize_upload_filename((string) ($payment['receipt_file_name'] ?? ($paymentId . '.png')), 'receipt.png');
$mimeType = (string) ($payment['receipt_mime_type'] ?? 'application/octet-stream');
$disposition = !empty($_GET['download']) ? 'attachment' : 'inline';

record_audit(
    $user['email'],
    'payment_receipt_viewed',
    'payment',
    $payment['id'],
    get_customer_workspace_name((string) $payment['customer_email']),
    ['invoice_number' => $payment['invoice_number'], 'file_name' => $fileName],
    ['category' => 'payment_billing']
);

send_security_headers();
header('Content-Type: ' . ($mimeType !== '' ? $mimeType : 'application/octet-stream'));
header('Content-Disposition: ' . $disposition . '; filename="' . $fileName . '"');
header('Content-Length: ' . (string) strlen($plain));
echo $plain;
exit;
