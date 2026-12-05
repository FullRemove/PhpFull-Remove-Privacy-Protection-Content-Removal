<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';

$method = require_method('GET', 'POST');
$user = require_staff();
$pdo = db();

$allSections = [
    'overview',
    'customers',
    'payments',
    'cases',
    'support',
    'requests',
    'audit',
    'reports',
    'visitors',
    'roles',
];

$viewPermMap = [
    'overview' => 'overview',
    'customers' => 'customers',
    'customer_profile' => 'customers',
    'payments' => 'payments',
    'cases' => 'cases',
    'case' => 'cases',
    'support' => 'support',
    'ticket' => 'support',
    'requests' => 'requests',
    'audit' => 'audit',
    'reports' => 'reports',
    'visitors' => 'visitors',
    'roles' => 'roles',
];

$actionPermMap = [
    'payment_review' => 'write_payments',
    'payment_whatsapp_status' => 'write_payments',
    'wallet_update' => 'write_payments',
    'system_controls_update' => 'write_payments',
    'case_note' => 'write_cases',
    'case_reply' => 'write_cases',
    'case_status' => 'write_cases',
    'case_assign' => 'write_cases',
    'case_toggle_monitor' => 'write_cases',
    'case_issue_certificate' => 'write_cases',
    'case_submission' => 'write_cases',
    'case_verification' => 'write_cases',
    'check_url' => 'write_cases',
    'watchlist_sweep' => 'write_cases',
    'inquiry_convert' => 'write_cases',
    'support_note' => 'write_support',
    'support_reply' => 'write_support',
    'support_status' => 'write_support',
    'request_review' => 'write_requests',
    'customer_status' => 'write_roles',
    'set_role' => 'write_roles',
    'suspend_role' => 'write_roles',
    'broadcast_notice' => 'broadcast',
    'evidence_delete' => 'write_cases',
    'kyc_review' => 'write_cases',
    'case_delete' => 'write_roles',
    'inquiry_delete' => 'write_cases',
    'staff_invitation_revoke' => 'write_roles',
    'user_sessions_revoke' => 'write_roles',
];

$currentRole = resolve_platform_role($user);
$actor = $user['email'];
$sections = array_values(array_filter($allSections, static function (string $sec) use ($viewPermMap, $currentRole): bool {
    $perm = $viewPermMap[$sec] ?? null;
    return $perm ? has_platform_permission($currentRole, $perm) : false;
}));

