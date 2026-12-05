import type { LangCode } from '../data/translations';
import type { InvoiceRecord, PaymentSubmission } from './caseLogic';

export type WalletProvider = 'zaincash' | 'qicard' | 'fib';
export type PaymentLinkType = 'full' | 'deposit' | 'installment';
export type PaymentLinkStatus = 'pending' | 'paid' | 'cancelled' | 'expired';

export interface ClinicWalletConfig {
  zaincash_wallet: string;
  zaincash_label: string;
  qicard_wallet: string;
  qicard_label: string;
  fib_wallet: string;
  fib_label: string;
  default_currency: string;
  instructions?: string;
  updated_by?: string;
  updated_at?: string;
}

export interface PaymentLinkRecord {
  id: string;
  token: string;
  invoice_id: string;
  invoice_number: string;
  customer_email: string;
  customer_name?: string;
  customer_phone?: string;
  provider: WalletProvider;
  wallet_address: string;
  payment_type: PaymentLinkType;
  installment_number?: number;
  installment_total?: number;
  amount_usd: number;
  currency: string;
  status: PaymentLinkStatus;
  note?: string;
  whatsapp_phone?: string;
  whatsapp_sent_count: number;
  last_reminded_at?: string;
  created_by: string;
  created_at: string;
  paid_at?: string;
  payment_id?: string;
  transaction_ref?: string;
  expires_at?: string;
}

export interface InvoiceBalanceSummary {
  totalUsd: number;
  approvedPaidUsd: number;
  pendingUsd: number;
  remainingUsd: number;
}

export interface PaymentHistoryFilter {
  query?: string;
  method?: string;
  status?: string;
}

export interface FilteredPaymentHistory {
  items: PaymentSubmission[];
  summary: {
    totalCount: number;
    approvedCount: number;
    pendingCount: number;
    totalApprovedUsd: number;
    totalPendingUsd: number;
  };
}

export const DEFAULT_CLINIC_WALLETS: ClinicWalletConfig = {
  zaincash_wallet: '0780 558 6584',
  zaincash_label: 'Full Remove ZainCash Merchant',
  qicard_wallet: '6218 0041 9204 8812',
  qicard_label: 'Full Remove QiCard Settlement',
  fib_wallet: '4490 1280 0031 7742',
  fib_label: 'Full Remove FIB (First Iraqi Bank)',
  default_currency: 'USD',
  instructions:
    'Transfer the exact USD deposit or installment amount to the wallet shown above, then enter the wallet transaction reference to auto-post your receipt.',
  updated_by: 'system',
  updated_at: '2026-01-01T00:00:00.000Z',
};

export function getProviderDisplayName(provider: WalletProvider | string): string {
  const clean = String(provider || '').trim().toLowerCase();
  if (clean === 'zaincash') return 'ZainCash';
  if (clean === 'qicard') return 'QiCard';
  if (clean === 'fib') return 'FIB';
  return clean || 'Wallet';
}

/**
 * Only core organization administrators ('owner' and 'admin') may modify wallet payout addresses.
 */
export function canManageClinicWallets(accountRole?: string | null): boolean {
  const clean = String(accountRole || '').trim().toLowerCase();
  return clean === 'owner' || clean === 'admin';
}

/**
 * Only Central Admin and Staff Console operators ('owner', 'admin', 'analyst')
 * may generate, dispatch, or cancel ZainCash / QiCard QR payment links.
 * Clients ('customer') and read-only 'viewer' accounts may not generate QR links.
 */
export function canCreatePaymentLinks(accountRole?: string | null): boolean {
  const clean = String(accountRole || '').trim().toLowerCase();
  return clean === 'owner' || clean === 'admin' || clean === 'analyst';
}

