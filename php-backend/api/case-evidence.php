<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$caseId = trim((string) ($_GET['id'] ?? ''));
if ($caseId === '') {
    json_response(['error' => 'Case ID is required.'], 400);
}

$target = fetch_case_by_id($caseId, false);
if (!$target || ($target['customer_email'] !== $user['email'] && $user['role'] === 'customer')) {
    json_response(['error' => 'Case not found.'], 404);
}

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
$isMultipart = str_contains($contentType, 'multipart/form-data') || !empty($_FILES) || !empty($_POST);
$body = $isMultipart ? $_POST : read_json_body();

$title = trim((string) ($body['title'] ?? ''));
if ($title === '') {
    if ($isMultipart && empty($_POST) && empty($_FILES) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        json_response(['error' => 'Uploaded file exceeds the server POST size limit (25 MB maximum).'], 400);
    }
    json_response(['error' => 'Evidence title is required.'], 400);
}

$categoryRaw = (string) ($body['category'] ?? 'screenshot');
$allowedCats = ['screenshot', 'ownership_proof', 'identity', 'correspondence', 'threat_log'];
$category = in_array($categoryRaw, $allowedCats, true) ? $categoryRaw : 'screenshot';

$referenceUrl = trim((string) ($body['reference_url'] ?? ''));
$fileName = trim((string) ($body['file_name'] ?? ''));
$fileBase64 = (string) ($body['file_content_base64'] ?? '');
$mimeType = trim((string) ($body['mime_type'] ?? ''));
$notes = trim((string) ($body['notes'] ?? ''));

$evId = uuid_short('ev-');
$now = iso_now();
$fileBytes = null;
$safeMime = null;
$safeFileName = $fileName !== '' ? sanitize_upload_filename($fileName, 'evidence.bin') : '';

if (!empty($_FILES['file'])) {
    $upload = $_FILES['file'];
    $errCode = (int) ($upload['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errCode !== UPLOAD_ERR_NO_FILE) {
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            json_response(['error' => 'Uploaded evidence file exceeds 25 MB maximum limit.'], 400);
        }
        if ($errCode !== UPLOAD_ERR_OK) {
            json_response(['error' => 'File upload failed on server (code ' . $errCode . ').'], 400);
        }
        $tmpPath = (string) ($upload['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            json_response(['error' => 'Invalid uploaded evidence payload.'], 400);
        }
        $rawBytes = @file_get_contents($tmpPath);
        if (!is_string($rawBytes)) {
            json_response(['error' => 'Could not read uploaded evidence file.'], 400);
        }
        $origName = sanitize_upload_filename((string) ($upload['name'] ?? $safeFileName ?: 'evidence.bin'), 'evidence.bin');
        $detectedMime = detect_upload_mime($rawBytes, (string) ($upload['type'] ?? $mimeType));
        $check = validate_evidence_upload($origName, $detectedMime, strlen($rawBytes));
        if (!$check['ok']) {
            json_response(['error' => $check['error']], 400);
        }
        $fileBytes = $rawBytes;
        $safeFileName = $origName;
        $safeMime = $check['mime'];
    }
} elseif (trim($fileBase64) !== '') {
    $cleaned = preg_replace('/^data:[^;]+;base64,/', '', trim($fileBase64));
    $decoded = base64_decode((string) $cleaned, true);
    if ($decoded === false) {
        json_response(['error' => 'Invalid base64 file content.'], 400);
    }
    $check = validate_evidence_upload($safeFileName !== '' ? $safeFileName : 'evidence.bin', $mimeType, strlen($decoded));
    if (!$check['ok']) {
        json_response(['error' => $check['error']], 400);
    }
    $fileBytes = $decoded;
    $safeMime = $check['mime'];
}

$digest = $fileBytes !== null
    ? substr(hash('sha256', $fileBytes), 0, 16)
    : substr(hash('sha256', "{$caseId}|{$title}|{$safeFileName}|{$referenceUrl}|{$now}"), 0, 16);

if ($fileBytes !== null) {
    if (!encrypt_and_store_vault_file($evId, $fileBytes)) {
        json_response(['error' => 'Failed to store encrypted evidence binary.'], 500);
    }
}

$pdo = db();
$roleType = $user['role'] === 'customer' ? 'customer' : 'staff';
$hasEncrypted = $fileBytes !== null ? 1 : 0;
$safeTitle = mb_substr($title, 0, 160);
$dbMime = $fileBytes !== null ? substr((string) ($safeMime ?: 'application/octet-stream'), 0, 100) : null;
$fileSize = $fileBytes !== null ? strlen($fileBytes) : null;

$insEv = $pdo->prepare(
    'INSERT INTO case_evidence (id, case_id, title, category, reference_url, file_name, sha256_preview, has_encrypted_file, mime_type, file_size_bytes, notes, uploaded_by_role, uploaded_by_email, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
$insEv->execute([
    $evId,
    $caseId,
    $safeTitle,
    $category,
    $referenceUrl !== '' ? $referenceUrl : null,
    $safeFileName !== '' ? $safeFileName : null,
    $digest,
    $hasEncrypted,
    $dbMime,
    $fileSize,
    $notes !== '' ? $notes : null,
    $roleType,
    $user['email'],
    $now,
]);

$actMsg = 'Evidence archived' . ($fileBytes !== null ? ' (AES-256-GCM encrypted)' : '') . ': "' . $safeTitle . '" (' . $digest . ').';
$insAct = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, "evidence_added", ?, "customer", ?)'
);
$insAct->execute([uuid_short('act-'), $caseId, $actMsg, $now]);

$updCase = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
$updCase->execute([$now, $caseId]);

record_audit(
    $user['email'],
    $user['role'] === 'customer' ? 'case_evidence_uploaded' : 'case_evidence_added',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    [
        'evidence_title' => $safeTitle,
        'category' => $category,
        'sha256_preview' => $digest,
        'encrypted_binary' => $fileBytes !== null,
        'mime_type' => $dbMime,
        'file_size_bytes' => $fileSize,
    ]
);

$updatedCase = fetch_case_by_id($caseId, $user['role'] === 'customer');
$item = [
    'id' => $evId,
    'title' => $safeTitle,
    'category' => $category,
    'sha256_preview' => $digest,
    'has_encrypted_file' => $fileBytes !== null,
    'uploaded_by_role' => $roleType,
    'uploaded_by_email' => $user['email'],
    'created_at' => $now,
];
if ($referenceUrl !== '') $item['reference_url'] = $referenceUrl;
if ($safeFileName !== '') $item['file_name'] = $safeFileName;
if ($dbMime !== null) $item['mime_type'] = $dbMime;
if ($fileSize !== null) $item['file_size_bytes'] = $fileSize;
if ($notes !== '') $item['notes'] = $notes;

json_response(['ok' => true, 'evidence' => $item, 'case' => $updatedCase]);