if ($method === 'GET') {
    $view = (string) ($_GET['view'] ?? 'overview');
    $reqPerm = $viewPermMap[$view] ?? null;
    if (!$reqPerm) {
        json_response(['error' => 'Unknown platform operations view.'], 400);
    }
    if (!has_platform_permission($currentRole, $reqPerm)) {
        write_audit_log(
            $actor,
            'platform_permission_denied',
            'platform_view',
            $view,
            'Central Operations',
            ['required_permission' => $reqPerm, 'view' => $view],
            ['actor_role' => $currentRole, 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
        );
        json_response(['error' => "Role \"{$currentRole}\" lacks permission \"{$reqPerm}\" for this section."], 403);
    }

    $customerUsers = $pdo->query('SELECT * FROM users WHERE role = "customer" ORDER BY created_at DESC')->fetchAll();
    $userMap = [];
    foreach ($pdo->query('SELECT * FROM users')->fetchAll() as $uRow) {
        $userMap[strtolower($uRow['email'])] = $uRow;
    }

    if ($view === 'overview') {
        $allCases = fetch_all_cases(false);
        $tickets = $pdo->query('SELECT status FROM support_tickets')->fetchAll();
        $reqs = $pdo->query('SELECT status FROM data_requests')->fetchAll();
        $pays = $pdo->query('SELECT status FROM payments')->fetchAll();
        $inquiries = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll();
        $auditRows = $pdo->query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50')->fetchAll();

        $casesOpen = count(array_filter($allCases, static fn($c) => !in_array($c['status'], ['resolved', 'closed', 'rejected'], true)));
        $supportOpen = count(array_filter($tickets, static fn($t) => !in_array($t['status'], ['resolved', 'closed'], true)));
        $requestsOpen = count(array_filter($reqs, static fn($r) => !in_array($r['status'], ['completed', 'rejected'], true)));
        $pendingPayments = count(array_filter($pays, static fn($p) => $p['status'] === 'pending_review'));
        $slaAttention = count(array_filter($allCases, static function ($c) {
            $sla = compute_case_sla($c);
            return $sla['health'] === 'overdue' || $sla['health'] === 'due_soon';
        }));
        $inquiriesNew = count(array_filter($inquiries, static fn($i) => empty($i['status']) || $i['status'] === 'new'));

        $gammalPidRaw = preg_replace('/^#+\s*/', '', trim((string) cfg('GAMMAL_PROJECT_ID', '')));
        $gammalConfigured = trim((string) ($gammalPidRaw ?? '')) !== '';

        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'overview' => [
                'organizations' => count($customerUsers),
                'cases' => ['total' => count($allCases), 'open' => $casesOpen, 'sla_attention' => $slaAttention],
                'support' => ['total' => count($tickets), 'open' => $supportOpen],
                'requests' => ['total' => count($reqs), 'open' => $requestsOpen],
                'pending_payments' => $pendingPayments,
                'inquiries_new' => $inquiriesNew,
            ],
            'security_posture' => compute_security_posture(),
            'system_controls' => fetch_system_controls($pdo),
            'can_manage_system_controls' => can_manage_system_controls((string) ($user['role'] ?? 'customer'), $currentRole),
            'gammal_configured' => $gammalConfigured,
            'inquiries' => $inquiries,
            'events' => array_map('format_audit_row', $auditRows),
        ]);
    }

    if ($view === 'customers') {
        $allCases = $pdo->query('SELECT id, customer_email, service_code, status FROM cases ORDER BY submitted_at DESC')->fetchAll();
        $allTickets = $pdo->query('SELECT id, customer_email FROM support_tickets')->fetchAll();
        $allInvoices = $pdo->query('SELECT * FROM invoices ORDER BY created_at DESC')->fetchAll();

        $customers = [];
        foreach ($customerUsers as $u) {
            $em = strtolower($u['email']);
            $uCases = array_values(array_filter($allCases, static fn($c) => strtolower($c['customer_email']) === $em));
            $uTickets = array_values(array_filter($allTickets, static fn($t) => strtolower($t['customer_email']) === $em));
            $uInvoices = array_values(array_filter($allInvoices, static fn($i) => strtolower($i['customer_email']) === $em));
            $latestInv = $uInvoices[0] ?? null;

            $customers[] = [
                'organization_id' => $u['email'],
                'account_name' => $u['name'] ?: $u['email'],
                'email' => $u['email'],
                'phone' => $u['phone'] ?: '',
                'workspace_name' => $u['workspace_name'] ?: (($u['name'] ?: 'Customer') . ' Workspace'),
                'plan_code' => $latestInv['service_code'] ?? ($uCases[0]['service_code'] ?? 'starter'),
                'subscription_status' => $latestInv ? $latestInv['status'] : 'none',
                'invoice_count' => count($uInvoices),
                'case_count' => count($uCases),
                'support_count' => count($uTickets),
                'registered_at' => $u['created_at'],
                'access_status' => $u['access_status'] ?: 'active',
                'kyc_status' => normalize_kyc_status($u['kyc_status'] ?? 'pending'),
                'has_id_document_file' => !empty($u['id_document_vault_id']),
                'has_face_photo_file' => !empty($u['face_photo_vault_id']),
            ];
        }

        $attention = count(array_filter($allCases, static fn($c) => $c['status'] === 'needs_information'));
        $activeSubs = count(array_filter($customers, static fn($c) => in_array($c['subscription_status'], ['paid', 'pending_review'], true)));

        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'summary' => [
                'registered' => count($customers),
                'active_subscriptions' => $activeSubs,
                'attention' => $attention,
            ],
            'customers' => $customers,
        ]);
    }

    if ($view === 'payments') {
        ensure_payment_links_schema($pdo);
        $payRows = $pdo->query('SELECT * FROM payments ORDER BY submitted_at DESC')->fetchAll();
        $invMap = [];
        foreach ($pdo->query('SELECT * FROM invoices')->fetchAll() as $inv) {
            $invMap[$inv['id']] = $inv;
        }
        $payments = [];
        foreach ($payRows as $p) {
            $em = strtolower($p['customer_email']);
            $u = $userMap[$em] ?? null;
            $inv = $invMap[$p['invoice_id']] ?? null;
            $payments[] = [
                'id' => $p['id'],
                'invoice_id' => $p['invoice_id'],
                'invoice_number' => $p['invoice_number'],
                'plan_code' => $inv['service_code'] ?? '',
                'service_name' => $inv['service_name'] ?? '',
                'customer_reference' => $p['reference'],
                'organization_name' => $u ? ($u['workspace_name'] ?: $u['name'] ?: $u['email']) : $p['customer_email'],
                'customer_name' => $u ? ($u['name'] ?: $p['customer_email']) : $p['customer_email'],
                'customer_email' => $p['customer_email'],
                'phone_number' => $u['phone'] ?? '',
                'amount' => (float) $p['amount_usd'],
                'currency' => 'USD',
                'method' => $p['method'],
                'payment_type' => $p['payment_type'] ?? 'full',
                'payment_link_id' => $p['payment_link_id'] ?? null,
                'status' => $p['status'],
                'invoice_status' => $inv['status'] ?? 'unpaid',
                'whatsapp_status' => $p['whatsapp_status'] ?? 'none',
                'has_encrypted_receipt' => !empty($p['receipt_vault_id']),
                'receipt_file_name' => $p['receipt_file_name'] ?? null,
                'receipt_mime_type' => $p['receipt_mime_type'] ?? null,
                'receipt_size_bytes' => isset($p['receipt_size_bytes']) && $p['receipt_size_bytes'] !== null ? (int) $p['receipt_size_bytes'] : null,
                'receipt_sha256_preview' => $p['receipt_sha256_preview'] ?? null,
                'admin_note' => $p['admin_note'] ?? '',
                'reviewed_by' => $p['reviewed_by'] ?? '',
                'reviewed_at' => $p['reviewed_at'] ?? '',
                'created_at' => $p['submitted_at'],
            ];
        }
        $gammalPidRaw = preg_replace('/^#+\s*/', '', trim((string) cfg('GAMMAL_PROJECT_ID', '')));
        $gammalConfigured = trim((string) ($gammalPidRaw ?? '')) !== '';

        json_response([
            'current_role' => $currentRole,
            'account_role' => $user['role'],
            'can_manage_wallets' => can_manage_clinic_wallets((string) ($user['role'] ?? 'customer')),
            'can_manage_system_controls' => can_manage_system_controls((string) ($user['role'] ?? 'customer'), $currentRole),
            'wallets' => fetch_clinic_wallets($pdo),
            'system_controls' => fetch_system_controls($pdo),
            'gammal_configured' => $gammalConfigured,
            'actor' => $actor,
            'sections' => $sections,
            'payments' => $payments,
        ]);
    }

    if ($view === 'customer_profile') {
        $id = trim((string) ($_GET['id'] ?? ''));
        $pStmt = $pdo->prepare('SELECT customer_email FROM payments WHERE id = ? LIMIT 1');
        $pStmt->execute([$id]);
        $payRow = $pStmt->fetch();
        $email = strtolower($payRow ? $payRow['customer_email'] : $id);
        $u = $userMap[$email] ?? null;
        if (!$u) {
            json_response(['error' => 'Customer profile not found.'], 404);
        }
        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'customer' => [
                'full_name' => $u['name'],
                'email' => $u['email'],
                'phone_number' => $u['phone'] ?? '',
                'workspace_name' => $u['workspace_name'] ?: $u['name'] ?: $u['email'],
                'access_status' => $u['access_status'] ?: 'active',
                'profile_created_at' => $u['created_at'],
                'profile_updated_at' => $u['id_document_uploaded_at'] ?: $u['created_at'],
                'identity_document_name' => $u['id_document_name'] ?? '',
                'identity_photo_name' => $u['face_photo_name'] ?? '',
                'kyc_status' => normalize_kyc_status($u['kyc_status'] ?? 'pending'),
                'kyc_note' => $u['kyc_note'] ?? '',
                'kyc_reviewed_by' => $u['kyc_reviewed_by'] ?? '',
                'kyc_reviewed_at' => $u['kyc_reviewed_at'] ?? '',
                'has_id_document_file' => !empty($u['id_document_vault_id']),
                'id_document_mime' => $u['id_document_mime'] ?? '',
                'id_document_size_bytes' => isset($u['id_document_size_bytes']) && $u['id_document_size_bytes'] !== null ? (int) $u['id_document_size_bytes'] : null,
                'id_document_uploaded_at' => $u['id_document_uploaded_at'] ?? '',
                'has_face_photo_file' => !empty($u['face_photo_vault_id']),
                'face_photo_mime' => $u['face_photo_mime'] ?? '',
                'face_photo_size_bytes' => isset($u['face_photo_size_bytes']) && $u['face_photo_size_bytes'] !== null ? (int) $u['face_photo_size_bytes'] : null,
                'face_photo_uploaded_at' => $u['face_photo_uploaded_at'] ?? '',
            ],
        ]);
    }

    if ($view === 'cases') {
        $orgFilter = strtolower(trim((string) ($_GET['organization_id'] ?? '')));
        $allCases = fetch_all_cases(false, $orgFilter !== '' ? $orgFilter : null);
        $invs = $pdo->query('SELECT * FROM invoices ORDER BY created_at DESC')->fetchAll();
        $pays = $pdo->query('SELECT * FROM payments ORDER BY submitted_at DESC')->fetchAll();

        $cases = [];
        foreach ($allCases as $c) {
            $inv = null;
            foreach ($invs as $i) {
                if ($i['case_id'] === $c['id']) {
                    $inv = $i;
                    break;
                }
            }
            $pay = null;
            if ($inv) {
                foreach ($pays as $p) {
                    if ($p['invoice_id'] === $inv['id']) {
                        $pay = $p;
                        break;
                    }
                }
            }
            $wf = evaluate_case_workflow_pipeline($pdo, $c);
            $u = $userMap[strtolower($c['customer_email'])] ?? null;
            $c['organization_name'] = $u ? ($u['workspace_name'] ?: $u['name'] ?: $c['customer_email']) : $c['customer_email'];
            $c['invoice_id'] = $inv['id'] ?? null;
            $c['invoice_number'] = $inv['invoice_number'] ?? null;
            $c['invoice_status'] = $inv['status'] ?? null;
            $c['invoice_amount_usd'] = isset($inv['amount_usd']) ? (float) $inv['amount_usd'] : 0;
            $c['approved_paid_usd'] = $wf['approvedPaidUsd'];
            $c['payment_cleared'] = $wf['paymentCleared'];
            $c['payment_pending_review'] = $wf['paymentPendingReview'];
            $c['payment_id'] = $pay['id'] ?? null;
            $c['payment_status'] = $pay['status'] ?? null;
            $c['last_activity_at'] = $c['updated_at'];
            $cases[] = $c;
        }
        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'system_controls' => fetch_system_controls($pdo),
            'can_manage_system_controls' => can_manage_system_controls((string) ($user['role'] ?? 'customer'), $currentRole),
            'cases' => $cases,
        ]);
    }

    if ($view === 'case') {
        $id = trim((string) ($_GET['id'] ?? ''));
        $c = fetch_case_by_id($id, false);
        if (!$c) {
            json_response(['error' => 'Case not found.'], 404);
        }
        $c['organization_name'] = get_customer_workspace_name($c['customer_email']);
        $invStmt = $pdo->prepare('SELECT * FROM invoices WHERE case_id = ? ORDER BY created_at DESC');
        $invStmt->execute([$c['id']]);
        $caseInvoices = array_map('format_invoice_row', $invStmt->fetchAll());
        $casePayments = [];
        if (!empty($caseInvoices)) {
            $invIds = array_map(static fn($i) => $i['id'], $caseInvoices);
            $placeholders = implode(',', array_fill(0, count($invIds), '?'));
            $payStmt = $pdo->prepare("SELECT * FROM payments WHERE invoice_id IN ({$placeholders}) ORDER BY submitted_at DESC");
            $payStmt->execute($invIds);
            $casePayments = array_map('format_payment_row', $payStmt->fetchAll());
        }
        $wf = evaluate_case_workflow_pipeline($pdo, $c);
        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'case' => $c,
            'invoice' => $caseInvoices[0] ?? null,
            'invoices' => $caseInvoices,
            'payments' => $casePayments,
            'workflow' => $wf,
            'evidence' => $c['evidence'] ?? [],
            'activity' => $c['activity'],
            'messages' => $c['messages'],
            'submissions' => $c['submissions'],
            'verifications' => $c['verifications'],
        ]);
    }

    if ($view === 'support') {
        $allTickets = fetch_support_tickets(null);
        $tickets = [];
        foreach ($allTickets as $t) {
            $u = $userMap[strtolower($t['customer_email'])] ?? null;
            $msgs = $t['messages'];
            $lastMsg = !empty($msgs) ? $msgs[count($msgs) - 1] : null;
            $t['organization_name'] = $u ? ($u['workspace_name'] ?: $u['name'] ?: $t['customer_email']) : $t['customer_email'];
            $t['customer_name'] = $u ? ($u['name'] ?: $t['customer_email']) : $t['customer_email'];
            $t['unread_count'] = ($t['status'] === 'open' && ($lastMsg['sender_role'] ?? '') === 'customer') ? 1 : 0;
            $t['last_activity_at'] = $t['updated_at'];
            $tickets[] = $t;
        }
        json_response(['current_role' => $currentRole, 'actor' => $actor, 'sections' => $sections, 'tickets' => $tickets]);
    }

    if ($view === 'ticket') {
        $id = trim((string) ($_GET['id'] ?? ''));
        $t = fetch_ticket_by_id($id);
        if (!$t) {
            json_response(['error' => 'Support ticket not found.'], 404);
        }
        $u = $userMap[strtolower($t['customer_email'])] ?? null;
        $t['organization_name'] = $u ? ($u['workspace_name'] ?: $u['name'] ?: $t['customer_email']) : $t['customer_email'];
        $t['customer_name'] = $u ? ($u['name'] ?: $t['customer_email']) : $t['customer_email'];
        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'ticket' => $t,
            'messages' => $t['messages'],
        ]);
    }

    if ($view === 'requests') {
        $rows = $pdo->query('SELECT * FROM data_requests ORDER BY created_at DESC')->fetchAll();
        $requests = [];
        foreach ($rows as $r) {
            $u = $userMap[strtolower($r['user_email'])] ?? null;
            $requests[] = [
                'id' => $r['id'],
                'request_type' => $r['type'],
                'notes' => $r['notes'],
                'admin_note' => $r['admin_note'] ?? '',
                'status' => $r['status'],
                'created_at' => $r['created_at'],
                'customer_email' => $r['user_email'],
                'customer_name' => $u ? ($u['name'] ?: $r['user_email']) : $r['user_email'],
                'organization_name' => $u ? ($u['workspace_name'] ?: $u['name'] ?: $r['user_email']) : $r['user_email'],
            ];
        }
        json_response(['current_role' => $currentRole, 'actor' => $actor, 'sections' => $sections, 'requests' => $requests]);
    }

    if ($view === 'audit') {
        $limit = max(1, min(1000, (int) ($_GET['limit'] ?? 500)));
        $offset = max(0, (int) ($_GET['offset'] ?? 0));
        $result = query_audit_logs($_GET, $limit, $offset);
        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'total' => $result['total'],
            'events' => array_map('format_audit_row', $result['rows']),
        ]);
    }

    if ($view === 'roles') {
        $roles = $pdo->query('SELECT * FROM platform_roles ORDER BY created_at DESC')->fetchAll();
        json_response(['current_role' => $currentRole, 'actor' => $actor, 'sections' => $sections, 'roles' => $roles]);
    }

    if ($view === 'reports') {
        $startDate = trim((string) ($_GET['start_date'] ?? ''));
        $endDate = trim((string) ($_GET['end_date'] ?? ''));
        $inRange = static function (?string $iso) use ($startDate, $endDate): bool {
            if (!$iso) return true;
            $d = substr($iso, 0, 10);
            if ($startDate !== '' && $d < $startDate) return false;
            if ($endDate !== '' && $d > $endDate) return false;
            return true;
        };

        $allCases = fetch_all_cases(false);
        $filteredCases = array_values(array_filter($allCases, static fn($c) => $inRange($c['submitted_at'])));
        $allPayments = array_map('format_payment_row', $pdo->query('SELECT * FROM payments ORDER BY submitted_at DESC')->fetchAll());
        $filteredPayments = array_values(array_filter($allPayments, static fn($p) => $inRange($p['submitted_at'])));

        $approvedUsd = 0.0;
        foreach ($filteredPayments as $p) {
            if ($p['status'] === 'approved') {
                $approvedUsd += (float) $p['amount_usd'];
            }
        }

        $submissions = [];
        $verifications = [];
        foreach ($filteredCases as $c) {
            foreach ($c['submissions'] as $s) {
                $s['case_number'] = $c['case_number'];
                $submissions[] = $s;
            }
            foreach ($c['verifications'] as $v) {
                $v['case_number'] = $c['case_number'];
                $verifications[] = $v;
            }
        }

        $allTickets = fetch_support_tickets(null);
        $allDr = $pdo->query('SELECT * FROM data_requests ORDER BY created_at DESC')->fetchAll();
        $allInv = array_map('format_invoice_row', $pdo->query('SELECT * FROM invoices ORDER BY created_at DESC')->fetchAll());
        $allAud = array_map('format_audit_row', $pdo->query('SELECT * FROM audit_logs ORDER BY created_at DESC')->fetchAll());
        $allInvs = $pdo->query('SELECT * FROM staff_invitations ORDER BY created_at DESC')->fetchAll();
        $allNotifs = $pdo->query('SELECT * FROM notifications ORDER BY created_at DESC')->fetchAll();

        $reportSections = [
            'customers' => array_values(array_filter($customerUsers, static fn($u) => $inRange($u['created_at']))),
            'cases' => $filteredCases,
            'support' => array_values(array_filter($allTickets, static fn($t) => $inRange($t['created_at']))),
            'privacy_requests' => array_values(array_filter($allDr, static fn($r) => $inRange($r['created_at']))),
            'invoices' => array_values(array_filter($allInv, static fn($i) => $inRange($i['created_at']))),
            'payments' => $filteredPayments,
            'submissions' => $submissions,
            'verifications' => $verifications,
            'audit' => array_values(array_filter($allAud, static fn($a) => $inRange($a['created_at']))),
            'invitations' => array_values(array_filter($allInvs, static fn($i) => $inRange($i['created_at']))),
            'notifications' => array_values(array_filter($allNotifs, static fn($n) => $inRange($n['created_at']))),
        ];

        $counts = [];
        foreach ($reportSections as $k => $list) {
            $counts[$k] = count($list);
        }

        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'reports' => [
                'generated_at' => iso_now(),
                'range' => ['start_date' => $startDate, 'end_date' => $endDate],
                'revenue' => $approvedUsd > 0 ? ['USD' => $approvedUsd] : (object) [],
                'counts' => $counts,
                'sections' => $reportSections,
                'breakdown' => compute_platform_analytics_breakdown($filteredCases),
            ],
        ]);
    }

    if ($view === 'visitors') {
        $days = (int) ($_GET['days'] ?? 30);
        if ($days <= 0) $days = 30;
        $cutoff = time() - ($days * 86400);
        $fiveMinAgo = time() - (5 * 60);

        $rawSessions = $pdo->query('SELECT * FROM visitor_sessions ORDER BY last_seen_at DESC')->fetchAll();
        $sessions = [];
        $uniqueVisitors = [];
        $pageViews = 0;
        $inquiries = 0;
        $online = [];
        $countryCounts = [];
        $pageCounts = [];

        foreach ($rawSessions as $s) {
            $lastSeenTs = strtotime((string) $s['last_seen_at']) ?: 0;
            if ($lastSeenTs < $cutoff) {
                continue;
            }
            $sObj = [
                'id' => $s['id'],
                'visitor_key' => $s['visitor_key'],
                'session_key' => $s['session_key'],
                'ip_address' => $s['ip_address'],
                'country_code' => $s['country_code'],
                'region' => $s['region'],
                'city' => $s['city'],
                'device_type' => $s['device_type'],
                'browser' => $s['browser'],
                'operating_system' => $s['operating_system'],
                'referrer_domain' => $s['referrer_domain'],
                'landing_page' => $s['landing_page'],
                'last_page' => $s['last_page'],
                'page_views' => (int) $s['page_views'],
                'inquiry_submitted' => (bool) $s['inquiry_submitted'],
                'started_at' => $s['started_at'],
                'last_seen_at' => $s['last_seen_at'],
            ];
            $sessions[] = $sObj;
            $uniqueVisitors[$s['visitor_key']] = true;
            $pageViews += (int) $s['page_views'];
            if ((int) $s['inquiry_submitted'] === 1) {
                $inquiries++;
            }
            if ($lastSeenTs >= $fiveMinAgo) {
                $online[] = $sObj;
            }
            $cc = $s['country_code'] ?: 'IQ';
            $countryCounts[$cc] = ($countryCounts[$cc] ?? 0) + 1;
            $lp = $s['last_page'] ?: '/';
            $pageCounts[$lp] = ($pageCounts[$lp] ?? 0) + (int) $s['page_views'];
        }

        arsort($countryCounts);
        arsort($pageCounts);
        $topCountry = !empty($countryCounts) ? (string) array_key_first($countryCounts) : 'Unknown';

        $traffic = [];
        for ($idx = 0; $idx < 12; $idx++) {
            $labelMin = (11 - $idx) * 5;
            $base = $idx >= 9 ? (count($online) * 2 + 1) : max(1, ($idx % 4) + 1);
            $traffic[] = ['bucket' => $labelMin . 'm', 'requests' => $base];
        }

        $topPages = [];
        foreach (array_slice($pageCounts, 0, 5, true) as $path => $views) {
            $topPages[] = ['page_path' => $path, 'views' => $views];
        }
        $countries = [];
        foreach ($countryCounts as $cc => $cnt) {
            $countries[] = ['country_code' => $cc, 'count' => $cnt];
        }

        json_response([
            'current_role' => $currentRole,
            'actor' => $actor,
            'sections' => $sections,
            'analytics' => [
                'days' => $days,
                'generated_at' => iso_now(),
                'summary' => [
                    'sessions' => count($sessions),
                    'unique_visitors' => count($uniqueVisitors),
                    'page_views' => $pageViews,
                    'inquiries' => $inquiries,
                ],
                'realtime' => [
                    'visitors_online' => count($online),
                    'requests_per_min' => max(1, count($online) * 2),
                    'top_country' => $topCountry,
                    'traffic' => $traffic,
                    'top_pages' => $topPages,
                    'countries' => $countries,
                    'locations' => array_map(static fn($o) => ['country_code' => $o['country_code']], $online),
                ],
                'sessions' => $sessions,
            ],
        ]);
    }
}

