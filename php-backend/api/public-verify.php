<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

if (!check_rate_limit('public_verify', 40, 60)) {
    json_response(['verified' => false, 'error' => 'Too many verification requests. Please wait a minute.'], 429);
}

$rawCode = strtoupper(trim((string) ($_GET['code'] ?? '')));
if ($rawCode === '') {
    json_response(['verified' => false, 'error' => 'Verification seal code is required.'], 400);
}

$allCases = fetch_all_cases(true);
$match = null;
foreach ($allCases as $c) {
    if (
        compute_verification_seal_code($c['case_number']) === $rawCode ||
        strtoupper($c['case_number']) === $rawCode
    ) {
        $match = $c;
        break;
    }
}

if (!$match) {
    json_response(['verified' => false, 'error' => 'No matching record found.'], 404);
}

$latestVerification = null;
if (!empty($match['verifications'])) {
    $first = $match['verifications'][0];
    $latestVerification = [
        'result' => $first['result'],
        'checked_at' => $first['checked_at'],
    ];
}

json_response([
    'verified' => true,
    'case_number' => $match['case_number'],
    'verification_seal_code' => compute_verification_seal_code($match['case_number']),
    'platform' => $match['platform'],
    'complaint_type' => $match['complaint_type'],
    'status' => $match['status'],
    'submitted_at' => $match['submitted_at'],
    'updated_at' => $match['updated_at'],
    'monitoring_enabled' => (bool) ($match['monitoring_enabled'] ?? false),
    'latest_verification' => $latestVerification,
    'mirror_summary' => compute_mirror_summary($match),
]);
