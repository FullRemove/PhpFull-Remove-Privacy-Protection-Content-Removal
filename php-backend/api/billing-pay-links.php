<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';

$method = require_method('GET', 'POST');
$user = require_active_user();
$pdo = db();
ensure_payment_links_schema($pdo);

$role = strtolower((string) ($user['role'] ?? 'customer'));
$isStaff = in_array($role, ['owner', 'admin', 'analyst', 'viewer'], true);
$emailLower = strtolower($user['email']);

if ($method === 'GET') {
    $invoiceFilter = trim((string) ($_GET['invoice_id'] ?? ''));
    $customerFilter = strtolower(trim((string) ($_GET['customer_email'] ?? '')));

    $lStmt = $pdo->query('SELECT * FROM payment_links ORDER BY created_at DESC');
    $linksOut = [];
    foreach ($lStmt->fetchAll() as $row) {
        if (!$isStaff && strtolower((string) $row['customer_email']) !== $emailLower) {
            continue;
        }
        if ($invoiceFilter !== '' && $row['invoice_id'] !== $invoiceFilter) {
            continue;
        }
        if ($isStaff && $customerFilter !== '' && strtolower((string) $row['customer_email']) !== $customerFilter) {
            continue;
        }
        $linksOut[] = format_payment_link_row($row);
    }

    $userMap = [];
    foreach ($pdo->query('SELECT email, name, phone FROM users')->fetchAll() as $uRow) {
        $userMap[strtolower($uRow['email'])] = $uRow;
    }

    if ($isStaff) {
        $invRows = $pdo->query('SELECT * FROM invoices ORDER BY created_at DESC')->fetchAll();
    } else {
        $iStmt = $pdo->prepare('SELECT * FROM invoices WHERE LOWER(customer_email) = ? ORDER BY created_at DESC');
        $iStmt->execute([$emailLower]);
        $invRows = $iStmt->fetchAll();
    }

    $invoicesOut = [];
    foreach ($invRows as $inv) {
        $cust = $userMap[strtolower((string) $inv['customer_email'])] ?? null;
        $formatted = format_invoice_row($inv);
        $formatted['customer_name'] = $cust ? ($cust['name'] ?: $inv['customer_email']) : $inv['customer_email'];
        $formatted['customer_phone'] = $cust['phone'] ?? '';
        $formatted['balance'] = compute_invoice_balance_summary($pdo, $inv);
        $invoicesOut[] = $formatted;
    }

    json_response([
        'ok' => true,
        'wallets' => fetch_clinic_wallets($pdo),
        'system_controls' => fetch_system_controls($pdo),
        'can_manage_wallets' => can_manage_clinic_wallets($role),
        'can_create_links' => can_create_payment_links($role),
        'links' => $linksOut,
        'invoices' => $invoicesOut,
    ]);
}

$body = read_json_body();
$action = strtolower(trim((string) ($body['action'] ?? 'create')));

if (!can_create_payment_links($role)) {
    write_audit_log(
        $user['email'],
        'payment_link_denied',
        'payment_link',
        (string) ($body['invoice_id'] ?? $body['id'] ?? 'pay_link'),
        $role,
        [
            'attempted_action' => $action,
            'actor_role' => $role,
        ],
        ['actor_role' => $role, 'category' => 'payment_billing']
    );
    $errMsg = $role === 'viewer'
        ? 'Read-only viewers cannot create or modify payment links.'
        : 'Only Central Admin and Staff Console team members may generate or manage ZainCash, QiCard, or FIB QR payment links.';
    json_response(['error' => $errMsg], 403);
}

$now = iso_now();

