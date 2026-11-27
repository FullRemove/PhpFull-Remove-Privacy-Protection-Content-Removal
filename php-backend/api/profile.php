<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_method('PATCH', 'POST');

$user = require_active_user();
$body = read_json_body();
$pdo = db();

$name = $user['name'];
if (isset($body['name']) && is_string($body['name']) && trim($body['name']) !== '') {
    $name = mb_substr(trim($body['name']), 0, 120);
}
$phone = $user['phone'];
if (isset($body['phone']) && is_string($body['phone'])) {
    $phone = mb_substr(trim($body['phone']), 0, 30);
}

$idDocName = $user['id_document_name'] ?? null;
$idDocAt = $user['id_document_uploaded_at'] ?? null;
if (isset($body['id_document_name']) && is_string($body['id_document_name']) && trim($body['id_document_name']) !== '') {
    $idDocName = trim($body['id_document_name']);
    $idDocAt = iso_now();
}
if (!empty($body['clear_id_document'])) {
    $idDocName = null;
    $idDocAt = null;
}

$faceName = $user['face_photo_name'] ?? null;
$faceAt = $user['face_photo_uploaded_at'] ?? null;
if (isset($body['face_photo_name']) && is_string($body['face_photo_name']) && trim($body['face_photo_name']) !== '') {
    $faceName = trim($body['face_photo_name']);
    $faceAt = iso_now();
}
if (!empty($body['clear_face_photo'])) {
    $faceName = null;
    $faceAt = null;
}

$upd = $pdo->prepare(
    'UPDATE users SET name = ?, phone = ?, id_document_name = ?, id_document_uploaded_at = ?, face_photo_name = ?, face_photo_uploaded_at = ?
     WHERE email = ?'
);
$upd->execute([$name, $phone, $idDocName, $idDocAt, $faceName, $faceAt, $user['email']]);

$orgName = get_customer_workspace_name($user['email']);
if (!empty($body['clear_id_document']) && !empty($user['id_document_name'])) {
    write_audit_log(
        $user['email'],
        'identity_document_deleted',
        'user',
        $user['email'],
        $orgName,
        ['deleted_file_name' => $user['id_document_name']],
        ['category' => 'deletion', 'severity' => 'warning']
    );
}
if (!empty($body['clear_face_photo']) && !empty($user['face_photo_name'])) {
    write_audit_log(
        $user['email'],
        'face_photo_deleted',
        'user',
        $user['email'],
        $orgName,
        ['deleted_file_name' => $user['face_photo_name']],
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
        'updated_id_doc' => !empty($body['id_document_name']) || !empty($body['clear_id_document']),
        'updated_face_photo' => !empty($body['face_photo_name']) || !empty($body['clear_face_photo']),
    ]
);

$uStmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$uStmt->execute([$user['email']]);
$updatedUser = format_user_row($uStmt->fetch() ?: null);

json_response(['ok' => true, 'user' => $updatedUser]);