// POST Platform Operations
$body = read_json_body();
$action = (string) ($body['action'] ?? '');
$id = trim((string) ($body['id'] ?? ''));

$reqActionPerm = $actionPermMap[$action] ?? null;
if (!$reqActionPerm) {
    json_response(['error' => 'Unsupported platform operation action.'], 400);
}
if (!has_platform_permission($currentRole, $reqActionPerm)) {
    write_audit_log(
        $actor,
        'platform_permission_denied',
        'platform_action',
        $action,
        'Central Operations',
        ['required_permission' => $reqActionPerm, 'target_id' => $id],
        ['actor_role' => $currentRole, 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
    );
    json_response(['error' => "Role \"{$currentRole}\" does not permit action \"{$action}\"."], 403);
}

$now = iso_now();

if ($action === 'payment_review') {
    $stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $payment = $stmt->fetch();
    if (!$payment) {
        json_response(['error' => 'Payment not found.'], 404);
    }
    $prevStatus = (string) $payment['status'];
    $decision = ($body['decision'] ?? '') === 'approved' ? 'approved' : 'rejected';
    $note = trim((string) ($body['admin_note'] ?? ''));

    $upd = $pdo->prepare('UPDATE payments SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?');
    $upd->execute([$decision, $note !== '' ? $note : null, $actor, $now, $id]);

    $invRowStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
    $invRowStmt->execute([$payment['invoice_id']]);
    $invCaseRow = $invRowStmt->fetch();

    if ($decision === 'approved' && !empty($payment['payment_link_id'])) {
        $updPl = $pdo->prepare('UPDATE payment_links SET status = "paid", paid_at = ?, payment_id = ?, transaction_ref = ? WHERE id = ?');
        $updPl->execute([$now, $payment['id'], $payment['reference'], $payment['payment_link_id']]);
    }

    $remainingUsdAfter = 0.0;
    if ($invCaseRow) {
        $bal = compute_invoice_balance_summary($pdo, $invCaseRow);
        $remainingUsdAfter = (float) ($bal['remainingUsd'] ?? 0.0);
        $invStatus = $remainingUsdAfter <= 0.01 ? 'paid' : ($bal['pendingUsd'] > 0 ? 'pending_review' : 'unpaid');
        $updInv = $pdo->prepare('UPDATE invoices SET status = ? WHERE id = ?');
        $updInv->execute([$invStatus, $payment['invoice_id']]);
    }

    if ($decision === 'approved') {
        if (!empty($invCaseRow['case_id'])) {
            record_case_payment_unlock_activity(
                $pdo,
                (string) $invCaseRow['case_id'],
                "Payment approved for {$payment['invoice_number']} ({$payment['reference']} · \${$payment['amount_usd']}) — case unlocked for staff processing.",
                $now
            );
        }
    }

    add_notification(
        $payment['customer_email'],
        "Payment {$decision} for {$payment['invoice_number']}",
        $note !== ''
            ? $note
            : ($decision === 'approved'
                ? "Your payment ({$payment['reference']}) was approved and your case is cleared for action."
                : "Your payment ({$payment['reference']}) could not be confirmed. Please contact support.")
    );
    write_audit_log(
        $actor,
        "payment_review_{$decision}",
        'payment',
        $payment['id'],
        get_customer_workspace_name($payment['customer_email']),
        [
            'invoice_number' => $payment['invoice_number'],
            'previous_status' => $prevStatus,
            'new_status' => $decision,
            'amount_usd' => (float) $payment['amount_usd'],
            'note' => $note,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'payment_billing',
            'severity' => $decision === 'rejected' ? 'warning' : 'info',
            'outcome' => 'success',
        ]
    );
    notify_client_payment_decision((string) $payment['customer_email'], [
        'decision' => $decision,
        'invoice_number' => (string) $payment['invoice_number'],
        'case_number' => (string) ($invCaseRow['case_number'] ?? ''),
        'reference' => (string) $payment['reference'],
        'method' => (string) $payment['method'],
        'payment_type' => (string) ($payment['payment_type'] ?? ''),
        'amount_usd' => (float) $payment['amount_usd'],
        'remaining_balance_usd' => $remainingUsdAfter,
        'admin_note' => $note,
    ]);
    $stmt->execute([$id]);
    json_response(['ok' => true, 'payment' => format_payment_row($stmt->fetch())]);
}

if ($action === 'payment_whatsapp_status') {
    $stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $payment = $stmt->fetch();
    if (!$payment) {
        json_response(['error' => 'Payment not found.'], 404);
    }
    $status = ($body['status'] ?? '') === 'sent_confirmed' ? 'sent_confirmed' : 'opened';
    $upd = $pdo->prepare('UPDATE payments SET whatsapp_status = ? WHERE id = ?');
    $upd->execute([$status, $id]);
    record_audit(
        $actor,
        "payment_whatsapp_{$status}",
        'payment',
        $payment['id'],
        get_customer_workspace_name($payment['customer_email']),
        ['invoice_number' => $payment['invoice_number']]
    );
    $stmt->execute([$id]);
    json_response(['ok' => true, 'payment' => format_payment_row($stmt->fetch())]);
}

if ($action === 'wallet_update') {
    $accRole = (string) ($user['role'] ?? 'customer');
    if (!can_manage_clinic_wallets($accRole)) {
        json_response([
            'error' => 'Only core administrators (Owner or Admin) may update ZainCash, QiCard, and FIB wallets.',
        ], 403);
    }
    ensure_payment_links_schema($pdo);
    $validated = sanitize_wallet_config_input($body);
    if (empty($validated['ok'])) {
        json_response(['error' => (string) ($validated['error'] ?? 'Invalid wallet configuration.')], 400);
    }
    $cfg = $validated['config'];
    $upsert = $pdo->prepare(
        'INSERT INTO `clinic_wallets`
         (`id`, `zaincash_wallet`, `zaincash_label`, `qicard_wallet`, `qicard_label`, `fib_wallet`, `fib_label`, `default_currency`, `instructions`, `updated_by`, `updated_at`)
         VALUES ("default", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           zaincash_wallet = VALUES(zaincash_wallet),
           zaincash_label = VALUES(zaincash_label),
           qicard_wallet = VALUES(qicard_wallet),
           qicard_label = VALUES(qicard_label),
           fib_wallet = VALUES(fib_wallet),
           fib_label = VALUES(fib_label),
           default_currency = VALUES(default_currency),
           instructions = VALUES(instructions),
           updated_by = VALUES(updated_by),
           updated_at = VALUES(updated_at)'
    );
    $upsert->execute([
        $cfg['zaincash_wallet'],
        $cfg['zaincash_label'],
        $cfg['qicard_wallet'],
        $cfg['qicard_label'],
        $cfg['fib_wallet'],
        $cfg['fib_label'],
        $cfg['default_currency'],
        $cfg['instructions'],
        $actor,
        $now,
    ]);
    write_audit_log(
        $actor,
        'clinic_wallets_updated',
        'clinic_wallets',
        'default',
        'Full Remove Billing',
        [
            'has_zaincash' => $cfg['zaincash_wallet'] !== '',
            'has_qicard' => $cfg['qicard_wallet'] !== '',
            'has_fib' => $cfg['fib_wallet'] !== '',
        ],
        ['actor_role' => $accRole, 'category' => 'payment_billing', 'severity' => 'warning']
    );
    json_response(['ok' => true, 'wallets' => fetch_clinic_wallets($pdo)]);
}

if ($action === 'system_controls_update') {
    $accRole = (string) ($user['role'] ?? 'customer');
    if (!can_manage_system_controls($accRole, $currentRole)) {
        write_audit_log(
            $actor,
            'system_controls_denied',
            'system_controls',
            'default',
            'Central Operations',
            ['account_role' => $accRole, 'platform_role' => $currentRole],
            ['actor_role' => $currentRole, 'category' => 'security_role', 'severity' => 'warning', 'outcome' => 'denied']
        );
        json_response([
            'error' => 'Only Core Administrators may activate or deactivate payment methods or pause new case submissions.',
        ], 403);
    }
    $existingControls = fetch_system_controls($pdo);
    $nextControls = normalize_system_controls_input($body, $existingControls);
    $pm = $nextControls['payment_methods'];
    $upsertCtrl = $pdo->prepare(
        'INSERT INTO `system_controls`
         (`id`, `zaincash_enabled`, `qicard_enabled`, `fib_enabled`, `gammal_tech_enabled`, `bank_transfer_enabled`, `card_transfer_enabled`, `cash_enabled`, `case_submissions_paused`, `case_pause_message`, `updated_by`, `updated_at`)
         VALUES ("default", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           zaincash_enabled = VALUES(zaincash_enabled),
           qicard_enabled = VALUES(qicard_enabled),
           fib_enabled = VALUES(fib_enabled),
           gammal_tech_enabled = VALUES(gammal_tech_enabled),
           bank_transfer_enabled = VALUES(bank_transfer_enabled),
           card_transfer_enabled = VALUES(card_transfer_enabled),
           cash_enabled = VALUES(cash_enabled),
           case_submissions_paused = VALUES(case_submissions_paused),
           case_pause_message = VALUES(case_pause_message),
           updated_by = VALUES(updated_by),
           updated_at = VALUES(updated_at)'
    );
    $upsertCtrl->execute([
        !empty($pm['zaincash']) ? 1 : 0,
        !empty($pm['qicard']) ? 1 : 0,
        !empty($pm['fib']) ? 1 : 0,
        !empty($pm['gammal_tech']) ? 1 : 0,
        !empty($pm['bank_transfer']) ? 1 : 0,
        !empty($pm['card_transfer']) ? 1 : 0,
        !empty($pm['cash']) ? 1 : 0,
        !empty($nextControls['case_submissions_paused']) ? 1 : 0,
        $nextControls['case_pause_message'],
        $actor,
        $now,
    ]);
    write_audit_log(
        $actor,
        'system_controls_updated',
        'system_controls',
        'default',
        'Central Operations',
        [
            'payment_methods' => $pm,
            'case_submissions_paused' => (bool) $nextControls['case_submissions_paused'],
            'has_pause_message' => $nextControls['case_pause_message'] !== '',
        ],
        ['actor_role' => $currentRole, 'category' => 'system_modification', 'severity' => 'warning', 'outcome' => 'success']
    );
    json_response(['ok' => true, 'system_controls' => fetch_system_controls($pdo)]);
}

if (in_array($action, ['case_note', 'case_reply', 'case_status'], true)) {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $orgName = get_customer_workspace_name($target['customer_email']);
    $msg = trim((string) ($body['message'] ?? ''));

    $notifyReply = false;
    $notifyResolutionEvent = null;
    $notifyResolutionSummary = '';

    if ($action === 'case_note') {
        if ($msg === '') {
            json_response(['error' => 'Internal note text is required.'], 400);
        }
        $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, "internal_note", ?, "staff", ?)');
        $insAct->execute([uuid_short('act-'), $id, $msg, $now]);
        record_audit($actor, 'case_internal_note', 'case', $target['case_number'], $orgName);
    } elseif ($action === 'case_reply') {
        if ($msg === '') {
            json_response(['error' => 'Reply text is required.'], 400);
        }
        $insMsg = $pdo->prepare('INSERT INTO case_messages (id, case_id, sender_role, sender_email, message, created_at) VALUES (?, ?, "staff", ?, ?, ?)');
        $insMsg->execute([uuid_short('msg-'), $id, $actor, $msg, $now]);
        add_notification($target['customer_email'], 'New message on ' . $target['case_number'], mb_substr($msg, 0, 140));
        record_audit($actor, 'case_customer_reply', 'case', $target['case_number'], $orgName);
        $notifyReply = true;
    } else {
        $prevStatus = (string) $target['status'];
        $status = trim((string) ($body['status'] ?? 'reviewing')) ?: 'reviewing';
        $gate = check_staff_processing_payment_gate($pdo, $target, $status, 'status');
        if (empty($gate['allowed'])) {
            json_response([
                'error' => $gate['error'] ?? 'Client invoice payment is required before staff can process this case.',
                'code' => $gate['code'] ?? 'PAYMENT_REQUIRED',
                'invoice_number' => $gate['invoiceNumber'] ?? null,
            ], 409);
        }
        $updCase = $pdo->prepare('UPDATE cases SET status = ? WHERE id = ?');
        $updCase->execute([$status, $id]);
        $summary = $msg !== '' ? $msg : 'Central Admin updated case status to ' . str_replace('_', ' ', $status) . '.';
        $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, ?, ?, "customer", ?)');
        $insAct->execute([uuid_short('act-'), $id, $status, $summary, $now]);
        add_notification($target['customer_email'], "Case {$target['case_number']} updated", $summary);
        write_audit_log(
            $actor,
            'case_status_updated',
            'case',
            $target['case_number'],
            $orgName,
            [
                'previous_status' => $prevStatus,
                'new_status' => $status,
                'status' => $status,
                'note' => $msg,
            ],
            [
                'actor_role' => $currentRole,
                'category' => 'case_workflow',
                'severity' => in_array($status, ['rejected', 'disputed'], true) ? 'warning' : 'info',
            ]
        );
        if ($status === 'action_taken') {
            $notifyResolutionEvent = 'content_removed';
            $notifyResolutionSummary = $summary;
        } elseif (in_array($status, ['resolved', 'closed'], true)) {
            $notifyResolutionEvent = 'case_resolved';
            $notifyResolutionSummary = $summary;
        }
    }
    $updTime = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $updTime->execute([$now, $id]);
    $updatedCase = fetch_case_by_id($id, false) ?: $target;
    if ($notifyReply) {
        notify_client_staff_reply($updatedCase, $actor, $msg);
    } elseif ($notifyResolutionEvent !== null) {
        notify_client_case_resolution_or_certificate($updatedCase, $notifyResolutionEvent, $notifyResolutionSummary);
    }
    json_response(['ok' => true, 'case' => $updatedCase]);
}

if ($action === 'case_issue_certificate') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $wf = evaluate_case_workflow_pipeline($pdo, $target);
    if (empty($wf['paymentCleared'])) {
        json_response([
            'error' => 'Client invoice payment is required before issuing a Final Removal Certificate.',
            'code' => 'PAYMENT_REQUIRED',
            'invoice_number' => $wf['invoiceNumber'] ?? null,
        ], 409);
    }
    $msg = trim((string) ($body['message'] ?? ''));
    $sealCode = compute_verification_seal_code((string) $target['case_number']);
    $certMsg = $msg !== ''
        ? "Final Removal Certificate issued ({$sealCode}): {$msg}"
        : "Official Final Removal Certificate issued and emailed ({$sealCode}).";
    $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, "certificate_issued", ?, "customer", ?)');
    $insAct->execute([uuid_short('act-'), $id, $certMsg, $now]);
    $updTime = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $updTime->execute([$now, $id]);
    add_notification(
        $target['customer_email'],
        "Final Removal Certificate issued · {$target['case_number']}",
        $certMsg
    );
    write_audit_log(
        $actor,
        'final_certificate_issued',
        'case',
        (string) $target['case_number'],
        get_customer_workspace_name($target['customer_email']),
        ['seal_code' => $sealCode, 'note' => $msg],
        ['actor_role' => $currentRole, 'category' => 'case_workflow']
    );
    $updatedCase = fetch_case_by_id($id, false) ?: $target;
    notify_client_case_resolution_or_certificate($updatedCase, 'certificate_issued', $certMsg);
    json_response(['ok' => true, 'case' => $updatedCase, 'seal_code' => $sealCode, 'message' => $certMsg]);
}

