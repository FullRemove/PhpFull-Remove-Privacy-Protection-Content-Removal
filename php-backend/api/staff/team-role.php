<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('POST');

$user = require_staff();
$id = trim((string) ($_GET['id'] ?? ''));
$pdo = db();

$stmt = $pdo->prepare('SELECT * FROM staff_members WHERE id = ? LIMIT 1');
$stmt->execute([$id]);
$member = $stmt->fetch();
if (!$member) {
    json_response(['error' => 'Staff member not found.'], 404);
}

$previousRole = $member['role'];
$previousStatus = $member['status'];

$body = read_json_body();
if (($body['action'] ?? '') === 'suspend') {
    $member['status'] = 'suspended';
    $upd = $pdo->prepare('UPDATE staff_members SET status = "suspended" WHERE id = ?');
    $upd->execute([$id]);
} elseif (!empty($body['role'])) {
    $allowedRoles = ['owner', 'admin', 'analyst', 'viewer'];
    $nextRole = in_array($body['role'], $allowedRoles, true) ? (string) $body['role'] : $member['role'];
    $member['role'] = $nextRole;
    $upd = $pdo->prepare('UPDATE staff_members SET role = ? WHERE id = ?');
    $upd->execute([$nextRole, $id]);
}

write_audit_log(
    $user['email'],
    ($body['action'] ?? '') === 'suspend' ? 'staff_member_suspended' : 'staff_role_updated',
    'staff_member',
    $member['email'],
    'Full Remove Operations',
    [
        'previous_role' => $previousRole,
        'new_role' => $member['role'],
        'previous_status' => $previousStatus,
        'new_status' => $member['status'],
    ],
    ['category' => 'security_role', 'severity' => 'critical']
);

json_response(['ok' => true, 'member' => $member]);
