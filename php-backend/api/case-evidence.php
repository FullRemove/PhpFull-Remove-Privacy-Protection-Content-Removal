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

$body = read_json_body();
$title = trim((string) ($body['title'] ?? ''));
if ($title === '') {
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

if (trim($fileBase64) !== '') {
    $cleaned = preg_replace('/^data:[^;]+;base64,/', '', trim($fileBase64));
    $decoded = base64_decode((string) $cleaned, true);
    if ($decoded === false) {
        json_response(['error' => 'Invalid base64 file content.'], 400);
    }
    if (strlen($decoded) > 3 * 1024 * 1024) {
        json_response(['error' => 'Uploaded evidence file exceeds 3 MB maximum limit.'], 400);
    }
    $fileBytes = $decoded;
}

$digest = $fileBytes !== null
    ? substr(hash('sha256', $fileBytes), 0, 16)
    : substr(hash('sha256', "{$caseId}|{$title}|{$fileName}|{$referenceUrl}|{$now}"), 0, 16);

if ($fileBytes !== null) {
    if (!encrypt_and_store_vault_file($evId, $fileBytes)) {
        json_response(['error' => 'Failed to store encrypted evidence binary.'], 500);
    }
}

$pdo = db();
$roleType = $user['role'] === 'customer' ? 'customer' : 'staff';
$hasEncrypted = $fileBytes !== null ? 1 : 0;
$safeTitle = mb_substr($title, 0, 160);
$safeMime = $fileBytes !== null ? substr($mimeType ?: 'application/octet-stream', 0, 100) : null;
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
    $fileName !== '' ? $fileName : null,
    $digest,
    $hasEncrypted,
    $safeMime,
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
if ($fileName !== '') $item['file_name'] = $fileName;
if ($safeMime !== null) $item['mime_type'] = $safeMime;
if ($fileSize !== null) $item['file_size_bytes'] = $fileSize;
if ($notes !== '') $item['notes'] = $notes;

json_response(['ok' => true, 'evidence' => $item, 'case' => $updatedCase]);
