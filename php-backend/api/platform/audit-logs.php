<?php
declare(strict_types=1);

/**
 * Full Remove — Dedicated Administrative Accountability & Audit Log Query Endpoint
 * GET /api/platform/audit-logs.php
 *
 * Supported query params:
 *   actor, action, category, severity (info|warning|critical), outcome (success|failure|denied),
 *   entity_type, entity_id, date_from, date_to, q (substring search), limit (1-1000), offset (>=0)
 */

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';

require_method('GET');
$user = require_staff();
$currentRole = resolve_platform_role($user);
$actor = $user['email'];

if (!has_platform_permission($currentRole, 'audit')) {
    write_audit_log(
        $actor,
        'platform_permission_denied',
        'platform_view',
        'audit_logs',
        'Central Operations',
        ['required_permission' => 'audit'],
        ['actor_role' => $currentRole, 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response(['error' => "Role \"{$currentRole}\" lacks permission \"audit\" to view audit logs."], 403);
}

$limit = max(1, min(1000, (int) ($_GET['limit'] ?? 250)));
$offset = max(0, (int) ($_GET['offset'] ?? 0));

$result = query_audit_logs($_GET, $limit, $offset);
$events = array_map('format_audit_row', $result['rows']);

$pdo = db();
$summaryRows = $pdo->query(
    'SELECT severity, outcome, COUNT(*) AS cnt FROM audit_logs GROUP BY severity, outcome'
)->fetchAll();

$criticalCount = 0;
$warningCount = 0;
$infoCount = 0;
$failedOrDeniedCount = 0;

foreach ($summaryRows as $sr) {
    $cnt = (int) ($sr['cnt'] ?? 0);
    $sev = (string) ($sr['severity'] ?? 'info');
    $out = (string) ($sr['outcome'] ?? 'success');
    if ($sev === 'critical') {
        $criticalCount += $cnt;
    } elseif ($sev === 'warning') {
        $warningCount += $cnt;
    } else {
        $infoCount += $cnt;
    }
    if ($out !== 'success') {
        $failedOrDeniedCount += $cnt;
    }
}

json_response([
    'ok' => true,
    'current_role' => $currentRole,
    'actor' => $actor,
    'total' => $result['total'],
    'limit' => $limit,
    'offset' => $offset,
    'summary' => [
        'critical' => $criticalCount,
        'warning' => $warningCount,
        'info' => $infoCount,
        'failed_or_denied' => $failedOrDeniedCount,
    ],
    'events' => $events,
]);
