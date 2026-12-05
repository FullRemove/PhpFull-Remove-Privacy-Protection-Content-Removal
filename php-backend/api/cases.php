<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('POST');

$user = require_active_user();
$pdo = db();
ensure_payment_links_schema($pdo);

$controls = fetch_system_controls($pdo);
if (!empty($controls['case_submissions_paused'])) {
    $pauseMsg = trim((string) ($controls['case_pause_message'] ?? ''));
    $err = $pauseMsg !== ''
        ? $pauseMsg
        : 'New case submissions are temporarily paused by administration. Existing active cases and billing continue normally.';
    write_audit_log(
        $user['email'],
        'case_submission_paused_blocked',
        'case',
        'new_case',
        get_customer_workspace_name($user['email']),
        ['paused_by_admin' => true],
        ['actor_role' => (string) ($user['role'] ?? 'customer'), 'category' => 'system_modification', 'severity' => 'info', 'outcome' => 'denied']
    );
    json_response([
        'error' => $err,
        'code' => 'CASE_SUBMISSIONS_PAUSED',
    ], 403);
}

$body = read_json_body();
$valid = validate_case_input($body);
if (!$valid['ok']) {
    json_response(['error' => $valid['error']], 400);
}

$requireAuthorization = !empty($body['require_authorization']);
$authAccepted = !empty($body['authorization_accepted']);
$authSigner = strip_safe_text($body['authorization_signer_name'] ?? ($user['name'] ?? ''), 140);
if ($requireAuthorization && !$authAccepted) {
    json_response(['error' => 'Please confirm the Authority to Act & Takedown Authorization checkbox before submitting.'], 400);
}

// Validate optional initial proof upload BEFORE creating the case/invoice
$proofFileBytes = null;
$proofFileName = '';
$proofMime = null;
$proofTitle = strip_safe_text($body['initial_proof_title'] ?? '', 160);
$proofNotes = strip_safe_text($body['initial_proof_notes'] ?? '', 400);
$proofCatRaw = (string) ($body['initial_proof_category'] ?? 'screenshot');
$allowedCats = ['screenshot', 'ownership_proof', 'identity', 'correspondence', 'threat_log'];
$proofCategory = in_array($proofCatRaw, $allowedCats, true) ? $proofCatRaw : 'screenshot';
$rawProofBase64 = (string) ($body['initial_proof_base64'] ?? '');

if (trim($rawProofBase64) !== '') {
    $cleaned = preg_replace('/^data:[^;]+;base64,/', '', trim($rawProofBase64));
    $decoded = base64_decode((string) $cleaned, true);
    if ($decoded === false || $decoded === '') {
        json_response(['error' => 'Invalid initial proof file content.'], 400);
    }
    $proofFileName = sanitize_upload_filename((string) ($body['initial_proof_file_name'] ?? 'initial-proof.bin'), 'initial-proof.bin');
    $detectedMime = detect_upload_mime($decoded, (string) ($body['initial_proof_mime_type'] ?? ''));
    $check = validate_evidence_upload($proofFileName, $detectedMime, strlen($decoded));
    if (!$check['ok']) {
        json_response(['error' => $check['error']], 400);
    }
    $proofFileBytes = $decoded;
    $proofMime = $check['mime'];
}

$now = iso_now();
$count = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
$invCount = (int) $pdo->query('SELECT COUNT(*) FROM invoices')->fetchColumn();
$nextNum = 1042 + $count;
$nextInvNum = 1003 + $invCount;

$caseId = uuid_short('case-');
$caseNumber = 'FR-2026-' . $nextNum;
$title = trim((string) ($body['title'] ?? ''));
$platform = trim((string) ($body['platform'] ?? ''));
$sourceUrl = trim((string) ($body['source_url'] ?? ''));
$complaintType = trim((string) ($body['complaint_type'] ?? 'privacy')) ?: 'privacy';
$description = trim((string) ($body['description'] ?? ''));
$serviceCode = trim((string) ($body['service_code'] ?? ''));
$pkg = resolve_service_package_for_case($serviceCode, $complaintType);

$invId = uuid_short('inv-');
$invNumber = 'INV-2026-' . $nextInvNum;

$stmt = $pdo->prepare(
    'INSERT INTO cases (id, case_number, customer_email, customer_name, title, platform, source_url, complaint_type, description, status, service_code, monitoring_enabled, authorization_accepted, authorization_accepted_at, authorization_signer_name, submitted_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "submitted", ?, 0, ?, ?, ?, ?, ?)'
);
$stmt->execute([
    $caseId,
    $caseNumber,
    $user['email'],
    $user['name'] ?: $user['email'],
    $title,
    $platform,
    $sourceUrl,
    $complaintType,
    $description,
    $pkg['code'],
    $authAccepted ? 1 : 0,
    $authAccepted ? $now : null,
    $authAccepted ? ($authSigner !== '' ? $authSigner : ($user['name'] ?: $user['email'])) : null,
    $now,
    $now,
]);

