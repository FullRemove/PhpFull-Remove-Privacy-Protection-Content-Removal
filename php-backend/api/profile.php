<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('PATCH', 'POST');

$user = require_active_user();
$pdo = db();

$rawStmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$rawStmt->execute([$user['email']]);
$rawUser = $rawStmt->fetch();
if (!$rawUser) {
    json_response(['error' => 'Account profile not found.'], 404);
}

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
$isMultipart = str_contains($contentType, 'multipart/form-data') || !empty($_FILES) || !empty($_POST);
$body = $isMultipart ? $_POST : read_json_body();

$name = (string) ($rawUser['name'] ?? $user['name']);
if (isset($body['name']) && is_string($body['name']) && trim($body['name']) !== '') {
    $name = mb_substr(trim($body['name']), 0, 120);
}
$phone = (string) ($rawUser['phone'] ?? $user['phone']);
if (isset($body['phone']) && is_string($body['phone'])) {
    $phone = mb_substr(trim($body['phone']), 0, 30);
}

$idDocName = $rawUser['id_document_name'] ?? null;
$idDocAt = $rawUser['id_document_uploaded_at'] ?? null;
$idDocVaultId = $rawUser['id_document_vault_id'] ?? null;
$idDocMime = $rawUser['id_document_mime'] ?? null;
$idDocSize = isset($rawUser['id_document_size_bytes']) && $rawUser['id_document_size_bytes'] !== null
    ? (int) $rawUser['id_document_size_bytes']
    : null;

$faceName = $rawUser['face_photo_name'] ?? null;
$faceAt = $rawUser['face_photo_uploaded_at'] ?? null;
$faceVaultId = $rawUser['face_photo_vault_id'] ?? null;
$faceMime = $rawUser['face_photo_mime'] ?? null;
$faceSize = isset($rawUser['face_photo_size_bytes']) && $rawUser['face_photo_size_bytes'] !== null
    ? (int) $rawUser['face_photo_size_bytes']
    : null;

$kycStatus = normalize_kyc_status($rawUser['kyc_status'] ?? 'pending');
$kycNote = $rawUser['kyc_note'] ?? null;
$kycReviewedBy = $rawUser['kyc_reviewed_by'] ?? null;
$kycReviewedAt = $rawUser['kyc_reviewed_at'] ?? null;

$kycChanged = false;
$uploadedIdVault = false;
$uploadedFaceVault = false;
$clearIdDoc = filter_var($body['clear_id_document'] ?? false, FILTER_VALIDATE_BOOLEAN);
$clearFacePhoto = filter_var($body['clear_face_photo'] ?? false, FILTER_VALIDATE_BOOLEAN);

