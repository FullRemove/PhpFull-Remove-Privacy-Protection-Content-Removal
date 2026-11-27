<?php
declare(strict_types=1);

/**
 * Full Remove — Staff Audit Log 30-Day Activity Frequency Endpoint
 * GET /api/staff/audit-activity.php
 *
 * Returns a continuous, zero-filled daily time series (default 30 UTC days)
 * aggregated from the MySQL `audit_logs` table using PDO prepared statements.
 * Only aggregated counts per day/severity/outcome are exposed to staff roles.
 */

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';

require_method('GET');
require_staff();
$pdo = db();

$rawDays = (int) ($_GET['days'] ?? 30);
$windowDays = max(7, min(90, $rawDays));
$category = strtolower(trim((string) ($_GET['category'] ?? 'all')));
if ($category === '') {
    $category = 'all';
}

$endTs = gmmktime(0, 0, 0, (int) gmdate('n'), (int) gmdate('j'), (int) gmdate('Y'));
$startTs = $endTs - (($windowDays - 1) * 86400);
$startDate = gmdate('Y-m-d', $startTs);
$endDate = gmdate('Y-m-d', $endTs);
$startIso = $startDate . 'T00:00:00.000Z';

$dayMap = [];
$orderedDates = [];
for ($i = $windowDays - 1; $i >= 0; $i--) {
    $d = gmdate('Y-m-d', $endTs - ($i * 86400));
    $orderedDates[] = $d;
    $dayMap[$d] = [
        'date' => $d,
        'total' => 0,
        'info' => 0,
        'warning' => 0,
        'critical' => 0,
        'deniedOrFailed' => 0,
    ];
}

$whereSql = 'WHERE created_at >= ?';
$params = [$startIso];
if ($category !== 'all') {
    $whereSql .= ' AND category = ?';
    $params[] = $category;
}

$rawSearch = trim((string) ($_GET['q'] ?? ''));
if ($rawSearch !== '') {
    $lowerSearch = function_exists('mb_strtolower') ? mb_strtolower($rawSearch, 'UTF-8') : strtolower($rawSearch);
    $escapedRaw = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $lowerSearch);
    $spacedSearch = preg_replace('/\s+/', ' ', str_replace('_', ' ', $lowerSearch)) ?? $lowerSearch;
    $escapedSpaced = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], trim($spacedSearch));
    $likeRaw = '%' . $escapedRaw . '%';
    $likeSpaced = '%' . $escapedSpaced . '%';
    $whereSql .= " AND (LOWER(actor) LIKE ? ESCAPE '!' OR LOWER(action) LIKE ? ESCAPE '!' OR LOWER(REPLACE(action, '_', ' ')) LIKE ? ESCAPE '!')";
    $params[] = $likeRaw;
    $params[] = $likeRaw;
    $params[] = $likeSpaced;
}

$sql = "SELECT
            SUBSTRING(created_at, 1, 10) AS day_date,
            COUNT(*) AS total_cnt,
            SUM(CASE WHEN severity = 'info' THEN 1 ELSE 0 END) AS info_cnt,
            SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) AS warning_cnt,
            SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_cnt,
            SUM(CASE WHEN outcome <> 'success' THEN 1 ELSE 0 END) AS denied_or_failed_cnt
        FROM audit_logs
        {$whereSql}
        GROUP BY SUBSTRING(created_at, 1, 10)
        ORDER BY day_date ASC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

foreach ($rows as $row) {
    $dayKey = (string) ($row['day_date'] ?? '');
    if (!isset($dayMap[$dayKey])) {
        continue;
    }
    $dayMap[$dayKey] = [
        'date' => $dayKey,
        'total' => (int) ($row['total_cnt'] ?? 0),
        'info' => (int) ($row['info_cnt'] ?? 0),
        'warning' => (int) ($row['warning_cnt'] ?? 0),
        'critical' => (int) ($row['critical_cnt'] ?? 0),
        'deniedOrFailed' => (int) ($row['denied_or_failed_cnt'] ?? 0),
    ];
}

$entriesSql = "SELECT
                    id,
                    actor,
                    actor_role,
                    action,
                    category,
                    severity,
                    outcome,
                    entity_type,
                    entity_id,
                    organization_name,
                    created_at
                FROM audit_logs
                {$whereSql}
                ORDER BY created_at DESC
                LIMIT 500";
$entriesStmt = $pdo->prepare($entriesSql);
$entriesStmt->execute($params);
$entries = array_map(
    static fn(array $r): array => [
        'id' => (string) ($r['id'] ?? ''),
        'actor' => (string) ($r['actor'] ?? ''),
        'actor_role' => (string) ($r['actor_role'] ?? ''),
        'action' => (string) ($r['action'] ?? ''),
        'category' => (string) ($r['category'] ?? ''),
        'severity' => (string) ($r['severity'] ?? 'info'),
        'outcome' => (string) ($r['outcome'] ?? 'success'),
        'entity_type' => (string) ($r['entity_type'] ?? ''),
        'entity_id' => (string) ($r['entity_id'] ?? ''),
        'organization_name' => (string) ($r['organization_name'] ?? ''),
        'created_at' => (string) ($r['created_at'] ?? ''),
    ],
    $entriesStmt->fetchAll()
);

$catStmt = $pdo->prepare(
    'SELECT DISTINCT category FROM audit_logs WHERE created_at >= ? AND category <> "" ORDER BY category ASC'
);
$catStmt->execute([$startIso]);
$availableCategories = array_values(
    array_filter(
        array_map(static fn(array $r): string => (string) ($r['category'] ?? ''), $catStmt->fetchAll()),
        static fn(string $c): bool => $c !== ''
    )
);

$days = [];
$totalEvents = 0;
$activeDays = 0;
$peakDay = null;
$peakCount = 0;
$infoCount = 0;
$warningCount = 0;
$criticalCount = 0;
$deniedOrFailedCount = 0;

foreach ($orderedDates as $d) {
    $point = $dayMap[$d];
    $days[] = $point;
    $totalEvents += $point['total'];
    if ($point['total'] > 0) {
        $activeDays++;
    }
    if ($point['total'] > $peakCount) {
        $peakCount = $point['total'];
        $peakDay = $point['date'];
    }
    $infoCount += $point['info'];
    $warningCount += $point['warning'];
    $criticalCount += $point['critical'];
    $deniedOrFailedCount += $point['deniedOrFailed'];
}

$dailyAverage = round($totalEvents / max(1, count($days)), 1);

json_response([
    'ok' => true,
    'windowDays' => $windowDays,
    'category' => $category,
    'categories' => $availableCategories,
    'days' => $days,
    'entries' => $entries,
    'summary' => [
        'windowDays' => $windowDays,
        'startDate' => $startDate,
        'endDate' => $endDate,
        'totalEvents' => $totalEvents,
        'activeDays' => $activeDays,
        'dailyAverage' => $dailyAverage,
        'peakDay' => $peakDay,
        'peakCount' => $peakCount,
        'infoCount' => $infoCount,
        'warningCount' => $warningCount,
        'criticalCount' => $criticalCount,
        'deniedOrFailedCount' => $deniedOrFailedCount,
    ],
]);

