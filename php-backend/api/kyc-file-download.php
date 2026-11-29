<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('GET');

$user = require_active_user();
$slot = trim((string) ($_GET['type'] ?? ''));
if ($slot !== 'id_document' && $slot !== 'face_photo') {
    json_response(['error' => 'Valid KYC document type (id_document or face_photo) is required.'], 400);
}

$requestedEmail = strtolower(trim((string) ($_GET['email'] ?? '')));
$targetEmail = $requestedEmail !== '' ? $requestedEmail : strtolower((string) $user['email']);
$isStaff = in_array($user['role'], ['owner', 'admin', 'analyst', 'viewer'], true);

if ($targetEmail !== strtolower((string) $user['email']) && !$isStaff) {
    write_audit_log(
        $user['email'],
        'kyc_access_denied',
        'user',
        $targetEmail,
        get_customer_workspace_name($user['email']),
        ['slot' => $slot],
        ['actor_role' => $user['role'], 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response(['error' => 'Not authorized to access another user KYC vault document.'], 403);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1');
$stmt->execute([$targetEmail]);
$targetRow = $stmt->fetch();
if (!$targetRow) {
    json_response(['error' => 'Customer account not found.'], 404);
}

$vaultId = $slot === 'id_document'
    ? (string) ($targetRow['id_document_vault_id'] ?? '')
    : (string) ($targetRow['face_photo_vault_id'] ?? '');
$fileName = $slot === 'id_document'
    ? (string) ($targetRow['id_document_name'] ?? 'id-document.bin')
    : (string) ($targetRow['face_photo_name'] ?? 'face-photo.bin');
$mimeType = $slot === 'id_document'
    ? (string) ($targetRow['id_document_mime'] ?? 'application/octet-stream')
    : (string) ($targetRow['face_photo_mime'] ?? 'application/octet-stream');

if ($vaultId === '') {
    json_response(['error' => 'Encrypted KYC vault file not found for this slot.'], 404);
}

$plain = read_and_decrypt_vault_file($vaultId);
if ($plain === null) {
    json_response(['error' => 'Encrypted KYC vault file is missing or corrupted.'], 404);
}

record_audit(
    $user['email'],
    'kyc_document_downloaded',
    'user',
    $targetRow['email'],
    get_customer_workspace_name((string) $targetRow['email']),
    ['slot' => $slot, 'file_name' => $fileName],
    ['category' => 'support_privacy']
);

$safeFilename = sanitize_upload_filename($fileName, $slot . '.bin');
send_security_headers();
header('Content-Type: ' . ($mimeType !== '' ? $mimeType : 'application/octet-stream'));
header('Content-Disposition: attachment; filename="' . $safeFilename . '"');
header('Content-Length: ' . (string) strlen($plain));
echo $plain;
exit;