$insInv = $pdo->prepare(
    'INSERT INTO invoices (id, invoice_number, case_id, case_number, customer_email, service_code, service_name, amount_usd, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, "unpaid", ?)'
);
$insInv->execute([
    $invId,
    $invNumber,
    $caseId,
    $caseNumber,
    $user['email'],
    $pkg['code'],
    $pkg['name'],
    $pkg['priceUsd'],
    $now,
]);

$actMsg = "Case submitted ({$pkg['name']}). Invoice {$invNumber} (\${$pkg['priceUsd']}) issued — pay invoice to unlock staff processing.";
$actStmt = $pdo->prepare(
    'INSERT INTO case_activity (id, case_id, activity_type, message, visibility, created_at)
     VALUES (?, ?, "submitted", ?, "customer", ?)'
);
$actStmt->execute([uuid_short('act-'), $caseId, $actMsg, $now]);

if ($authAccepted) {
    $signerLabel = $authSigner !== '' ? $authSigner : ($user['name'] ?: $user['email']);
    $actStmt->execute([
        uuid_short('act-'),
        $caseId,
        "Authority to Act & Takedown Authorization signed by {$signerLabel}.",
        $now,
    ]);
}

if ($proofFileBytes !== null) {
    $evId = uuid_short('ev-');
    if (encrypt_and_store_vault_file($evId, $proofFileBytes)) {
        $digest = substr(hash('sha256', $proofFileBytes), 0, 16);
        $evTitle = $proofTitle !== '' ? $proofTitle : ('Initial Case Proof — ' . $proofFileName);
        $evIns = $pdo->prepare(
            'INSERT INTO case_evidence (id, case_id, title, category, reference_url, file_name, sha256_preview, has_encrypted_file, mime_type, file_size_bytes, notes, uploaded_by_role, uploaded_by_email, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, "customer", ?, ?)'
        );
        $evIns->execute([
            $evId,
            $caseId,
            $evTitle,
            $proofCategory,
            $sourceUrl,
            $proofFileName,
            $digest,
            $proofMime,
            strlen($proofFileBytes),
            $proofNotes !== '' ? $proofNotes : 'Uploaded during Stage 2 guided intake.',
            $user['email'],
            $now,
        ]);
        $actStmt->execute([
            uuid_short('act-'),
            $caseId,
            "Initial proof archived (AES-256-GCM encrypted): \"{$evTitle}\" ({$digest}).",
            $now,
        ]);
    }
}

add_notification(
    $user['email'],
    "Case {$caseNumber} & Invoice {$invNumber} ready",
    "Please pay invoice {$invNumber} (\${$pkg['priceUsd']}) so staff can begin processing \"{$title}\"."
);
record_audit(
    $user['email'],
    'case_submitted',
    'case',
    $caseNumber,
    get_customer_workspace_name($user['email']),
    [
        'platform' => $platform,
        'complaint_type' => $complaintType,
        'service_code' => $pkg['code'],
        'invoice_number' => $invNumber,
        'amount_usd' => $pkg['priceUsd'],
        'authorization_accepted' => $authAccepted,
        'has_initial_proof' => $proofFileBytes !== null,
    ]
);
record_audit(
    $user['email'],
    'invoice_generated',
    'invoice',
    $invNumber,
    get_customer_workspace_name($user['email']),
    [
        'case_number' => $caseNumber,
        'service_code' => $pkg['code'],
        'amount_usd' => $pkg['priceUsd'],
    ]
);

notify_core_admin_new_case([
    'case_number' => $caseNumber,
    'title' => $title,
    'customer_name' => $user['name'] ?: $user['email'],
    'customer_email' => $user['email'],
    'platform' => $platform,
    'complaint_type' => $complaintType,
    'source_url' => $sourceUrl,
    'service_name' => $pkg['name'],
    'invoice_number' => $invNumber,
    'amount_usd' => $pkg['priceUsd'],
    'signer_name' => $authAccepted ? ($authSigner !== '' ? $authSigner : ($user['name'] ?: $user['email'])) : '',
    'has_initial_proof' => $proofFileBytes !== null,
    'submitted_at' => $now,
]);

$safeNewCase = fetch_case_by_id($caseId, true);
$invStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
$invStmt->execute([$invId]);
$invRow = $invStmt->fetch();

json_response([
    'ok' => true,
    'case' => $safeNewCase,
    'invoice' => $invRow ? format_invoice_row($invRow) : null,
]);

