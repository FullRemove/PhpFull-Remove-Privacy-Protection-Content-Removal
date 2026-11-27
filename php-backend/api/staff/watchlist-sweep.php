<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
if ($user['role'] === 'viewer') {
    json_response(['error' => 'Read-only role cannot run watchlist sweeps.'], 403);
}

$body = read_json_body();
$targetIds = is_array($body['ids'] ?? null)
    ? array_values(array_filter($body['ids'], static fn($x) => is_string($x)))
    : null;

$sweep = execute_watchlist_sweep($user['email'], $targetIds);

json_response([
    'ok' => true,
    'summary' => $sweep['summary'],
    'results' => $sweep['results'],
    'checked_at' => $sweep['checked_at'],
    'cases' => fetch_all_cases(false),
]);
