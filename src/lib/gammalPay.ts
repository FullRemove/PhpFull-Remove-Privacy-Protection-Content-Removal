/**
 * Pure browser-safe helpers for Gammal Tech Payment links, callback parsing,
 * dashboard setup configuration values, and idempotent settlement checks.
 */

export const GAMMAL_DEFAULT_PAY_BASE_URL = 'https://api.gammal.tech/sdk/pay/link/';
export const GAMMAL_DEFAULT_NO_FEES_BASE_URL = 'https://api.gammal.tech/sdk/pay/link-no-fees/';
export const GAMMAL_DEFAULT_VERIFY_URL = 'https://api.gammal.tech/sdk/pay/link/verify.php';
export const GAMMAL_DEFAULT_PUBLIC_KEY_URL = 'https://api.gammal.tech/api/token/public-key.php';

export interface GammalCheckoutUrlParams {
  projectId: string;
  amount: number;
  description: string;
  callbackUrl: string;
  currency?: string;
  noFees?: boolean;
  baseUrl?: string;
}

export interface GammalDashboardSetupValues {
  projectName: string;
  publicProjectName: string;
  primaryDomain: string;
  wwwDomain: string;
  verificationFileName: string;
  verificationFileUrl: string;
  loginCallbackUrl: string;
  paymentCallbackUrl: string;
  webhookUrl: string;
}

export interface GammalCallbackParams {
  paymentToken: string;
  status: string;
  txn: string;
  invoiceId: string;
  error: string;
}

export interface GammalVerifiedTokenPayload {
  txn: string;
  amount: number;
  currency: string;
  desc: string;
  email?: string;
  status?: string;
  exp?: number;
  iat?: number;
  raw: Record<string, unknown>;
}

export interface GammalGatewayConfig {
  configured: boolean;
  projectId: string;
  currency: string;
  noFees: boolean;
  publicKey: string;
  publicKeyUrl: string;
  verifyUrl: string;
}

export interface PublicKeySummary {
  hasPem: boolean;
  mode: 'pem_loaded' | 'remote_url' | 'unavailable';
  hostLabel: string;
  preview: string;
}

/**
 * Normalizes /api/billing/gammal/config or /api/billing-gammal-config.php JSON responses.
 */
export function parseGammalGatewayConfigResponse(raw: unknown): GammalGatewayConfig {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const projectId = normalizeGammalProjectId(String(data.project_id ?? data.projectId ?? ''));
  const rawCurrency = String(data.currency ?? 'USD')
    .trim()
    .toUpperCase();
  const currency = rawCurrency || 'USD';
  const noFees = Boolean(data.no_fees ?? data.noFees);
  const publicKey = String(data.public_key ?? data.publicKey ?? '').trim();
  const publicKeyUrl =
    String(data.public_key_url ?? data.publicKeyUrl ?? '').trim() ||
    GAMMAL_DEFAULT_PUBLIC_KEY_URL;
  const verifyUrl =
    String(data.verify_url ?? data.verifyUrl ?? '').trim() || GAMMAL_DEFAULT_VERIFY_URL;

  const configuredFlag =
    typeof data.configured === 'boolean' ? data.configured : projectId !== '';

  return {
    configured: Boolean(configuredFlag && projectId !== ''),
    projectId,
    currency,
    noFees,
    publicKey,
    publicKeyUrl,
    verifyUrl,
  };
}

/**
 * Summarizes configured RSA public key state for UI display without exposing private data.
 */