function stripDangerousText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function validateWalletAddress(
  provider: WalletProvider,
  rawAddress: string
): { ok: true; normalized: string } | { ok: false; error: string } {
  const cleaned = stripDangerousText(rawAddress, 64);
  if (!cleaned) {
    return {
      ok: false,
      error:
        provider === 'zaincash'
          ? 'ZainCash wallet number or merchant ID is required.'
          : provider === 'fib'
            ? 'FIB account, IBAN, or merchant wallet ID is required.'
            : 'QiCard wallet, card, or account identifier is required.',
    };
  }

  if (!/^[A-Za-z0-9+\s._-]+$/.test(cleaned)) {
    return {
      ok: false,
      error: 'Wallet address may only contain letters, digits, spaces, "+", ".", "_" or "-".',
    };
  }

  if (provider === 'zaincash') {
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 20) {
      return {
        ok: false,
        error: 'ZainCash wallet must contain between 7 and 20 digits (for example 0780 558 6584).',
      };
    }
    return { ok: true, normalized: cleaned };
  }

  const alnum = cleaned.replace(/[^A-Za-z0-9]/g, '');
  if (alnum.length < 6 || alnum.length > 34) {
    return {
      ok: false,
      error:
        provider === 'fib'
          ? 'FIB wallet, account, or IBAN must contain 6 to 34 alphanumeric characters.'
          : 'QiCard wallet or account number must contain 6 to 34 alphanumeric characters.',
    };
  }
  return { ok: true, normalized: cleaned };
}

export function sanitizeWalletConfigInput(input: {
  zaincash_wallet?: string;
  zaincash_label?: string;
  qicard_wallet?: string;
  qicard_label?: string;
  fib_wallet?: string;
  fib_label?: string;
  default_currency?: string;
  instructions?: string;
}):
  | {
      ok: true;
      config: Omit<ClinicWalletConfig, 'updated_by' | 'updated_at'>;
    }
  | { ok: false; error: string } {
  const rawZain = stripDangerousText(input.zaincash_wallet, 64);
  const rawQi = stripDangerousText(input.qicard_wallet, 64);
  const rawFib = stripDangerousText(input.fib_wallet, 64);

  if (!rawZain && !rawQi && !rawFib) {
    return {
      ok: false,
      error: 'Provide at least one active ZainCash, QiCard, or FIB wallet address.',
    };
  }

  let zainNormalized = '';
  if (rawZain) {
    const checkZ = validateWalletAddress('zaincash', rawZain);
    if (!checkZ.ok) return checkZ;
    zainNormalized = checkZ.normalized;
  }

  let qiNormalized = '';
  if (rawQi) {
    const checkQ = validateWalletAddress('qicard', rawQi);
    if (!checkQ.ok) return checkQ;
    qiNormalized = checkQ.normalized;
  }

  let fibNormalized = '';
  if (rawFib) {
    const checkF = validateWalletAddress('fib', rawFib);
    if (!checkF.ok) return checkF;
    fibNormalized = checkF.normalized;
  }

  const rawCurrency = stripDangerousText(input.default_currency || 'USD', 12).toUpperCase();
  const currency = /^[A-Z]{3}$/.test(rawCurrency) ? rawCurrency : 'USD';

  return {
    ok: true,
    config: {
      zaincash_wallet: zainNormalized,
      zaincash_label: stripDangerousText(input.zaincash_label, 120) || 'ZainCash Wallet',
      qicard_wallet: qiNormalized,
      qicard_label: stripDangerousText(input.qicard_label, 120) || 'QiCard Wallet',
      fib_wallet: fibNormalized,
      fib_label: stripDangerousText(input.fib_label, 120) || 'FIB (First Iraqi Bank)',
      default_currency: currency,
      instructions: stripDangerousText(input.instructions, 500),
    },
  };
}