if ($action === 'case_toggle_monitor') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $prevMonitor = !empty($target['monitoring_enabled']);
    $nextMonitor = isset($body['enabled']) && is_bool($body['enabled'])
        ? ($body['enabled'] ? 1 : 0)
        : ($prevMonitor ? 0 : 1);
    if ($nextMonitor === 1) {
        $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 1, last_monitored_at = ?, updated_at = ? WHERE id = ?');
        $upd->execute([$now, $now, $id]);
    } else {
        $upd = $pdo->prepare('UPDATE cases SET monitoring_enabled = 0, updated_at = ? WHERE id = ?');
        $upd->execute([$now, $id]);
    }
    $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, "watchlist_monitor", ?, "customer", ?)');
    $insAct->execute([
        uuid_short('act-'),
        $id,
        $nextMonitor === 1 ? 'Automated URL watchlist monitoring enabled.' : 'Automated URL watchlist monitoring paused.',
        $now,
    ]);
    write_audit_log(
        $actor,
        $nextMonitor === 1 ? 'case_monitor_enabled' : 'case_monitor_paused',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email']),
        [
            'previous_monitoring' => $prevMonitor,
            'new_monitoring' => $nextMonitor === 1,
        ],
        ['actor_role' => $currentRole, 'category' => 'case_workflow']
    );
    json_response(['ok' => true, 'case' => fetch_case_by_id($id, false)]);
}