export function summarizeGammalPublicKey(
  publicKeyPem: string,
  publicKeyUrl: string
): PublicKeySummary {
  const cleanPem = String(publicKeyPem || '').trim();
  let hostLabel = 'api.gammal.tech';
  try {
    hostLabel = new URL(String(publicKeyUrl || GAMMAL_DEFAULT_PUBLIC_KEY_URL)).host || hostLabel;
  } catch {
    // keep default host label
  }

  if (cleanPem.includes('BEGIN PUBLIC KEY')) {
    const body = cleanPem
      .replace(/-----BEGIN PUBLIC KEY-----/g, '')
      .replace(/-----END PUBLIC KEY-----/g, '')
      .replace(/\s+/g, '');
    const preview =
      body.length > 24 ? `${body.slice(0, 12)}…${body.slice(-12)}` : body || 'RSA-2048';
    return {
      hasPem: true,
      mode: 'pem_loaded',
      hostLabel,
      preview,
    };
  }

  if (publicKeyUrl && /^https?:\/\//i.test(publicKeyUrl)) {
    return {
      hasPem: false,
      mode: 'remote_url',
      hostLabel,
      preview: hostLabel,
    };
  }

  return {
    hasPem: false,
    mode: 'unavailable',
    hostLabel,
    preview: '',
  };
}

/**
 * Generates exact copy-paste values for the Gammal Tech Developer Dashboard Edit Project form.
 */
export function buildGammalDashboardSetupValues(originOrHost: string): GammalDashboardSetupValues {
  const fallback = 'https://fremove.com';
  const raw = String(originOrHost || '').trim() || fallback;
  let parsed: URL;
  try {
    parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
  } catch {
    parsed = new URL(fallback);
  }

  const origin = `${parsed.protocol}//${parsed.host}`;
  const hostname = parsed.hostname.toLowerCase();
  const bareDomain = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  const wwwDomain = bareDomain.includes('.') && !/^\d+\.\d+\.\d+\.\d+$/.test(bareDomain) && bareDomain !== 'localhost'
    ? `www.${bareDomain}`
    : '';

  return {
    projectName: 'Fremove',
    publicProjectName: 'Fremove',
    primaryDomain: bareDomain,
    wwwDomain,
    verificationFileName: 'gammal-tech.html',
    verificationFileUrl: `${origin}/gammal-tech.html`,
    loginCallbackUrl: `${origin}/auth/callback`,
    paymentCallbackUrl: `${origin}/payment-success`,
    webhookUrl: `${origin}/api/gammal-webhook`,
  };
}

/**
 * Normalizes a Gammal Tech Project ID (e.g. "#342" -> "342").
 */
