<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

$user = require_active_user();
$caseId = trim((string) ($_GET['case_id'] ?? $_GET['id'] ?? ''));
$evidenceId = trim((string) ($_GET['evidence_id'] ?? ''));
if ($caseId === '' || $evidenceId === '') {
    json_response(['error' => 'Case ID and evidence ID are required.'], 400);
}

$target = fetch_case_by_id($caseId, false);
if (!$target || ($target['customer_email'] !== $user['email'] && $user['role'] === 'customer')) {
    json_response(['error' => 'Case not found.'], 404);
}

$ev = null;
foreach ($target['evidence'] ?? [] as $item) {
    if ($item['id'] === $evidenceId) {
        $ev = $item;
        break;
    }
}

if (!$ev || empty($ev['has_encrypted_file'])) {
    json_response(['error' => 'Encrypted evidence binary not found for this item.'], 404);
}

$plain = read_and_decrypt_vault_file($ev['id']);
if ($plain === null) {
    json_response(['error' => 'Vault binary file is missing or corrupted.'], 404);
}

record_audit(
    $user['email'],
    'evidence_downloaded',
    'case',
    $target['case_number'],
    get_customer_workspace_name($target['customer_email']),
    ['evidence_id' => $ev['id'], 'file_name' => $ev['file_name'] ?? null]
);

$safeFilename = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string) ($ev['file_name'] ?? ($ev['id'] . '.bin')));
send_security_headers();
header('Content-Type: ' . ($ev['mime_type'] ?? 'application/octet-stream'));
header('Content-Disposition: attachment; filename="' . $safeFilename . '"');
header('Content-Length: ' . (string) strlen($plain));
echo $plain;
exit;