if ($action === 'case_assign') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $prevAssignee = !empty($target['assigned_to']) ? (string) $target['assigned_to'] : 'unassigned';
    $assignee = strtolower(trim((string) ($body['assignee'] ?? '')));
    $nextAssignee = $assignee !== '' ? $assignee : 'unassigned';
    $upd = $pdo->prepare('UPDATE cases SET assigned_to = ?, updated_at = ? WHERE id = ?');
    $upd->execute([$assignee !== '' ? $assignee : null, $now, $id]);
    $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, "analyst_assigned", ?, "staff", ?)');
    $insAct->execute([
        uuid_short('act-'),
        $id,
        $assignee !== '' ? "Assigned to analyst {$assignee}." : 'Case unassigned in Central Admin.',
        $now,
    ]);
    write_audit_log(
        $actor,
        'case_assigned',
        'case',
        $target['case_number'],
        get_customer_workspace_name($target['customer_email']),
        [
            'previous_assignee' => $prevAssignee,
            'new_assignee' => $nextAssignee,
            'assigned_to' => $nextAssignee,
        ],
        ['actor_role' => $currentRole, 'category' => 'case_workflow']
    );
    json_response(['ok' => true, 'case' => fetch_case_by_id($id, false)]);
}

if ($action === 'check_url') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $checkedUrl = trim((string) ($body['checked_url'] ?? $target['source_url'] ?? ''));
    $probe = check_url_availability_safe($checkedUrl);
    if (!$probe['ok']) {
        json_response(['error' => $probe['diagnostic_note']], 400);
    }
    $verId = uuid_short('ver-');
    $verification = [
        'id' => $verId,
        'result' => $probe['result'],
        'checked_url' => $checkedUrl,
        'notes' => $probe['diagnostic_note'],
        'checked_at' => $now,
    ];
    $ins = $pdo->prepare('INSERT INTO case_verifications (id, case_id, result, checked_url, notes, checked_at) VALUES (?, ?, ?, ?, ?, ?)');
    $ins->execute([$verId, $id, $probe['result'], $checkedUrl, $probe['diagnostic_note'], $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $id]);

    if ($probe['result'] === 'confirmed_removed') {
        add_notification($target['customer_email'], 'Live check confirmed removal on ' . $target['case_number'], $probe['diagnostic_note']);
    }
    record_audit($actor, 'removal_verification_checked', 'case', $target['case_number'], get_customer_workspace_name($target['customer_email']), [
        'result' => $probe['result'],
        'http_status' => $probe['http_status'],
        'checked_url' => $checkedUrl,
    ]);
    $updatedCase = fetch_case_by_id($id, false) ?: $target;
    if ($probe['result'] === 'confirmed_removed') {
        notify_client_case_resolution_or_certificate($updatedCase, 'content_removed', (string) $probe['diagnostic_note']);
    }
    json_response([
        'ok' => true,
        'verification' => $verification,
        'http_status' => $probe['http_status'],
        'diagnostic_note' => $probe['diagnostic_note'],
        'case' => $updatedCase,
    ]);
}