export function computeInvoiceBalanceSummary(
  invoice: Pick<InvoiceRecord, 'id' | 'amount_usd' | 'status'>,
  payments: Pick<PaymentSubmission, 'invoice_id' | 'amount_usd' | 'status'>[]
): InvoiceBalanceSummary {
  const totalUsd = Math.max(0, Number(Number(invoice.amount_usd || 0).toFixed(2)));
  let approvedPaidUsd = 0;
  let pendingUsd = 0;

  for (const pay of payments) {
    if (pay.invoice_id !== invoice.id) continue;
    const amt = Math.max(0, Number(pay.amount_usd || 0));
    if (pay.status === 'approved') {
      approvedPaidUsd += amt;
    } else if (pay.status === 'pending_review') {
      pendingUsd += amt;
    }
  }

  approvedPaidUsd = Number(approvedPaidUsd.toFixed(2));
  pendingUsd = Number(pendingUsd.toFixed(2));

  if (invoice.status === 'paid' && approvedPaidUsd < totalUsd) {
    approvedPaidUsd = totalUsd;
  }

  const remainingUsd = Math.max(0, Number((totalUsd - approvedPaidUsd).toFixed(2)));
  return {
    totalUsd,
    approvedPaidUsd,
    pendingUsd,
    remainingUsd,
  };
}

export function calculatePaymentLinkAmount(params: {
  remainingUsd: number;
  paymentType: PaymentLinkType;
  customAmountUsd?: number;
  depositPercent?: number;
  installmentTotal?: number;
}): { ok: true; amountUsd: number } | { ok: false; error: string } {
  const remaining = Number(Number(params.remainingUsd || 0).toFixed(2));
  if (!Number.isFinite(remaining) || remaining <= 0) {
    return { ok: false, error: 'This invoice has no remaining unpaid balance.' };
  }

  if (params.paymentType === 'full') {
    return { ok: true, amountUsd: remaining };
  }

  if (params.customAmountUsd !== undefined && params.customAmountUsd !== null && Number.isFinite(Number(params.customAmountUsd)) && Number(params.customAmountUsd) > 0) {
    const custom = Number(Number(params.customAmountUsd).toFixed(2));
    if (custom <= 0) {
      return { ok: false, error: 'Payment amount must be greater than zero.' };
    }
    if (custom > remaining + 0.001) {
      return {
        ok: false,
        error: `Requested amount ($${custom.toFixed(2)}) exceeds remaining balance ($${remaining.toFixed(2)}).`,
      };
    }
    return { ok: true, amountUsd: custom };
  }

  if (params.paymentType === 'deposit') {
    const pct = Math.min(95, Math.max(10, Number(params.depositPercent || 30)));
    const raw = Number(((remaining * pct) / 100).toFixed(2));
    const clamped = Math.min(remaining, Math.max(1, raw));
    return { ok: true, amountUsd: Number(clamped.toFixed(2)) };
  }

  const parts = Math.min(12, Math.max(2, Math.round(Number(params.installmentTotal || 3))));
  const raw = Number((remaining / parts).toFixed(2));
  const clamped = Math.min(remaining, Math.max(1, raw));
  return { ok: true, amountUsd: Number(clamped.toFixed(2)) };
}