if (!empty($_FILES['id_document_file'])) {
    $up = $_FILES['id_document_file'];
    $err = (int) ($up['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($err !== UPLOAD_ERR_NO_FILE) {
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) {
            json_response(['error' => 'ID document exceeds 10 MB maximum limit.'], 400);
        }
        if ($err !== UPLOAD_ERR_OK) {
            json_response(['error' => 'ID document upload failed (code ' . $err . ').'], 400);
        }
        $tmpPath = (string) ($up['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            json_response(['error' => 'Invalid ID document upload payload.'], 400);
        }
        $bytes = @file_get_contents($tmpPath);
        if (!is_string($bytes)) {
            json_response(['error' => 'Could not read uploaded ID document.'], 400);
        }
        $origName = sanitize_upload_filename((string) ($up['name'] ?? 'id-document.pdf'), 'id-document.pdf');
        $mime = detect_upload_mime($bytes, (string) ($up['type'] ?? ''));
        $check = validate_kyc_upload($origName, $mime, strlen($bytes), 'id_document');
        if (!$check['ok']) {
            json_response(['error' => $check['error']], 400);
        }
        $newVaultId = uuid_short('kyc-');
        if (!encrypt_and_store_vault_file($newVaultId, $bytes)) {
            json_response(['error' => 'Failed to encrypt and store ID document in vault.'], 500);
        }
        if (!empty($idDocVaultId)) {
            delete_vault_file((string) $idDocVaultId);
        }
        $idDocVaultId = $newVaultId;
        $idDocName = $origName;
        $idDocAt = iso_now();
        $idDocMime = $check['mime'];
        $idDocSize = strlen($bytes);
        $uploadedIdVault = true;
        $kycChanged = true;
    }
} elseif (isset($body['id_document_name']) && is_string($body['id_document_name']) && trim($body['id_document_name']) !== '' && trim($body['id_document_name']) !== ($rawUser['id_document_name'] ?? '')) {
    $idDocName = sanitize_upload_filename($body['id_document_name'], 'id-document.pdf');
    $idDocAt = iso_now();
    $kycChanged = true;
}

if ($clearIdDoc) {
    if (!empty($idDocVaultId)) {
        delete_vault_file((string) $idDocVaultId);
    }
    $idDocName = null;
    $idDocAt = null;
    $idDocVaultId = null;
    $idDocMime = null;
    $idDocSize = null;
    $kycChanged = true;
}

if (!empty($_FILES['face_photo_file'])) {
    $up = $_FILES['face_photo_file'];
    $err = (int) ($up['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($err !== UPLOAD_ERR_NO_FILE) {
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) {
            json_response(['error' => 'Face verification photo exceeds 10 MB maximum limit.'], 400);
        }
        if ($err !== UPLOAD_ERR_OK) {
            json_response(['error' => 'Face photo upload failed (code ' . $err . ').'], 400);
        }
        $tmpPath = (string) ($up['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            json_response(['error' => 'Invalid face photo upload payload.'], 400);
        }
        $bytes = @file_get_contents($tmpPath);
        if (!is_string($bytes)) {
            json_response(['error' => 'Could not read uploaded face photo.'], 400);
        }
        $origName = sanitize_upload_filename((string) ($up['name'] ?? 'face-photo.jpg'), 'face-photo.jpg');
        $mime = detect_upload_mime($bytes, (string) ($up['type'] ?? ''));
        $check = validate_kyc_upload($origName, $mime, strlen($bytes), 'face_photo');
        if (!$check['ok']) {
            json_response(['error' => $check['error']], 400);
        }
        $newVaultId = uuid_short('kyc-');
        if (!encrypt_and_store_vault_file($newVaultId, $bytes)) {
            json_response(['error' => 'Failed to encrypt and store face photo in vault.'], 500);
        }
        if (!empty($faceVaultId)) {
            delete_vault_file((string) $faceVaultId);
        }
        $faceVaultId = $newVaultId;
        $faceName = $origName;
        $faceAt = iso_now();
        $faceMime = $check['mime'];
        $faceSize = strlen($bytes);
        $uploadedFaceVault = true;
        $kycChanged = true;
    }
} elseif (isset($body['face_photo_name']) && is_string($body['face_photo_name']) && trim($body['face_photo_name']) !== '' && trim($body['face_photo_name']) !== ($rawUser['face_photo_name'] ?? '')) {
    $faceName = sanitize_upload_filename($body['face_photo_name'], 'face-photo.jpg');
    $faceAt = iso_now();
    $kycChanged = true;
}

if ($clearFacePhoto) {
    if (!empty($faceVaultId)) {
        delete_vault_file((string) $faceVaultId);
    }
    $faceName = null;
    $faceAt = null;
    $faceVaultId = null;
    $faceMime = null;
    $faceSize = null;
    $kycChanged = true;
}

if ($kycChanged) {
    $kycStatus = 'pending';
    $kycNote = null;
    $kycReviewedBy = null;
    $kycReviewedAt = null;
}

$upd = $pdo->prepare(
    'UPDATE users SET
        name = ?,
        phone = ?,
        id_document_name = ?,
        id_document_uploaded_at = ?,
        id_document_vault_id = ?,
        id_document_mime = ?,
        id_document_size_bytes = ?,
        face_photo_name = ?,
        face_photo_uploaded_at = ?,
        face_photo_vault_id = ?,
        face_photo_mime = ?,
        face_photo_size_bytes = ?,
        kyc_status = ?,
        kyc_note = ?,
        kyc_reviewed_by = ?,
        kyc_reviewed_at = ?
     WHERE email = ?'
);
$upd->execute([
    $name,
    $phone,
    $idDocName,
    $idDocAt,
    $idDocVaultId,
    $idDocMime,
    $idDocSize,
    $faceName,
    $faceAt,
    $faceVaultId,
    $faceMime,
    $faceSize,
    $kycStatus,
    $kycNote,
    $kycReviewedBy,
    $kycReviewedAt,
    $user['email'],
]);

$orgName = get_customer_workspace_name($user['email']);
if ($clearIdDoc && !empty($rawUser['id_document_name'])) {
    write_audit_log(
        $user['email'],
        'identity_document_deleted',
        'user',
        $user['email'],
        $orgName,
        ['deleted_file_name' => $rawUser['id_document_name'], 'vault_file_removed' => !empty($rawUser['id_document_vault_id'])],
        ['category' => 'deletion', 'severity' => 'warning']
    );
}
if ($clearFacePhoto && !empty($rawUser['face_photo_name'])) {
    write_audit_log(
        $user['email'],
        'face_photo_deleted',
        'user',
        $user['email'],
        $orgName,
        ['deleted_file_name' => $rawUser['face_photo_name'], 'vault_file_removed' => !empty($rawUser['face_photo_vault_id'])],
        ['category' => 'deletion', 'severity' => 'warning']
    );
}

record_audit(
    $user['email'],
    'customer_profile_updated',
    'user',
    $user['email'],
    $orgName,
    [
        'updated_id_doc' => $uploadedIdVault || $clearIdDoc,
        'updated_face_photo' => $uploadedFaceVault || $clearFacePhoto,
        'encrypted_vault_id_doc' => !empty($idDocVaultId),
        'encrypted_vault_face_photo' => !empty($faceVaultId),
        'kyc_status' => $kycStatus,
    ]
);

$rawStmt->execute([$user['email']]);
$updatedUser = format_user_row($rawStmt->fetch() ?: null);

json_response(['ok' => true, 'user' => $updatedUser]);
