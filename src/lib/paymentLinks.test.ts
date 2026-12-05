import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPayLinkUrl,
  buildWhatsAppBillReminderUrl,
  calculatePaymentLinkAmount,
  canCreatePaymentLinks,
  canManageClinicWallets,
  canManageSystemControls,
  computeInvoiceBalanceSummary,
  DEFAULT_SYSTEM_CONTROLS,
  evaluatePayLinkSettlement,
  filterAndSortPaymentHistory,
  filterVisibleCustomerPaymentMethods,
  isPaymentMethodEnabledForCustomers,
  normalizeSystemControls,
  normalizeWhatsAppPhone,
  sanitizeWalletConfigInput,
  validateWalletAddress,
  type PaymentLinkRecord,
} from './paymentLinks.ts';
import type { InvoiceRecord, PaymentSubmission } from './caseLogic.ts';

test('canManageClinicWallets restricts clinic wallet changes to owner and admin roles only', () => {
  assert.equal(canManageClinicWallets('owner'), true);
  assert.equal(canManageClinicWallets('admin'), true);
  assert.equal(canManageClinicWallets('ADMIN'), true);
  assert.equal(canManageClinicWallets('analyst'), false);
  assert.equal(canManageClinicWallets('viewer'), false);
  assert.equal(canManageClinicWallets('customer'), false);
  assert.equal(canManageClinicWallets(''), false);
});

test('canCreatePaymentLinks restricts ZainCash / QiCard QR generation to Central Admin and Staff Console roles', () => {
  assert.equal(canCreatePaymentLinks('owner'), true);
  assert.equal(canCreatePaymentLinks('admin'), true);
  assert.equal(canCreatePaymentLinks('analyst'), true);
  assert.equal(canCreatePaymentLinks('ANALYST'), true);
  assert.equal(canCreatePaymentLinks('viewer'), false);
  assert.equal(canCreatePaymentLinks('customer'), false);
  assert.equal(canCreatePaymentLinks(''), false);
});

test('validateWalletAddress and sanitizeWalletConfigInput validate ZainCash and QiCard wallets safely', () => {
  const zainOk = validateWalletAddress('zaincash', '+964 780 558 6584');
  assert.equal(zainOk.ok, true);

  const zainBad = validateWalletAddress('zaincash', '123');
  assert.equal(zainBad.ok, false);

  const qiOk = validateWalletAddress('qicard', '6218 0041 9204 8812');
  assert.equal(qiOk.ok, true);

  const fibOk = validateWalletAddress('fib', '4490 1280 0031 7742');
  assert.equal(fibOk.ok, true);

  const fibBad = validateWalletAddress('fib', '123');
  assert.equal(fibBad.ok, false);

  const dangerous = sanitizeWalletConfigInput({
    zaincash_wallet: '0780 123 4567',
    qicard_wallet: '<script>alert(1)</script>',
  });
  assert.equal(dangerous.ok, false);

  const sanitized = sanitizeWalletConfigInput({
    zaincash_wallet: '0780 123 4567',
    zaincash_label: 'Clinic ZainCash <VIP>',
    qicard_wallet: '6218004192048812',
    qicard_label: 'Clinic QiCard',
    fib_wallet: '4490 1280 0031 7742',
    fib_label: 'Clinic FIB',
    default_currency: 'usd',
  });
  assert.equal(sanitized.ok, true);
  if (sanitized.ok) {
    assert.equal(sanitized.config.default_currency, 'USD');
    assert.equal(sanitized.config.zaincash_label.includes('<'), false);
    assert.equal(sanitized.config.fib_wallet, '4490 1280 0031 7742');
    assert.equal(sanitized.config.fib_label, 'Clinic FIB');
  }
});

test('computeInvoiceBalanceSummary and calculatePaymentLinkAmount handle deposits and installments accurately', () => {
  const invoice: InvoiceRecord = {
    id: 'inv-1',
    invoice_number: 'INV-2026-1002',
    case_id: 'case-1',
    case_number: 'FR-2026-1038',
    customer_email: 'sara@example.com',
    service_code: 'fake_website',
    service_name: 'Fake Website Removal',
    amount_usd: 1500,
    status: 'pending_review',
    created_at: '2026-04-01T10:00:00.000Z',
  };
  const payments: PaymentSubmission[] = [
    {
      id: 'pay-a',
      invoice_id: 'inv-1',
      invoice_number: 'INV-2026-1002',
      customer_email: 'sara@example.com',
      method: 'zaincash',
      reference: 'ZC-1001',
      amount_usd: 450,
      status: 'approved',
      payment_type: 'deposit',
      submitted_at: '2026-04-02T10:00:00.000Z',
    },
  ];

  const summary = computeInvoiceBalanceSummary(invoice, payments);
  assert.equal(summary.totalUsd, 1500);
  assert.equal(summary.approvedPaidUsd, 450);
  assert.equal(summary.remainingUsd, 1050);

  const depositAmt = calculatePaymentLinkAmount({
    remainingUsd: summary.remainingUsd,
    paymentType: 'deposit',
    depositPercent: 30,
  });
  assert.deepEqual(depositAmt, { ok: true, amountUsd: 315 });

  const instAmt = calculatePaymentLinkAmount({
    remainingUsd: summary.remainingUsd,
    paymentType: 'installment',
    installmentTotal: 3,
  });
  assert.deepEqual(instAmt, { ok: true, amountUsd: 350 });

  const overpay = calculatePaymentLinkAmount({
    remainingUsd: summary.remainingUsd,
    paymentType: 'deposit',
    customAmountUsd: 1200,
  });
  assert.equal(overpay.ok, false);
});

