<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
if ($user['role'] === 'viewer') {
    json_response(['error' => 'Read-only role cannot modify cases.'], 403);
}

$body = read_json_body();
$rawIds = is_array($body['ids'] ?? null) ? $body['ids'] : [];
$ids = [];
foreach ($rawIds as $val) {
    if (is_string($val) && trim($val) !== '') {
        $ids[trim($val)] = true;
    }
    if (count($ids) >= 50) {
        break;
    }
}
$idList = array_keys($ids);

$action = trim((string) ($body['action'] ?? ''));
if (empty($idList)) {
    json_response(['error' => 'Select at least one case first.'], 400);
}
if (!in_array($action, ['assign_self', 'start_review', 'toggle_monitor'], true)) {
    json_response(['error' => 'Unsupported bulk case action.'], 400);
}

$pdo = db();
$now = iso_now();
$updatedCount = 0;
$skippedUnpaidCount = 0;
$changedCases = [];

$insAct = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, ?, ?, ?, ?)'
);

foreach ($idList as $caseId) {
    $cStmt = $pdo->prepare('SELECT * FROM cases WHERE id = ? LIMIT 1');
    $cStmt->execute([$caseId]);
    $target = $cStmt->fetch();
    if (!$target) {
        continue;
    }

    if ($action === 'assign_self') {
        $prevAssignee = $target['assigned_to'] ?: 'unassigned';
        $upd = $pdo->prepare('UPDATE cases SET assigned_to = ?, updated_at = ? WHERE id = ?');
        $upd->execute([$user['email'], $now, $caseId]);
        $insAct->execute([
            uuid_short('act-'),
            $caseId,
            'analyst_assigned',
            "Assigned to analyst {$user['email']} (bulk action).",
            'staff',
            $now,
        ]);
        $changedCases[] = [
            'case_id' => $caseId,
            'case_number' => $target['case_number'],
            'previous_assignee' => $prevAssignee,
            'new_assignee' => $user['email'],
        ];
        $updatedCount++;
    } elseif ($action === 'start_review') {
        $gate = check_staff_processing_payment_gate($pdo, $target, 'start_review', 'action');
        if (empty($gate['allowed'])) {
            $skippedUnpaidCount++;
            continue;
        }
        $prevStatus = (string) $target['status'];
        $nextStatus = apply_case_transition($prevStatus, 'start_review');
        if ($nextStatus === null) {
            continue;
        }
        $upd = $pdo->prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?');
        $upd->execute([$nextStatus, $now, $caseId]);
        $insAct->execute([
            uuid_short('act-'),
            $caseId,
            $nextStatus,
            'Case status updated to reviewing.',
            'customer',
            $now,
        ]);
        $changedCases[] = [
            'case_id' => $caseId,
            'case_number' => $target['case_number'],
            'previous_status' => $prevStatus,
            'new_status' => $nextStatus,
        ];
        $updatedCount++;
    } elseif ($action === 'toggle_monitor') {
        $prevMonitor = (int) $target['monitoring_enabled'] === 1;
        $nextMonitor = $prevMonitor ? 0 : 1;
        if ($nextMonitor === 1) {
            $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 1, last_monitored_at = ?, updated_at = ? WHERE id = ?');
            $upd->execute([$now, $now, $caseId]);
        } else {
            $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 0, updated_at = ? WHERE id = ?');
            $upd->execute([$now, $caseId]);
        }
        $insAct->execute([
            uuid_short('act-'),
            $caseId,
            'watchlist_monitor',
            $nextMonitor === 1 ? 'Automated URL watchlist monitoring enabled.' : 'Automated URL watchlist monitoring paused.',
            'customer',
            $now,
        ]);
        $changedCases[] = [
            'case_id' => $caseId,
            'case_number' => $target['case_number'],
            'previous_monitoring' => $prevMonitor,
            'new_monitoring' => $nextMonitor === 1,
        ];
        $updatedCount++;
    }
}

if ($updatedCount > 0) {
    write_audit_log(
        $user['email'],
        'bulk_' . $action,
        'case',
        $updatedCount . ' cases',
        'Staff Queue',
        [
            'case_ids' => $idList,
            'updated_count' => $updatedCount,
            'skipped_unpaid_count' => $skippedUnpaidCount,
            'changes' => $changedCases,
        ],
        [
            'actor_role' => resolve_platform_role($user),
            'category' => 'case_workflow',
            'severity' => 'info',
            'outcome' => 'success',
        ]
    );
}

if ($action === 'start_review' && $updatedCount === 0 && $skippedUnpaidCount > 0) {
    json_response([
        'error' => 'Selected case(s) cannot start processing until client invoice payment is settled.',
        'code' => 'PAYMENT_REQUIRED',
        'skipped_unpaid_count' => $skippedUnpaidCount,
    ], 409);
}

json_response([
    'ok' => true,
    'updated_count' => $updatedCount,
    'skipped_unpaid_count' => $skippedUnpaidCount,
    'cases' => fetch_all_cases(false),
]);