if ($action === 'mark_reminded') {
    $id = trim((string) ($body['id'] ?? ''));
    $stmt = $pdo->prepare('SELECT * FROM payment_links WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $target = $stmt->fetch();
    if (!$target) {
        json_response(['error' => 'Payment link not found.'], 404);
    }
    if (!$isStaff && strtolower((string) $target['customer_email']) !== $emailLower) {
        json_response(['error' => 'You cannot update another customer payment link.'], 403);
    }
    $nextPhone = normalize_whatsapp_phone(isset($body['whatsapp_phone']) ? (string) $body['whatsapp_phone'] : null);
    $newCount = ((int) ($target['whatsapp_sent_count'] ?? 0)) + 1;
    if ($nextPhone !== '') {
        $upd = $pdo->prepare('UPDATE payment_links SET whatsapp_phone = ?, whatsapp_sent_count = ?, last_reminded_at = ? WHERE id = ?');
        $upd->execute([$nextPhone, $newCount, $now, $id]);
    } else {
        $upd = $pdo->prepare('UPDATE payment_links SET whatsapp_sent_count = ?, last_reminded_at = ? WHERE id = ?');
        $upd->execute([$newCount, $now, $id]);
    }
    write_audit_log(
        $user['email'],
        'payment_link_whatsapp_reminded',
        'payment_link',
        $id,
        get_customer_workspace_name((string) $target['customer_email']),
        [
            'invoice_number' => $target['invoice_number'],
            'provider' => $target['provider'],
            'sent_count' => $newCount,
        ],
        ['actor_role' => $role, 'category' => 'payment_billing']
    );
    $stmt->execute([$id]);
    json_response(['ok' => true, 'link' => format_payment_link_row($stmt->fetch())]);
}

if ($action === 'cancel') {
    $id = trim((string) ($body['id'] ?? ''));
    $stmt = $pdo->prepare('SELECT * FROM payment_links WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $target = $stmt->fetch();
    if (!$target) {
        json_response(['error' => 'Payment link not found.'], 404);
    }
    if (!$isStaff && strtolower((string) $target['customer_email']) !== $emailLower) {
        json_response(['error' => 'You cannot cancel another customer payment link.'], 403);
    }
    if ($target['status'] === 'paid') {
        json_response(['error' => 'Paid payment links cannot be cancelled.'], 400);
    }
    $upd = $pdo->prepare('UPDATE payment_links SET status = "cancelled" WHERE id = ?');
    $upd->execute([$id]);
    write_audit_log(
        $user['email'],
        'payment_link_cancelled',
        'payment_link',
        $id,
        get_customer_workspace_name((string) $target['customer_email']),
        ['invoice_number' => $target['invoice_number']],
        ['actor_role' => $role, 'category' => 'payment_billing']
    );
    $stmt->execute([$id]);
    json_response(['ok' => true, 'link' => format_payment_link_row($stmt->fetch())]);
}

// Create new online deposit / installment / full QR pay link
$invoiceId = trim((string) ($body['invoice_id'] ?? ''));
if ($isStaff) {
    $iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1');
    $iStmt->execute([$invoiceId]);
} else {
    $iStmt = $pdo->prepare('SELECT * FROM invoices WHERE id = ? AND LOWER(customer_email) = ? LIMIT 1');
    $iStmt->execute([$invoiceId, $emailLower]);
}
$invoice = $iStmt->fetch();
if (!$invoice) {
    json_response(['error' => 'Select a valid unpaid invoice first.'], 404);
}

$rawProvider = strtolower(trim((string) ($body['provider'] ?? 'zaincash')));
$provider = in_array($rawProvider, ['zaincash', 'qicard', 'fib'], true) ? $rawProvider : 'zaincash';
$controls = fetch_system_controls($pdo);
if (!is_payment_method_enabled($controls, $provider)) {
    $label = get_provider_display_name($provider);
    json_response([
        'error' => "{$label} payment method is currently disabled by Core Administration. Activate it or pick another active method.",
    ], 403);
}
$wallets = fetch_clinic_wallets($pdo);
$walletAddress = $provider === 'zaincash'
    ? $wallets['zaincash_wallet']
    : ($provider === 'fib' ? $wallets['fib_wallet'] : $wallets['qicard_wallet']);
if ($walletAddress === '') {
    $label = get_provider_display_name($provider);
    json_response([
        'error' => "No active {$label} wallet address is configured. Ask a Core Administrator to set it in Central Admin -> Payments.",
    ], 400);
}

$rawType = strtolower(trim((string) ($body['payment_type'] ?? 'full')));
$paymentType = in_array($rawType, ['deposit', 'installment'], true) ? $rawType : 'full';
$balance = compute_invoice_balance_summary($pdo, $invoice);
$remainingUsd = (float) $balance['remainingUsd'];
if ($remainingUsd <= 0.0) {
    json_response(['error' => 'This invoice has no remaining unpaid balance.'], 400);
}

$customAmount = isset($body['amount_usd']) && $body['amount_usd'] !== '' && is_numeric($body['amount_usd'])
    ? round((float) $body['amount_usd'], 2)
    : null;
$depositPct = isset($body['deposit_percent']) && is_numeric($body['deposit_percent'])
    ? (float) $body['deposit_percent']
    : 30.0;
$instTotal = $paymentType === 'installment'
    ? min(12, max(2, (int) round((float) ($body['installment_total'] ?? 3))))
    : null;
$instNum = $paymentType === 'installment'
    ? min($instTotal ?? 3, max(1, (int) round((float) ($body['installment_number'] ?? 1))))
    : null;

if ($customAmount !== null) {
    if ($customAmount <= 0 || $customAmount > $remainingUsd + 0.01) {
        json_response(['error' => 'Payment amount must be between $1.00 and the remaining invoice balance ($' . number_format($remainingUsd, 2) . ').'], 400);
    }
    $amountUsd = min($remainingUsd, $customAmount);
} elseif ($paymentType === 'deposit') {
    $pct = min(95.0, max(10.0, $depositPct));
    $amountUsd = min($remainingUsd, max(1.0, round(($remainingUsd * $pct) / 100.0, 2)));
} elseif ($paymentType === 'installment') {
    $parts = $instTotal ?? 3;
    $amountUsd = min($remainingUsd, max(1.0, round($remainingUsd / $parts, 2)));
} else {
    $amountUsd = $remainingUsd;
}

$uStmt = $pdo->prepare('SELECT name, phone FROM users WHERE LOWER(email) = ? LIMIT 1');
$uStmt->execute([strtolower((string) $invoice['customer_email'])]);
$custUser = $uStmt->fetch() ?: null;

$cleanPhone = normalize_whatsapp_phone(
    (string) ($body['whatsapp_phone'] ?? ($custUser['phone'] ?? ''))
);
$token = bin2hex(random_bytes(18));
$cleanNote = strip_safe_text($body['note'] ?? '', 220);
$linkId = uuid_short('pl-');
$expiresAt = iso_now(time() + (30 * 86400));

$ins = $pdo->prepare(
    'INSERT INTO `payment_links`
     (`id`, `token`, `invoice_id`, `invoice_number`, `customer_email`, `customer_name`, `customer_phone`, `provider`, `wallet_address`, `payment_type`, `installment_number`, `installment_total`, `amount_usd`, `currency`, `status`, `note`, `whatsapp_phone`, `whatsapp_sent_count`, `created_by`, `created_at`, `expires_at`)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "pending", ?, ?, 0, ?, ?, ?)'
);
$ins->execute([
    $linkId,
    $token,
    $invoice['id'],
    $invoice['invoice_number'],
    $invoice['customer_email'],
    $custUser['name'] ?? $invoice['customer_email'],
    $custUser['phone'] ?? '',
    $provider,
    $walletAddress,
    $paymentType,
    $instNum,
    $instTotal,
    $amountUsd,
    $wallets['default_currency'] ?: 'USD',
    $cleanNote !== '' ? $cleanNote : null,
    $cleanPhone !== '' ? $cleanPhone : null,
    $user['email'],
    $now,
    $expiresAt,
]);

if ($isStaff && strtolower((string) $invoice['customer_email']) !== $emailLower) {
    $provName = get_provider_display_name($provider);
    add_notification(
        (string) $invoice['customer_email'],
        "Online {$paymentType} link ready for {$invoice['invoice_number']}",
        "A {$provName} payment link for $" . number_format($amountUsd, 2) . ' USD was generated for your invoice.'
    );
}

write_audit_log(
    $user['email'],
    'payment_link_created',
    'payment_link',
    $linkId,
    get_customer_workspace_name((string) $invoice['customer_email']),
    [
        'invoice_number' => $invoice['invoice_number'],
        'provider' => $provider,
        'payment_type' => $paymentType,
        'amount_usd' => $amountUsd,
    ],
    ['actor_role' => $role, 'category' => 'payment_billing']
);

$fStmt = $pdo->prepare('SELECT * FROM payment_links WHERE id = ? LIMIT 1');
$fStmt->execute([$linkId]);
$createdRow = format_payment_link_row($fStmt->fetch());

$scheme = is_https_request() ? 'https' : 'http';
$host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
$payUrl = "{$scheme}://{$host}/pay?token=" . rawurlencode($token);

json_response([
    'ok' => true,
    'link' => $createdRow,
    'pay_url' => $payUrl,
]);