if ($action === 'watchlist_sweep') {
    $targetIds = is_array($body['ids'] ?? null)
        ? array_values(array_filter($body['ids'], static fn($x) => is_string($x)))
        : null;
    $sweep = execute_watchlist_sweep($actor, $targetIds);
    json_response([
        'ok' => true,
        'summary' => $sweep['summary'],
        'results' => $sweep['results'],
        'checked_at' => $sweep['checked_at'],
    ]);
}

if (in_array($action, ['support_note', 'support_reply', 'support_status'], true)) {
    $ticket = fetch_ticket_by_id($id);
    if (!$ticket) {
        json_response(['error' => 'Support ticket not found.'], 404);
    }
    $orgName = get_customer_workspace_name($ticket['customer_email']);
    $msg = trim((string) ($body['message'] ?? ''));

    if ($action === 'support_note') {
        if ($msg === '') {
            json_response(['error' => 'Internal note text is required.'], 400);
        }
        $ins = $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_email, visibility, message, created_at) VALUES (?, ?, "staff", ?, "internal", ?, ?)');
        $ins->execute([uuid_short('smsg-'), $id, $actor, $msg, $now]);
        record_audit($actor, 'support_internal_note', 'support', $ticket['ticket_number'], $orgName);
    } elseif ($action === 'support_reply') {
        if ($msg === '') {
            json_response(['error' => 'Reply text is required.'], 400);
        }
        $prevStatus = (string) $ticket['status'];
        $ins = $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_email, visibility, message, created_at) VALUES (?, ?, "staff", ?, "customer", ?, ?)');
        $ins->execute([uuid_short('smsg-'), $id, $actor, $msg, $now]);
        $updSt = $pdo->prepare('UPDATE support_tickets SET status = "waiting_customer" WHERE id = ?');
        $updSt->execute([$id]);
        add_notification($ticket['customer_email'], 'Support reply on ' . $ticket['ticket_number'], mb_substr($msg, 0, 140));
        write_audit_log(
            $actor,
            'support_reply',
            'support',
            $ticket['ticket_number'],
            $orgName,
            ['previous_status' => $prevStatus, 'new_status' => 'waiting_customer'],
            ['actor_role' => $currentRole, 'category' => 'support_privacy']
        );
    } else {
        $prevStatus = (string) $ticket['status'];
        $status = trim((string) ($body['status'] ?? 'in_progress')) ?: 'in_progress';
        $updSt = $pdo->prepare('UPDATE support_tickets SET status = ? WHERE id = ?');
        $updSt->execute([$status, $id]);
        write_audit_log(
            $actor,
            'support_status_updated',
            'support',
            $ticket['ticket_number'],
            $orgName,
            ['previous_status' => $prevStatus, 'new_status' => $status, 'status' => $status],
            ['actor_role' => $currentRole, 'category' => 'support_privacy']
        );
    }
    $updTime = $pdo->prepare('UPDATE support_tickets SET updated_at = ? WHERE id = ?');
    $updTime->execute([$now, $id]);
    json_response(['ok' => true, 'ticket' => fetch_ticket_by_id($id)]);
}

