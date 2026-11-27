<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

if (!check_rate_limit('inquiry_track', 30, 60)) {
    json_response(['ok' => false, 'error' => 'Too many tracking requests. Please wait a minute.'], 429);
}

$rawCode = normalize_tracking_code((string) ($_GET['code'] ?? ''));
if ($rawCode === '') {
    json_response(['ok' => false, 'error' => 'Reference code is required.'], 400);
}

$pdo = db();
$rows = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll();
$match = null;
foreach ($rows as $row) {
    if (get_inquiry_tracking_code((string) $row['id']) === $rawCode) {
        $match = $row;
        break;
    }
}

if (!$match) {
    json_response(['ok' => false, 'error' => 'No matching inquiry reference found.'], 404);
}

$linkedCaseNumber = null;
$linkedCaseStatus = null;
if (!empty($match['converted_case_id'])) {
    $cStmt = $pdo->prepare('SELECT case_number, status FROM cases WHERE id = ? LIMIT 1');
    $cStmt->execute([$match['converted_case_id']]);
    $linked = $cStmt->fetch();
    if ($linked) {
        $linkedCaseNumber = $linked['case_number'];
        $linkedCaseStatus = $linked['status'];
    }
}

json_response([
    'ok' => true,
    'tracking_code' => get_inquiry_tracking_code((string) $match['id']),
    'status' => $match['status'] ?: 'new',
    'interest' => $match['interest'],
    'created_at' => $match['created_at'],
    'linked_case_number' => $linkedCaseNumber,
    'linked_case_status' => $linkedCaseStatus,
]);
