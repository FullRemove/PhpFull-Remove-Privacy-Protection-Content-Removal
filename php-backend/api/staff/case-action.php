<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

$user = require_staff();
if ($user['role'] === 'viewer') {
    json_response(['error' => 'Read-only role cannot modify cases.'], 403);
}

$caseId = trim((string) ($_GET['id'] ?? ''));
$target = $caseId !== '' ? fetch_case_by_id($caseId, false) : null;
if (!$target) {
    json_response(['error' => 'Case not found.'], 404);
}

$body = read_json_body();
$action = trim((string) ($body['action'] ?? ''));
$message = trim((string) ($body['message'] ?? ''));
$now = iso_now();
$pdo = db();

if ($action === 'toggle_monitor') {
    $nextMonitor = isset($body['enabled']) && is_bool($body['enabled'])
        ? ($body['enabled'] ? 1 : 0)
        : (empty($target['monitoring_enabled']) ? 1 : 0);
    if ($nextMonitor === 1) {
        $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 1, last_monitored_at = ?, updated_at = ? WHERE id = ?');
        $upd->execute([$now, $now, $caseId]);
    } else {
        $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 0, updated_at = ? WHERE id = ?');
        $upd->execute([$now, $caseId]);
    }
    $summary = $nextMonitor === 1
        ? 'Automated URL watchlist monitoring enabled.'
        : 'Automated URL watchlist monitoring paused.';
    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "watchlist_monitor", ?, "customer", ?)'
    );
    $insAct->execute([uuid_short('act-'), $caseId, $summary, $now]);
    record_audit(
        $user['email'],
        $nextMonitor === 1 ? 'case_monitor_enabled' : 'case_monitor_paused',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email'])
    );
    json_response(['ok' => true, 'case' => fetch_case_by_id($caseId, false), 'message' => $summary]);
}

if ($action === 'assign') {
    $assignee = strtolower(trim((string) ($body['assignee'] ?? '')));
    $upd = $pdo->prepare('UPDATE cases SET assigned_to = ?, updated_at = ? WHERE id = ?');
    $upd->execute([$assignee !== '' ? $assignee : null, $now, $caseId]);
    $actMsg = $assignee !== '' ? "Assigned to analyst {$assignee}." : 'Case returned to unassigned triage pool.';
    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "analyst_assigned", ?, "staff", ?)'
    );
    $insAct->execute([uuid_short('act-'), $caseId, $actMsg, $now]);
    record_audit(
        $user['email'],
        'case_assigned',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email']),
        [
            'previous_assignee' => !empty($target['assigned_to']) ? $target['assigned_to'] : 'unassigned',
            'assigned_to' => $assignee !== '' ? $assignee : 'unassigned',
        ]
    );
    json_response([
        'ok' => true,
        'case' => fetch_case_by_id($caseId, false),
        'message' => $assignee !== '' ? "Assigned to {$assignee}" : 'Unassigned',
    ]);
}

if ($action === 'internal_note') {
    if ($message === '') {
        json_response(['error' => 'Note text is required.'], 400);
    }
    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "internal_note", ?, "staff", ?)'
    );
    $insAct->execute([uuid_short('act-'), $caseId, $message, $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $caseId]);
    record_audit(
        $user['email'],
        'case_internal_note',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email'])
    );
    json_response(['ok' => true, 'case' => fetch_case_by_id($caseId, false), 'message' => 'Internal note saved.']);
}

if ($action === 'reply_customer') {
    if ($message === '') {
        json_response(['error' => 'Reply text is required.'], 400);
    }
    $insMsg = $pdo->prepare(
        'INSERT INTO case_messages (id, case_id, sender_role, sender_email, message, created_at)
         VALUES (?, ?, "staff", ?, ?, ?)'
    );
    $insMsg->execute([uuid_short('msg-'), $caseId, $user['email'], $message, $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $caseId]);
    add_notification(
        $target['customer_email'],
        'New team reply on ' . $target['case_number'],
        mb_substr($message, 0, 140)
    );
    record_audit(
        $user['email'],
        'case_customer_reply',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email'])
    );
    notify_client_staff_reply($target, $user['email'], $message);
    json_response(['ok' => true, 'case' => fetch_case_by_id($caseId, false), 'message' => 'Reply sent to customer.']);
}