test('buildWhatsAppBillReminderUrl formats Iraqi numbers and encodes QR checkout URL safely', () => {
  assert.equal(normalizeWhatsAppPhone('0770 412 8890'), '9647704128890');
  assert.equal(normalizeWhatsAppPhone('+964 780 558 6584'), '9647805586584');

  const payUrl = buildPayLinkUrl('https://fremove.com/workspace', 'tok_abc123');
  assert.equal(payUrl, 'https://fremove.com/pay?token=tok_abc123');

  const waUrl = buildWhatsAppBillReminderUrl({
    phone: '0770 412 8890',
    recipientName: 'Sara Kareem',
    invoiceNumber: 'INV-2026-1002',
    paymentType: 'deposit',
    amountUsd: 450,
    provider: 'zaincash',
    walletAddress: '0780 558 6584',
    payLinkUrl: payUrl,
    isReminder: true,
    lang: 'en',
  });
  assert.equal(waUrl.startsWith('https://wa.me/9647704128890?text='), true);
  assert.equal(decodeURIComponent(waUrl).includes('Payment Reminder'), true);
  assert.equal(decodeURIComponent(waUrl).includes(payUrl), true);
});

test('evaluatePayLinkSettlement enforces auto-receipt posting, partial settlement vs full paid, and idempotency', () => {
  const invoice: InvoiceRecord = {
    id: 'inv-1',
    invoice_number: 'INV-2026-1002',
    case_id: 'case-1',
    case_number: 'FR-2026-1038',
    customer_email: 'sara@example.com',
    service_code: 'fake_website',
    service_name: 'Fake Website Removal',
    amount_usd: 1000,
    status: 'unpaid',
    created_at: '2026-04-01T10:00:00.000Z',
  };
  const link: PaymentLinkRecord = {
    id: 'pl-1',
    token: 'tok-xyz',
    invoice_id: 'inv-1',
    invoice_number: 'INV-2026-1002',
    customer_email: 'sara@example.com',
    provider: 'zaincash',
    wallet_address: '0780 558 6584',
    payment_type: 'deposit',
    amount_usd: 400,
    currency: 'USD',
    status: 'pending',
    whatsapp_sent_count: 0,
    created_by: 'sara@example.com',
    created_at: '2026-04-02T10:00:00.000Z',
  };

  // Partial deposit leaves remaining balance $600 and status pending_review
  const partialRes = evaluatePayLinkSettlement({
    link,
    invoice,
    existingPayments: [],
    transactionRef: 'ZC-TXN-88412',
    nowIso: '2026-04-02T12:00:00.000Z',
  });
  assert.equal(partialRes.action, 'settle');
  if (partialRes.action === 'settle') {
    assert.equal(partialRes.nextInvoiceStatus, 'pending_review');
    assert.equal(partialRes.newApprovedPaidUsd, 400);
    assert.equal(partialRes.newRemainingUsd, 600);
  }

  // Remaining installment marks invoice fully paid
  const finalLink: PaymentLinkRecord = {
    ...link,
    id: 'pl-2',
    token: 'tok-2',
    payment_type: 'installment',
    amount_usd: 600,
  };
  const existingAfterDeposit: PaymentSubmission[] = [
    {
      id: 'pay-d1',
      invoice_id: 'inv-1',
      invoice_number: 'INV-2026-1002',
      customer_email: 'sara@example.com',
      method: 'zaincash',
      reference: 'ZC-TXN-88412',
      amount_usd: 400,
      status: 'approved',
      payment_type: 'deposit',
      payment_link_id: 'pl-1',
      submitted_at: '2026-04-02T12:00:00.000Z',
    },
  ];

  const finalRes = evaluatePayLinkSettlement({
    link: finalLink,
    invoice,
    existingPayments: existingAfterDeposit,
    transactionRef: 'QC-TXN-99210',
  });
  assert.equal(finalRes.action, 'settle');
  if (finalRes.action === 'settle') {
    assert.equal(finalRes.nextInvoiceStatus, 'paid');
    assert.equal(finalRes.newRemainingUsd, 0);
  }

  // Idempotent replay on already-paid link with same transaction ref
  const replayRes = evaluatePayLinkSettlement({
    link: { ...link, status: 'paid', transaction_ref: 'ZC-TXN-88412' },
    invoice,
    existingPayments: existingAfterDeposit,
    transactionRef: 'zc-txn-88412',
  });
  assert.equal(replayRes.action, 'already_processed');

  // Duplicate transaction reference used on a different link must fail
  const duplicateRefRes = evaluatePayLinkSettlement({
    link: finalLink,
    invoice,
    existingPayments: existingAfterDeposit,
    transactionRef: 'ZC-TXN-88412',
  });
  assert.equal(duplicateRefRes.action, 'reject');
});