export function normalizeGammalProjectId(projectId: string): string {
  return String(projectId || '')
    .trim()
    .replace(/^#+\s*/, '')
    .trim();
}

/**
 * Builds an official Gammal Tech Hosted Payment Link checkout URL.
 */
export function buildGammalCheckoutUrl(params: GammalCheckoutUrlParams): string {
  const pid = normalizeGammalProjectId(params.projectId);
  if (!pid) {
    throw new Error('GAMMAL_PROJECT_ID is not configured.');
  }

  const amountNum = Number(params.amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const callback = String(params.callbackUrl || '').trim();
  if (!callback || !/^https?:\/\//i.test(callback)) {
    throw new Error('Valid payment callback URL is required.');
  }

  const base =
    (params.baseUrl && params.baseUrl.trim()) ||
    (params.noFees ? GAMMAL_DEFAULT_NO_FEES_BASE_URL : GAMMAL_DEFAULT_PAY_BASE_URL);

  const url = new URL(base);
  url.searchParams.set('pid', pid);
  url.searchParams.set('amount', Number.isInteger(amountNum) ? String(amountNum) : amountNum.toFixed(2));
  url.searchParams.set('desc', String(params.description || 'Full Remove Invoice').trim().slice(0, 140));

  const cleanCurrency = String(params.currency || '').trim().toUpperCase();
  // Gammal Pay treats omitted currency as EGP wallet; specifying USD enables international cards.
  if (cleanCurrency && cleanCurrency !== 'EGP' && cleanCurrency !== 'NONE') {
    url.searchParams.set('currency', cleanCurrency);
  }

  url.searchParams.set('callback', callback);
  return url.toString();
}

/**
 * Extracts callback query parameters when Gammal Tech redirects the customer to /payment-success.
 */
export function parseGammalCallbackParams(search: string): GammalCallbackParams {
  const params = new URLSearchParams(search || '');
  return {
    paymentToken: (params.get('payment_token') || params.get('token') || '').trim(),
    status: (params.get('status') || '').trim().toLowerCase(),
    txn: (params.get('txn') || params.get('transaction_id') || '').trim(),
    invoiceId: (params.get('invoice_id') || params.get('inv') || '').trim(),
    error: (params.get('error') || params.get('message') || '').trim(),
  };
}

/**
 * Extracts invoice number (e.g. INV-2026-1003) from Gammal Tech payment description or metadata.
 */
export function extractInvoiceNumberFromText(text: string): string | null {
  const clean = String(text || '');
  const match = clean.match(/\b(INV-\d{4}-\d{1,10})\b/i);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Normalizes a decoded Gammal Tech token / verify.php response payload into consistent fields.
 */
export function normalizeGammalPayload(payload: Record<string, unknown>): GammalVerifiedTokenPayload {
  const dataLayer =
    payload && typeof payload.data === 'object' && payload.data !== null
      ? (payload.data as Record<string, unknown>)
      : payload;

  const txn = String(
    dataLayer.txn ||
      dataLayer.transaction_id ||
      dataLayer.tx_id ||
      payload.txn ||
      payload.transaction_id ||
      ''
  ).trim();

  const amountRaw = dataLayer.amount ?? dataLayer.paid_amount ?? payload.amount ?? 0;
  const amount = Number(amountRaw);
  const currency = String(
    dataLayer.currency || payload.currency || ''
  )
    .trim()
    .toUpperCase();
  const desc = String(dataLayer.desc || dataLayer.description || payload.desc || '').trim();
  const emailVal = String(dataLayer.email || dataLayer.user_email || payload.email || '')
    .trim()
    .toLowerCase();
  const statusVal = String(dataLayer.status || payload.status || '')
    .trim()
    .toLowerCase();

  return {
    txn,
    amount: Number.isFinite(amount) ? amount : 0,
    currency: currency || 'EGP',
    desc,
    email: emailVal || undefined,
    status: statusVal || undefined,
    exp: typeof payload.exp === 'number' ? payload.exp : undefined,
    iat: typeof payload.iat === 'number' ? payload.iat : undefined,
    raw: payload,
  };
}

export interface SettlementEvaluationInput {
  invoiceAmountUsd: number;
  invoiceStatus: string;
  verifiedTxn: string;
  verifiedAmount: number;
  verifiedCurrency: string;
  existingPaymentReferences: string[];
}

export type SettlementEvaluationResult =
  | { action: 'already_processed'; txn: string }
  | { action: 'reject'; reason: string; code: 'missing_txn' | 'invalid_amount' | 'underpaid_usd' }
  | { action: 'settle'; txn: string };

/**
 * Enforces idempotent duplicate-transaction rejection and USD underpayment checks.
 */
export function evaluateGammalSettlement(
  input: SettlementEvaluationInput
): SettlementEvaluationResult {
  const txn = String(input.verifiedTxn || '').trim();
  if (!txn) {
    return {
      action: 'reject',
      code: 'missing_txn',
      reason: 'Verified payment token is missing a transaction ID.',
    };
  }

  const normalizedRefs = new Set(
    (input.existingPaymentReferences || []).map((r) => String(r || '').trim()).filter(Boolean)
  );
  if (normalizedRefs.has(txn)) {
    return { action: 'already_processed', txn };
  }

  const amt = Number(input.verifiedAmount);
  if (!Number.isFinite(amt) || amt <= 0) {
    return {
      action: 'reject',
      code: 'invalid_amount',
      reason: 'Verified payment amount is not positive.',
    };
  }

  const curr = String(input.verifiedCurrency || '').trim().toUpperCase();
  const expectedUsd = Number(input.invoiceAmountUsd);
  if (curr === 'USD' && Number.isFinite(expectedUsd) && amt + 0.01 < expectedUsd) {
    return {
      action: 'reject',
      code: 'underpaid_usd',
      reason: `Paid USD amount ($${amt.toFixed(2)}) is below invoice amount ($${expectedUsd.toFixed(2)}).`,
    };
  }

  if (input.invoiceStatus === 'paid') {
    return { action: 'already_processed', txn };
  }

  return { action: 'settle', txn };
}
