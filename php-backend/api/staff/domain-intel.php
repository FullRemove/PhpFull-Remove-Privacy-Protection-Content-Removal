<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_once dirname(__DIR__) . '/_lib/domain.php';
require_method('POST');

if (!check_rate_limit('domain_intel', 30, 60)) {
    json_response(['ok' => false, 'error' => 'Too many lookup requests. Please wait a moment and try again.'], 429);
}

$user = require_staff();
$body = read_json_body();

$rawTarget = trim((string) ($body['target'] ?? $body['domain'] ?? $body['url'] ?? ''));
$caseId = trim((string) ($body['case_id'] ?? ''));
if ($rawTarget === '' && $caseId !== '') {
    $matched = fetch_case_by_id($caseId, false);
    if ($matched) {
        $rawTarget = trim((string) ($matched['source_url'] ?? ''));
    }
}

$intel = lookup_domain_intel_safe($rawTarget);
if (empty($intel['ok'])) {
    json_response(['ok' => false, 'error' => $intel['error'] ?? 'Invalid target domain.'], 400);
}

write_audit_log(
    $user['email'],
    'domain_intel_looked_up',
    'case',
    (string) ($intel['registrableDomain'] ?: $intel['domain']),
    'Domain Intelligence',
    [
        'domain' => $intel['domain'],
        'registrar' => $intel['registrarName'],
        'ip_asn' => $intel['ipAsn'],
        'abuse_emails' => $intel['allAbuseEmails'],
    ],
    [
        'actor_role' => $user['role'],
        'category' => 'case_workflow',
        'severity' => 'info',
        'outcome' => 'success',
    ]
);

json_response([
    'ok' => true,
    'intel' => $intel,
]);