test('filterAndSortPaymentHistory computes totals and filters by method, status, and search query', () => {
  const sample: PaymentSubmission[] = [
    {
      id: 'p1',
      invoice_id: 'i1',
      invoice_number: 'INV-2026-1001',
      customer_email: 'sara@example.com',
      method: 'zaincash',
      reference: 'ZC-1122',
      amount_usd: 150,
      status: 'approved',
      submitted_at: '2026-04-01T10:00:00.000Z',
    },
    {
      id: 'p2',
      invoice_id: 'i2',
      invoice_number: 'INV-2026-1002',
      customer_email: 'sara@example.com',
      method: 'qicard',
      reference: 'QC-8899',
      amount_usd: 300,
      status: 'pending_review',
      submitted_at: '2026-04-05T10:00:00.000Z',
    },
  ];

  const res = filterAndSortPaymentHistory(sample, { method: 'qicard' });
  assert.equal(res.summary.totalCount, 2);
  assert.equal(res.summary.totalApprovedUsd, 150);
  assert.equal(res.summary.totalPendingUsd, 300);
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].id, 'p2');

  const sortedAll = filterAndSortPaymentHistory(sample, { query: '' });
  assert.equal(sortedAll.items[0].id, 'p2');
  assert.equal(sortedAll.items[1].id, 'p1');
});

test('canManageSystemControls enforces core admin access strictly', () => {
  assert.equal(canManageSystemControls('owner', 'analyst'), true);
  assert.equal(canManageSystemControls('admin', 'support_agent'), true);
  assert.equal(canManageSystemControls('analyst', 'operations_admin'), true);
  assert.equal(canManageSystemControls('analyst', 'billing_admin'), false);
  assert.equal(canManageSystemControls('viewer', 'operations_admin'), true);
  assert.equal(canManageSystemControls('customer', 'operations_admin'), false);
  assert.equal(canManageSystemControls('', ''), false);
});

test('normalizeSystemControls merges individual payment toggles and sanitizes pause message', () => {
  const step1 = normalizeSystemControls({
    payment_methods: { zaincash: true, qicard: false, fib: true, gammal_tech: false },
    case_submissions_paused: true,
    case_pause_message: '  <script>Temporary</script> maintenance pause\nuntil tomorrow.  ',
  });
  assert.equal(step1.payment_methods.zaincash, true);
  assert.equal(step1.payment_methods.qicard, false);
  assert.equal(step1.payment_methods.fib, true);
  assert.equal(step1.payment_methods.gammal_tech, false);
  assert.equal(step1.payment_methods.bank_transfer, true);
  assert.equal(step1.case_submissions_paused, true);
  assert.equal(step1.case_pause_message.includes('<script>'), false);

  // Toggling a single field later preserves existing flags
  const step2 = normalizeSystemControls(
    { qicard_enabled: 1, case_submissions_paused: 'false' },
    step1
  );
  assert.equal(step2.payment_methods.qicard, true);
  assert.equal(step2.payment_methods.gammal_tech, false);
  assert.equal(step2.case_submissions_paused, false);
  assert.equal(step2.case_pause_message, step1.case_pause_message);
});

test('filterVisibleCustomerPaymentMethods hides deactivated core payment methods', () => {
  const controls = normalizeSystemControls(
    {
      payment_methods: {
        zaincash: true,
        qicard: false,
        fib: false,
        gammal_tech: true,
        bank_transfer: true,
        card_transfer: false,
        cash: false,
      },
    },
    DEFAULT_SYSTEM_CONTROLS
  );
  const catalog = [
    { id: 'zaincash' },
    { id: 'qicard' },
    { id: 'fib' },
    { id: 'gammal_tech' },
    { id: 'bank_transfer' },
    { id: 'card_transfer' },
    { id: 'cash' },
  ];

  // When Gammal Tech gateway is configured and enabled:
  const visibleWithGammal = filterVisibleCustomerPaymentMethods(catalog, controls, {
    gammalConfigured: true,
  });
  assert.deepEqual(
    visibleWithGammal.map((m) => m.id),
    ['zaincash', 'gammal_tech', 'bank_transfer']
  );

  // When Gammal Tech gateway is not configured on host yet, customer shouldn't see gammal_tech even if toggle is on:
  const visibleNoGammal = filterVisibleCustomerPaymentMethods(catalog, controls, {
    gammalConfigured: false,
  });
  assert.deepEqual(
    visibleNoGammal.map((m) => m.id),
    ['zaincash', 'bank_transfer']
  );

  assert.equal(isPaymentMethodEnabledForCustomers(controls, 'qicard'), false);
  assert.equal(isPaymentMethodEnabledForCustomers(controls, 'card_gateway'), false);
  assert.equal(isPaymentMethodEnabledForCustomers(controls, 'zaincash'), true);
});