if ($action === 'issue_certificate') {
    $wf = evaluate_case_workflow_pipeline($pdo, $target);
    if (empty($wf['paymentCleared'])) {
        json_response([
            'error' => 'Client invoice payment is required before issuing a Final Removal Certificate.',
            'code' => 'PAYMENT_REQUIRED',
            'invoice_number' => $wf['invoiceNumber'] ?? null,
        ], 409);
    }
    $sealCode = compute_verification_seal_code((string) $target['case_number']);
    $certMsg = $message !== ''
        ? "Final Removal Certificate issued ({$sealCode}): {$message}"
        : "Official Final Removal Certificate issued and emailed ({$sealCode}).";
    $insAct = $pdo->prepare(
        'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
         VALUES (?, ?, "certificate_issued", ?, "customer", ?)'
    );
    $insAct->execute([uuid_short('act-'), $caseId, $certMsg, $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $caseId]);
    add_notification(
        $target['customer_email'],
        "Final Removal Certificate issued · {$target['case_number']}",
        $certMsg
    );
    write_audit_log(
        $user['email'],
        'final_certificate_issued',
        'case',
        (string) $target['case_number'],
        get_customer_workspace_name($target['customer_email']),
        ['seal_code' => $sealCode, 'note' => $message],
        ['actor_role' => $user['role'], 'category' => 'case_workflow']
    );
    $updatedCase = fetch_case_by_id($caseId, false) ?: $target;
    notify_client_case_resolution_or_certificate($updatedCase, 'certificate_issued', $certMsg);
    json_response([
        'ok' => true,
        'case' => $updatedCase,
        'message' => $certMsg,
        'seal_code' => $sealCode,
    ]);
}

$gate = check_staff_processing_payment_gate($pdo, $target, $action, 'action');
if (empty($gate['allowed'])) {
    json_response([
        'error' => $gate['error'] ?? 'Client invoice payment is required before staff can process this case.',
        'code' => $gate['code'] ?? 'PAYMENT_REQUIRED',
        'invoice_number' => $gate['invoiceNumber'] ?? null,
    ], 409);
}

$nextStatus = apply_case_transition($target['status'], $action);
if ($nextStatus === null) {
    json_response(['error' => 'Invalid status transition for this case.'], 400);
}

$upd = $pdo->prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?');
$upd->execute([$nextStatus, $now, $caseId]);

if ($action === 'request_information' && $message !== '') {
    $summary = "Staff requested information: {$message}";
} elseif ($action === 'finish_process') {
    $summary = $message !== ''
        ? "Process finished and case resolved: {$message}"
        : 'Staff finished processing and marked the case resolved.';
} else {
    $summary = 'Case status updated to ' . str_replace('_', ' ', $nextStatus) . '.';
}

$insAct = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, ?, ?, "customer", ?)'
);
$insAct->execute([uuid_short('act-'), $caseId, $nextStatus, $summary, $now]);

add_notification($target['customer_email'], "Case {$target['case_number']} updated", $summary);
record_audit(
    $user['email'],
    'case_status_updated',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    [
        'previous_status' => $target['status'],
        'new_status' => $nextStatus,
        'status' => $nextStatus,
        'action' => $action,
    ]
);

$updatedCase = fetch_case_by_id($caseId, false) ?: $target;
if ($nextStatus === 'action_taken') {
    notify_client_case_resolution_or_certificate($updatedCase, 'content_removed', $summary);
} elseif (in_array($nextStatus, ['resolved', 'closed'], true)) {
    notify_client_case_resolution_or_certificate($updatedCase, 'case_resolved', $summary);
}

json_response(['ok' => true, 'case' => $updatedCase, 'message' => $summary]);