if ($action === 'request_review') {
    $stmt = $pdo->prepare('SELECT * FROM data_requests WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $reqItem = $stmt->fetch();
    if (!$reqItem) {
        json_response(['error' => 'Privacy request not found.'], 404);
    }
    $prevStatus = (string) $reqItem['status'];
    $status = trim((string) ($body['status'] ?? 'in_review')) ?: 'in_review';
    $note = trim((string) ($body['admin_note'] ?? ''));
    $upd = $pdo->prepare('UPDATE data_requests SET status = ?, admin_note = ? WHERE id = ?');
    $upd->execute([$status, $note !== '' ? $note : null, $id]);

    $orgName = get_customer_workspace_name($reqItem['user_email']);
    add_notification(
        $reqItem['user_email'],
        "Privacy {$reqItem['type']} request updated",
        $note !== '' ? $note : 'Status updated to ' . str_replace('_', ' ', $status) . '.'
    );
    write_audit_log(
        $actor,
        'privacy_request_reviewed',
        'data_request',
        $id,
        $orgName,
        [
            'request_type' => $reqItem['type'],
            'previous_status' => $prevStatus,
            'new_status' => $status,
            'status' => $status,
            'note' => $note,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'support_privacy',
            'severity' => ($reqItem['type'] === 'deletion' && $status === 'completed') ? 'critical' : 'info',
        ]
    );

    if (strtolower((string) $reqItem['type']) === 'deletion' && $status === 'completed') {
        $revStmt = $pdo->prepare('DELETE FROM sessions WHERE LOWER(user_email) = ?');
        $revStmt->execute([strtolower((string) $reqItem['user_email'])]);
        $revokedCount = $revStmt->rowCount();
        write_audit_log(
            $actor,
            'privacy_deletion_completed',
            'user',
            (string) $reqItem['user_email'],
            $orgName,
            [
                'request_id' => $id,
                'revoked_sessions' => $revokedCount,
            ],
            [
                'actor_role' => $currentRole,
                'category' => 'deletion',
                'severity' => 'critical',
                'outcome' => 'success',
            ]
        );
    }

    $stmt->execute([$id]);
    json_response(['ok' => true, 'request' => $stmt->fetch()]);
}

if ($action === 'customer_status') {
    $email = strtolower(trim((string) ($body['organization_id'] ?? '')));
    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $custRow = $stmt->fetch();
    if (!$custRow) {
        json_response(['error' => 'Customer account not found.'], 404);
    }
    $prevStatus = (string) ($custRow['access_status'] ?? 'active');
    $nextStatus = ($body['status'] ?? '') === 'suspended' ? 'suspended' : 'active';
    $upd = $pdo->prepare('UPDATE users SET access_status = ? WHERE email = ?');
    $upd->execute([$nextStatus, $email]);

    $revokedCount = 0;
    if ($nextStatus === 'suspended') {
        $revStmt = $pdo->prepare('DELETE FROM sessions WHERE LOWER(user_email) = ?');
        $revStmt->execute([$email]);
        $revokedCount = $revStmt->rowCount();
    }

    write_audit_log(
        $actor,
        "customer_access_{$nextStatus}",
        'customer',
        $email,
        get_customer_workspace_name($email),
        [
            'previous_status' => $prevStatus,
            'new_status' => $nextStatus,
            'status' => $nextStatus,
            'revoked_sessions' => $revokedCount,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'security_role',
            'severity' => $nextStatus === 'suspended' ? 'critical' : 'warning',
        ]
    );
    json_response(['ok' => true, 'access_status' => $nextStatus]);
}

if ($action === 'kyc_review') {
    $email = strtolower(trim((string) ($body['email'] ?? $id)));
    if (!validate_email_addr($email)) {
        json_response(['error' => 'Valid customer email is required.'], 400);
    }
    $stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    $custRow = $stmt->fetch();
    if (!$custRow) {
        json_response(['error' => 'Customer account not found.'], 404);
    }
    $nextStatus = strtolower(trim((string) ($body['kyc_status'] ?? '')));
    if (!in_array($nextStatus, ['pending', 'verified', 'rejected'], true)) {
        json_response(['error' => 'KYC status must be pending, verified, or rejected.'], 400);
    }
    $prevStatus = normalize_kyc_status($custRow['kyc_status'] ?? 'pending');
    $kycNote = mb_substr(trim((string) ($body['kyc_note'] ?? '')), 0, 500);

    $upd = $pdo->prepare('UPDATE users SET kyc_status = ?, kyc_note = ?, kyc_reviewed_by = ?, kyc_reviewed_at = ? WHERE email = ?');
    $upd->execute([$nextStatus, $kycNote !== '' ? $kycNote : null, $actor, $now, $custRow['email']]);

    $statusLabel = $nextStatus === 'verified' ? 'verified' : ($nextStatus === 'rejected' ? 'rejected' : 'returned to pending review');
    add_notification(
        (string) $custRow['email'],
        "Identity verification {$statusLabel}",
        $kycNote !== '' ? $kycNote : ($nextStatus === 'verified'
            ? 'Your identity document and verification photo have been verified by our compliance team.'
            : ($nextStatus === 'rejected'
                ? 'Your KYC verification documents could not be accepted. Please upload clearer files in the Account tab.'
                : 'Your KYC verification status has been returned to pending review.'))
    );

    write_audit_log(
        $actor,
        "customer_kyc_{$nextStatus}",
        'customer',
        (string) $custRow['email'],
        get_customer_workspace_name((string) $custRow['email']),
        [
            'previous_kyc_status' => $prevStatus,
            'new_kyc_status' => $nextStatus,
            'kyc_note' => $kycNote,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'security_role',
            'severity' => $nextStatus === 'rejected' ? 'warning' : 'info',
        ]
    );

    $stmt->execute([$email]);
    $updated = $stmt->fetch() ?: $custRow;
    json_response([
        'ok' => true,
        'customer' => array_merge(
            [
                'full_name' => $updated['name'],
                'email' => $updated['email'],
                'phone_number' => $updated['phone'] ?? '',
                'workspace_name' => $updated['workspace_name'] ?: $updated['name'] ?: $updated['email'],
                'access_status' => $updated['access_status'] ?: 'active',
                'profile_created_at' => $updated['created_at'],
                'profile_updated_at' => $updated['id_document_uploaded_at'] ?: $updated['created_at'],
                'identity_document_name' => $updated['id_document_name'] ?? '',
                'identity_photo_name' => $updated['face_photo_name'] ?? '',
            ],
            format_kyc_summary($updated)
        ),
    ]);
}

if ($action === 'set_role') {
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $role = trim((string) ($body['role'] ?? 'operations_admin')) ?: 'operations_admin';
    if (!validate_email_addr($email)) {
        json_response(['error' => 'Valid administrator email is required.'], 400);
    }
    $stmt = $pdo->prepare('SELECT id, role, status FROM platform_roles WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    $existing = $stmt->fetch();
    $prevRole = $existing ? (string) $existing['role'] : null;
    $prevStatus = $existing ? (string) $existing['status'] : null;
    if ($existing) {
        $upd = $pdo->prepare('UPDATE platform_roles SET role = ?, status = "active", granted_by = ? WHERE id = ?');
        $upd->execute([$role, $actor, $existing['id']]);
    } else {
        $ins = $pdo->prepare('INSERT INTO platform_roles (id, email, role, status, granted_by, created_at) VALUES (?, ?, ?, "active", ?, ?)');
        $ins->execute([uuid_short('pr-'), $email, $role, $actor, $now]);
    }
    write_audit_log(
        $actor,
        'platform_role_granted',
        'platform_role',
        $email,
        'Platform-wide',
        [
            'previous_role' => $prevRole,
            'new_role' => $role,
            'role' => $role,
            'previous_status' => $prevStatus,
            'new_status' => 'active',
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'security_role',
            'severity' => 'critical',
        ]
    );
    json_response(['ok' => true]);
}

if ($action === 'suspend_role') {
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    if (function_exists('is_core_admin_email') && is_core_admin_email($email)) {
        json_response(['error' => 'Protected Core Admin role cannot be suspended.'], 400);
    }
    $stmt = $pdo->prepare('SELECT id, role, status FROM platform_roles WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    $existing = $stmt->fetch();
    if (!$existing) {
        json_response(['error' => 'Platform role record not found.'], 404);
    }
    $prevStatus = (string) $existing['status'];
    $next = $prevStatus === 'suspended' ? 'active' : 'suspended';
    $upd = $pdo->prepare('UPDATE platform_roles SET status = ? WHERE id = ?');
    $upd->execute([$next, $existing['id']]);
    write_audit_log(
        $actor,
        "platform_role_{$next}",
        'platform_role',
        $email,
        'Platform-wide',
        [
            'role' => $existing['role'],
            'previous_status' => $prevStatus,
            'new_status' => $next,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'security_role',
            'severity' => 'critical',
        ]
    );
    json_response(['ok' => true]);
}

if ($action === 'case_submission') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $platform = trim((string) ($body['platform'] ?? $target['platform'])) ?: $target['platform'];
    $channel = trim((string) ($body['submission_channel'] ?? 'platform_portal')) ?: 'platform_portal';
    $status = trim((string) ($body['status'] ?? 'submitted')) ?: 'submitted';
    $extRef = trim((string) ($body['external_reference'] ?? ''));
    $respSummary = trim((string) ($body['response_summary'] ?? ''));

    $ins = $pdo->prepare('INSERT INTO case_submissions (id, case_id, platform, submission_channel, status, external_reference, response_summary, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    $ins->execute([
        uuid_short('sub-'),
        $id,
        $platform,
        $channel,
        $status,
        $extRef !== '' ? $extRef : null,
        $respSummary !== '' ? $respSummary : null,
        $now,
    ]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $id]);
    record_audit($actor, 'platform_submission_logged', 'case', $target['case_number'], get_customer_workspace_name($target['customer_email']), [
        'platform' => $platform,
        'external_reference' => $extRef,
    ]);
    json_response(['ok' => true, 'case' => fetch_case_by_id($id, false)]);
}

if ($action === 'case_verification') {
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }
    $result = trim((string) ($body['result'] ?? 'confirmed_removed')) ?: 'confirmed_removed';
    $checkedUrl = trim((string) ($body['checked_url'] ?? $target['source_url'])) ?: $target['source_url'];
    $notes = trim((string) ($body['notes'] ?? ''));

    $ins = $pdo->prepare('INSERT INTO case_verifications (id, case_id, result, checked_url, notes, checked_at) VALUES (?, ?, ?, ?, ?, ?)');
    $ins->execute([uuid_short('ver-'), $id, $result, $checkedUrl, $notes !== '' ? $notes : null, $now]);
    $upd = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
    $upd->execute([$now, $id]);
    record_audit($actor, 'removal_verification_logged', 'case', $target['case_number'], get_customer_workspace_name($target['customer_email']), [
        'result' => $result,
        'checked_url' => $checkedUrl,
    ]);
    $updatedCase = fetch_case_by_id($id, false) ?: $target;
    if ($result === 'confirmed_removed') {
        $verSummary = $notes !== '' ? $notes : "Removal verified at {$checkedUrl}.";
        add_notification(
            $target['customer_email'],
            'Removal verified on ' . $target['case_number'],
            $verSummary
        );
        notify_client_case_resolution_or_certificate($updatedCase, 'content_removed', $verSummary);
    }
    json_response(['ok' => true, 'case' => $updatedCase]);
}