export function buildPayLinkUrl(origin: string, token: string): string {
  const fallback = 'https://www.fremove.com';
  let safeOrigin = fallback;
  try {
    const parsed = new URL(String(origin || '').trim() || fallback);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      safeOrigin = `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    safeOrigin = fallback;
  }
  const cleanToken = String(token || '').replace(/[^A-Za-z0-9_-]/g, '');
  return `${safeOrigin}/pay?token=${encodeURIComponent(cleanToken)}`;
}

export function normalizeWhatsAppPhone(rawPhone?: string | null): string {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  // Convert Iraqi local mobile (07xxxxxxxxx) into international 9647xxxxxxxxx
  if (digits.length === 11 && digits.startsWith('07')) {
    digits = '964' + digits.slice(1);
  }
  if (digits.length < 8 || digits.length > 15) {
    return '';
  }
  return digits;
}

export function buildWhatsAppBillText(params: {
  recipientName?: string;
  invoiceNumber: string;
  paymentType: PaymentLinkType;
  installmentNumber?: number;
  installmentTotal?: number;
  amountUsd: number;
  provider: WalletProvider;
  walletAddress: string;
  payLinkUrl: string;
  isReminder?: boolean;
  lang?: LangCode;
}): string {
  const amountLabel = `$${Number(params.amountUsd || 0).toFixed(2)} USD`;
  const providerLabel = getProviderDisplayName(params.provider);
  const name = stripDangerousText(params.recipientName || '', 80) || 'Client';
  const lang = params.lang || 'en';

  const typeLabelEn =
    params.paymentType === 'deposit'
      ? 'Booking Deposit'
      : params.paymentType === 'installment'
        ? params.installmentNumber && params.installmentTotal
          ? `Installment #${params.installmentNumber}/${params.installmentTotal}`
          : 'Installment Payment'
        : 'Full Invoice Payment';

  const typeLabelAr =
    params.paymentType === 'deposit'
      ? 'دفعة حجز أولية'
      : params.paymentType === 'installment'
        ? params.installmentNumber && params.installmentTotal
          ? `القسط رقم ${params.installmentNumber}/${params.installmentTotal}`
          : 'دفعة قسط'
        : 'سداد الفاتورة بالكامل';

  const typeLabelKu =
    params.paymentType === 'deposit'
      ? 'پێشەکی نۆرەگرتن'
      : params.paymentType === 'installment'
        ? params.installmentNumber && params.installmentTotal
          ? `قستی ژمارە ${params.installmentNumber}/${params.installmentTotal}`
          : 'پارەدانی قست'
        : 'پارەدانی تەواوی پسوولە';

  if (lang === 'ar') {
    const header = params.isReminder
      ? `تذكير بسداد الفاتورة · Full Remove`
      : `رابط سداد إلكتروني · Full Remove`;
    return [
      `مرحباً ${name}،`,
      `${header}`,
      `رقم الفاتورة: ${params.invoiceNumber}`,
      `نوع الدفعة: ${typeLabelAr}`,
      `المبلغ المطلوب: ${amountLabel}`,
      `المحفظة المعتمدة (${providerLabel}): ${params.walletAddress}`,
      `رابط الدفع السريع ورمز QR وتأكيد الإيصال التلقائي:`,
      params.payLinkUrl,
    ].join('\n');
  }

  if (lang === 'ku') {
    const header = params.isReminder
      ? `بیرهێنانەوەی پارەدانی پسوولە · Full Remove`
      : `لینکی پارەدانی ئەلیکترۆنی · Full Remove`;
    return [
      `سڵاو ${name}،`,
      `${header}`,
      `ژمارەی پسوولە: ${params.invoiceNumber}`,
      `جۆری پارەدان: ${typeLabelKu}`,
      `بڕی داواکراو: ${amountLabel}`,
      `جزدان (${providerLabel}): ${params.walletAddress}`,
      `لینکی پارەدان و کۆدی QR و تۆمارکردنی ئۆتۆماتیکی پسوولە:`,
      params.payLinkUrl,
    ].join('\n');
  }

  const header = params.isReminder
    ? `Payment Reminder · Full Remove Billing`
    : `Online Payment Link · Full Remove Billing`;

  return [
    `Hello ${name},`,
    `${header}`,
    `Invoice: ${params.invoiceNumber}`,
    `Payment Type: ${typeLabelEn}`,
    `Amount Due: ${amountLabel}`,
    `${providerLabel} Wallet: ${params.walletAddress}`,
    `Pay via QR or Confirm Transfer Receipt Online:`,
    params.payLinkUrl,
  ].join('\n');
}

export function buildWhatsAppBillReminderUrl(params: {
  phone?: string | null;
  recipientName?: string;
  invoiceNumber: string;
  paymentType: PaymentLinkType;
  installmentNumber?: number;
  installmentTotal?: number;
  amountUsd: number;
  provider: WalletProvider;
  walletAddress: string;
  payLinkUrl: string;
  isReminder?: boolean;
  lang?: LangCode;
}): string {
  const normalizedPhone = normalizeWhatsAppPhone(params.phone);
  const text = buildWhatsAppBillText(params);
  const encodedText = encodeURIComponent(text);
  if (normalizedPhone) {
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

export type PayLinkSettlementEvaluation =
  | { action: 'already_processed'; reference: string }
  | { action: 'reject'; statusCode: 400 | 409 | 410; reason: string }
  | {
      action: 'settle';
      reference: string;
      nextInvoiceStatus: 'paid' | 'pending_review';
      newApprovedPaidUsd: number;
      newRemainingUsd: number;
    };

export function evaluatePayLinkSettlement(params: {
  link: PaymentLinkRecord;
  invoice: InvoiceRecord;
  existingPayments: PaymentSubmission[];
  transactionRef: string;
  nowIso?: string;
}): PayLinkSettlementEvaluation {
  const cleanRef = stripDangerousText(params.transactionRef, 120);
  if (cleanRef.length < 4 || !/^[A-Za-z0-9._:/ -]+$/.test(cleanRef)) {
    return {
      action: 'reject',
      statusCode: 400,
      reason: 'Please enter a valid ZainCash, QiCard, or FIB transaction reference (at least 4 characters).',
    };
  }

  if (params.link.status === 'paid') {
    if (
      params.link.transaction_ref &&
      params.link.transaction_ref.toLowerCase() === cleanRef.toLowerCase()
    ) {
      return { action: 'already_processed', reference: cleanRef };
    }
    return {
      action: 'reject',
      statusCode: 409,
      reason: 'This payment link has already been paid and receipted.',
    };
  }

  if (params.link.status === 'cancelled') {
    return {
      action: 'reject',
      statusCode: 410,
      reason: 'This payment link was cancelled. Please request a fresh QR link.',
    };
  }

  const nowMs = params.nowIso ? Date.parse(params.nowIso) : Date.now();
  if (
    params.link.status === 'expired' ||
    (params.link.expires_at && Number.isFinite(Date.parse(params.link.expires_at)) && Date.parse(params.link.expires_at) < nowMs)
  ) {
    return {
      action: 'reject',
      statusCode: 410,
      reason: 'This payment link has expired. Please request a new QR link.',
    };
  }

  const duplicateRef = params.existingPayments.find(
    (p) =>
      p.reference.trim().toLowerCase() === cleanRef.toLowerCase() &&
      p.status !== 'rejected'
  );
  if (duplicateRef) {
    if (duplicateRef.payment_link_id === params.link.id) {
      return { action: 'already_processed', reference: cleanRef };
    }
    return {
      action: 'reject',
      statusCode: 409,
      reason: 'This wallet transaction reference has already been submitted for another payment.',
    };
  }

  const balance = computeInvoiceBalanceSummary(params.invoice, params.existingPayments);
  const linkAmount = Number(Number(params.link.amount_usd || 0).toFixed(2));
  if (!Number.isFinite(linkAmount) || linkAmount <= 0) {
    return {
      action: 'reject',
      statusCode: 400,
      reason: 'Payment link amount is invalid.',
    };
  }

  if (balance.remainingUsd <= 0) {
    return {
      action: 'reject',
      statusCode: 409,
      reason: 'This invoice is already paid in full.',
    };
  }

  const newApprovedPaidUsd = Number((balance.approvedPaidUsd + linkAmount).toFixed(2));
  const newRemainingUsd = Math.max(0, Number((balance.totalUsd - newApprovedPaidUsd).toFixed(2)));
  const nextInvoiceStatus: 'paid' | 'pending_review' =
    newApprovedPaidUsd + 0.01 >= balance.totalUsd ? 'paid' : 'pending_review';

  return {
    action: 'settle',
    reference: cleanRef,
    nextInvoiceStatus,
    newApprovedPaidUsd,
    newRemainingUsd,
  };
}

export function filterAndSortPaymentHistory(
  payments: PaymentSubmission[],
  filter: PaymentHistoryFilter = {}
): FilteredPaymentHistory {
  const cleanQuery = String(filter.query || '').trim().toLowerCase();
  const cleanMethod = String(filter.method || 'all').trim().toLowerCase();
  const cleanStatus = String(filter.status || 'all').trim().toLowerCase();

  let approvedCount = 0;
  let pendingCount = 0;
  let totalApprovedUsd = 0;
  let totalPendingUsd = 0;

  for (const p of payments) {
    const amt = Number(p.amount_usd || 0);
    if (p.status === 'approved') {
      approvedCount++;
      totalApprovedUsd += amt;
    } else if (p.status === 'pending_review') {
      pendingCount++;
      totalPendingUsd += amt;
    }
  }

  const filtered = payments
    .filter((p) => {
      if (cleanMethod && cleanMethod !== 'all' && p.method.toLowerCase() !== cleanMethod) {
        return false;
      }
      if (cleanStatus && cleanStatus !== 'all' && p.status.toLowerCase() !== cleanStatus) {
        return false;
      }
      if (cleanQuery) {
        const hay = `${p.invoice_number} ${p.reference} ${p.method} ${p.payment_type || ''} ${p.admin_note || ''}`.toLowerCase();
        if (!hay.includes(cleanQuery)) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => Date.parse(b.submitted_at) - Date.parse(a.submitted_at));

  return {
    items: filtered,
    summary: {
      totalCount: payments.length,
      approvedCount,
      pendingCount,
      totalApprovedUsd: Number(totalApprovedUsd.toFixed(2)),
      totalPendingUsd: Number(totalPendingUsd.toFixed(2)),
    },
  };
}

export type PaymentMethodControlKey =
  | 'zaincash'
  | 'qicard'
  | 'fib'
  | 'gammal_tech'
  | 'bank_transfer'
  | 'card_transfer'
  | 'cash';

export const CORE_PAYMENT_METHOD_KEYS: Array<'zaincash' | 'qicard' | 'fib' | 'gammal_tech'> = [
  'zaincash',
  'qicard',
  'fib',
  'gammal_tech',
];

export const SECONDARY_PAYMENT_METHOD_KEYS: Array<'bank_transfer' | 'card_transfer' | 'cash'> = [
  'bank_transfer',
  'card_transfer',
  'cash',
];

export interface SystemPaymentMethodsConfig {
  zaincash: boolean;
  qicard: boolean;
  fib: boolean;
  gammal_tech: boolean;
  bank_transfer: boolean;
  card_transfer: boolean;
  cash: boolean;
}

export interface SystemControlsConfig {
  payment_methods: SystemPaymentMethodsConfig;
  case_submissions_paused: boolean;
  case_pause_message: string;
  updated_by?: string;
  updated_at?: string;
}

export const DEFAULT_SYSTEM_CONTROLS: SystemControlsConfig = {
  payment_methods: {
    zaincash: true,
    qicard: true,
    fib: true,
    gammal_tech: true,
    bank_transfer: true,
    card_transfer: true,
    cash: true,
  },
  case_submissions_paused: false,
  case_pause_message: '',
  updated_by: 'system',
  updated_at: '2026-01-01T00:00:00.000Z',
};

/**
 * Core Administrators ('owner', 'admin', or active non-customer 'operations_admin')
 * may activate/deactivate payment methods and pause/resume new case submissions.
 */
export function canManageSystemControls(
  accountRole?: string | null,
  platformRole?: string | null
): boolean {
  const cleanAccount = String(accountRole || '').trim().toLowerCase();
  if (!cleanAccount || cleanAccount === 'customer') return false;
  if (cleanAccount === 'owner' || cleanAccount === 'admin') return true;
  const cleanPlatform = String(platformRole || '').trim().toLowerCase();
  return cleanPlatform === 'operations_admin';
}

function coerceControlBool(raw: unknown, fallback: boolean): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw !== 0;
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (clean === 'true' || clean === '1' || clean === 'yes' || clean === 'on') return true;
    if (clean === 'false' || clean === '0' || clean === 'no' || clean === 'off') return false;
  }
  return fallback;
}

export function normalizeSystemControls(
  raw?: unknown,
  fallback: SystemControlsConfig = DEFAULT_SYSTEM_CONTROLS
): SystemControlsConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const srcMethods =
    src.payment_methods && typeof src.payment_methods === 'object'
      ? (src.payment_methods as Record<string, unknown>)
      : src;

  const methods: SystemPaymentMethodsConfig = {
    zaincash: coerceControlBool(
      srcMethods.zaincash ?? src.zaincash_enabled,
      fallback.payment_methods.zaincash
    ),
    qicard: coerceControlBool(
      srcMethods.qicard ?? src.qicard_enabled,
      fallback.payment_methods.qicard
    ),
    fib: coerceControlBool(
      srcMethods.fib ?? src.fib_enabled,
      fallback.payment_methods.fib
    ),
    gammal_tech: coerceControlBool(
      srcMethods.gammal_tech ?? src.gammal_tech_enabled,
      fallback.payment_methods.gammal_tech
    ),
    bank_transfer: coerceControlBool(
      srcMethods.bank_transfer ?? src.bank_transfer_enabled,
      fallback.payment_methods.bank_transfer
    ),
    card_transfer: coerceControlBool(
      srcMethods.card_transfer ?? src.card_transfer_enabled,
      fallback.payment_methods.card_transfer
    ),
    cash: coerceControlBool(
      srcMethods.cash ?? src.cash_enabled,
      fallback.payment_methods.cash
    ),
  };

  const paused = coerceControlBool(
    src.case_submissions_paused,
    fallback.case_submissions_paused
  );
  const pauseMessage =
    src.case_pause_message !== undefined
      ? stripDangerousText(src.case_pause_message, 400)
      : fallback.case_pause_message;

  return {
    payment_methods: methods,
    case_submissions_paused: paused,
    case_pause_message: pauseMessage,
    updated_by: stripDangerousText(src.updated_by ?? fallback.updated_by ?? 'system', 120) || 'system',
    updated_at: stripDangerousText(src.updated_at ?? fallback.updated_at ?? '', 64) || undefined,
  };
}

export function isPaymentMethodEnabledForCustomers(
  controls: SystemControlsConfig | null | undefined,
  method: string,
  options?: { gammalConfigured?: boolean }
): boolean {
  const resolved = normalizeSystemControls(controls);
  const key = String(method || '').trim().toLowerCase();
  if (key === 'gammal_tech') {
    if (!resolved.payment_methods.gammal_tech) return false;
    if (options && options.gammalConfigured !== undefined) {
      return Boolean(options.gammalConfigured);
    }
    return true;
  }
  if (key === 'card_gateway') {
    return resolved.payment_methods.card_transfer;
  }
  if (
    key === 'zaincash' ||
    key === 'qicard' ||
    key === 'fib' ||
    key === 'bank_transfer' ||
    key === 'card_transfer' ||
    key === 'cash'
  ) {
    return resolved.payment_methods[key];
  }
  return true;
}

export function filterVisibleCustomerPaymentMethods<T extends { id: string }>(
  methods: T[],
  controls: SystemControlsConfig | null | undefined,
  options?: { gammalConfigured?: boolean }
): T[] {
  return methods.filter((m) => isPaymentMethodEnabledForCustomers(controls, m.id, options));
}

