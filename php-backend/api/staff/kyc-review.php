<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
if (($user['role'] ?? '') === 'viewer') {
    json_response(['error' => 'Viewers cannot modify customer KYC verification status.'], 403);
}

$body = read_json_body();
$targetEmail = strtolower(trim((string) ($body['email'] ?? '')));
if (!validate_email_addr($targetEmail)) {
    json_response(['error' => 'Valid customer email is required.'], 400);
}

$rawStatus = strtolower(trim((string) ($body['kyc_status'] ?? '')));
if (!in_array($rawStatus, ['pending', 'verified', 'rejected'], true)) {
    json_response(['error' => 'KYC status must be pending, verified, or rejected.'], 400);
}
$kycNote = mb_substr(trim((string) ($body['kyc_note'] ?? '')), 0, 500);

$pdo = db();
$stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1');
$stmt->execute([$targetEmail]);
$targetRow = $stmt->fetch();
if (!$targetRow) {
    json_response(['error' => 'Customer account not found.'], 404);
}

$prevStatus = normalize_kyc_status($targetRow['kyc_status'] ?? 'pending');
$now = iso_now();
$upd = $pdo->prepare('UPDATE users SET kyc_status = ?, kyc_note = ?, kyc_reviewed_by = ?, kyc_reviewed_at = ? WHERE email = ?');
$upd->execute([
    $rawStatus,
    $kycNote !== '' ? $kycNote : null,
    $user['email'],
    $now,
    $targetRow['email'],
]);

$statusLabel = $rawStatus === 'verified' ? 'verified' : ($rawStatus === 'rejected' ? 'rejected' : 'returned to pending review');
$notifBody = $kycNote !== ''
    ? $kycNote
    : ($rawStatus === 'verified'
        ? 'Your identity document and verification photo have been verified by our compliance team.'
        : ($rawStatus === 'rejected'
            ? 'Your KYC verification documents could not be accepted. Please upload clearer files in the Account tab.'
            : 'Your KYC verification status has been returned to pending review.'));

add_notification((string) $targetRow['email'], "Identity verification {$statusLabel}", $notifBody);

write_audit_log(
    $user['email'],
    "customer_kyc_{$rawStatus}",
    'customer',
    (string) $targetRow['email'],
    get_customer_workspace_name((string) $targetRow['email']),
    [
        'previous_kyc_status' => $prevStatus,
        'new_kyc_status' => $rawStatus,
        'kyc_note' => $kycNote,
    ],
    [
        'actor_role' => $user['role'],
        'category' => 'security_role',
        'severity' => $rawStatus === 'rejected' ? 'warning' : 'info',
    ]
);

$stmt->execute([$targetEmail]);
$updatedRow = $stmt->fetch() ?: $targetRow;

json_response([
    'ok' => true,
    'kyc' => format_kyc_summary($updatedRow),
]);