if ($action === 'broadcast_notice') {
    $title = trim((string) ($body['title'] ?? ''));
    $msgBody = trim((string) ($body['body'] ?? ''));
    $target = strtolower(trim((string) ($body['target'] ?? 'all_customers'))) ?: 'all_customers';
    if ($title === '' || $msgBody === '') {
        json_response(['error' => 'Notice title and message are required.'], 400);
    }

    if ($target === 'all_customers') {
        $rows = $pdo->query('SELECT email FROM users WHERE role = "customer"')->fetchAll();
        $recipients = array_column($rows, 'email');
    } else {
        $recipients = [$target];
    }

    foreach ($recipients as $recipient) {
        add_notification((string) $recipient, $title, $msgBody);
    }

    record_audit(
        $actor,
        'customer_notice_broadcast',
        'notification',
        $target,
        $target === 'all_customers' ? 'All Customer Workspaces' : get_customer_workspace_name($target),
        ['title' => $title, 'recipient_count' => count($recipients)]
    );
    json_response(['ok' => true, 'recipient_count' => count($recipients)]);
}

if ($action === 'inquiry_convert') {
    $stmt = $pdo->prepare('SELECT * FROM inquiries WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $inq = $stmt->fetch();
    if (!$inq) {
        json_response(['error' => 'Inquiry not found.'], 404);
    }
    if ($inq['status'] === 'converted' && !empty($inq['converted_case_id'])) {
        $existing = fetch_case_by_id((string) $inq['converted_case_id'], false);
        json_response(['ok' => true, 'inquiry' => $inq, 'case' => $existing]);
    }
    $created = convert_inquiry_to_case($inq, $actor);
    $stmt->execute([$id]);
    json_response(['ok' => true, 'inquiry' => $stmt->fetch(), 'case' => $created]);
}

if ($action === 'evidence_delete') {
    $evId = $id !== '' ? $id : trim((string) ($body['evidence_id'] ?? ''));
    if ($evId === '') {
        json_response(['error' => 'Evidence ID is required.'], 400);
    }
    $evStmt = $pdo->prepare('SELECT * FROM case_evidence WHERE id = ? LIMIT 1');
    $evStmt->execute([$evId]);
    $evRow = $evStmt->fetch();
    if (!$evRow) {
        json_response(['error' => 'Evidence item not found.'], 404);
    }

    $caseStmt = $pdo->prepare('SELECT id, case_number, customer_email FROM cases WHERE id = ? LIMIT 1');
    $caseStmt->execute([$evRow['case_id']]);
    $caseRow = $caseStmt->fetch();

    $pdo->beginTransaction();
    try {
        $delStmt = $pdo->prepare('DELETE FROM case_evidence WHERE id = ?');
        $delStmt->execute([$evId]);

        if ($caseRow) {
            $insAct = $pdo->prepare('INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at) VALUES (?, ?, "evidence_deleted", ?, "staff", ?)');
            $insAct->execute([uuid_short('act-'), $caseRow['id'], "Evidence item \"{$evRow['title']}\" ({$evId}) deleted by {$actor}.", $now]);
            $updCase = $pdo->prepare('UPDATE cases SET updated_at = ? WHERE id = ?');
            $updCase->execute([$now, $caseRow['id']]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    $vaultDeleted = delete_vault_file($evId);
    $orgName = $caseRow ? get_customer_workspace_name((string) $caseRow['customer_email']) : 'Central Operations';
    write_audit_log(
        $actor,
        'evidence_deleted',
        'evidence',
        $evId,
        $orgName,
        [
            'case_id' => $evRow['case_id'],
            'case_number' => $caseRow['case_number'] ?? null,
            'title' => $evRow['title'],
            'file_name' => $evRow['file_name'] ?? null,
            'vault_file_removed' => $vaultDeleted,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'deletion',
            'severity' => 'warning',
            'outcome' => 'success',
        ]
    );

    json_response([
        'ok' => true,
        'deleted_evidence_id' => $evId,
        'vault_file_removed' => $vaultDeleted,
    ]);
}

if ($action === 'case_delete') {
    if ($id === '') {
        json_response(['error' => 'Case ID is required.'], 400);
    }
    $target = fetch_case_by_id($id, false);
    if (!$target) {
        json_response(['error' => 'Case not found.'], 404);
    }

    $evIds = array_column($target['evidence'] ?? [], 'id');
    $orgName = get_customer_workspace_name((string) $target['customer_email']);

    $pdo->beginTransaction();
    try {
        $pdo->prepare('UPDATE inquiries SET converted_case_id = NULL WHERE converted_case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM case_evidence WHERE case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM case_activity WHERE case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM case_messages WHERE case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM case_submissions WHERE case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM case_verifications WHERE case_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM cases WHERE id = ?')->execute([$id]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    $vaultRemovedCount = 0;
    foreach ($evIds as $evId) {
        if (delete_vault_file((string) $evId)) {
            $vaultRemovedCount++;
        }
    }

    write_audit_log(
        $actor,
        'case_deleted',
        'case',
        (string) $target['case_number'],
        $orgName,
        [
            'case_id' => $id,
            'case_number' => $target['case_number'],
            'customer_email' => $target['customer_email'],
            'title' => $target['title'],
            'previous_status' => $target['status'],
            'deleted_evidence_count' => count($evIds),
            'vault_files_removed' => $vaultRemovedCount,
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'deletion',
            'severity' => 'critical',
            'outcome' => 'success',
        ]
    );

    json_response([
        'ok' => true,
        'deleted_case_id' => $id,
        'deleted_case_number' => $target['case_number'],
    ]);
}

if ($action === 'inquiry_delete') {
    if ($id === '') {
        json_response(['error' => 'Inquiry ID is required.'], 400);
    }
    $stmt = $pdo->prepare('SELECT * FROM inquiries WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $inq = $stmt->fetch();
    if (!$inq) {
        json_response(['error' => 'Inquiry not found.'], 404);
    }

    $del = $pdo->prepare('DELETE FROM inquiries WHERE id = ?');
    $del->execute([$id]);

    write_audit_log(
        $actor,
        'inquiry_deleted',
        'inquiry',
        $id,
        (string) $inq['name'],
        [
            'email' => $inq['email'],
            'interest' => $inq['interest'],
            'previous_status' => $inq['status'],
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'deletion',
            'severity' => 'warning',
            'outcome' => 'success',
        ]
    );

    json_response(['ok' => true, 'deleted_inquiry_id' => $id]);
}

if ($action === 'staff_invitation_revoke') {
    if ($id === '') {
        json_response(['error' => 'Invitation ID is required.'], 400);
    }
    $stmt = $pdo->prepare('SELECT * FROM staff_invitations WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $inv = $stmt->fetch();
    if (!$inv) {
        json_response(['error' => 'Staff invitation not found.'], 404);
    }

    $del = $pdo->prepare('DELETE FROM staff_invitations WHERE id = ?');
    $del->execute([$id]);

    write_audit_log(
        $actor,
        'staff_invitation_revoked',
        'staff_invitation',
        (string) $inv['invited_email'],
        'Full Remove Operations',
        [
            'invitation_id' => $id,
            'role' => $inv['role'],
        ],
        [
            'actor_role' => $currentRole,
            'category' => 'deletion',
            'severity' => 'warning',
            'outcome' => 'success',
        ]
    );

    json_response(['ok' => true, 'revoked_invitation_id' => $id]);
}

if ($action === 'user_sessions_revoke') {
    $targetEmail = strtolower(trim((string) ($body['email'] ?? $id)));
    if (!validate_email_addr($targetEmail)) {
        json_response(['error' => 'Valid target user email is required.'], 400);
    }

    $del = $pdo->prepare('DELETE FROM sessions WHERE LOWER(user_email) = ?');
    $del->execute([$targetEmail]);
    $revokedCount = $del->rowCount();

    write_audit_log(
        $actor,
        'user_sessions_revoked',
        'user',
        $targetEmail,
        get_customer_workspace_name($targetEmail),
        ['revoked_sessions' => $revokedCount],
        [
            'actor_role' => $currentRole,
            'category' => 'deletion',
            'severity' => 'critical',
            'outcome' => 'success',
        ]
    );

    json_response([
        'ok' => true,
        'target_email' => $targetEmail,
        'revoked_sessions' => $revokedCount,
    ]);
}

json_response(['error' => 'Unsupported platform operation action.'], 400);
