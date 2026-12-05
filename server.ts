import 'dotenv/config';
import http from 'http';
import express, { type Request, type Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dns from 'dns/promises';
import { fileURLToPath } from 'url';
import multer from 'multer';
import nodemailer from 'nodemailer';
import {
  applyCaseTransition,
  buildAdminNewCaseAlertEmail,
  buildAdminPendingPaymentAlertEmail,
  buildClientCaseResolutionOrCertificateEmail,
  buildClientPaymentDecisionEmail,
  buildClientStaffReplyEmail,
  buildReappearanceAlertEmail,
  buildThirtyDayAuditSeries,
  canCustomerRequestRecheck,
  checkStaffProcessingPaymentGate,
  classifyHttpCheckResult,
  computeCaseSla,
  computeCaseStats,
  computeGuidedPaymentAllocation,
  computeMirrorSummary,
  computePlatformAnalyticsBreakdown,
  computePlatformOverview,
  computeVerificationSealCode,
  CORE_ADMIN_EMAILS,
  evaluateCaseWorkflowPipeline,
  evaluateOtpStartDelivery,
  evaluateOtpVerificationAttempt,
  evaluateSecurityPosture,
  extractLookupHostname,
  filterStaffAuditEntriesByActorOrAction,
  findRdapBaseUrlFromDnsBootstrap,
  findRdapBaseUrlFromIpBootstrap,
  getInquiryTrackingCode,
  getServiceByCode,
  hasPlatformPermission,
  isCoreAdminEmail,
  isPublicHttpUrlSafe,
  isReappearedSweepFinding,
  MAX_EVIDENCE_FILE_BYTES,
  MAX_KYC_FILE_BYTES,
  MAX_OTP_VERIFY_ATTEMPTS,
  MAX_RECEIPT_FILE_BYTES,
  normalizeGuidedPaymentMethod,
  normalizeKycStatus,
  normalizePublicAppBaseUrl,
  normalizeTrackingCode,
  parseRdapDomainResponse,
  parseRdapIpResponse,
  resolveAuditEventCategoryKey,
  resolveCoreAdminAlertRecipients,
  resolveDefaultAccountRoleForEmail,
  resolveServicePackageForCase,
  resolveSmtpPassCandidates,
  resolveSmtpTransportPlan,
  resolveWatchlistAlertRecipients,
  sanitizeAuditEntryForStaff,
  sanitizeConfigValue,
  sanitizeUploadFilename,
  summarizeWatchlistSweep,
  validateCaseAuthorizationInput,
  validateCaseInput,
  validateEmail,
  validateEvidenceUploadFile,
  validateGuidedReceiptFile,
  validateInquiryInput,
  validateKycUploadFile,
  validateRecheckRequestInput,
  type AuditEventRecord,
  type CaseActionType,
  type CaseStatus,
  type ComplaintType,
  type DomainIntelLookupResult,
  type EvidenceCategory,
  type InquiryRecord,
  type InvoiceRecord,
  type KycVerificationStatus,
  type PaymentSubmission,
  type PlatformPermission,
  type PlatformRoleName,
  type PlatformRoleRecord,
  type ProtectionCase,
  type TransactionalEmailPayload,
  type VerificationCheckItem,
  type VisitorSessionRecord,
  type WatchlistSweepItemResult,
} from './src/lib/caseLogic.ts';
import {
  buildGammalCheckoutUrl,
  buildGammalDashboardSetupValues,
  evaluateGammalSettlement,
  extractInvoiceNumberFromText,
  GAMMAL_DEFAULT_PUBLIC_KEY_URL,
  GAMMAL_DEFAULT_VERIFY_URL,
  normalizeGammalPayload,
  normalizeGammalProjectId,
  type GammalVerifiedTokenPayload,
} from './src/lib/gammalPay.ts';
import { verifyGammalRs256Jwt } from './src/lib/gammalJwt.ts';
import {
  buildPayLinkUrl,
  calculatePaymentLinkAmount,
  canCreatePaymentLinks,
  canManageClinicWallets,
  canManageSystemControls,
  computeInvoiceBalanceSummary,
  DEFAULT_CLINIC_WALLETS,
  DEFAULT_SYSTEM_CONTROLS,
  evaluatePayLinkSettlement,
  filterAndSortPaymentHistory,
  getProviderDisplayName,
  isPaymentMethodEnabledForCustomers,
  normalizeSystemControls,
  normalizeWhatsAppPhone,
  sanitizeWalletConfigInput,
  type ClinicWalletConfig,
  type PaymentLinkRecord,
  type PaymentLinkType,
  type SystemControlsConfig,
  type WalletProvider,
} from './src/lib/paymentLinks.ts';

interface UserAccount {
  email: string;
  name: string;
  phone: string;
  workspace_name?: string;
  access_status?: 'active' | 'suspended';
  role: 'customer' | 'owner' | 'admin' | 'analyst' | 'viewer';
  id_document_name?: string;
  id_document_uploaded_at?: string;
  id_document_vault_id?: string;
  id_document_mime?: string;
  id_document_size_bytes?: number;
  face_photo_name?: string;
  face_photo_uploaded_at?: string;
  face_photo_vault_id?: string;
  face_photo_mime?: string;
  face_photo_size_bytes?: number;
  kyc_status?: KycVerificationStatus;
  kyc_note?: string;
  kyc_reviewed_by?: string;
  kyc_reviewed_at?: string;
  created_at: string;
}

interface NotificationRecord {
  id: string;
  user_email: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
}

interface SupportMessage {
  id: string;
  sender_role: 'customer' | 'staff';
  sender_email: string;
  visibility?: 'customer' | 'internal';
  message: string;
  created_at: string;
}

interface SupportTicket {
  id: string;
  ticket_number: string;
  customer_email: string;
  subject: string;
  category: string;
  priority: string;
  status: 'open' | 'in_progress' | 'waiting_customer' | 'awaiting_customer' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  messages: SupportMessage[];
}

interface DataRequestRecord {
  id: string;
  user_email: string;
  type: 'export' | 'deletion';
  notes: string;
  admin_note?: string;
  status: 'received' | 'in_review' | 'completed' | 'rejected';
  created_at: string;
}

interface StaffMember {
  id: string;
  email: string;
  display_name: string;
  role: 'owner' | 'admin' | 'analyst' | 'viewer';
  status: 'active' | 'suspended';
}

interface StaffInvitation {
  id: string;
  invited_email: string;
  role: 'admin' | 'analyst' | 'viewer';
  expires_at: string;
  created_at: string;
}

interface AuthCodeRecord {
  email: string;
  code: string;
  expires_at: number;
  failed_attempts?: number;
}

type StoredPaymentRecord = PaymentSubmission & {
  receipt_vault_id?: string;
};

interface StoreData {
  users: Record<string, UserAccount>;
  sessions: Record<string, string>; // token -> email
  authCodes: Record<string, AuthCodeRecord>;
  inquiries: InquiryRecord[];
  cases: ProtectionCase[];
  notifications: NotificationRecord[];
  invoices: InvoiceRecord[];
  payments: StoredPaymentRecord[];
  supportTickets: SupportTicket[];
  dataRequests: DataRequestRecord[];
  staffMembers: StaffMember[];
  invitations: StaffInvitation[];
  platformRoles: PlatformRoleRecord[];
  auditLog: AuditEventRecord[];
  visitorSessions: VisitorSessionRecord[];
  clinicWallets?: ClinicWalletConfig;
  systemControls?: SystemControlsConfig;
  paymentLinks?: PaymentLinkRecord[];
}

const ENTRY_FILE_PATH = fileURLToPath(import.meta.url);
const APP_ROOT = path.dirname(ENTRY_FILE_PATH);
const ENTRY_FILENAME = path.basename(ENTRY_FILE_PATH);
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' || ENTRY_FILENAME === 'server.js';

function cleanEnv(name: string): string {
  return sanitizeConfigValue(process.env[name]);
}

const configuredDataDir = cleanEnv('DATA_DIR');
const DATA_DIR = configuredDataDir
  ? path.resolve(APP_ROOT, configuredDataDir)
  : path.join(APP_ROOT, '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const VAULT_DIR = path.join(DATA_DIR, 'vault');
const VAULT_KEY_PATH = path.join(VAULT_DIR, '.master.key');

let rejectedSmtpAuthSignature = '';

function getSmtpAuthSignature(host: string, user: string, pass: string): string {
  return crypto
    .createHash('sha256')
    .update(`${host}\0${user}\0${pass}`)
    .digest('hex');
}

function isSmtpConfigured(): boolean {
  return Boolean(cleanEnv('SMTP_HOST') && cleanEnv('SMTP_USER') && cleanEnv('SMTP_PASS'));
}

async function sendEmailIfConfigured(
  recipientEmail: string,
  subject: string,
  html: string,
  text?: string
): Promise<boolean> {
  const host = cleanEnv('SMTP_HOST');
  const user = cleanEnv('SMTP_USER');
  const pass = cleanEnv('SMTP_PASS');
  if (!host || !user || !pass) return false;

  const passCandidates = resolveSmtpPassCandidates(host, pass);
  if (passCandidates.length === 0) return false;

  const authSig = getSmtpAuthSignature(host, user, pass);
  if (rejectedSmtpAuthSignature && rejectedSmtpAuthSignature === authSig) {
    const cachedErr = new Error('Invalid login: 535 5.7.8 Authentication failed.') as Error & {
      code?: string;
      responseCode?: number;
    };
    cachedErr.code = 'EAUTH';
    cachedErr.responseCode = 535;
    throw cachedErr;
  }

  const cleanRecipient = String(recipientEmail || '').replace(/[\r\n\0]+/g, '').trim().toLowerCase();
  if (!validateEmail(cleanRecipient)) return false;

  const cleanSubject = String(subject || '').replace(/[\r\n\0]+/g, ' ').trim();
  const fromAddress = (cleanEnv('FROM_EMAIL') || user).replace(/[\r\n\0]+/g, '').trim();
  const attempts = resolveSmtpTransportPlan({
    port: cleanEnv('SMTP_PORT'),
    secure: cleanEnv('SMTP_SECURE'),
  });

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    let sawAuthFailureOnAttempt = false;
    for (let p = 0; p < passCandidates.length; p++) {
      const candidatePass = passCandidates[p];
      const transporter = nodemailer.createTransport({
        host,
        port: attempt.port,
        secure: attempt.secure,
        auth: { user, pass: candidatePass },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 7000,
      });
      try {
        await transporter.sendMail({
          from: `"Full Remove Portal" <${fromAddress}>`,
          to: cleanRecipient,
          subject: cleanSubject,
          text: text || cleanSubject,
          html,
        });
        rejectedSmtpAuthSignature = '';
        return true;
      } catch (err) {
        lastError = err;
        const errObj = err as { code?: string; responseCode?: number } | undefined;
        const isAuthFailure = errObj?.code === 'EAUTH' || errObj?.responseCode === 535;
        if (isAuthFailure) {
          sawAuthFailureOnAttempt = true;
          continue;
        }
        break;
      }
    }
    if (sawAuthFailureOnAttempt) {
      rejectedSmtpAuthSignature = authSig;
      throw lastError;
    }
    if (i === attempts.length - 1) {
      throw lastError;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('SMTP send failed');
}

async function sendOtpEmailIfConfigured(recipientEmail: string, code: string): Promise<void> {
  const safeCode = String(code || '').replace(/[^0-9A-Za-z-]/g, '');
  await sendEmailIfConfigured(
    recipientEmail,
    `Your Full Remove verification code: ${safeCode}`,
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #DCE7F2;border-radius:12px;color:#041E4A;">
      <p style="font-size:12px;font-weight:700;color:#00758A;margin:0 0 8px;">FULL REMOVE · CLIENT PORTAL</p>
      <h2 style="margin:0 0 12px;font-size:20px;">Your sign-in verification code</h2>
      <p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 18px;">Enter this one-time code to access your private case workspace. It expires in 15 minutes.</p>
      <div style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 18px;background:#EFF5FA;border:1px solid #DCE7F2;border-radius:8px;text-align:center;color:#041E4A;">${safeCode}</div>
      <p style="font-size:12px;color:#64748b;margin:18px 0 0;">If you did not request this login code, no action is needed.</p>
    </div>`,
    `Your one-time Full Remove verification code is: ${safeCode}\n\nThis code expires in 15 minutes. If you did not request this sign-in, please ignore this email.`
  );
}

function detectAppBaseUrl(req?: Request): string {
  const configured = cleanEnv('APP_URL');
  if (configured) {
    return normalizePublicAppBaseUrl(configured);
  }
  if (req) {
    const origin = String(req.headers.origin || '').trim();
    if (origin) {
      return normalizePublicAppBaseUrl(origin);
    }
    const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim();
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    if (hostHeader) {
      const scheme =
        !hostHeader.startsWith('localhost') && !hostHeader.startsWith('127.0.0.1')
          ? 'https'
          : protoHeader || 'http';
      return normalizePublicAppBaseUrl(`${scheme}://${hostHeader}`);
    }
  }
  return 'https://fremove.com';
}

function dispatchTransactionalEmail(
  recipients: string[],
  payload: TransactionalEmailPayload
): void {
  if (!isSmtpConfigured()) return;
  const unique = Array.from(
    new Set(
      recipients
        .map((r) => String(r || '').replace(/[\r\n\0]+/g, '').trim().toLowerCase())
        .filter((r) => validateEmail(r))
    )
  );
  if (unique.length === 0) return;
  void Promise.allSettled(
    unique.map((recipient) =>
      sendEmailIfConfigured(recipient, payload.subject, payload.html, payload.text)
    )
  ).then((results) => {
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === 'rejected') {
        console.error(`[Transactional Mail] Failed sending to ${unique[i]}:`, result.reason);
      }
    }
  });
}

const rateBuckets = new Map<string, number[]>();

function checkRateLimit(ip: string, bucket: string, maxRequests: number, windowMs: number): boolean {
  const key = `${bucket}:${ip || 'unknown'}`;
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1');
  return forwarded.split(',')[0].trim();
}

function getVaultMasterKey(): Buffer {
  if (!fs.existsSync(VAULT_DIR)) {
    fs.mkdirSync(VAULT_DIR, { recursive: true });
  }
  const envSecret = process.env.VAULT_KEY?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (fs.existsSync(VAULT_KEY_PATH)) {
    const hex = fs.readFileSync(VAULT_KEY_PATH, 'utf8').trim();
    if (/^[0-9a-f]{64}$/i.test(hex)) {
      return Buffer.from(hex, 'hex');
    }
  }
  const generated = crypto.randomBytes(32);
  fs.writeFileSync(VAULT_KEY_PATH, generated.toString('hex'), { mode: 0o600 });
  return generated;
}

function encryptAndStoreVaultFile(evidenceId: string, plainBuffer: Buffer): void {
  const key = getVaultMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, authTag, encrypted]);
  const targetPath = path.join(VAULT_DIR, `${evidenceId}.enc`);
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, combined);
  fs.renameSync(tmpPath, targetPath);
}

function readAndDecryptVaultFile(evidenceId: string): Buffer | null {
  const safeId = path.basename(evidenceId).replace(/[^a-zA-Z0-9_-]/g, '');
  const targetPath = path.join(VAULT_DIR, `${safeId}.enc`);
  if (!fs.existsSync(targetPath)) return null;
  const combined = fs.readFileSync(targetPath);
  if (combined.length < 28) return null;
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(12, 28);
  const ciphertext = combined.subarray(28);
  const key = getVaultMasterKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function deleteVaultFile(vaultId?: string | null): boolean {
  if (!vaultId) return false;
  const safeId = path.basename(String(vaultId)).replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return false;
  const targetPath = path.join(VAULT_DIR, `${safeId}.enc`);
  if (!fs.existsSync(targetPath)) return false;
  try {
    fs.unlinkSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function formatKycSummary(u: UserAccount) {
  return {
    email: u.email,
    kyc_status: normalizeKycStatus(u.kyc_status),
    kyc_note: u.kyc_note || '',
    kyc_reviewed_by: u.kyc_reviewed_by || '',
    kyc_reviewed_at: u.kyc_reviewed_at || '',
    id_document_name: u.id_document_name || '',
    id_document_uploaded_at: u.id_document_uploaded_at || '',
    has_id_document_file: Boolean(u.id_document_vault_id),
    id_document_mime: u.id_document_mime || '',
    id_document_size_bytes: typeof u.id_document_size_bytes === 'number' ? u.id_document_size_bytes : null,
    face_photo_name: u.face_photo_name || '',
    face_photo_uploaded_at: u.face_photo_uploaded_at || '',
    has_face_photo_file: Boolean(u.face_photo_vault_id),
    face_photo_mime: u.face_photo_mime || '',
    face_photo_size_bytes: typeof u.face_photo_size_bytes === 'number' ? u.face_photo_size_bytes : null,
  };
}

function formatPaymentForClient(p: StoredPaymentRecord): PaymentSubmission {
  const { receipt_vault_id, ...rest } = p;
  return {
    ...rest,
    has_encrypted_receipt: Boolean(receipt_vault_id || p.has_encrypted_receipt),
  };
}

function formatUserForClient(u: UserAccount) {
  const {
    id_document_vault_id,
    face_photo_vault_id,
    ...rest
  } = u;
  return {
    ...rest,
    kyc_status: normalizeKycStatus(u.kyc_status),
    has_id_document_file: Boolean(id_document_vault_id),
    has_face_photo_file: Boolean(face_photo_vault_id),
  };
}

async function checkUrlAvailabilitySafe(rawUrl: string): Promise<{
  ok: boolean;
  error?: string;
  result: 'confirmed_removed' | 'still_accessible' | 'redirected' | 'login_required' | 'not_found_unclear';
  http_status: number | null;
  diagnostic_note: string;
}> {
  const guard = isPublicHttpUrlSafe(rawUrl);
  if (!guard.ok || !guard.url) {
    return {
      ok: false,
      error: guard.error || 'Unsafe URL blocked.',
      result: 'not_found_unclear',
      http_status: null,
      diagnostic_note: guard.error || 'Blocked URL',
    };
  }
  try {
    const response = await fetch(guard.url.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent': 'FullRemove-VerificationProbe/1.0 (+https://www.fremove.com)',
      },
    });
    const status = response.status;
    const result = classifyHttpCheckResult(status);
    const location = response.headers.get('location');
    const diagnostic_note = `Live HTTP ${status} probe (${guard.url.hostname})${location ? ` -> ${location.slice(0, 80)}` : ''}`;
    return { ok: true, result, http_status: status, diagnostic_note };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network probe timeout or DNS failure';
    return {
      ok: true,
      result: 'not_found_unclear',
      http_status: null,
      diagnostic_note: `Live probe inconclusive (${msg.slice(0, 120)})`,
    };
  }
}

function isIpv6PrivateOrLoopback(ip: string): boolean {
  const norm = ip.trim().toLowerCase();
  return (
    norm === '::1' ||
    norm === '::' ||
    norm.startsWith('fe80:') ||
    norm.startsWith('fc') ||
    norm.startsWith('fd') ||
    norm.startsWith('::ffff:127.') ||
    norm.startsWith('::ffff:10.') ||
    norm.startsWith('::ffff:192.168.') ||
    norm.startsWith('::ffff:169.254.')
  );
}

async function fetchRdapJsonSafe(
  startUrl: string,
  maxRedirects = 3
): Promise<{ data: unknown; finalUrl: string } | null> {
  let currentUrl = startUrl;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const guard = isPublicHttpUrlSafe(currentUrl);
    if (!guard.ok || !guard.url || guard.url.protocol !== 'https:') {
      return null;
    }
    try {
      const response = await fetch(guard.url.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
        headers: {
          Accept: 'application/rdap+json, application/json',
          'User-Agent': 'FullRemove-DomainIntel/1.0 (+https://www.fremove.com)',
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) return null;
        currentUrl = new URL(location, guard.url).toString();
        continue;
      }
      if (!response.ok) {
        return null;
      }
      const text = await response.text();
      if (!text || text.length > 512 * 1024) {
        return null;
      }
      return { data: JSON.parse(text), finalUrl: guard.url.toString() };
    } catch {
      return null;
    }
  }
  return null;
}

const IANA_RDAP_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const ianaBootstrapCache: Record<'dns' | 'ipv4', { data: unknown; fetchedAt: number } | null> = {
  dns: null,
  ipv4: null,
};

const COMMON_TLD_RDAP_FALLBACK: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1/',
  net: 'https://rdap.verisign.com/net/v1/',
  org: 'https://rdap.publicinterestregistry.org/rdap/',
  info: 'https://rdap.identitydigital.services/rdap/',
  biz: 'https://rdap.nic.biz/',
  io: 'https://rdap.nic.io/',
  co: 'https://rdap.nic.co/',
  xyz: 'https://rdap.centralnic.com/xyz/',
};

async function getIanaRdapBootstrap(kind: 'dns' | 'ipv4'): Promise<unknown | null> {
  const existing = ianaBootstrapCache[kind];
  if (existing && Date.now() - existing.fetchedAt < IANA_RDAP_CACHE_TTL_MS) {
    return existing.data;
  }
  const url =
    kind === 'dns'
      ? 'https://data.iana.org/rdap/dns.json'
      : 'https://data.iana.org/rdap/ipv4.json';
  const fetched = await fetchRdapJsonSafe(url, 2);
  if (fetched && fetched.data) {
    ianaBootstrapCache[kind] = { data: fetched.data, fetchedAt: Date.now() };
    return fetched.data;
  }
  return existing ? existing.data : null;
}

async function resolveAuthoritativeDomainRdap(
  registrableDomain: string
): Promise<{ data: unknown; finalUrl: string } | null> {
  const tld = registrableDomain.split('.').pop()?.toLowerCase() || '';
  const dnsBootstrap = await getIanaRdapBootstrap('dns');
  const fromBootstrap = dnsBootstrap ? findRdapBaseUrlFromDnsBootstrap(tld, dnsBootstrap) : null;
  const fallbackBase = COMMON_TLD_RDAP_FALLBACK[tld] || null;
  const candidateBases = Array.from(
    new Set([fromBootstrap, fallbackBase, 'https://rdap.org/'].filter(Boolean) as string[])
  );

  for (const base of candidateBases) {
    const targetUrl = `${base.endsWith('/') ? base : `${base}/`}domain/${encodeURIComponent(registrableDomain)}`;
    const result = await fetchRdapJsonSafe(targetUrl);
    if (result) return result;
  }
  return null;
}

async function resolveAuthoritativeIpRdap(
  ipAddress: string
): Promise<{ data: unknown; finalUrl: string } | null> {
  const isV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(ipAddress.trim());
  let bootstrapBase: string | null = null;
  if (isV4) {
    const ipBootstrap = await getIanaRdapBootstrap('ipv4');
    if (ipBootstrap) {
      bootstrapBase = findRdapBaseUrlFromIpBootstrap(ipAddress, ipBootstrap);
    }
  }
  const candidateBases = Array.from(
    new Set(
      [
        bootstrapBase,
        'https://rdap.arin.net/registry/',
        'https://rdap.db.ripe.net/',
        'https://rdap.apnic.net/',
        'https://rdap.org/',
      ].filter(Boolean) as string[]
    )
  );

  for (const base of candidateBases) {
    const targetUrl = `${base.endsWith('/') ? base : `${base}/`}ip/${encodeURIComponent(ipAddress)}`;
    const result = await fetchRdapJsonSafe(targetUrl);
    if (result) return result;
  }
  return null;
}

async function lookupAsnViaDnsCymru(ipv4: string): Promise<string | null> {
  const parts = ipv4.trim().split('.');
  if (parts.length !== 4) return null;
  const queryName = `${parts[3]}.${parts[2]}.${parts[1]}.${parts[0]}.origin.asn.cymru.com`;
  try {
    const txtRecords = await Promise.race([
      dns.resolveTxt(queryName),
      new Promise<string[][]>((_, reject) =>
        setTimeout(() => reject(new Error('DNS ASN timeout')), 2500)
      ),
    ]);
    for (const entry of txtRecords) {
      const joined = entry.join('').trim();
      const firstPipe = joined.split('|')[0]?.trim() || '';
      const asnDigits = firstPipe.split(/\s+/)[0]?.replace(/[^0-9]/g, '');
      if (asnDigits) {
        return `AS${asnDigits}`;
      }
    }
  } catch {
    // Fallback cleanly to RDAP IP ASN
  }
  return null;
}

async function lookupDomainIntelSafe(rawTarget: string): Promise<DomainIntelLookupResult> {
  const checkedAt = new Date().toISOString();
  const parsed = extractLookupHostname(rawTarget);
  if (!parsed.ok || !parsed.hostname || !parsed.registrableDomain) {
    return {
      ok: false,
      domain: '',
      registrableDomain: '',
      registrarName: null,
      registrarIanaId: null,
      registrarAbuseEmail: null,
      registrarAbusePhone: null,
      nameservers: [],
      resolvedIps: [],
      ipAsn: null,
      ipOrg: null,
      ipCountry: null,
      hostingAbuseEmail: null,
      allAbuseEmails: [],
      rdapSourceUrl: null,
      ipRdapSourceUrl: null,
      statusFlags: [],
      checkedAt,
      error: parsed.error || 'Invalid target domain.',
    };
  }

  const domain = parsed.hostname;
  const registrableDomain = parsed.registrableDomain;

  const [v4Res, v6Res, nsHostRes, nsRegRes, domainRdapFetch] = await Promise.allSettled([
    dns.resolve4(domain),
    dns.resolve6(domain),
    dns.resolveNs(domain),
    domain !== registrableDomain ? dns.resolveNs(registrableDomain) : Promise.resolve([] as string[]),
    resolveAuthoritativeDomainRdap(registrableDomain),
  ]);

  const ipv4List =
    v4Res.status === 'fulfilled'
      ? v4Res.value.filter((ip) => isPublicHttpUrlSafe(`http://${ip}`).ok)
      : [];
  const ipv6List =
    v6Res.status === 'fulfilled'
      ? v6Res.value.filter((ip) => !isIpv6PrivateOrLoopback(ip))
      : [];
  const resolvedIps = Array.from(new Set([...ipv4List, ...ipv6List])).slice(0, 8);

  const dnsNs = new Set<string>();
  for (const resItem of [nsHostRes, nsRegRes]) {
    if (resItem.status === 'fulfilled') {
      for (const ns of resItem.value) {
        const clean = String(ns || '').replace(/\.+$/, '').trim().toLowerCase();
        if (clean) dnsNs.add(clean);
      }
    }
  }

  let rdapSourceUrl: string | null = null;
  let rdapParsed = parseRdapDomainResponse(null);
  if (domainRdapFetch.status === 'fulfilled' && domainRdapFetch.value) {
    rdapSourceUrl = domainRdapFetch.value.finalUrl;
    rdapParsed = parseRdapDomainResponse(domainRdapFetch.value.data);

    // Thin registries (e.g., Verisign .com/.net) link to the authoritative registrar RDAP endpoint
    if ((!rdapParsed.registrarAbuseEmail || !rdapParsed.registrarName) && rdapParsed.relatedRdapUrl) {
      const relatedFetch = await fetchRdapJsonSafe(rdapParsed.relatedRdapUrl);
      if (relatedFetch) {
        const relParsed = parseRdapDomainResponse(relatedFetch.data);
        rdapParsed = {
          registrarName: relParsed.registrarName || rdapParsed.registrarName,
          registrarIanaId: relParsed.registrarIanaId || rdapParsed.registrarIanaId,
          registrarAbuseEmail: relParsed.registrarAbuseEmail || rdapParsed.registrarAbuseEmail,
          registrarAbusePhone: relParsed.registrarAbusePhone || rdapParsed.registrarAbusePhone,
          nameservers:
            relParsed.nameservers.length > 0 ? relParsed.nameservers : rdapParsed.nameservers,
          statusFlags:
            relParsed.statusFlags.length > 0 ? relParsed.statusFlags : rdapParsed.statusFlags,
          relatedRdapUrl: rdapParsed.relatedRdapUrl,
        };
      }
    }
  }

  for (const ns of rdapParsed.nameservers) {
    dnsNs.add(ns);
  }
  const nameservers = Array.from(dnsNs).slice(0, 8);

  let ipAsn: string | null = null;
  let ipOrg: string | null = null;
  let ipCountry: string | null = null;
  let hostingAbuseEmail: string | null = null;
  let ipRdapSourceUrl: string | null = null;
  const ipEmails: string[] = [];

  const primaryIp = resolvedIps[0] || null;
  if (primaryIp) {
    const [ipRdapRes, cymruRes] = await Promise.allSettled([
      resolveAuthoritativeIpRdap(primaryIp),
      ipv4List[0] ? lookupAsnViaDnsCymru(ipv4List[0]) : Promise.resolve(null),
    ]);

    if (ipRdapRes.status === 'fulfilled' && ipRdapRes.value) {
      ipRdapSourceUrl = ipRdapRes.value.finalUrl;
      const parsedIp = parseRdapIpResponse(ipRdapRes.value.data);
      ipAsn = parsedIp.ipAsn;
      ipOrg = parsedIp.ipOrg;
      ipCountry = parsedIp.ipCountry;
      hostingAbuseEmail = parsedIp.hostingAbuseEmail;
      ipEmails.push(...parsedIp.allEmails);
    }
    if (!ipAsn && cymruRes.status === 'fulfilled' && cymruRes.value) {
      ipAsn = cymruRes.value;
    }
  }

  const allAbuseEmails: string[] = [];
  for (const candidate of [
    rdapParsed.registrarAbuseEmail,
    hostingAbuseEmail,
    ...ipEmails.filter((e) => e.includes('abuse')),
  ]) {
    if (candidate && validateEmail(candidate) && !allAbuseEmails.includes(candidate)) {
      allAbuseEmails.push(candidate);
    }
  }

  return {
    ok: true,
    domain,
    registrableDomain,
    registrarName: rdapParsed.registrarName,
    registrarIanaId: rdapParsed.registrarIanaId,
    registrarAbuseEmail: rdapParsed.registrarAbuseEmail,
    registrarAbusePhone: rdapParsed.registrarAbusePhone,
    nameservers,
    resolvedIps,
    ipAsn,
    ipOrg,
    ipCountry,
    hostingAbuseEmail,
    allAbuseEmails,
    rdapSourceUrl,
    ipRdapSourceUrl,
    statusFlags: rdapParsed.statusFlags.slice(0, 6),
    checkedAt,
  };
}

function createSeedStore(): StoreData {
  const nowIso = new Date().toISOString();

  return {
    users: {
      'fullremove2026@gmail.com': {
        email: 'fullremove2026@gmail.com',
        name: 'Full Remove Core Admin',
        phone: '',
        workspace_name: 'Full Remove Operations',
        access_status: 'active',
        role: 'owner',
        created_at: nowIso,
      },
    },
    sessions: {},
    authCodes: {},
    inquiries: [],
    cases: [],
    notifications: [],
    invoices: [],
    payments: [],
    supportTickets: [],
    dataRequests: [],
    staffMembers: [
      {
        id: 'staff-core-admin',
        email: 'fullremove2026@gmail.com',
        display_name: 'Full Remove Core Admin',
        role: 'owner',
        status: 'active',
      },
    ],
    invitations: [],
    platformRoles: [
      {
        id: 'pr-core-admin',
        email: 'fullremove2026@gmail.com',
        role: 'operations_admin',
        status: 'active',
        granted_by: 'system',
        created_at: nowIso,
      },
    ],
    auditLog: [],
    visitorSessions: [],
    clinicWallets: { ...DEFAULT_CLINIC_WALLETS },
    systemControls: {
      ...DEFAULT_SYSTEM_CONTROLS,
      payment_methods: { ...DEFAULT_SYSTEM_CONTROLS.payment_methods },
    },
    paymentLinks: [],
  };
}

function getStoreSystemControls(store: StoreData): SystemControlsConfig {
  return normalizeSystemControls(store.systemControls, DEFAULT_SYSTEM_CONTROLS);
}

function getPublicSystemControlsPayload(store: StoreData) {
  const full = getStoreSystemControls(store);
  return {
    payment_methods: full.payment_methods,
    case_submissions_paused: full.case_submissions_paused,
    case_pause_message: full.case_pause_message,
  };
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2));
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!Array.isArray(parsed.platformRoles)) parsed.platformRoles = [];
    if (!Array.isArray(parsed.auditLog)) parsed.auditLog = [];
    if (!Array.isArray(parsed.visitorSessions)) parsed.visitorSessions = [];
    if (!parsed.clinicWallets) {
      parsed.clinicWallets = { ...DEFAULT_CLINIC_WALLETS };
    } else {
      parsed.clinicWallets = {
        ...DEFAULT_CLINIC_WALLETS,
        ...parsed.clinicWallets,
        fib_wallet: parsed.clinicWallets.fib_wallet ?? DEFAULT_CLINIC_WALLETS.fib_wallet,
        fib_label: parsed.clinicWallets.fib_label ?? DEFAULT_CLINIC_WALLETS.fib_label,
      };
    }
    parsed.systemControls = normalizeSystemControls(parsed.systemControls, DEFAULT_SYSTEM_CONTROLS);
    if (!Array.isArray(parsed.paymentLinks)) parsed.paymentLinks = [];
    for (const c of parsed.cases || []) {
      if (!Array.isArray(c.evidence)) c.evidence = [];
    }
    for (const inq of parsed.inquiries || []) {
      if (!inq.status) inq.status = 'new';
    }
    ensureCoreAdminsInStore(parsed);
    return parsed;
  } catch {
    return createSeedStore();
  }
}

function ensureCoreAdminsInStore(store: StoreData): void {
  if (!store.users) store.users = {};
  if (!Array.isArray(store.staffMembers)) store.staffMembers = [];
  if (!Array.isArray(store.platformRoles)) store.platformRoles = [];

  const nowIso = new Date().toISOString();
  for (const coreEmail of CORE_ADMIN_EMAILS) {
    const existingUser = store.users[coreEmail];
    if (!existingUser) {
      store.users[coreEmail] = {
        email: coreEmail,
        name: 'Full Remove Core Admin',
        phone: '',
        workspace_name: 'Full Remove Operations',
        access_status: 'active',
        role: 'owner',
        created_at: nowIso,
      };
    } else {
      existingUser.role = 'owner';
      existingUser.access_status = 'active';
      if (!existingUser.workspace_name || existingUser.workspace_name.endsWith('Protection')) {
        existingUser.workspace_name = 'Full Remove Operations';
      }
      if (!existingUser.name || existingUser.name === 'fullremove2026') {
        existingUser.name = 'Full Remove Core Admin';
      }
    }

    const staffMember = store.staffMembers.find((m) => m.email.toLowerCase() === coreEmail);
    if (!staffMember) {
      store.staffMembers.push({
        id: 'staff-core-admin',
        email: coreEmail,
        display_name: store.users[coreEmail].name,
        role: 'owner',
        status: 'active',
      });
    } else {
      staffMember.role = 'owner';
      staffMember.status = 'active';
    }

    const platformRole = store.platformRoles.find((r) => r.email.toLowerCase() === coreEmail);
    if (!platformRole) {
      store.platformRoles.push({
        id: 'pr-core-admin',
        email: coreEmail,
        role: 'operations_admin',
        status: 'active',
        granted_by: 'system',
        created_at: nowIso,
      });
    } else {
      platformRole.role = 'operations_admin';
      platformRole.status = 'active';
    }
  }
}

let activityWss: WebSocketServer | null = null;
let customerWss: WebSocketServer | null = null;
const customerSocketEmails = new Map<WebSocket, string>();

function broadcastPlatformActivity(payload: Record<string, unknown>): void {
  if (!activityWss) return;
  const serialized = JSON.stringify(payload);
  for (const client of activityWss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

function sanitizeCaseForCustomer(c: ProtectionCase): ProtectionCase {
  return {
    ...c,
    activity: (c.activity || []).filter((a) => a.visibility === 'customer'),
  };
}

function pushCustomerEvent(targetEmail: string, payload: Record<string, unknown>): void {
  if (!customerWss) return;
  const serialized = JSON.stringify(payload);
  const normalized = targetEmail.trim().toLowerCase();
  for (const client of customerWss.clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    const ownerEmail = (customerSocketEmails.get(client) || '').toLowerCase();
    if (normalized === 'all_customers' || ownerEmail === normalized) {
      client.send(serialized);
    }
  }
}

function recordAudit(
  store: StoreData,
  actor: string,
  action: string,
  entity_type: string,
  entity_id: string,
  organization_name: string,
  details: Record<string, unknown> = {},
  meta?: {
    actorRole?: string;
    category?: string;
    severity?: AuditEventRecord['severity'];
    outcome?: AuditEventRecord['outcome'];
  }
): AuditEventRecord {
  const event: AuditEventRecord = {
    id: 'aud-' + crypto.randomUUID().slice(0, 8),
    actor,
    ...(meta?.actorRole ? { actor_role: meta.actorRole } : {}),
    action,
    ...(meta?.category ? { category: meta.category } : {}),
    ...(meta?.severity ? { severity: meta.severity } : {}),
    ...(meta?.outcome ? { outcome: meta.outcome } : {}),
    entity_type,
    entity_id,
    organization_name,
    details,
    created_at: new Date().toISOString(),
  };
  store.auditLog.unshift(event);
  if (store.auditLog.length > 500) {
    store.auditLog = store.auditLog.slice(0, 500);
  }
  broadcastPlatformActivity({ type: 'activity:created', event });
  return event;
}

function addAndPushNotification(
  store: StoreData,
  notification: NotificationRecord
): void {
  store.notifications.unshift(notification);
  pushCustomerEvent(notification.user_email, {
    type: 'notification:created',
    notification,
  });
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2));
  fs.renameSync(tmpPath, STORE_PATH);
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      out[key] = val;
    }
  }
  return out;
}

function getSessionUser(req: Request, store: StoreData): UserAccount | null {
  const cookies = parseCookies(req);
  const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
  const token = cookies.fr_session || bearer;
  if (!token) return null;
  const email = store.sessions[token];
  if (!email) return null;
  return store.users[email] || null;
}

function createSessionForEmail(store: StoreData, email: string): { token: string; user: UserAccount } {
  const normalized = email.trim().toLowerCase();
  const staffMatch = store.staffMembers.find((m) => m.email.toLowerCase() === normalized);
  const resolvedRole = resolveDefaultAccountRoleForEmail(normalized, staffMatch?.role);
  let user = store.users[normalized];
  if (!user) {
    user = {
      email: normalized,
      name: staffMatch?.display_name || normalized.split('@')[0].replace(/[._-]/g, ' '),
      phone: '',
      role: resolvedRole,
      created_at: new Date().toISOString(),
    };
    store.users[normalized] = user;
  } else if (isCoreAdminEmail(normalized) && user.role !== 'owner') {
    user.role = 'owner';
    user.access_status = 'active';
  }
  const token = crypto.randomBytes(24).toString('hex');
  store.sessions[token] = normalized;
  saveStore(store);
  return { token, user };
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const proto = String(req.headers['x-forwarded-proto'] || '');
  const isHttps = req.secure || proto.includes('https');
  const flags = isHttps
    ? 'Path=/; HttpOnly; SameSite=None; Secure; Partitioned'
    : 'Path=/; HttpOnly; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `fr_session=${encodeURIComponent(token)}; ${flags}; Max-Age=${7 * 86400}`
  );
}

function clearSessionCookie(req: Request, res: Response): void {
  const proto = String(req.headers['x-forwarded-proto'] || '');
  const isHttps = req.secure || proto.includes('https');
  const flags = isHttps
    ? 'Path=/; HttpOnly; SameSite=None; Secure; Partitioned'
    : 'Path=/; HttpOnly; SameSite=Lax';
  res.setHeader('Set-Cookie', `fr_session=; ${flags}; Max-Age=0`);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  // Compatibility bridge for AI Studio Node preview: maps frontend .php API URLs
  // to the corresponding Express routes so the live preview works without PHP installed.
  app.use((req, _res, next) => {
    if (!req.path.startsWith('/api/') || !req.path.endsWith('.php')) {
      next();
      return;
    }

    const q = req.query;
    const id = typeof q.id === 'string' ? encodeURIComponent(q.id) : '';
    const caseId = typeof q.case_id === 'string' ? encodeURIComponent(q.case_id) : id;
    const evidenceId = typeof q.evidence_id === 'string' ? encodeURIComponent(q.evidence_id) : '';

    const staticMap: Record<string, string> = {
      '/api/health.php': '/api/health',
      '/api/system/health.php': '/api/system/health',
      '/api/public-metrics.php': '/api/public-metrics',
      '/api/public-verify.php': '/api/public-verify',
      '/api/public-inquiry.php': '/api/public-inquiry',
      '/api/public-inquiry-track.php': '/api/public-inquiry/track',
      '/api/public-visit.php': '/api/public-visit',
      '/api/auth/config.php': '/api/auth/config',
      '/api/auth/start.php': '/api/auth/start',
      '/api/auth/verify.php': '/api/auth/verify',
      '/api/auth/session.php': '/api/auth/session',
      '/api/auth/signout.php': '/api/auth/signout',
      '/api/workspace.php': '/api/workspace',
      '/api/cases.php': '/api/cases',
      '/api/profile.php': '/api/profile',
      '/api/kyc-file-download.php': '/api/kyc-file',
      '/api/data-requests.php': '/api/data-requests',
      '/api/account-export.php': '/api/account/export',
      '/api/billing-attach-package.php': '/api/billing/attach-package',
      '/api/billing-payments.php': '/api/billing/payments',
      '/api/billing-receipt-download.php': '/api/billing/receipt',
      '/api/billing-instant-checkout.php': '/api/billing/instant-checkout',
      '/api/billing-wallets.php': '/api/billing/wallets',
      '/api/billing-pay-links.php': '/api/billing/pay-links',
      '/api/public-pay-link.php': '/api/public/pay-link',
      '/api/billing-gammal-config.php': '/api/billing/gammal/config',
      '/api/billing-gammal-checkout.php': '/api/billing/gammal/checkout',
      '/api/billing-gammal-verify.php': '/api/billing/gammal/verify',
      '/api/gammal-webhook.php': '/api/gammal-webhook',
      '/api/support.php': '/api/support',
      '/api/staff/workspace.php': '/api/staff/workspace',
      '/api/staff/kyc-review.php': '/api/staff/kyc-review',
      '/api/staff/audit-activity.php': '/api/staff/audit-activity',
      '/api/staff/cases-bulk-action.php': '/api/staff/cases/bulk-action',
      '/api/staff/watchlist-sweep.php': '/api/staff/watchlist/sweep',
      '/api/staff/domain-intel.php': '/api/staff/domain-intel',
      '/api/cron/watchlist-sweep.php': '/api/cron/watchlist-sweep',
      '/api/staff/invitations.php': '/api/staff/invitations',
      '/api/platform/operations.php': '/api/platform/operations',
      '/api/platform/audit-logs.php': '/api/platform/operations?view=audit',
    };

    let rewritten: string | null = staticMap[req.path] || null;
    if (!rewritten) {
      if (req.path === '/api/case-evidence.php' && id) {
        rewritten = `/api/cases/${id}/evidence`;
      } else if (req.path === '/api/case-evidence-download.php' && caseId && evidenceId) {
        rewritten = `/api/cases/${caseId}/evidence/${evidenceId}/download`;
      } else if (req.path === '/api/case-messages.php' && id) {
        rewritten = `/api/cases/${id}/messages`;
      } else if (req.path === '/api/case-reopen-check.php' && id) {
        rewritten = `/api/cases/${id}/reopen-check`;
      } else if (req.path === '/api/notifications-mark-read.php') {
        rewritten = id ? `/api/notifications/${id}/read` : '/api/notifications/mark-read';
      } else if (req.path === '/api/support-reply.php' && id) {
        rewritten = `/api/support/${id}/reply`;
      } else if (req.path === '/api/staff/case-action.php' && id) {
        rewritten = `/api/staff/cases/${id}/action`;
      } else if (req.path === '/api/staff/case-submissions.php' && id) {
        rewritten = `/api/staff/cases/${id}/submissions`;
      } else if (req.path === '/api/staff/case-verifications.php' && id) {
        rewritten = `/api/staff/cases/${id}/verifications`;
      } else if (req.path === '/api/staff/case-check-url.php' && id) {
        rewritten = `/api/staff/cases/${id}/check-url`;
      } else if (req.path === '/api/staff/inquiry-action.php' && id) {
        rewritten = `/api/staff/inquiries/${id}/action`;
      } else if (req.path === '/api/staff/team-role.php' && id) {
        rewritten = `/api/staff/team/${id}/role`;
      }
    }

    if (rewritten) {
      const qIndex = req.url.indexOf('?');
      const querySuffix = qIndex >= 0 ? req.url.slice(qIndex) : '';
      req.url = `${rewritten}${querySuffix}`;
    }

    next();
  });

  // Production readiness & liveness health endpoint
  app.get('/api/health', (_req, res) => {
    const store = loadStore();
    const distReady = fs.existsSync(path.join(APP_ROOT, 'dist', 'index.html'));
    let storageWritable = false;
    try {
      fs.accessSync(DATA_DIR, fs.constants.W_OK);
      storageWritable = true;
    } catch {
      storageWritable = false;
    }
    const securityPosture = evaluateSecurityPosture({
      runtime: 'node',
      isProductionEnv: IS_PRODUCTION,
      devLoginCodeEnabled: process.env.ALLOW_DEV_LOGIN_CODE !== 'false',
      smtpConfigured: isSmtpConfigured(),
      cronSecretConfigured: Boolean(cleanEnv('CRON_SECRET')),
      configLocalPresent: fs.existsSync(path.join(APP_ROOT, 'php-backend', 'config.local.php')),
    });
    res.json({
      ok: true,
      status: 'healthy',
      mode: IS_PRODUCTION ? 'production' : 'development',
      dist_ready: distReady,
      storage_writable: storageWritable,
      smtp_configured: securityPosture.smtp_configured,
      dev_login_code_enabled: securityPosture.dev_login_code_enabled,
      cron_secret_configured: securityPosture.cron_secret_configured,
      config_local_present: securityPosture.config_local_present,
      security_posture: securityPosture,
      uptime_seconds: Math.round(process.uptime()),
      ws_operators: activityWss ? activityWss.clients.size : 0,
      ws_customers: customerWss ? customerWss.clients.size : 0,
      total_cases: store.cases.length,
      timestamp: new Date().toISOString(),
    });
  });

  // Lightweight heartbeat & session-status polling endpoint (mirrors php-backend/api/system/health.php)
  app.get('/api/system/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');

    const cookies = parseCookies(req);
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
    const token = cookies.fr_session || bearer || '';

    let sessionValid = false;
    let sessionStatus: 'none' | 'active' | 'expired' | 'suspended' = 'none';

    if (token) {
      const store = loadStore();
      const email = store.sessions[token];
      const user = email ? store.users[email] : undefined;
      if (!user) {
        sessionStatus = 'expired';
      } else if (user.access_status === 'suspended') {
        sessionStatus = 'suspended';
      } else {
        sessionValid = true;
        sessionStatus = 'active';
      }
    }

    res.json({
      ok: true,
      status: 'healthy',
      runtime: 'node',
      server_time: new Date().toISOString(),
      unix_ms: Date.now(),
      session_valid: sessionValid,
      session_status: sessionStatus,
    });
  });

  // Live anonymized operational stats for Landing Page
  app.get('/api/public-metrics', (_req, res) => {
    const store = loadStore();
    const totalCases = store.cases.length;
    const resolvedCases = store.cases.filter((c) => c.status === 'resolved' || c.status === 'closed').length;
    const activeCases = store.cases.filter(
      (c) => c.status !== 'resolved' && c.status !== 'closed' && c.status !== 'rejected'
    ).length;
    const verifiedChecks = store.cases.reduce((acc, c) => acc + (c.verifications?.length || 0), 0);
    const verifiedRemovals = store.cases.reduce(
      (acc, c) =>
        acc + (c.verifications?.filter((v) => v.result === 'confirmed_removed').length || 0),
      0
    );
    const archivedEvidence = store.cases.reduce((acc, c) => acc + (c.evidence?.length || 0), 0);
    res.json({
      totalCases,
      resolvedCases,
      verifiedRemovals,
      resolved_cases: resolvedCases,
      active_cases: activeCases,
      verified_checks: verifiedChecks,
      archived_evidence: archivedEvidence,
      supported_platforms: 6,
      system_controls: getPublicSystemControlsPayload(store),
    });
  });

  // Public Seal / Certificate Verification Endpoint (anonymized)
  app.get('/api/public-verify', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'public_verify', 40, 60000)) {
      res.status(429).json({ verified: false, error: 'Too many verification requests. Please wait a minute.' });
      return;
    }
    const rawCode = String(req.query.code || '').trim().toUpperCase();
    if (!rawCode) {
      res.status(400).json({ verified: false, error: 'Verification seal code is required.' });
      return;
    }
    const store = loadStore();
    const match = store.cases.find(
      (c) =>
        computeVerificationSealCode(c.case_number) === rawCode ||
        c.case_number.toUpperCase() === rawCode
    );
    if (!match) {
      res.status(404).json({ verified: false, error: 'No matching record found.' });
      return;
    }
    const latestVerification =
      match.verifications && match.verifications.length > 0
        ? {
            result: match.verifications[0].result,
            checked_at: match.verifications[0].checked_at,
          }
        : null;
    res.json({
      verified: true,
      case_number: match.case_number,
      verification_seal_code: computeVerificationSealCode(match.case_number),
      platform: match.platform,
      complaint_type: match.complaint_type,
      status: match.status,
      submitted_at: match.submitted_at,
      updated_at: match.updated_at,
      monitoring_enabled: Boolean(match.monitoring_enabled),
      latest_verification: latestVerification,
      mirror_summary: computeMirrorSummary(match),
    });
  });

  // Public Confidential Inquiry Status Tracker
  app.get('/api/public-inquiry/track', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'inquiry_track', 30, 60000)) {
      res.status(429).json({ ok: false, error: 'Too many tracking requests. Please wait a minute.' });
      return;
    }
    const rawCode = normalizeTrackingCode(String(req.query.code || ''));
    if (!rawCode) {
      res.status(400).json({ ok: false, error: 'Reference code is required.' });
      return;
    }
    const store = loadStore();
    const match = store.inquiries.find((i) => getInquiryTrackingCode(i.id) === rawCode);
    if (!match) {
      res.status(404).json({ ok: false, error: 'No matching inquiry reference found.' });
      return;
    }
    const linkedCase = match.converted_case_id
      ? store.cases.find((c) => c.id === match.converted_case_id)
      : undefined;
    res.json({
      ok: true,
      tracking_code: getInquiryTrackingCode(match.id),
      status: match.status || 'new',
      interest: match.interest,
      created_at: match.created_at,
      linked_case_number: linkedCase?.case_number || null,
      linked_case_status: linkedCase?.status || null,
    });
  });

  // Public inquiry endpoint
  app.post('/api/public-inquiry', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'public_inquiry', 12, 60000)) {
      res.status(429).json({ ok: false, error: 'Rate limit exceeded. Please try again shortly.' });
      return;
    }
    const {
      name = '',
      email = '',
      interest = '',
      message = '',
      website = '',
      language = 'en',
      session_key = '',
    } = req.body || {};
    const check = validateInquiryInput({ name, email, interest, message, website });
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    const store = loadStore();
    const id = 'inq-' + crypto.randomUUID().slice(0, 8);
    const record: InquiryRecord = {
      id,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      interest: String(interest || 'Other privacy or content issue').trim(),
      message: String(message).trim(),
      language: String(language || 'en'),
      status: 'new',
      created_at: new Date().toISOString(),
    };
    store.inquiries.unshift(record);
    if (session_key) {
      const matched = store.visitorSessions.find((v) => v.session_key === String(session_key));
      if (matched) {
        matched.inquiry_submitted = true;
        matched.last_seen_at = record.created_at;
      }
    }
    recordAudit(store, record.email, 'public_inquiry_submitted', 'inquiry', record.id, record.name, {
      interest: record.interest,
      language: record.language,
    });
    saveStore(store);
    res.json({
      ok: true,
      id: record.id,
      tracking_code: getInquiryTrackingCode(record.id),
      message: 'Inquiry sent successfully.',
    });
  });

  // Public visitor analytics recording
  app.post('/api/public-visit', (req, res) => {
    const store = loadStore();
    const {
      visitor_key = '',
      session_key = '',
      page = '/',
      referrer = 'Direct',
      device_type = 'desktop',
      browser = 'Web browser',
      operating_system = 'Unknown',
    } = req.body || {};
    const now = new Date().toISOString();
    const sKey = String(session_key || crypto.randomUUID().slice(0, 8)).slice(0, 16);
    const vKey = String(visitor_key || crypto.randomUUID().slice(0, 8)).slice(0, 16);
    const existing = store.visitorSessions.find((v) => v.session_key === sKey);
    if (existing) {
      existing.last_page = String(page || '/');
      existing.page_views += 1;
      existing.last_seen_at = now;
    } else {
      const forwarded = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1');
      const ip = forwarded.split(',')[0].trim();
      store.visitorSessions.unshift({
        id: 'vis-' + crypto.randomUUID().slice(0, 8),
        visitor_key: vKey,
        session_key: sKey,
        ip_address: ip,
        country_code: String(req.headers['cf-ipcountry'] || 'IQ').toUpperCase().slice(0, 2),
        region: '',
        city: '',
        device_type: device_type === 'mobile' || device_type === 'tablet' ? device_type : 'desktop',
        browser: String(browser).slice(0, 40),
        operating_system: String(operating_system).slice(0, 40),
        referrer_domain: String(referrer || 'Direct').slice(0, 80),
        landing_page: String(page || '/').slice(0, 80),
        last_page: String(page || '/').slice(0, 80),
        page_views: 1,
        inquiry_submitted: false,
        started_at: now,
        last_seen_at: now,
      });
      if (store.visitorSessions.length > 300) {
        store.visitorSessions = store.visitorSessions.slice(0, 300);
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // Auth capabilities endpoint for Login UI
  app.get('/api/auth/config', (_req, res) => {
    res.json({
      ok: true,
      smtp_configured: isSmtpConfigured(),
    });
  });

  // Auth endpoints
  app.post('/api/auth/start', async (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'auth_start', 10, 60000)) {
      res.status(429).json({ ok: false, error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }
    const email = String(req.body?.email || '')
      .trim()
      .toLowerCase();
    if (!validateEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    const store = loadStore();
    const existing = store.users[email];
    if (existing?.access_status === 'suspended') {
      res.status(403).json({ ok: false, error: 'This workspace account is currently suspended.' });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    store.authCodes[email] = {
      email,
      code,
      expires_at: Date.now() + 15 * 60 * 1000,
      failed_attempts: 0,
    };
    saveStore(store);

    const smtpActive = isSmtpConfigured();
    let smtpSent = false;
    let smtpErrorCode = '';
    if (smtpActive) {
      try {
        await sendOtpEmailIfConfigured(email, code);
        smtpSent = true;
      } catch (err) {
        const errInfo = err as { code?: string; responseCode?: number } | undefined;
        smtpErrorCode = String(errInfo?.code || (errInfo?.responseCode === 535 ? 'EAUTH' : 'SMTP_ERROR'));
      }
    }

    const deliveryEval = evaluateOtpStartDelivery({
      smtpConfigured: smtpActive,
      smtpSent,
      allowDevLoginCode: process.env.ALLOW_DEV_LOGIN_CODE !== 'false',
      isProductionEnv: IS_PRODUCTION,
    });

    recordAudit(
      store,
      email,
      deliveryEval.auditAction,
      'auth',
      email,
      getCustomerWorkspaceName(store, email),
      {
        delivery: deliveryEval.delivery,
        fallback_used: deliveryEval.fallbackUsed,
        ...(smtpErrorCode ? { smtp_error_code: smtpErrorCode } : {}),
      },
      {
        outcome: deliveryEval.ok ? 'success' : 'failure',
        severity: deliveryEval.ok ? (deliveryEval.fallbackUsed ? 'warning' : 'info') : 'warning',
      }
    );
    saveStore(store);

    if (!deliveryEval.ok) {
      res.status(deliveryEval.httpStatus).json({
        ok: false,
        error:
          deliveryEval.error ||
          'Unable to send verification email. Please verify your SMTP configuration.',
      });
      return;
    }

    res.json({
      ok: true,
      email,
      delivery: deliveryEval.delivery,
      ...(deliveryEval.fallbackUsed ? { email_fallback: true } : {}),
      ...(deliveryEval.exposeDevCode ? { dev_code: code } : {}),
    });
  });

  app.post('/api/auth/verify', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'auth_verify', 15, 60000)) {
      res.status(429).json({ ok: false, error: 'Too many verification attempts. Wait a minute.' });
      return;
    }
    const email = String(req.body?.email || '')
      .trim()
      .toLowerCase();
    const code = String(req.body?.code || '').trim();
    const store = loadStore();
    const pending = store.authCodes[email];
    const evaluation = evaluateOtpVerificationAttempt({
      record: pending,
      submittedCode: code,
      maxAttempts: MAX_OTP_VERIFY_ATTEMPTS,
    });

    if (evaluation.outcome === 'missing_or_expired') {
      if (evaluation.shouldDeleteRecord && email) {
        delete store.authCodes[email];
      }
      recordAudit(
        store,
        email || getClientIp(req),
        'user_login_failed',
        'auth',
        email || 'unknown',
        email ? getCustomerWorkspaceName(store, email) : 'Authentication Gateway',
        { method: 'otp', reason: pending ? 'expired_code' : 'no_pending_code' }
      );
      saveStore(store);
      res.status(400).json({ ok: false, error: 'That verification code is invalid or expired.' });
      return;
    }

    if (evaluation.outcome === 'locked_invalidated') {
      delete store.authCodes[email];
      recordAudit(
        store,
        email || getClientIp(req),
        'otp_invalidated_max_attempts',
        'auth',
        email || 'unknown',
        email ? getCustomerWorkspaceName(store, email) : 'Authentication Gateway',
        {
          method: 'otp',
          failed_attempts: evaluation.failedAttempts,
          max_attempts: MAX_OTP_VERIFY_ATTEMPTS,
        }
      );
      saveStore(store);
      res.status(429).json({
        ok: false,
        error:
          'Too many incorrect verification attempts. This code has been invalidated; please request a new one.',
      });
      return;
    }

    if (evaluation.outcome === 'invalid_incremented') {
      if (pending) {
        pending.failed_attempts = evaluation.failedAttempts;
      }
      recordAudit(
        store,
        email || getClientIp(req),
        'user_login_failed',
        'auth',
        email || 'unknown',
        email ? getCustomerWorkspaceName(store, email) : 'Authentication Gateway',
        {
          method: 'otp',
          reason: 'invalid_code',
          failed_attempts: evaluation.failedAttempts,
        }
      );
      saveStore(store);
      res.status(400).json({
        ok: false,
        error: `That verification code is invalid. ${evaluation.remainingAttempts} attempt(s) remaining.`,
      });
      return;
    }

    if (store.users[email]?.access_status === 'suspended') {
      res.status(403).json({ ok: false, error: 'This workspace account is suspended.' });
      return;
    }
    delete store.authCodes[email];
    const { token, user } = createSessionForEmail(store, email);
    const reqName = String(req.body?.name || '').trim().slice(0, 80);
    const reqPhone = String(req.body?.phone || '').trim().slice(0, 40);
    if (user.role === 'customer') {
      if (reqName.length >= 2) user.name = reqName;
      if (reqPhone.length >= 4) user.phone = reqPhone;
    }
    recordAudit(
      store,
      user.email,
      'user_authenticated',
      'auth',
      user.role,
      getCustomerWorkspaceName(store, user.email),
      { method: 'otp' }
    );
    saveStore(store);
    setSessionCookie(req, res, token);
    res.json({ ok: true, user: formatUserForClient(user), token });
  });

  app.get('/api/auth/session', (req, res) => {
    const store = loadStore();
    const user = getSessionUser(req, store);
    res.json({ user: user ? formatUserForClient(user) : null });
  });

  app.post('/api/auth/signout', (req, res) => {
    const store = loadStore();
    const cookies = parseCookies(req);
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
    const token = cookies.fr_session || bearer;
    if (token) {
      delete store.sessions[token];
      saveStore(store);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  function requireActiveUser(req: Request, res: Response, store: StoreData): UserAccount | null {
    const user = getSessionUser(req, store);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    if (user.access_status === 'suspended') {
      res.status(403).json({ error: 'Workspace access is currently suspended by Central Operations.' });
      return null;
    }
    return user;
  }

  // Customer workspace endpoint
  app.get('/api/workspace', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const userCases = store.cases
      .filter((c) => c.customer_email === user.email)
      .map(sanitizeCaseForCustomer);

    const notices = store.notifications.filter((n) => n.user_email === user.email);
    const invoices = store.invoices.filter((i) => i.customer_email === user.email);
    const payments = store.payments
      .filter((p) => p.customer_email === user.email)
      .map(formatPaymentForClient);
    const supportTickets = store.supportTickets.filter((t) => t.customer_email === user.email);
    const dataRequests = store.dataRequests.filter((r) => r.user_email === user.email);

    const recentActivity = userCases
      .flatMap((c) =>
        c.activity.map((a) => ({
          ...a,
          case_number: c.case_number,
          case_title: c.title,
        }))
      )
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8);

    res.json({
      user: formatUserForClient(user),
      stats: computeCaseStats(userCases),
      cases: userCases,
      recentActivity,
      notifications: notices,
      invoices,
      payments,
      supportTickets,
      dataRequests,
      system_controls: getStoreSystemControls(store),
    });
  });

  app.post('/api/cases', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const controls = getStoreSystemControls(store);
    if (controls.case_submissions_paused) {
      const pauseErr =
        controls.case_pause_message ||
        'New case submissions are temporarily paused by administration. Existing active cases and billing continue normally.';
      recordAudit(
        store,
        user.email,
        'case_submission_paused_blocked',
        'case',
        'new_case',
        getCustomerWorkspaceName(store, user.email),
        { paused_by_admin: true },
        { actorRole: user.role, category: 'system_modification', severity: 'info', outcome: 'denied' }
      );
      saveStore(store);
      res.status(403).json({ error: pauseErr, code: 'CASE_SUBMISSIONS_PAUSED' });
      return;
    }

    const {
      title = '',
      platform = '',
      source_url = '',
      complaint_type = 'privacy',
      description = '',
      service_code = '',
      require_authorization = false,
      authorization_accepted = false,
      authorization_signer_name = '',
      initial_proof_base64 = '',
      initial_proof_file_name = '',
      initial_proof_mime_type = '',
      initial_proof_title = '',
      initial_proof_notes = '',
      initial_proof_category = 'screenshot',
    } = req.body || {};
    const valid = validateCaseInput({ title, platform, source_url });
    if (!valid.ok) {
      res.status(400).json({ error: valid.error });
      return;
    }

    const authAccepted = Boolean(authorization_accepted);
    let authSignerName = String(authorization_signer_name || user.name || '').trim();
    if (require_authorization) {
      const authCheck = validateCaseAuthorizationInput({
        accepted: authAccepted,
        signerName: authSignerName,
      });
      if (!authCheck.ok) {
        res.status(400).json({ error: authCheck.error });
        return;
      }
      authSignerName = authCheck.signerName || user.name || user.email;
    }

    let proofBuffer: Buffer | null = null;
    let proofFileName = '';
    let proofMime = '';
    if (String(initial_proof_base64 || '').trim().length > 0) {
      const cleaned = String(initial_proof_base64)
        .replace(/^data:[^;]+;base64,/, '')
        .trim();
      const decoded = Buffer.from(cleaned, 'base64');
      proofFileName = sanitizeUploadFilename(
        String(initial_proof_file_name || 'initial-proof.bin'),
        'initial-proof.bin'
      );
      const check = validateEvidenceUploadFile({
        name: proofFileName,
        type: String(initial_proof_mime_type || ''),
        size: decoded.length,
      });
      if (!check.ok) {
        res.status(400).json({
          error:
            check.reason === 'file_too_large'
              ? 'Uploaded evidence file exceeds 25 MB maximum limit.'
              : 'Unsupported evidence file type. Upload PDF, JPEG, PNG, MP4, WebM, or MOV.',
        });
        return;
      }
      proofBuffer = decoded;
      proofMime = check.normalizedMime;
    }

    const now = new Date().toISOString();
    const pkg = resolveServicePackageForCase(String(service_code || ''), String(complaint_type || ''));
    const nextNum = 1042 + store.cases.length;
    const caseId = 'case-' + crypto.randomUUID().slice(0, 8);
    const caseNumber = `FR-2026-${nextNum}`;
    const nextInvNum = 1003 + store.invoices.length;
    const invoice: InvoiceRecord = {
      id: 'inv-' + crypto.randomUUID().slice(0, 8),
      invoice_number: `INV-2026-${nextInvNum}`,
      case_id: caseId,
      case_number: caseNumber,
      customer_email: user.email,
      service_code: pkg.code,
      service_name: pkg.name,
      amount_usd: pkg.priceUsd,
      status: 'unpaid',
      created_at: now,
    };

    const initialActivity: ProtectionCase['activity'] = [
      {
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'submitted',
        message: `Case submitted (${pkg.name}). Invoice ${invoice.invoice_number} ($${pkg.priceUsd}) issued — pay invoice to unlock staff processing.`,
        visibility: 'customer',
        created_at: now,
      },
    ];

    if (authAccepted) {
      const signerLabel = authSignerName || user.name || user.email;
      initialActivity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'submitted',
        message: `Authority to Act & Takedown Authorization signed by ${signerLabel}.`,
        visibility: 'customer',
        created_at: now,
      });
    }

    const initialEvidence: ProtectionCase['evidence'] = [];
    if (proofBuffer) {
      const evId = 'ev-' + crypto.randomUUID().slice(0, 8);
      encryptAndStoreVaultFile(evId, proofBuffer);
      const digest = crypto.createHash('sha256').update(proofBuffer).digest('hex').slice(0, 16);
      const cleanProofTitle =
        String(initial_proof_title || '')
          .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
          .trim()
          .slice(0, 160) || `Initial Case Proof — ${proofFileName}`;
      const allowedCats = ['screenshot', 'ownership_proof', 'identity', 'correspondence', 'threat_log'];
      const cleanCat = (
        allowedCats.includes(String(initial_proof_category)) ? initial_proof_category : 'screenshot'
      ) as EvidenceCategory;
      initialEvidence.push({
        id: evId,
        title: cleanProofTitle,
        category: cleanCat,
        reference_url: String(source_url).trim(),
        file_name: proofFileName,
        sha256_preview: digest,
        has_encrypted_file: true,
        mime_type: proofMime,
        file_size_bytes: proofBuffer.length,
        notes:
          String(initial_proof_notes || '')
            .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
            .trim()
            .slice(0, 400) || 'Uploaded during Stage 2 guided intake.',
        uploaded_by_role: 'customer',
        uploaded_by_email: user.email,
        created_at: now,
      });
      initialActivity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'evidence_added',
        message: `Initial proof archived (AES-256-GCM encrypted): "${cleanProofTitle}" (${digest}).`,
        visibility: 'customer',
        created_at: now,
      });
    }

    const newCase: ProtectionCase = {
      id: caseId,
      case_number: caseNumber,
      customer_email: user.email,
      customer_name: user.name || user.email,
      title: String(title).trim(),
      platform: String(platform).trim(),
      source_url: String(source_url).trim(),
      complaint_type: (complaint_type as ComplaintType) || 'privacy',
      description: String(description).trim(),
      status: 'submitted',
      service_code: pkg.code,
      authorization_accepted: authAccepted,
      ...(authAccepted
        ? {
            authorization_accepted_at: now,
            authorization_signer_name: authSignerName || user.name || user.email,
          }
        : {}),
      submitted_at: now,
      updated_at: now,
      activity: initialActivity,
      evidence: initialEvidence,
      messages: [],
      submissions: [],
      verifications: [],
    };

    store.cases.unshift(newCase);
    store.invoices.unshift(invoice);
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: user.email,
      title: `Case ${newCase.case_number} & Invoice ${invoice.invoice_number} ready`,
      body: `Please pay invoice ${invoice.invoice_number} ($${pkg.priceUsd}) so staff can begin processing "${newCase.title}".`,
      read: false,
      created_at: now,
    });
    recordAudit(
      store,
      user.email,
      'case_submitted',
      'case',
      newCase.case_number,
      getCustomerWorkspaceName(store, user.email),
      {
        platform: newCase.platform,
        complaint_type: newCase.complaint_type,
        service_code: pkg.code,
        invoice_number: invoice.invoice_number,
        amount_usd: pkg.priceUsd,
        authorization_accepted: authAccepted,
        has_initial_proof: Boolean(proofBuffer),
      }
    );
    recordAudit(
      store,
      user.email,
      'invoice_generated',
      'invoice',
      invoice.invoice_number,
      getCustomerWorkspaceName(store, user.email),
      { case_number: newCase.case_number, service_code: pkg.code, amount_usd: pkg.priceUsd }
    );
    saveStore(store);
    dispatchTransactionalEmail(
      resolveCoreAdminAlertRecipients(cleanEnv('ALERT_STAFF_EMAILS')),
      buildAdminNewCaseAlertEmail({
        caseNumber: newCase.case_number,
        title: newCase.title,
        customerName: newCase.customer_name,
        customerEmail: newCase.customer_email,
        platform: newCase.platform,
        complaintType: newCase.complaint_type,
        sourceUrl: newCase.source_url,
        serviceName: pkg.name,
        invoiceNumber: invoice.invoice_number,
        amountUsd: pkg.priceUsd,
        signerName: newCase.authorization_signer_name,
        hasInitialProof: Boolean(proofBuffer),
        submittedAt: newCase.submitted_at,
        appBaseUrl: detectAppBaseUrl(req),
      })
    );
    const safeNewCase = sanitizeCaseForCustomer(newCase);
    pushCustomerEvent(user.email, { type: 'case:updated', case: safeNewCase });
    res.json({ ok: true, case: safeNewCase, invoice });
  });

  const evidenceMultipartUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_EVIDENCE_FILE_BYTES },
  }).single('file');

  app.post('/api/cases/:id/evidence', (req, res) => {
    const processEvidence = () => {
      const store = loadStore();
      const user = requireActiveUser(req, res, store);
      if (!user) return;
      const target = store.cases.find((c) => c.id === req.params.id);
      if (!target || (target.customer_email !== user.email && user.role === 'customer')) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }

      const body = req.body || {};
      const title = String(body.title || '').trim();
      const category = String(body.category || 'screenshot');
      const reference_url = String(body.reference_url || '');
      const notes = String(body.notes || '');
      let file_name = String(body.file_name || '');
      let mime_type = String(body.mime_type || '');
      const file_content_base64 = String(body.file_content_base64 || '');

      if (!title) {
        res.status(400).json({ error: 'Evidence title is required.' });
        return;
      }

      const evId = 'ev-' + crypto.randomUUID().slice(0, 8);
      const now = new Date().toISOString();
      let fileBuffer: Buffer | null = null;
      const uploaded = (req as Request & { file?: Express.Multer.File }).file;

      if (uploaded) {
        const cleanName = sanitizeUploadFilename(uploaded.originalname || file_name || 'evidence.bin', 'evidence.bin');
        const check = validateEvidenceUploadFile({
          name: cleanName,
          type: uploaded.mimetype || mime_type,
          size: uploaded.size,
        });
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'Uploaded evidence file exceeds 25 MB maximum limit.'
                : 'Unsupported evidence file type. Upload PDF, JPEG, PNG, MP4, WebM, or MOV.',
          });
          return;
        }
        fileBuffer = uploaded.buffer;
        file_name = cleanName;
        mime_type = check.normalizedMime;
      } else if (file_content_base64.trim().length > 0) {
        const cleaned = file_content_base64.replace(/^data:[^;]+;base64,/, '').trim();
        const decoded = Buffer.from(cleaned, 'base64');
        const cleanName = sanitizeUploadFilename(file_name || 'evidence.bin', 'evidence.bin');
        const check = validateEvidenceUploadFile({
          name: cleanName,
          type: mime_type,
          size: decoded.length,
        });
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'Uploaded evidence file exceeds 25 MB maximum limit.'
                : 'Unsupported evidence file type. Upload PDF, JPEG, PNG, MP4, WebM, or MOV.',
          });
          return;
        }
        fileBuffer = decoded;
        file_name = cleanName;
        mime_type = check.normalizedMime;
      }

      const digest = fileBuffer
        ? crypto.createHash('sha256').update(fileBuffer).digest('hex').slice(0, 16)
        : crypto
            .createHash('sha256')
            .update(`${target.id}|${title}|${file_name}|${reference_url}|${now}`)
            .digest('hex')
            .slice(0, 16);

      if (fileBuffer) {
        encryptAndStoreVaultFile(evId, fileBuffer);
      }

      if (!Array.isArray(target.evidence)) target.evidence = [];
      const item = {
        id: evId,
        title: title.slice(0, 160),
        category: (
          ['screenshot', 'ownership_proof', 'identity', 'correspondence', 'threat_log'].includes(
            category
          )
            ? category
            : 'screenshot'
        ) as EvidenceCategory,
        reference_url: reference_url.trim() || undefined,
        file_name: file_name.trim() || undefined,
        sha256_preview: digest,
        has_encrypted_file: Boolean(fileBuffer),
        mime_type: fileBuffer ? String(mime_type || 'application/octet-stream').slice(0, 100) : undefined,
        file_size_bytes: fileBuffer ? fileBuffer.length : undefined,
        notes: notes.trim() || undefined,
        uploaded_by_role: (user.role === 'customer' ? 'customer' : 'staff') as 'customer' | 'staff',
        uploaded_by_email: user.email,
        created_at: now,
      };
      target.evidence.unshift(item);
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'evidence_added',
        message: `Evidence archived${fileBuffer ? ' (AES-256-GCM encrypted)' : ''}: "${item.title}" (${digest}).`,
        visibility: 'customer',
        created_at: now,
      });
      target.updated_at = now;
      recordAudit(
        store,
        user.email,
        user.role === 'customer' ? 'case_evidence_uploaded' : 'case_evidence_added',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        {
          evidence_title: item.title,
          category: item.category,
          sha256_preview: digest,
          encrypted_binary: Boolean(fileBuffer),
          mime_type: item.mime_type || null,
          file_size_bytes: item.file_size_bytes || null,
        }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(target),
      });
      res.json({
        ok: true,
        evidence: item,
        case: user.role === 'customer' ? sanitizeCaseForCustomer(target) : target,
      });
    };

    if (req.is('multipart/form-data')) {
      evidenceMultipartUpload(req, res, (err) => {
        if (err) {
          const isSize = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
          res.status(400).json({
            error: isSize
              ? 'Uploaded evidence file exceeds 25 MB maximum limit.'
              : err.message || 'Multipart evidence upload failed.',
          });
          return;
        }
        processEvidence();
      });
    } else {
      processEvidence();
    }
  });

  app.get('/api/cases/:id/evidence/:evidenceId/download', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target || (target.customer_email !== user.email && user.role === 'customer')) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const ev = (target.evidence || []).find((e) => e.id === req.params.evidenceId);
    if (!ev || !ev.has_encrypted_file) {
      res.status(404).json({ error: 'Encrypted evidence binary not found for this item.' });
      return;
    }
    const plain = readAndDecryptVaultFile(ev.id);
    if (!plain) {
      res.status(404).json({ error: 'Vault binary file is missing or corrupted.' });
      return;
    }
    recordAudit(
      store,
      user.email,
      'evidence_downloaded',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { evidence_id: ev.id, file_name: ev.file_name }
    );
    saveStore(store);
    const safeFilename = sanitizeUploadFilename(ev.file_name || `${ev.id}.bin`, `${ev.id}.bin`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', ev.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.send(plain);
  });

  app.post('/api/cases/:id/messages', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target || (target.customer_email !== user.email && user.role === 'customer')) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const text = String(req.body?.message || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }
    const now = new Date().toISOString();
    target.messages.push({
      id: 'msg-' + crypto.randomUUID().slice(0, 8),
      sender_role: user.role === 'customer' ? 'customer' : 'staff',
      sender_email: user.email,
      message: text,
      created_at: now,
    });
    target.updated_at = now;
    recordAudit(
      store,
      user.email,
      user.role === 'customer' ? 'customer_case_message' : 'staff_case_message',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email)
    );
    if (user.role !== 'customer') {
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `New team reply on ${target.case_number}`,
        body: text.slice(0, 140),
        read: false,
        created_at: now,
      });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    }
    saveStore(store);
    if (user.role !== 'customer') {
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientStaffReplyEmail({
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          senderEmail: user.email,
          message: text,
          sentAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
    }
    pushCustomerEvent(target.customer_email, {
      type: 'case:updated',
      case: sanitizeCaseForCustomer(target),
    });
    res.json({
      ok: true,
      case: user.role === 'customer' ? sanitizeCaseForCustomer(target) : target,
    });
  });

  app.post('/api/cases/:id/reopen-check', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Read-only role cannot submit re-check requests.' });
      return;
    }
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target || (target.customer_email !== user.email && user.role === 'customer')) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    if (!canCustomerRequestRecheck(target.status)) {
      res.status(400).json({
        error: 'Only resolved, closed, actioned, or rejected cases can be submitted for a re-check.',
      });
      return;
    }
    const check = validateRecheckRequestInput({
      reason: String(req.body?.reason || ''),
      url: String(req.body?.reappeared_url || ''),
    });
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const now = new Date().toISOString();
    const noteText = check.reappearedUrl
      ? `Re-check requested: ${check.reason} (Reported URL: ${check.reappearedUrl})`
      : `Re-check requested: ${check.reason}`;

    target.status = 'disputed';
    target.monitoring_enabled = true;
    target.updated_at = now;
    target.activity.push({
      id: 'act-' + crypto.randomUUID().slice(0, 8),
      activity_type: 'disputed',
      message: noteText,
      visibility: 'customer',
      created_at: now,
    });
    target.messages.push({
      id: 'msg-' + crypto.randomUUID().slice(0, 8),
      sender_role: user.role === 'customer' ? 'customer' : 'staff',
      sender_email: user.email,
      message: noteText,
      created_at: now,
    });

    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: target.customer_email,
      title: `Re-check opened for ${target.case_number}`,
      body: 'Our team received your re-check request and placed this link under priority monitoring.',
      read: false,
      created_at: now,
    });

    recordAudit(
      store,
      user.email,
      'customer_recheck_requested',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { reappeared_url: check.reappearedUrl || null }
    );
    saveStore(store);

    const safeCase = sanitizeCaseForCustomer(target);
    pushCustomerEvent(target.customer_email, { type: 'case:updated', case: safeCase });
    pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });

    res.json({
      ok: true,
      case: user.role === 'customer' ? safeCase : target,
    });
  });

  const kycMultipartUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_KYC_FILE_BYTES },
  }).fields([
    { name: 'id_document_file', maxCount: 1 },
    { name: 'face_photo_file', maxCount: 1 },
  ]);

  const handleProfileUpdate = (req: Request, res: Response) => {
    const runProfileLogic = () => {
      const store = loadStore();
      const user = requireActiveUser(req, res, store);
      if (!user) return;
      const body = req.body || {};
      const filesMap = (req as Request & { files?: Record<string, Express.Multer.File[]> }).files || {};
      const idFile = filesMap.id_document_file?.[0];
      const faceFile = filesMap.face_photo_file?.[0];

      const {
        name,
        phone,
        id_document_name,
        face_photo_name,
        clear_id_document,
        clear_face_photo,
      } = body;

      const clearId = clear_id_document === true || clear_id_document === 'true' || clear_id_document === '1';
      const clearFace = clear_face_photo === true || clear_face_photo === 'true' || clear_face_photo === '1';

      if (typeof name === 'string' && name.trim()) user.name = name.trim().slice(0, 120);
      if (typeof phone === 'string') user.phone = phone.trim().slice(0, 30);

      let kycChanged = false;
      let uploadedIdVault = false;
      let uploadedFaceVault = false;
      const oldIdVault = user.id_document_vault_id;
      const oldIdName = user.id_document_name;
      const oldFaceVault = user.face_photo_vault_id;
      const oldFaceName = user.face_photo_name;

      if (idFile) {
        const cleanName = sanitizeUploadFilename(idFile.originalname || 'id-document.pdf', 'id-document.pdf');
        const check = validateKycUploadFile(
          { name: cleanName, type: idFile.mimetype, size: idFile.size },
          'id_document'
        );
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'ID document exceeds 10 MB maximum limit.'
                : 'Unsupported KYC file format. Allowed formats: PDF, JPEG, or PNG.',
          });
          return;
        }
        const vaultId = 'kyc-' + crypto.randomUUID().slice(0, 8);
        encryptAndStoreVaultFile(vaultId, idFile.buffer);
        if (oldIdVault) deleteVaultFile(oldIdVault);
        user.id_document_vault_id = vaultId;
        user.id_document_name = cleanName;
        user.id_document_uploaded_at = new Date().toISOString();
        user.id_document_mime = check.normalizedMime;
        user.id_document_size_bytes = idFile.size;
        uploadedIdVault = true;
        kycChanged = true;
      } else if (
        typeof id_document_name === 'string' &&
        id_document_name.trim() &&
        id_document_name.trim() !== (user.id_document_name || '')
      ) {
        user.id_document_name = sanitizeUploadFilename(id_document_name.trim(), 'id-document.pdf');
        user.id_document_uploaded_at = new Date().toISOString();
        kycChanged = true;
      }

      if (clearId) {
        if (user.id_document_vault_id) deleteVaultFile(user.id_document_vault_id);
        delete user.id_document_vault_id;
        delete user.id_document_name;
        delete user.id_document_uploaded_at;
        delete user.id_document_mime;
        delete user.id_document_size_bytes;
        kycChanged = true;
      }

      if (faceFile) {
        const cleanName = sanitizeUploadFilename(faceFile.originalname || 'face-photo.jpg', 'face-photo.jpg');
        const check = validateKycUploadFile(
          { name: cleanName, type: faceFile.mimetype, size: faceFile.size },
          'face_photo'
        );
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'Face verification photo exceeds 10 MB maximum limit.'
                : 'Unsupported KYC file format. Allowed formats: JPEG, PNG, or WebP.',
          });
          return;
        }
        const vaultId = 'kyc-' + crypto.randomUUID().slice(0, 8);
        encryptAndStoreVaultFile(vaultId, faceFile.buffer);
        if (oldFaceVault) deleteVaultFile(oldFaceVault);
        user.face_photo_vault_id = vaultId;
        user.face_photo_name = cleanName;
        user.face_photo_uploaded_at = new Date().toISOString();
        user.face_photo_mime = check.normalizedMime;
        user.face_photo_size_bytes = faceFile.size;
        uploadedFaceVault = true;
        kycChanged = true;
      } else if (
        typeof face_photo_name === 'string' &&
        face_photo_name.trim() &&
        face_photo_name.trim() !== (user.face_photo_name || '')
      ) {
        user.face_photo_name = sanitizeUploadFilename(face_photo_name.trim(), 'face-photo.jpg');
        user.face_photo_uploaded_at = new Date().toISOString();
        kycChanged = true;
      }

      if (clearFace) {
        if (user.face_photo_vault_id) deleteVaultFile(user.face_photo_vault_id);
        delete user.face_photo_vault_id;
        delete user.face_photo_name;
        delete user.face_photo_uploaded_at;
        delete user.face_photo_mime;
        delete user.face_photo_size_bytes;
        kycChanged = true;
      }

      if (kycChanged) {
        user.kyc_status = 'pending';
        delete user.kyc_note;
        delete user.kyc_reviewed_by;
        delete user.kyc_reviewed_at;
      }

      store.users[user.email] = user;
      const orgName = getCustomerWorkspaceName(store, user.email);
      if (clearId && oldIdName) {
        recordAudit(store, user.email, 'identity_document_deleted', 'user', user.email, orgName, {
          deleted_file_name: oldIdName,
          vault_file_removed: Boolean(oldIdVault),
        });
      }
      if (clearFace && oldFaceName) {
        recordAudit(store, user.email, 'face_photo_deleted', 'user', user.email, orgName, {
          deleted_file_name: oldFaceName,
          vault_file_removed: Boolean(oldFaceVault),
        });
      }
      recordAudit(store, user.email, 'customer_profile_updated', 'user', user.email, orgName, {
        updated_id_doc: uploadedIdVault || clearId,
        updated_face_photo: uploadedFaceVault || clearFace,
        encrypted_vault_id_doc: Boolean(user.id_document_vault_id),
        encrypted_vault_face_photo: Boolean(user.face_photo_vault_id),
        kyc_status: normalizeKycStatus(user.kyc_status),
      });
      saveStore(store);
      res.json({ ok: true, user: formatUserForClient(user) });
    };

    if (req.is('multipart/form-data')) {
      kycMultipartUpload(req, res, (err) => {
        if (err) {
          const isSize = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
          res.status(400).json({
            error: isSize
              ? 'KYC file exceeds 10 MB maximum limit.'
              : err.message || 'Multipart KYC upload failed.',
          });
          return;
        }
        runProfileLogic();
      });
    } else {
      runProfileLogic();
    }
  };

  app.post('/api/profile', handleProfileUpdate);
  app.patch('/api/profile', handleProfileUpdate);

  app.get('/api/kyc-file', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const slot = String(req.query.type || '').trim();
    if (slot !== 'id_document' && slot !== 'face_photo') {
      res.status(400).json({ error: 'Valid KYC document type (id_document or face_photo) is required.' });
      return;
    }
    const requestedEmail = String(req.query.email || '').trim().toLowerCase();
    const targetEmail = requestedEmail || user.email.toLowerCase();
    const isStaff = ['owner', 'admin', 'analyst', 'viewer'].includes(user.role);

    if (targetEmail !== user.email.toLowerCase() && !isStaff) {
      recordAudit(
        store,
        user.email,
        'kyc_access_denied',
        'user',
        targetEmail,
        getCustomerWorkspaceName(store, user.email),
        { slot },
        { actorRole: user.role, category: 'security_role', severity: 'warning', outcome: 'denied' }
      );
      saveStore(store);
      res.status(403).json({ error: 'Not authorized to access another user KYC vault document.' });
      return;
    }

    const targetUser =
      Object.values(store.users).find((u) => u.email.toLowerCase() === targetEmail) || null;
    if (!targetUser) {
      res.status(404).json({ error: 'Customer account not found.' });
      return;
    }

    const vaultId = slot === 'id_document' ? targetUser.id_document_vault_id : targetUser.face_photo_vault_id;
    const fileName = slot === 'id_document'
      ? targetUser.id_document_name || 'id-document.bin'
      : targetUser.face_photo_name || 'face-photo.bin';
    const mimeType = slot === 'id_document'
      ? targetUser.id_document_mime || 'application/octet-stream'
      : targetUser.face_photo_mime || 'application/octet-stream';

    if (!vaultId) {
      res.status(404).json({ error: 'Encrypted KYC vault file not found for this slot.' });
      return;
    }
    const plain = readAndDecryptVaultFile(vaultId);
    if (!plain) {
      res.status(404).json({ error: 'Encrypted KYC vault file is missing or corrupted.' });
      return;
    }

    recordAudit(
      store,
      user.email,
      'kyc_document_downloaded',
      'user',
      targetUser.email,
      getCustomerWorkspaceName(store, targetUser.email),
      { slot, file_name: fileName },
      { category: 'support_privacy' }
    );
    saveStore(store);

    const safeFilename = sanitizeUploadFilename(fileName, `${slot}.bin`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.send(plain);
  });

  app.post('/api/data-requests', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const type = req.body?.type === 'deletion' ? 'deletion' : 'export';
    const notes = String(req.body?.notes || '').trim();
    const record: DataRequestRecord = {
      id: 'dr-' + crypto.randomUUID().slice(0, 8),
      user_email: user.email,
      type,
      notes,
      status: 'received',
      created_at: new Date().toISOString(),
    };
    store.dataRequests.unshift(record);
    recordAudit(
      store,
      user.email,
      `privacy_${type}_requested`,
      'data_request',
      record.id,
      getCustomerWorkspaceName(store, user.email),
      { type }
    );
    saveStore(store);
    res.json({ ok: true, request: record });
  });

  app.get('/api/account/export', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const payload = {
      exported_at: new Date().toISOString(),
      account: user,
      cases: store.cases.filter((c) => c.customer_email === user.email).map(sanitizeCaseForCustomer),
      invoices: store.invoices.filter((i) => i.customer_email === user.email),
      support_tickets: store.supportTickets.filter((t) => t.customer_email === user.email),
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="full-remove-account-export.json"');
    res.send(JSON.stringify(payload, null, 2));
  });

  app.post('/api/notifications/mark-read', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    for (const n of store.notifications) {
      if (n.user_email === user.email) {
        n.read = true;
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const target = store.notifications.find(
      (n) => n.id === req.params.id && n.user_email === user.email
    );
    if (target) {
      target.read = true;
      saveStore(store);
    }
    res.json({ ok: true });
  });

  app.post('/api/billing/attach-package', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const { case_id, service_code } = req.body || {};
    const targetCase = store.cases.find(
      (c) => c.id === case_id && c.customer_email === user.email
    );
    const pkg = getServiceByCode(String(service_code || ''));
    if (!targetCase || !pkg) {
      res.status(400).json({ error: 'Please select both a valid case and service package.' });
      return;
    }
    targetCase.service_code = pkg.code;
    const now = new Date().toISOString();
    const invoice: InvoiceRecord = {
      id: 'inv-' + crypto.randomUUID().slice(0, 8),
      invoice_number: `INV-2026-${1003 + store.invoices.length}`,
      case_id: targetCase.id,
      case_number: targetCase.case_number,
      customer_email: user.email,
      service_code: pkg.code,
      service_name: pkg.name,
      amount_usd: pkg.priceUsd,
      status: 'unpaid',
      created_at: now,
    };
    store.invoices.unshift(invoice);
    recordAudit(
      store,
      user.email,
      'invoice_generated',
      'invoice',
      invoice.invoice_number,
      getCustomerWorkspaceName(store, user.email),
      { case_number: targetCase.case_number, service_code: pkg.code, amount_usd: pkg.priceUsd }
    );
    saveStore(store);
    res.json({ ok: true, invoice });
  });

  app.get('/api/billing/payments', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const userEmailLower = user.email.toLowerCase();
    const customerPayments = store.payments
      .filter((p) => p.customer_email.toLowerCase() === userEmailLower)
      .map(formatPaymentForClient);
    const invoiceIdFilter = String(req.query.invoice_id || '').trim();
    const scoped = invoiceIdFilter
      ? customerPayments.filter((p) => p.invoice_id === invoiceIdFilter)
      : customerPayments;

    const result = filterAndSortPaymentHistory(scoped, {
      query: String(req.query.q || ''),
      method: String(req.query.method || 'all'),
      status: String(req.query.status || 'all'),
    });

    const userInvoices = store.invoices
      .filter((i) => i.customer_email.toLowerCase() === userEmailLower)
      .map((inv) => ({
        ...inv,
        balance: computeInvoiceBalanceSummary(inv, customerPayments),
      }));

    res.json({
      ok: true,
      payments: result.items,
      summary: result.summary,
      invoices: userInvoices,
      system_controls: getStoreSystemControls(store),
    });
  });

  const receiptMultipartUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_RECEIPT_FILE_BYTES },
  }).single('receipt');

  app.post('/api/billing/payments', (req, res) => {
    const processPaymentSubmission = () => {
      const store = loadStore();
      const user = requireActiveUser(req, res, store);
      if (!user) return;
      const {
        invoice_id = '',
        method = 'bank_transfer',
        reference = '',
        payer_name = '',
        notes = '',
        payment_plan = 'full',
        payment_link_id = '',
        receipt_content_base64 = '',
        receipt_file_name = '',
        receipt_mime_type = '',
      } = req.body || {};

      const invoice = store.invoices.find(
        (i) => i.id === String(invoice_id).trim() && i.customer_email.toLowerCase() === user.email.toLowerCase()
      );
      if (!invoice) {
        res.status(404).json({ error: 'Invoice not found.' });
        return;
      }
      if (!String(reference).trim()) {
        res.status(400).json({ error: 'Please enter your transfer or receipt reference.' });
        return;
      }

      const cleanMethod = normalizeGuidedPaymentMethod(String(method));
      const controls = getStoreSystemControls(store);
      const anyManualEnabled = ['zaincash', 'qicard', 'fib', 'bank_transfer', 'card_transfer', 'cash'].some(
        (m) => controls.payment_methods[m as keyof typeof controls.payment_methods]
      );
      const methodAllowed =
        cleanMethod === 'manual'
          ? anyManualEnabled
          : isPaymentMethodEnabledForCustomers(controls, cleanMethod);
      if (!methodAllowed) {
        recordAudit(
          store,
          user.email,
          'payment_method_disabled_blocked',
          'payment',
          invoice.id,
          getCustomerWorkspaceName(store, user.email),
          { attempted_method: cleanMethod },
          { actorRole: user.role, category: 'payment_billing', severity: 'warning', outcome: 'denied' }
        );
        saveStore(store);
        res.status(403).json({
          error:
            'Selected payment method is currently disabled by Core Administration. Please choose another available payment method.',
          code: 'PAYMENT_METHOD_DISABLED',
        });
        return;
      }

      const cleanPayer = String(payer_name || '').trim().slice(0, 80);
      const cleanNotes = String(notes || '').trim().slice(0, 240);
      const cleanPlan = String(payment_plan || 'full').trim().toLowerCase();
      const requestedLinkId = String(payment_link_id || '').trim();

      const balanceSummary = computeInvoiceBalanceSummary(invoice, store.payments);
      const remainingUsd = balanceSummary.remainingUsd > 0 ? balanceSummary.remainingUsd : invoice.amount_usd;

      const links = Array.isArray(store.paymentLinks) ? store.paymentLinks : [];
      const activePayLink =
        cleanPlan === 'pay_link' && requestedLinkId
          ? links.find(
              (l) =>
                l.id === requestedLinkId &&
                l.invoice_id === invoice.id &&
                l.customer_email.toLowerCase() === user.email.toLowerCase() &&
                l.status === 'pending'
            ) || null
          : null;

      const allocation = computeGuidedPaymentAllocation({
        remainingUsd,
        plan: cleanPlan,
        activePayLink: activePayLink
          ? {
              id: activePayLink.id,
              amount_usd: activePayLink.amount_usd,
              payment_type: activePayLink.payment_type,
              installment_number: activePayLink.installment_number,
              installment_total: activePayLink.installment_total,
            }
          : null,
      });

      let receiptBuffer: Buffer | null = null;
      let receiptName = '';
      let receiptMime = '';
      const uploaded = (req as Request & { file?: Express.Multer.File }).file;

      if (uploaded) {
        receiptName = sanitizeUploadFilename(uploaded.originalname || String(receipt_file_name || 'receipt.png'), 'receipt.png');
        const check = validateGuidedReceiptFile({
          name: receiptName,
          type: uploaded.mimetype || String(receipt_mime_type || ''),
          size: uploaded.size,
        });
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'Uploaded receipt file exceeds 15 MB maximum limit.'
                : 'Receipt must be a PNG, JPG, WebP, or PDF file.',
          });
          return;
        }
        receiptBuffer = uploaded.buffer;
        receiptMime = check.normalizedMime;
      } else if (String(receipt_content_base64 || '').trim().length > 0) {
        const cleaned = String(receipt_content_base64)
          .replace(/^data:[^;]+;base64,/, '')
          .trim();
        const decoded = Buffer.from(cleaned, 'base64');
        receiptName = sanitizeUploadFilename(String(receipt_file_name || 'receipt.png'), 'receipt.png');
        const check = validateGuidedReceiptFile({
          name: receiptName,
          type: String(receipt_mime_type || ''),
          size: decoded.length,
        });
        if (!check.ok) {
          res.status(400).json({
            error:
              check.reason === 'file_too_large'
                ? 'Uploaded receipt file exceeds 15 MB maximum limit.'
                : 'Receipt must be a PNG, JPG, WebP, or PDF file.',
          });
          return;
        }
        receiptBuffer = decoded;
        receiptMime = check.normalizedMime;
      }

      const payId = 'pay-' + crypto.randomUUID().slice(0, 8);
      const now = new Date().toISOString();
      let receiptVaultId: string | undefined;
      let receiptSizeBytes: number | undefined;
      let receiptDigest: string | undefined;

      if (receiptBuffer) {
        receiptVaultId = `payrcpt-${payId.slice(4)}`;
        encryptAndStoreVaultFile(receiptVaultId, receiptBuffer);
        receiptSizeBytes = receiptBuffer.length;
        receiptDigest = crypto.createHash('sha256').update(receiptBuffer).digest('hex').slice(0, 16);
      }

      const planSummaryTag =
        allocation.paymentType !== 'full'
          ? allocation.plan === 'deposit_50'
            ? '50% Deposit'
            : allocation.plan === 'deposit_30'
              ? '30% Deposit'
              : allocation.plan === 'installment_3'
                ? 'Installment 1/3'
                : 'Partial Payment'
          : '';
      const proofSummary = [
        planSummaryTag,
        cleanPayer ? `Payer: ${cleanPayer}` : '',
        cleanNotes ? cleanNotes : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const payment: StoredPaymentRecord = {
        id: payId,
        invoice_id: invoice.id,
        invoice_number: invoice.invoice_number,
        customer_email: user.email,
        method: cleanMethod,
        reference: String(reference).trim(),
        amount_usd: allocation.amountUsd,
        status: 'pending_review',
        payment_type: allocation.paymentType,
        ...(allocation.paymentLinkId ? { payment_link_id: allocation.paymentLinkId } : {}),
        ...(receiptVaultId
          ? {
              receipt_vault_id: receiptVaultId,
              receipt_file_name: receiptName,
              receipt_mime_type: receiptMime,
              receipt_size_bytes: receiptSizeBytes,
              has_encrypted_receipt: true,
              receipt_sha256_preview: receiptDigest,
            }
          : {}),
        ...(proofSummary ? { admin_note: proofSummary } : {}),
        submitted_at: now,
      };
      invoice.status = 'pending_review';
      store.payments.unshift(payment);
      recordAudit(
        store,
        user.email,
        'payment_submitted',
        'payment',
        payment.id,
        getCustomerWorkspaceName(store, user.email),
        {
          invoice_number: invoice.invoice_number,
          amount_usd: allocation.amountUsd,
          payment_type: allocation.paymentType,
          method: payment.method,
          has_encrypted_receipt: Boolean(receiptVaultId),
        }
      );
      saveStore(store);
      const linkedCasePay = store.cases.find((c) => c.id === invoice.case_id);
      dispatchTransactionalEmail(
        resolveCoreAdminAlertRecipients(cleanEnv('ALERT_STAFF_EMAILS')),
        buildAdminPendingPaymentAlertEmail({
          paymentId: payment.id,
          invoiceNumber: invoice.invoice_number,
          caseNumber: linkedCasePay?.case_number || invoice.case_number,
          customerName: user.name || user.email,
          customerEmail: user.email,
          method: payment.method,
          paymentType: payment.payment_type || 'full',
          reference: payment.reference,
          amountUsd: payment.amount_usd,
          adminNote: payment.admin_note,
          hasEncryptedReceipt: Boolean(receiptVaultId),
          receiptFileName: receiptName || undefined,
          submittedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
      res.json({ ok: true, payment: formatPaymentForClient(payment) });
    };

    if (req.is('multipart/form-data')) {
      receiptMultipartUpload(req, res, (err) => {
        if (err) {
          const isSize = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
          res.status(400).json({
            error: isSize
              ? 'Uploaded receipt file exceeds 15 MB maximum limit.'
              : err.message || 'Multipart receipt upload failed.',
          });
          return;
        }
        processPaymentSubmission();
      });
    } else {
      processPaymentSubmission();
    }
  });

  app.get('/api/billing/receipt', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const paymentId = String(req.query.payment_id || req.query.id || '').trim();
    if (!paymentId) {
      res.status(400).json({ error: 'Payment ID is required.' });
      return;
    }
    const payment = store.payments.find((p) => p.id === paymentId);
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    const isStaff = ['owner', 'admin', 'analyst', 'viewer'].includes(user.role);
    if (!isStaff && payment.customer_email.toLowerCase() !== user.email.toLowerCase()) {
      res.status(403).json({ error: 'Not authorized to access this payment receipt.' });
      return;
    }
    if (!payment.receipt_vault_id) {
      res.status(404).json({ error: 'No encrypted receipt attachment stored for this payment.' });
      return;
    }
    const plain = readAndDecryptVaultFile(payment.receipt_vault_id);
    if (!plain) {
      res.status(404).json({ error: 'Receipt vault binary file is missing or corrupted.' });
      return;
    }
    const safeFilename = sanitizeUploadFilename(
      payment.receipt_file_name || `${payment.id}.png`,
      'receipt.png'
    );
    const download = Boolean(req.query.download);
    recordAudit(
      store,
      user.email,
      'payment_receipt_viewed',
      'payment',
      payment.id,
      getCustomerWorkspaceName(store, payment.customer_email),
      { invoice_number: payment.invoice_number, file_name: safeFilename }
    );
    saveStore(store);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', payment.receipt_mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${safeFilename}"`);
    res.send(plain);
  });

  app.post('/api/billing/instant-checkout', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const { invoice_id, cardholder_name = '', card_last4 = '' } = req.body || {};
    const controls = getStoreSystemControls(store);
    if (!isPaymentMethodEnabledForCustomers(controls, 'card_transfer')) {
      recordAudit(
        store,
        user.email,
        'payment_method_disabled_blocked',
        'payment',
        String(invoice_id || 'card_gateway'),
        getCustomerWorkspaceName(store, user.email),
        { attempted_method: 'card_transfer' },
        { actorRole: user.role, category: 'payment_billing', severity: 'warning', outcome: 'denied' }
      );
      saveStore(store);
      res.status(403).json({
        error: 'Direct card checkout is currently disabled by Core Administration.',
        code: 'PAYMENT_METHOD_DISABLED',
      });
      return;
    }
    const invoice = store.invoices.find(
      (i) => i.id === invoice_id && i.customer_email === user.email
    );
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    if (invoice.status === 'paid') {
      res.status(400).json({ error: 'This invoice is already paid.' });
      return;
    }
    const cleanName = String(cardholder_name).trim();
    const cleanLast4 = String(card_last4).replace(/\D/g, '').slice(-4);
    if (cleanName.length < 2 || cleanLast4.length !== 4) {
      res.status(400).json({ error: 'Valid cardholder name and 4-digit card ending are required.' });
      return;
    }

    const now = new Date().toISOString();
    const txRef = `CARD-${cleanLast4}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const payment: PaymentSubmission = {
      id: 'pay-' + crypto.randomUUID().slice(0, 8),
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_email: user.email,
      method: 'card_gateway',
      reference: txRef,
      amount_usd: invoice.amount_usd,
      status: 'approved',
      reviewed_by: 'gateway-auto',
      reviewed_at: now,
      submitted_at: now,
    };
    invoice.status = 'paid';
    store.payments.unshift(payment);
    const linkedCaseInstant = store.cases.find((c) => c.id === invoice.case_id);
    if (linkedCaseInstant) {
      linkedCaseInstant.updated_at = now;
      linkedCaseInstant.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'payment_confirmed',
        message: `Invoice ${invoice.invoice_number} paid by card (${txRef}) — case unlocked for staff processing.`,
        visibility: 'customer',
        created_at: now,
      });
      pushCustomerEvent(linkedCaseInstant.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(linkedCaseInstant),
      });
    }
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: user.email,
      title: `Instant payment settled for ${invoice.invoice_number}`,
      body: `Online card payment (${txRef}) approved for $${invoice.amount_usd}. Your case is unlocked for staff processing.`,
      read: false,
      created_at: now,
    });
    recordAudit(
      store,
      user.email,
      'payment_instant_settled',
      'payment',
      payment.id,
      getCustomerWorkspaceName(store, user.email),
      {
        invoice_number: invoice.invoice_number,
        amount_usd: invoice.amount_usd,
        reference: txRef,
        cardholder_name: cleanName,
      }
    );
    saveStore(store);
    dispatchTransactionalEmail(
      [user.email],
      buildClientPaymentDecisionEmail({
        decision: 'approved',
        invoiceNumber: invoice.invoice_number,
        caseNumber: linkedCaseInstant?.case_number || invoice.case_number,
        reference: payment.reference,
        method: payment.method,
        paymentType: 'full',
        amountUsd: payment.amount_usd,
        remainingBalanceUsd: 0,
        appBaseUrl: detectAppBaseUrl(req),
      })
    );
    res.json({ ok: true, payment, invoice });
  });

  // ZainCash & QiCard Wallet Management (Core Administrators Only for mutations)
  app.get('/api/billing/wallets', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const wallets = store.clinicWallets || { ...DEFAULT_CLINIC_WALLETS };
    res.json({
      ok: true,
      wallets,
      system_controls: getStoreSystemControls(store),
      can_manage: canManageClinicWallets(user.role),
      can_manage_system_controls: canManageSystemControls(user.role, resolvePlatformRole(store, user)),
    });
  });

  app.post('/api/billing/wallets', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    if (!canManageClinicWallets(user.role)) {
      recordAudit(
        store,
        user.email,
        'wallet_config_denied',
        'clinic_wallets',
        'default',
        'Central Operations',
        { role: user.role },
        {
          actorRole: user.role,
          category: 'security_role',
          severity: 'warning',
          outcome: 'denied',
        }
      );
      saveStore(store);
      res.status(403).json({
        error: 'Only core administrators (Owner or Admin) may update ZainCash, QiCard, and FIB wallets.',
      });
      return;
    }

    const validated = sanitizeWalletConfigInput(req.body || {});
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const now = new Date().toISOString();
    const nextWallets: ClinicWalletConfig = {
      ...validated.config,
      updated_by: user.email,
      updated_at: now,
    };
    store.clinicWallets = nextWallets;
    recordAudit(
      store,
      user.email,
      'clinic_wallets_updated',
      'clinic_wallets',
      'default',
      'Full Remove Billing',
      {
        has_zaincash: Boolean(nextWallets.zaincash_wallet),
        has_qicard: Boolean(nextWallets.qicard_wallet),
        has_fib: Boolean(nextWallets.fib_wallet),
      },
      {
        actorRole: user.role,
        category: 'payment_billing',
        severity: 'warning',
        outcome: 'success',
      }
    );
    saveStore(store);
    res.json({ ok: true, wallets: nextWallets });
  });

  // Online Deposit & Installment Pay Links (Patient Self-Service + Staff WhatsApp Bill Links)
  app.get('/api/billing/pay-links', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const isStaff = ['owner', 'admin', 'analyst', 'viewer'].includes(user.role);
    const links = Array.isArray(store.paymentLinks) ? store.paymentLinks : [];
    const invoiceFilter = String(req.query.invoice_id || '').trim();
    const customerFilter = String(req.query.customer_email || '').trim().toLowerCase();

    const scopedLinks = links.filter((l) => {
      if (!isStaff && l.customer_email.toLowerCase() !== user.email.toLowerCase()) {
        return false;
      }
      if (invoiceFilter && l.invoice_id !== invoiceFilter) return false;
      if (isStaff && customerFilter && l.customer_email.toLowerCase() !== customerFilter) {
        return false;
      }
      return true;
    });

    const invoicesPool = isStaff
      ? store.invoices
      : store.invoices.filter((i) => i.customer_email.toLowerCase() === user.email.toLowerCase());

    const invoices = invoicesPool.map((inv) => {
      const cust = store.users[inv.customer_email];
      return {
        ...inv,
        customer_name: cust?.name || inv.customer_email,
        customer_phone: cust?.phone || '',
        balance: computeInvoiceBalanceSummary(inv, store.payments),
      };
    });

    res.json({
      ok: true,
      wallets: store.clinicWallets || { ...DEFAULT_CLINIC_WALLETS },
      system_controls: getStoreSystemControls(store),
      can_manage_wallets: canManageClinicWallets(user.role),
      can_create_links: canCreatePaymentLinks(user.role),
      links: scopedLinks,
      invoices,
    });
  });

  app.post('/api/billing/pay-links', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const action = String(req.body?.action || 'create').trim().toLowerCase();
    if (!canCreatePaymentLinks(user.role)) {
      recordAudit(
        store,
        user.email,
        'payment_link_denied',
        'payment_link',
        String(req.body?.invoice_id || req.body?.id || 'pay_link'),
        user.role,
        {
          attempted_action: action,
          actor_role: user.role,
        },
        { category: 'payment_billing' }
      );
      saveStore(store);
      res.status(403).json({
        error:
          user.role === 'viewer'
            ? 'Read-only viewers cannot create or modify payment links.'
            : 'Only Central Admin and Staff Console team members may generate or manage ZainCash, QiCard, or FIB QR payment links.',
      });
      return;
    }
    const isStaff = true;

    if (!Array.isArray(store.paymentLinks)) store.paymentLinks = [];
    const now = new Date().toISOString();

    if (action === 'mark_reminded') {
      const id = String(req.body?.id || '').trim();
      const target = store.paymentLinks.find((l) => l.id === id);
      if (!target) {
        res.status(404).json({ error: 'Payment link not found.' });
        return;
      }
      if (!isStaff && target.customer_email.toLowerCase() !== user.email.toLowerCase()) {
        res.status(403).json({ error: 'You cannot update another customer payment link.' });
        return;
      }
      const nextPhone = normalizeWhatsAppPhone(req.body?.whatsapp_phone);
      if (nextPhone) {
        target.whatsapp_phone = nextPhone;
      }
      target.whatsapp_sent_count = Number(target.whatsapp_sent_count || 0) + 1;
      target.last_reminded_at = now;
      recordAudit(
        store,
        user.email,
        'payment_link_whatsapp_reminded',
        'payment_link',
        target.id,
        getCustomerWorkspaceName(store, target.customer_email),
        {
          invoice_number: target.invoice_number,
          provider: target.provider,
          sent_count: target.whatsapp_sent_count,
        },
        { category: 'payment_billing' }
      );
      saveStore(store);
      res.json({ ok: true, link: target });
      return;
    }

    if (action === 'cancel') {
      const id = String(req.body?.id || '').trim();
      const target = store.paymentLinks.find((l) => l.id === id);
      if (!target) {
        res.status(404).json({ error: 'Payment link not found.' });
        return;
      }
      if (!isStaff && target.customer_email.toLowerCase() !== user.email.toLowerCase()) {
        res.status(403).json({ error: 'You cannot cancel another customer payment link.' });
        return;
      }
      if (target.status === 'paid') {
        res.status(400).json({ error: 'Paid payment links cannot be cancelled.' });
        return;
      }
      target.status = 'cancelled';
      recordAudit(
        store,
        user.email,
        'payment_link_cancelled',
        'payment_link',
        target.id,
        getCustomerWorkspaceName(store, target.customer_email),
        { invoice_number: target.invoice_number },
        { category: 'payment_billing' }
      );
      saveStore(store);
      res.json({ ok: true, link: target });
      return;
    }

    // Create new online deposit / installment / full QR pay link
    const invoiceId = String(req.body?.invoice_id || '').trim();
    const invoice = store.invoices.find((i) =>
      isStaff
        ? i.id === invoiceId
        : i.id === invoiceId && i.customer_email.toLowerCase() === user.email.toLowerCase()
    );
    if (!invoice) {
      res.status(404).json({ error: 'Select a valid unpaid invoice first.' });
      return;
    }

    const rawProvider = String(req.body?.provider || 'zaincash').trim().toLowerCase();
    const provider: WalletProvider =
      rawProvider === 'qicard' ? 'qicard' : rawProvider === 'fib' ? 'fib' : 'zaincash';
    const controls = getStoreSystemControls(store);
    if (!isPaymentMethodEnabledForCustomers(controls, provider)) {
      res.status(403).json({
        error: `${getProviderDisplayName(provider)} payment method is currently disabled by Core Administration. Activate it or pick another active method.`,
      });
      return;
    }
    const wallets = { ...DEFAULT_CLINIC_WALLETS, ...(store.clinicWallets || {}) };
    const walletAddress =
      provider === 'zaincash'
        ? wallets.zaincash_wallet
        : provider === 'fib'
          ? wallets.fib_wallet
          : wallets.qicard_wallet;
    if (!walletAddress) {
      res.status(400).json({
        error: `No active ${getProviderDisplayName(provider)} wallet address is configured. Ask a Core Administrator to set it in Central Admin -> Payments.`,
      });
      return;
    }

    const rawType = String(req.body?.payment_type || 'full').trim().toLowerCase();
    const paymentType: PaymentLinkType =
      rawType === 'deposit' || rawType === 'installment' ? rawType : 'full';

    const balance = computeInvoiceBalanceSummary(invoice, store.payments);
    const amountCalc = calculatePaymentLinkAmount({
      remainingUsd: balance.remainingUsd,
      paymentType,
      customAmountUsd:
        req.body?.amount_usd !== undefined && req.body?.amount_usd !== ''
          ? Number(req.body.amount_usd)
          : undefined,
      depositPercent: req.body?.deposit_percent ? Number(req.body.deposit_percent) : 30,
      installmentTotal: req.body?.installment_total ? Number(req.body.installment_total) : 3,
    });
    if (!amountCalc.ok) {
      res.status(400).json({ error: amountCalc.error });
      return;
    }

    const custUser = store.users[invoice.customer_email];
    const cleanPhone = normalizeWhatsAppPhone(
      req.body?.whatsapp_phone || custUser?.phone || ''
    );
    const instTotal =
      paymentType === 'installment'
        ? Math.min(12, Math.max(2, Math.round(Number(req.body?.installment_total || 3))))
        : undefined;
    const instNum =
      paymentType === 'installment'
        ? Math.min(
            instTotal || 3,
            Math.max(1, Math.round(Number(req.body?.installment_number || 1)))
          )
        : undefined;

    const token = crypto.randomBytes(18).toString('hex');
    const cleanNote = String(req.body?.note || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
      .trim()
      .slice(0, 220);

    const newLink: PaymentLinkRecord = {
      id: 'pl-' + crypto.randomUUID().slice(0, 8),
      token,
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_email: invoice.customer_email,
      customer_name: custUser?.name || invoice.customer_email,
      customer_phone: custUser?.phone || '',
      provider,
      wallet_address: walletAddress,
      payment_type: paymentType,
      installment_number: instNum,
      installment_total: instTotal,
      amount_usd: amountCalc.amountUsd,
      currency: wallets.default_currency || 'USD',
      status: 'pending',
      note: cleanNote || undefined,
      whatsapp_phone: cleanPhone || undefined,
      whatsapp_sent_count: 0,
      created_by: user.email,
      created_at: now,
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    };

    store.paymentLinks.unshift(newLink);

    if (isStaff && invoice.customer_email.toLowerCase() !== user.email.toLowerCase()) {
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: invoice.customer_email,
        title: `Online ${paymentType} link ready for ${invoice.invoice_number}`,
        body: `A ${getProviderDisplayName(provider)} payment link for $${newLink.amount_usd.toFixed(2)} USD was generated for your invoice.`,
        read: false,
        created_at: now,
      });
      pushCustomerEvent(invoice.customer_email, { type: 'workspace:refresh' });
    }

    recordAudit(
      store,
      user.email,
      'payment_link_created',
      'payment_link',
      newLink.id,
      getCustomerWorkspaceName(store, invoice.customer_email),
      {
        invoice_number: invoice.invoice_number,
        provider,
        payment_type: paymentType,
        amount_usd: newLink.amount_usd,
      },
      { category: 'payment_billing' }
    );
    saveStore(store);

    const reqOrigin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.json({
      ok: true,
      link: newLink,
      pay_url: buildPayLinkUrl(reqOrigin, newLink.token),
    });
  });

  // Public Tokenized Pay Link Retrieval & Auto-Receipt Settlement (no portal login required)
  app.get('/api/public/pay-link', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'public_paylink_get', 40, 60000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
      return;
    }
    const token = String(req.query.token || '').trim();
    if (!token) {
      res.status(400).json({ error: 'Missing payment link token.' });
      return;
    }
    const store = loadStore();
    const links = Array.isArray(store.paymentLinks) ? store.paymentLinks : [];
    const link = links.find((l) => l.token === token);
    if (!link) {
      res.status(404).json({ error: 'Payment link not found or revoked.' });
      return;
    }
    const invoice = store.invoices.find((i) => i.id === link.invoice_id);
    if (!invoice) {
      res.status(404).json({ error: 'Associated invoice no longer exists.' });
      return;
    }
    const wallets = { ...DEFAULT_CLINIC_WALLETS, ...(store.clinicWallets || {}) };
    const summary = computeInvoiceBalanceSummary(invoice, store.payments);
    const effectiveStatus =
      link.status === 'pending' &&
      link.expires_at &&
      Date.parse(link.expires_at) < Date.now()
        ? 'expired'
        : link.status;

    res.json({
      ok: true,
      link: {
        id: link.id,
        token: link.token,
        invoice_number: link.invoice_number,
        customer_name: link.customer_name || 'Verified Client',
        provider: link.provider,
        wallet_address: link.wallet_address,
        wallet_label:
          link.provider === 'zaincash'
            ? wallets.zaincash_label
            : link.provider === 'fib'
              ? wallets.fib_label
              : wallets.qicard_label,
        payment_type: link.payment_type,
        installment_number: link.installment_number,
        installment_total: link.installment_total,
        amount_usd: link.amount_usd,
        currency: link.currency,
        status: effectiveStatus,
        note: link.note || '',
        created_at: link.created_at,
        expires_at: link.expires_at,
        paid_at: link.paid_at,
        payment_id: link.payment_id,
        transaction_ref: link.transaction_ref,
        instructions: wallets.instructions || '',
        provider_enabled: isPaymentMethodEnabledForCustomers(getStoreSystemControls(store), link.provider),
      },
      invoice_summary: {
        invoice_number: invoice.invoice_number,
        case_number: invoice.case_number,
        service_name: invoice.service_name,
        status: invoice.status,
        ...summary,
      },
    });
  });

  app.post('/api/public/pay-link', (req, res) => {
    if (!checkRateLimit(getClientIp(req), 'public_paylink_post', 12, 60000)) {
      res.status(429).json({ error: 'Too many confirmation attempts. Please wait a minute.' });
      return;
    }
    const store = loadStore();
    const token = String(req.body?.token || '').trim();
    const transactionRef = String(req.body?.transaction_ref || '').trim();
    const payerName = String(req.body?.payer_name || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
      .trim()
      .slice(0, 80);

    if (!token) {
      res.status(400).json({ error: 'Missing payment link token.' });
      return;
    }
    const links = Array.isArray(store.paymentLinks) ? store.paymentLinks : [];
    const link = links.find((l) => l.token === token);
    if (!link) {
      res.status(404).json({ error: 'Payment link not found.' });
      return;
    }
    const invoice = store.invoices.find((i) => i.id === link.invoice_id);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    if (!isPaymentMethodEnabledForCustomers(getStoreSystemControls(store), link.provider)) {
      res.status(403).json({
        error: `${getProviderDisplayName(link.provider)} payments are currently disabled by Core Administration.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const evalRes = evaluatePayLinkSettlement({
      link,
      invoice,
      existingPayments: store.payments,
      transactionRef,
      nowIso: now,
    });

    if (evalRes.action === 'reject') {
      res.status(evalRes.statusCode).json({ error: evalRes.reason });
      return;
    }

    if (evalRes.action === 'already_processed') {
      const existingPay = store.payments.find(
        (p) =>
          p.id === link.payment_id ||
          p.reference.toLowerCase() === evalRes.reference.toLowerCase()
      );
      res.json({
        ok: true,
        already_processed: true,
        payment: existingPay || null,
        link,
        invoice_summary: {
          invoice_number: invoice.invoice_number,
          case_number: invoice.case_number,
          service_name: invoice.service_name,
          status: invoice.status,
          ...computeInvoiceBalanceSummary(invoice, store.payments),
        },
      });
      return;
    }

    const providerLabel = getProviderDisplayName(link.provider);
    const payment: PaymentSubmission = {
      id: 'pay-' + crypto.randomUUID().slice(0, 8),
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_email: invoice.customer_email,
      method: link.provider,
      reference: evalRes.reference,
      amount_usd: link.amount_usd,
      status: 'approved',
      payment_type: link.payment_type,
      payment_link_id: link.id,
      whatsapp_status: link.whatsapp_sent_count > 0 ? 'sent_confirmed' : 'none',
      admin_note: `Auto-receipt posted via ${providerLabel} ${link.payment_type} link${payerName ? ` (${payerName})` : ''}`,
      reviewed_by: 'paylink-auto',
      reviewed_at: now,
      submitted_at: now,
    };

    store.payments.unshift(payment);
    link.status = 'paid';
    link.paid_at = now;
    link.payment_id = payment.id;
    link.transaction_ref = evalRes.reference;
    invoice.status = evalRes.nextInvoiceStatus;
    const linkedCaseQr = store.cases.find((c) => c.id === invoice.case_id);
    if (linkedCaseQr) {
      linkedCaseQr.updated_at = now;
      linkedCaseQr.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'payment_confirmed',
        message: `Payment settled via ${providerLabel} QR (${evalRes.reference}) for ${invoice.invoice_number} — case unlocked for staff processing.`,
        visibility: 'customer',
        created_at: now,
      });
      pushCustomerEvent(linkedCaseQr.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(linkedCaseQr),
      });
    }

    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: invoice.customer_email,
      title: `Auto-receipt posted for ${invoice.invoice_number}`,
      body: `${providerLabel} ${link.payment_type} payment ($${link.amount_usd.toFixed(2)} USD, Ref ${evalRes.reference}) was posted automatically.${evalRes.newRemainingUsd > 0 ? ` Remaining balance: $${evalRes.newRemainingUsd.toFixed(2)}.` : ' Invoice paid in full.'}`,
      read: false,
      created_at: now,
    });
    pushCustomerEvent(invoice.customer_email, { type: 'workspace:refresh' });

    recordAudit(
      store,
      invoice.customer_email,
      'payment_link_auto_settled',
      'payment',
      payment.id,
      getCustomerWorkspaceName(store, invoice.customer_email),
      {
        invoice_number: invoice.invoice_number,
        provider: link.provider,
        payment_type: link.payment_type,
        amount_usd: link.amount_usd,
        reference: evalRes.reference,
        next_invoice_status: evalRes.nextInvoiceStatus,
      },
      { category: 'payment_billing' }
    );
    saveStore(store);
    dispatchTransactionalEmail(
      [invoice.customer_email],
      buildClientPaymentDecisionEmail({
        decision: 'approved',
        invoiceNumber: invoice.invoice_number,
        caseNumber: linkedCaseQr?.case_number || invoice.case_number,
        reference: payment.reference,
        method: payment.method,
        paymentType: link.payment_type,
        amountUsd: payment.amount_usd,
        remainingBalanceUsd: evalRes.newRemainingUsd,
        appBaseUrl: detectAppBaseUrl(req),
      })
    );

    res.json({
      ok: true,
      already_processed: false,
      payment,
      link,
      invoice,
      invoice_summary: {
        invoice_number: invoice.invoice_number,
        case_number: invoice.case_number,
        service_name: invoice.service_name,
        status: invoice.status,
        ...computeInvoiceBalanceSummary(invoice, store.payments),
      },
    });
  });

  // Gammal Tech Payment Gateway integration
  let cachedGammalPublicKeyPem = '';
  let cachedGammalPublicKeyFetchedAt = 0;

  async function fetchGammalPublicKeyPem(timeoutMs = 7000): Promise<string | null> {
    const overridePem = String(process.env.GAMMAL_PUBLIC_KEY_PEM || '').trim();
    if (overridePem.includes('BEGIN PUBLIC KEY')) {
      return overridePem;
    }
    const now = Date.now();
    if (cachedGammalPublicKeyPem && now - cachedGammalPublicKeyFetchedAt < 6 * 60 * 60 * 1000) {
      return cachedGammalPublicKeyPem;
    }
    const keyUrl = String(process.env.GAMMAL_PUBLIC_KEY_URL || GAMMAL_DEFAULT_PUBLIC_KEY_URL).trim();
    const guard = isPublicHttpUrlSafe(keyUrl);
    if (!guard.ok || !guard.url) {
      return cachedGammalPublicKeyPem || null;
    }
    try {
      const resp = await fetch(guard.url, {
        headers: { 'User-Agent': 'FullRemove-GammalVerify/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!resp.ok) return cachedGammalPublicKeyPem || null;
      const raw = (await resp.text()).trim();
      if (raw.includes('BEGIN PUBLIC KEY')) {
        cachedGammalPublicKeyPem = raw;
        cachedGammalPublicKeyFetchedAt = now;
        return raw;
      }
      try {
        const json = JSON.parse(raw) as Record<string, unknown>;
        const candidate = String(json.public_key || json.publicKey || json.key || '').trim();
        if (candidate.includes('BEGIN PUBLIC KEY')) {
          cachedGammalPublicKeyPem = candidate;
          cachedGammalPublicKeyFetchedAt = now;
          return candidate;
        }
      } catch {
        // ignore JSON parse failure
      }
    } catch {
      // network unavailable in offline preview
    }
    return cachedGammalPublicKeyPem || null;
  }

  async function remoteVerifyGammalToken(token: string): Promise<
    | { ok: true; payload: GammalVerifiedTokenPayload }
    | { ok: false; rejected: boolean; error: string }
  > {
    const verifyUrl = String(process.env.GAMMAL_VERIFY_URL || GAMMAL_DEFAULT_VERIFY_URL).trim();
    const guard = isPublicHttpUrlSafe(verifyUrl);
    if (!guard.ok || !guard.url) {
      return { ok: false, rejected: false, error: 'Remote Gammal verify endpoint blocked.' };
    }
    try {
      const resp = await fetch(guard.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'FullRemove-GammalVerify/1.0',
        },
        body: JSON.stringify({ payment_token: token }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await resp.json().catch(() => null)) as Record<string, unknown> | null;
      if (!data) {
        return { ok: false, rejected: false, error: 'Unexpected response from Gammal verify API.' };
      }
      const isValid =
        data.valid === true || data.ok === true || String(data.status || '').toLowerCase() === 'success';
      if (!resp.ok || !isValid) {
        return {
          ok: false,
          rejected: true,
          error: String(data.error || data.message || 'Payment token verification failed.'),
        };
      }
      return { ok: true, payload: normalizeGammalPayload(data) };
    } catch {
      return { ok: false, rejected: false, error: 'Could not reach Gammal Tech verification API.' };
    }
  }

  function resolveOriginFromRequest(req: Request): string {
    const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
      .split(',')[0]
      .trim()
      .replace(/[^a-zA-Z0-9.\-:]/g, '');
    const scheme =
      !hostHeader.startsWith('localhost') && !hostHeader.startsWith('127.0.0.1') ? 'https' : protoHeader || 'http';
    return `${scheme}://${hostHeader || 'localhost:3000'}`;
  }

  function settleGammalInvoiceNode(
    store: StoreData,
    invoice: InvoiceRecord,
    payload: GammalVerifiedTokenPayload,
    reviewedBy: string,
    auditAction: string,
    req?: Request
  ):
    | { ok: true; already_processed: boolean; payment: PaymentSubmission; invoice: InvoiceRecord }
    | { ok: false; statusCode: number; error: string } {
    const evaluation = evaluateGammalSettlement({
      invoiceAmountUsd: invoice.amount_usd,
      invoiceStatus: invoice.status,
      verifiedTxn: payload.txn,
      verifiedAmount: payload.amount,
      verifiedCurrency: payload.currency,
      existingPaymentReferences: store.payments
        .filter((p) => p.status === 'approved')
        .map((p) => p.reference),
    });

    if (evaluation.action === 'reject') {
      if (evaluation.code === 'underpaid_usd') {
        recordAudit(
          store,
          invoice.customer_email,
          'gammal_amount_mismatch',
          'invoice',
          invoice.invoice_number,
          getCustomerWorkspaceName(store, invoice.customer_email),
          {
            txn: payload.txn,
            paid_amount: payload.amount,
            currency: payload.currency,
            expected_usd: invoice.amount_usd,
          }
        );
        saveStore(store);
      }
      return { ok: false, statusCode: 400, error: evaluation.reason };
    }

    if (evaluation.action === 'already_processed') {
      const existing =
        store.payments.find((p) => p.reference === evaluation.txn && p.status === 'approved') ||
        store.payments.find((p) => p.invoice_id === invoice.id && p.status === 'approved') || {
          id: 'pay-existing',
          invoice_id: invoice.id,
          invoice_number: invoice.invoice_number,
          customer_email: invoice.customer_email,
          method: 'gammal_tech',
          reference: evaluation.txn,
          amount_usd: invoice.amount_usd,
          status: 'approved' as const,
          reviewed_by: reviewedBy,
          reviewed_at: invoice.created_at,
          submitted_at: invoice.created_at,
        };
      return { ok: true, already_processed: true, payment: existing, invoice };
    }

    const now = new Date().toISOString();
    const payment: PaymentSubmission = {
      id: 'pay-' + crypto.randomUUID().slice(0, 8),
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_email: invoice.customer_email,
      method: 'gammal_tech',
      reference: evaluation.txn,
      amount_usd: invoice.amount_usd,
      status: 'approved',
      reviewed_by: reviewedBy,
      reviewed_at: now,
      submitted_at: now,
    };
    invoice.status = 'paid';
    store.payments.unshift(payment);
    const linkedCaseGammal = store.cases.find((c) => c.id === invoice.case_id);
    if (linkedCaseGammal) {
      linkedCaseGammal.updated_at = now;
      linkedCaseGammal.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'payment_confirmed',
        message: `Gammal Tech payment confirmed (${evaluation.txn}) for ${invoice.invoice_number} — case unlocked for staff processing.`,
        visibility: 'customer',
        created_at: now,
      });
      pushCustomerEvent(linkedCaseGammal.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(linkedCaseGammal),
      });
    }
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: invoice.customer_email,
      title: `Gammal Tech payment settled for ${invoice.invoice_number}`,
      body: `Online payment (${evaluation.txn}) verified via Gammal Tech for $${invoice.amount_usd}. Your case is unlocked for staff processing.`,
      read: false,
      created_at: now,
    });
    recordAudit(
      store,
      invoice.customer_email,
      auditAction,
      'payment',
      payment.id,
      getCustomerWorkspaceName(store, invoice.customer_email),
      {
        invoice_number: invoice.invoice_number,
        amount_usd: invoice.amount_usd,
        gateway_amount: payload.amount,
        gateway_currency: payload.currency,
        reference: evaluation.txn,
        verified_by: reviewedBy,
      }
    );
    saveStore(store);
    dispatchTransactionalEmail(
      [invoice.customer_email],
      buildClientPaymentDecisionEmail({
        decision: 'approved',
        invoiceNumber: invoice.invoice_number,
        caseNumber: linkedCaseGammal?.case_number || invoice.case_number,
        reference: payment.reference,
        method: payment.method,
        paymentType: 'full',
        amountUsd: payment.amount_usd,
        remainingBalanceUsd: 0,
        appBaseUrl: detectAppBaseUrl(req),
      })
    );
    return { ok: true, already_processed: false, payment, invoice };
  }

  app.get('/api/billing/gammal/config', async (req, res) => {
    const projectId = normalizeGammalProjectId(String(process.env.GAMMAL_PROJECT_ID || ''));
    const currency = String(process.env.GAMMAL_CURRENCY || 'USD').trim().toUpperCase() || 'EGP';
    const noFees = ['true', '1', 'yes'].includes(
      String(process.env.GAMMAL_NO_FEES || '').trim().toLowerCase()
    );
    const publicKeyUrl =
      String(process.env.GAMMAL_PUBLIC_KEY_URL || GAMMAL_DEFAULT_PUBLIC_KEY_URL).trim() ||
      GAMMAL_DEFAULT_PUBLIC_KEY_URL;
    const verifyUrl =
      String(process.env.GAMMAL_VERIFY_URL || GAMMAL_DEFAULT_VERIFY_URL).trim() ||
      GAMMAL_DEFAULT_VERIFY_URL;
    const publicKeyPem = projectId ? (await fetchGammalPublicKeyPem(2000)) || '' : '';
    const origin = resolveOriginFromRequest(req);
    const setup = buildGammalDashboardSetupValues(origin);
    const store = loadStore();
    const controls = getStoreSystemControls(store);
    res.json({
      ok: true,
      configured: projectId !== '',
      enabled: controls.payment_methods.gammal_tech,
      project_id: projectId,
      currency,
      no_fees: noFees,
      public_key: publicKeyPem,
      public_key_url: publicKeyUrl,
      verify_url: verifyUrl,
      setup: {
        project_name: setup.projectName,
        public_project_name: setup.publicProjectName,
        primary_domain: setup.primaryDomain,
        www_domain: setup.wwwDomain,
        verification_file_name: setup.verificationFileName,
        verification_file_url: setup.verificationFileUrl,
        login_callback_url: setup.loginCallbackUrl,
        payment_callback_url: setup.paymentCallbackUrl,
        webhook_url: setup.webhookUrl,
      },
    });
  });

  app.post('/api/billing/gammal/checkout', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const projectId = normalizeGammalProjectId(String(process.env.GAMMAL_PROJECT_ID || ''));
    if (!projectId) {
      res.status(503).json({
        error:
          'Gammal Tech payment gateway is not configured yet. Set GAMMAL_PROJECT_ID in environment or config.local.php.',
      });
      return;
    }

    const controls = getStoreSystemControls(store);
    if (!controls.payment_methods.gammal_tech) {
      recordAudit(
        store,
        user.email,
        'payment_method_disabled_blocked',
        'payment',
        String(req.body?.invoice_id || 'gammal_tech'),
        getCustomerWorkspaceName(store, user.email),
        { attempted_method: 'gammal_tech' },
        { actorRole: user.role, category: 'payment_billing', severity: 'warning', outcome: 'denied' }
      );
      saveStore(store);
      res.status(403).json({
        error: 'Gammal Tech payment gateway is currently disabled by Core Administration.',
        code: 'PAYMENT_METHOD_DISABLED',
      });
      return;
    }

    const { invoice_id } = req.body || {};
    const invoice = store.invoices.find(
      (i) => i.id === invoice_id && i.customer_email.toLowerCase() === user.email.toLowerCase()
    );
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    if (invoice.status === 'paid') {
      res.status(400).json({ error: 'This invoice is already paid.' });
      return;
    }

    const currency = String(process.env.GAMMAL_CURRENCY || 'USD').trim().toUpperCase() || 'USD';
    const noFees = ['true', '1', 'yes'].includes(
      String(process.env.GAMMAL_NO_FEES || '').trim().toLowerCase()
    );
    const origin = resolveOriginFromRequest(req);
    const callbackUrl = `${origin}/payment-success?invoice_id=${encodeURIComponent(invoice.id)}`;
    const checkoutUrl = buildGammalCheckoutUrl({
      projectId,
      amount: invoice.amount_usd,
      description: `Full Remove Invoice ${invoice.invoice_number}`,
      currency,
      noFees,
      callbackUrl,
    });

    recordAudit(
      store,
      user.email,
      'gammal_checkout_initiated',
      'invoice',
      invoice.invoice_number,
      getCustomerWorkspaceName(store, user.email),
      { invoice_id: invoice.id, amount_usd: invoice.amount_usd, currency }
    );
    saveStore(store);

    res.json({
      ok: true,
      project_id: projectId,
      currency,
      no_fees: noFees,
      checkout_url: checkoutUrl,
      callback_url: callbackUrl,
      invoice,
    });
  });

  app.post('/api/billing/gammal/verify', async (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;

    const { payment_token = '', invoice_id = '' } = req.body || {};
    const token = String(payment_token).trim();
    if (!token) {
      res.status(400).json({ error: 'Missing payment_token from Gammal Tech callback.' });
      return;
    }

    const pem = await fetchGammalPublicKeyPem();
    let verifiedPayload: GammalVerifiedTokenPayload | null = null;

    if (pem) {
      const localVerify = verifyGammalRs256Jwt({ token, publicKeyPem: pem });
      if (!localVerify.ok) {
        res.status(401).json({ error: localVerify.error });
        return;
      }
      verifiedPayload = localVerify.payload;

      if (!process.env.GAMMAL_PUBLIC_KEY_PEM) {
        const remote = await remoteVerifyGammalToken(token);
        if (!remote.ok && remote.rejected) {
          res.status(401).json({ error: remote.error });
          return;
        }
      }
    } else {
      const remote = await remoteVerifyGammalToken(token);
      if (!remote.ok) {
        res.status(401).json({ error: remote.error });
        return;
      }
      verifiedPayload = remote.payload;
    }

    const emailLower = user.email.toLowerCase();
    let invoice = invoice_id
      ? store.invoices.find(
          (i) => i.id === String(invoice_id) && i.customer_email.toLowerCase() === emailLower
        )
      : undefined;

    if (!invoice) {
      const invNum = extractInvoiceNumberFromText(verifiedPayload.desc);
      if (invNum) {
        invoice = store.invoices.find(
          (i) => i.invoice_number.toUpperCase() === invNum && i.customer_email.toLowerCase() === emailLower
        );
      }
    }

    if (!invoice) {
      res.status(404).json({ error: 'Matching customer invoice not found for this payment token.' });
      return;
    }

    const settled = settleGammalInvoiceNode(
      store,
      invoice,
      verifiedPayload,
      'gammal-tech',
      'payment_gammal_settled',
      req
    );
    if (!settled.ok) {
      res.status(settled.statusCode).json({ error: settled.error });
      return;
    }

    res.json({
      ok: true,
      already_processed: settled.already_processed,
      payment: settled.payment,
      invoice: settled.invoice,
    });
  });

  app.post('/api/gammal-webhook', async (req, res) => {
    const token = String((req.body && (req.body.payment_token || req.body.token)) || '').trim();
    if (!token) {
      res.status(400).json({ ok: false, error: 'Missing payment_token in webhook payload.' });
      return;
    }

    const pem = await fetchGammalPublicKeyPem();
    if (!pem) {
      res.status(503).json({ ok: false, error: 'Gammal Tech RSA public key unavailable.' });
      return;
    }

    const verified = verifyGammalRs256Jwt({ token, publicKeyPem: pem });
    if (!verified.ok) {
      res.status(401).json({ ok: false, code: verified.code, error: verified.error });
      return;
    }

    const payload = verified.payload;
    if (!payload.txn) {
      res.status(400).json({ ok: false, error: 'Webhook token is missing txn identifier.' });
      return;
    }

    const store = loadStore();
    const existingPay = store.payments.find(
      (p) => p.reference === payload.txn && p.status === 'approved'
    );
    if (existingPay) {
      res.json({
        ok: true,
        status: 'already_processed',
        txn: payload.txn,
        invoice_number: existingPay.invoice_number,
      });
      return;
    }

    let invoice: InvoiceRecord | undefined;
    const invNum = extractInvoiceNumberFromText(payload.desc);
    if (invNum) {
      invoice = store.invoices.find((i) => i.invoice_number.toUpperCase() === invNum);
    }
    if (!invoice && payload.email && payload.amount > 0) {
      const matches = store.invoices.filter(
        (i) =>
          i.customer_email.toLowerCase() === payload.email &&
          i.status !== 'paid' &&
          Math.abs(i.amount_usd - payload.amount) < 0.02
      );
      if (matches.length === 1) {
        invoice = matches[0];
      }
    }

    if (!invoice) {
      res.status(404).json({ ok: false, error: 'No matching invoice found for verified webhook token.' });
      return;
    }

    const settled = settleGammalInvoiceNode(
      store,
      invoice,
      payload,
      'gammal-webhook',
      'payment_gammal_webhook_settled',
      req
    );
    if (!settled.ok) {
      res.status(settled.statusCode).json({ ok: false, error: settled.error });
      return;
    }

    res.json({
      ok: true,
      status: settled.already_processed ? 'already_processed' : 'settled',
      txn: payload.txn,
      invoice_number: settled.invoice.invoice_number,
    });
  });

  app.post('/api/support', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const { subject = '', category = 'general', priority = 'normal', message = '' } =
      req.body || {};
    if (!String(subject).trim() || !String(message).trim()) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: 'sup-' + crypto.randomUUID().slice(0, 8),
      ticket_number: `SUP-${410 + store.supportTickets.length}`,
      customer_email: user.email,
      subject: String(subject).trim(),
      category: String(category),
      priority: String(priority),
      status: 'open',
      created_at: now,
      updated_at: now,
      messages: [
        {
          id: 'smsg-' + crypto.randomUUID().slice(0, 8),
          sender_role: 'customer',
          sender_email: user.email,
          message: String(message).trim(),
          created_at: now,
        },
      ],
    };
    store.supportTickets.unshift(ticket);
    recordAudit(
      store,
      user.email,
      'support_ticket_opened',
      'support',
      ticket.ticket_number,
      getCustomerWorkspaceName(store, user.email),
      { category: ticket.category, priority: ticket.priority }
    );
    saveStore(store);
    res.json({ ok: true, ticket });
  });

  app.post('/api/support/:id/reply', (req, res) => {
    const store = loadStore();
    const user = requireActiveUser(req, res, store);
    if (!user) return;
    const ticket = store.supportTickets.find((t) => t.id === req.params.id);
    if (!ticket || (ticket.customer_email !== user.email && user.role === 'customer')) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    const message = String(req.body?.message || '').trim();
    if (!message) {
      res.status(400).json({ error: 'Reply message cannot be empty.' });
      return;
    }
    const now = new Date().toISOString();
    ticket.messages.push({
      id: 'smsg-' + crypto.randomUUID().slice(0, 8),
      sender_role: user.role === 'customer' ? 'customer' : 'staff',
      sender_email: user.email,
      message,
      created_at: now,
    });
    ticket.status = user.role === 'customer' ? 'open' : 'awaiting_customer';
    ticket.updated_at = now;
    if (user.role !== 'customer') {
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: ticket.customer_email,
        title: `Support reply on ${ticket.ticket_number}`,
        body: message.slice(0, 140),
        read: false,
        created_at: now,
      });
    }
    recordAudit(
      store,
      user.email,
      user.role === 'customer' ? 'support_customer_reply' : 'support_staff_reply',
      'support',
      ticket.ticket_number,
      getCustomerWorkspaceName(store, ticket.customer_email)
    );
    saveStore(store);
    res.json({ ok: true, ticket });
  });

  // Staff Operations API
  function requireStaff(req: Request, res: Response, store: StoreData): UserAccount | null {
    const user = getSessionUser(req, store);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    if (!['owner', 'admin', 'analyst', 'viewer'].includes(user.role)) {
      res.status(403).json({ error: 'Staff authorization required.' });
      return null;
    }
    return user;
  }

  app.get('/api/staff/workspace', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const stats = computeCaseStats(store.cases);
    const customer_kyc: Record<string, ReturnType<typeof formatKycSummary>> = {};
    for (const u of Object.values(store.users)) {
      if (u && u.role === 'customer') {
        customer_kyc[u.email.toLowerCase()] = formatKycSummary(u);
      }
    }
    res.json({
      organization: { name: 'Full Remove Operations' },
      current_role: user.role,
      user: formatUserForClient(user),
      totals: {
        total: stats.total,
        open: stats.inProgress,
        needs_information: stats.needsAttention,
        resolved: stats.resolved,
      },
      cases: store.cases,
      inquiries: store.inquiries,
      staff: store.staffMembers,
      invitations: store.invitations,
      invoices: store.invoices,
      payments: store.payments,
      customer_kyc,
    });
  });

  app.post('/api/staff/kyc-review', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Viewers cannot modify customer KYC verification status.' });
      return;
    }
    const targetEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!validateEmail(targetEmail)) {
      res.status(400).json({ error: 'Valid customer email is required.' });
      return;
    }
    const targetUser =
      Object.values(store.users).find((u) => u.email.toLowerCase() === targetEmail) || null;
    if (!targetUser) {
      res.status(404).json({ error: 'Customer account not found.' });
      return;
    }
    const rawStatus = String(req.body?.kyc_status || '').trim().toLowerCase();
    if (rawStatus !== 'pending' && rawStatus !== 'verified' && rawStatus !== 'rejected') {
      res.status(400).json({ error: 'KYC status must be pending, verified, or rejected.' });
      return;
    }
    const nextStatus = rawStatus as KycVerificationStatus;
    const prevStatus = normalizeKycStatus(targetUser.kyc_status);
    const kycNote = String(req.body?.kyc_note || '').trim().slice(0, 500);
    const now = new Date().toISOString();

    targetUser.kyc_status = nextStatus;
    targetUser.kyc_note = kycNote || undefined;
    targetUser.kyc_reviewed_by = user.email;
    targetUser.kyc_reviewed_at = now;
    store.users[targetUser.email] = targetUser;

    const statusLabel =
      nextStatus === 'verified'
        ? 'verified'
        : nextStatus === 'rejected'
          ? 'rejected'
          : 'returned to pending review';
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: targetUser.email,
      title: `Identity verification ${statusLabel}`,
      body:
        kycNote ||
        (nextStatus === 'verified'
          ? 'Your identity document and verification photo have been verified by our compliance team.'
          : nextStatus === 'rejected'
            ? 'Your KYC verification documents could not be accepted. Please upload clearer files in the Account tab.'
            : 'Your KYC verification status has been returned to pending review.'),
      read: false,
      created_at: now,
    });
    pushCustomerEvent(targetUser.email, { type: 'workspace:refresh' });

    recordAudit(
      store,
      user.email,
      `customer_kyc_${nextStatus}`,
      'customer',
      targetUser.email,
      getCustomerWorkspaceName(store, targetUser.email),
      {
        previous_kyc_status: prevStatus,
        new_kyc_status: nextStatus,
        kyc_note: kycNote,
      },
      {
        actorRole: user.role,
        category: 'security_role',
        severity: nextStatus === 'rejected' ? 'warning' : 'info',
      }
    );
    saveStore(store);
    res.json({ ok: true, kyc: formatKycSummary(targetUser) });
  });

  app.get('/api/staff/audit-activity', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;

    const rawDays = Number(req.query.days ?? 30);
    const windowDays = Number.isFinite(rawDays) ? Math.max(7, Math.min(90, Math.round(rawDays))) : 30;
    const category = String(req.query.category || 'all').trim().toLowerCase() || 'all';
    const rawSearch = String(req.query.q || '').trim();

    const endUtc = new Date();
    const endDayMidnightMs = Date.UTC(
      endUtc.getUTCFullYear(),
      endUtc.getUTCMonth(),
      endUtc.getUTCDate()
    );
    const windowStartMs = endDayMidnightMs - (windowDays - 1) * 86400000;

    const actorDisplayNames: Record<string, string> = {};
    for (const u of Object.values(store.users)) {
      if (u?.email && u?.name) actorDisplayNames[u.email.toLowerCase()] = u.name;
    }
    for (const s of store.staffMembers) {
      if (s?.email && s?.display_name) actorDisplayNames[s.email.toLowerCase()] = s.display_name;
    }

    const sanitizedWindow = store.auditLog
      .filter((ev) => {
        const ms = new Date(ev.created_at).getTime();
        return !Number.isNaN(ms) && ms >= windowStartMs;
      })
      .map((ev) => sanitizeAuditEntryForStaff(ev));

    const filteredEntries = filterStaffAuditEntriesByActorOrAction(sanitizedWindow, {
      query: rawSearch,
      category,
      actorDisplayNames,
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const series = buildThirtyDayAuditSeries(filteredEntries as AuditEventRecord[], {
      windowDays,
      category,
    });

    const categories = Array.from(
      new Set(sanitizedWindow.map((ev) => resolveAuditEventCategoryKey(ev)))
    ).sort();

    res.json({
      ok: true,
      windowDays,
      category,
      categories,
      days: series.days,
      entries: filteredEntries.slice(0, 500),
      summary: series.summary,
    });
  });

  app.post('/api/staff/cases/bulk-action', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Read-only role cannot modify cases.' });
      return;
    }

    const rawIds: unknown[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ids = Array.from(
      new Set(
        rawIds
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim())
      )
    ).slice(0, 50);

    const action = String(req.body?.action || '').trim();
    if (ids.length === 0) {
      res.status(400).json({ error: 'Select at least one case first.' });
      return;
    }
    if (!['assign_self', 'start_review', 'toggle_monitor'].includes(action)) {
      res.status(400).json({ error: 'Unsupported bulk case action.' });
      return;
    }

    const now = new Date().toISOString();
    let updatedCount = 0;
    let skippedUnpaidCount = 0;

    for (const caseId of ids) {
      const target = store.cases.find((c) => c.id === caseId);
      if (!target) continue;

      if (action === 'assign_self') {
        target.assigned_to = user.email;
        target.updated_at = now;
        target.activity.push({
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: 'analyst_assigned',
          message: `Assigned to analyst ${user.email} (bulk action).`,
          visibility: 'staff',
          created_at: now,
        });
        updatedCount++;
      } else if (action === 'start_review') {
        const gate = checkStaffProcessingPaymentGate(
          target,
          'start_review',
          store.invoices,
          store.payments,
          'action'
        );
        if (!gate.allowed) {
          skippedUnpaidCount++;
          continue;
        }
        const nextStatus = applyCaseTransition(target.status, 'start_review');
        if (!nextStatus) continue;
        target.status = nextStatus;
        target.updated_at = now;
        target.activity.push({
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: nextStatus,
          message: 'Case status updated to reviewing.',
          visibility: 'customer',
          created_at: now,
        });
        updatedCount++;
      } else if (action === 'toggle_monitor') {
        const nextMonitor = !target.monitoring_enabled;
        target.monitoring_enabled = nextMonitor;
        if (nextMonitor) target.last_monitored_at = now;
        target.updated_at = now;
        target.activity.push({
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: 'watchlist_monitor',
          message: nextMonitor
            ? 'Automated URL watchlist monitoring enabled.'
            : 'Automated URL watchlist monitoring paused.',
          visibility: 'customer',
          created_at: now,
        });
        updatedCount++;
      }

      pushCustomerEvent(target.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(target),
      });
    }

    if (updatedCount > 0) {
      recordAudit(
        store,
        user.email,
        `bulk_${action}`,
        'case',
        `${updatedCount} cases`,
        'Staff Queue',
        { case_ids: ids, updated_count: updatedCount, skipped_unpaid_count: skippedUnpaidCount }
      );
      saveStore(store);
    }

    if (action === 'start_review' && updatedCount === 0 && skippedUnpaidCount > 0) {
      res.status(409).json({
        error: 'Selected case(s) cannot start processing until client invoice payment is settled.',
        code: 'PAYMENT_REQUIRED',
        skipped_unpaid_count: skippedUnpaidCount,
      });
      return;
    }

    res.json({
      ok: true,
      updated_count: updatedCount,
      skipped_unpaid_count: skippedUnpaidCount,
      cases: store.cases,
    });
  });

  app.post('/api/staff/cases/:id/action', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Read-only role cannot modify cases.' });
      return;
    }
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const { action, message = '' } = req.body || {};
    const now = new Date().toISOString();

    if (action === 'toggle_monitor') {
      const nextMonitor =
        typeof req.body?.enabled === 'boolean' ? req.body.enabled : !target.monitoring_enabled;
      target.monitoring_enabled = nextMonitor;
      if (nextMonitor) {
        target.last_monitored_at = now;
      }
      target.updated_at = now;
      const summary = nextMonitor
        ? 'Automated URL watchlist monitoring enabled.'
        : 'Automated URL watchlist monitoring paused.';
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'watchlist_monitor',
        message: summary,
        visibility: 'customer',
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        nextMonitor ? 'case_monitor_enabled' : 'case_monitor_paused',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email)
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(target),
      });
      res.json({ ok: true, case: target, message: summary });
      return;
    }

    if (action === 'assign') {
      const assignee = String(req.body?.assignee || '').trim().toLowerCase();
      target.assigned_to = assignee || undefined;
      target.updated_at = now;
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'analyst_assigned',
        message: assignee ? `Assigned to analyst ${assignee}.` : 'Case returned to unassigned triage pool.',
        visibility: 'staff',
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        'case_assigned',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { assigned_to: assignee || 'unassigned' }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      res.json({ ok: true, case: target, message: assignee ? `Assigned to ${assignee}` : 'Unassigned' });
      return;
    }

    if (action === 'internal_note') {
      if (!String(message).trim()) {
        res.status(400).json({ error: 'Note text is required.' });
        return;
      }
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'internal_note',
        message: String(message).trim(),
        visibility: 'staff',
        created_at: now,
      });
      target.updated_at = now;
      recordAudit(
        store,
        user.email,
        'case_internal_note',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email)
      );
      saveStore(store);
      res.json({ ok: true, case: target, message: 'Internal note saved.' });
      return;
    }

    if (action === 'reply_customer') {
      if (!String(message).trim()) {
        res.status(400).json({ error: 'Reply text is required.' });
        return;
      }
      target.messages.push({
        id: 'msg-' + crypto.randomUUID().slice(0, 8),
        sender_role: 'staff',
        sender_email: user.email,
        message: String(message).trim(),
        created_at: now,
      });
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `New team reply on ${target.case_number}`,
        body: String(message).trim().slice(0, 140),
        read: false,
        created_at: now,
      });
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      target.updated_at = now;
      recordAudit(
        store,
        user.email,
        'case_customer_reply',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email)
      );
      saveStore(store);
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientStaffReplyEmail({
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          senderEmail: user.email,
          message: String(message).trim(),
          sentAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
      res.json({ ok: true, case: target, message: 'Reply sent to customer.' });
      return;
    }

    if (action === 'issue_certificate') {
      const wf = evaluateCaseWorkflowPipeline(target, store.invoices, store.payments);
      if (!wf.paymentCleared) {
        res.status(409).json({
          error: 'Client invoice payment is required before issuing a Final Removal Certificate.',
          code: 'PAYMENT_REQUIRED',
          invoice_number: wf.invoiceNumber,
        });
        return;
      }
      const sealCode = computeVerificationSealCode(target.case_number);
      const cleanNote = String(message).trim();
      const certMsg = cleanNote
        ? `Final Removal Certificate issued (${sealCode}): ${cleanNote}`
        : `Official Final Removal Certificate issued and emailed (${sealCode}).`;
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'certificate_issued',
        message: certMsg,
        visibility: 'customer',
        created_at: now,
      });
      target.updated_at = now;
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `Final Removal Certificate issued · ${target.case_number}`,
        body: certMsg,
        read: false,
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        'final_certificate_issued',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { seal_code: sealCode, note: cleanNote }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientCaseResolutionOrCertificateEmail({
          eventKind: 'certificate_issued',
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          sourceUrl: target.source_url,
          status: target.status,
          diagnosticNote: certMsg,
          verificationSealCode: sealCode,
          updatedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
      res.json({ ok: true, case: target, message: certMsg, seal_code: sealCode });
      return;
    }

    const gate = checkStaffProcessingPaymentGate(
      target,
      String(action || ''),
      store.invoices,
      store.payments,
      'action'
    );
    if (!gate.allowed) {
      res.status(409).json({
        error: gate.error || 'Client invoice payment is required before staff can process this case.',
        code: gate.code || 'PAYMENT_REQUIRED',
        invoice_number: gate.invoiceNumber,
      });
      return;
    }

    const nextStatus: CaseStatus | null = applyCaseTransition(
      target.status,
      action as CaseActionType
    );
    if (!nextStatus) {
      res.status(400).json({ error: 'Invalid status transition for this case.' });
      return;
    }
    target.status = nextStatus;
    target.updated_at = now;
    const summary =
      action === 'request_information' && String(message).trim()
        ? `Staff requested information: ${String(message).trim()}`
        : action === 'finish_process'
          ? String(message).trim()
            ? `Process finished and case resolved: ${String(message).trim()}`
            : 'Staff finished processing and marked the case resolved.'
          : `Case status updated to ${nextStatus.replaceAll('_', ' ')}.`;
    target.activity.push({
      id: 'act-' + crypto.randomUUID().slice(0, 8),
      activity_type: nextStatus,
      message: summary,
      visibility: 'customer',
      created_at: now,
    });
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: target.customer_email,
      title: `Case ${target.case_number} updated`,
      body: summary,
      read: false,
      created_at: now,
    });
    pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
    pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    recordAudit(
      store,
      user.email,
      'case_status_updated',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { status: nextStatus, action }
    );
    saveStore(store);
    if (nextStatus === 'action_taken' || nextStatus === 'resolved' || nextStatus === 'closed') {
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientCaseResolutionOrCertificateEmail({
          eventKind: nextStatus === 'action_taken' ? 'content_removed' : 'case_resolved',
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          sourceUrl: target.source_url,
          status: target.status,
          diagnosticNote: summary,
          verificationSealCode: computeVerificationSealCode(target.case_number),
          updatedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
    }
    res.json({ ok: true, case: target, message: summary });
  });

  app.post('/api/staff/cases/:id/submissions', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const {
      platform = '',
      submission_channel = 'web_form',
      status = 'submitted',
      external_reference = '',
      response_summary = '',
    } = req.body || {};
    if (!String(platform).trim()) {
      res.status(400).json({ error: 'Platform name is required.' });
      return;
    }
    const now = new Date().toISOString();
    target.submissions.push({
      id: 'sub-' + crypto.randomUUID().slice(0, 8),
      platform: String(platform).trim(),
      submission_channel,
      status,
      external_reference: String(external_reference).trim() || undefined,
      response_summary: String(response_summary).trim() || undefined,
      submitted_at: now,
    });
    target.updated_at = now;
    recordAudit(
      store,
      user.email,
      'platform_submission_logged',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { platform, external_reference }
    );
    saveStore(store);
    pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
    pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    res.json({ ok: true, case: target });
  });

  app.post('/api/staff/cases/:id/verifications', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const { result = 'confirmed_removed', checked_url = '', notes = '' } = req.body || {};
    if (!String(checked_url).trim()) {
      res.status(400).json({ error: 'Checked URL is required.' });
      return;
    }
    const now = new Date().toISOString();
    target.verifications.push({
      id: 'ver-' + crypto.randomUUID().slice(0, 8),
      result,
      checked_url: String(checked_url).trim(),
      notes: String(notes).trim() || undefined,
      checked_at: now,
    });
    target.updated_at = now;
    recordAudit(
      store,
      user.email,
      'removal_verification_logged',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { result, checked_url }
    );
    const checkedClean = String(checked_url).trim();
    const notesClean = String(notes).trim();
    const verSummary =
      notesClean || `Live verification confirmed content removal on ${checkedClean}.`;
    if (result === 'confirmed_removed') {
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `Removal verified on ${target.case_number}`,
        body: verSummary,
        read: false,
        created_at: now,
      });
    }
    saveStore(store);
    pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
    pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    if (result === 'confirmed_removed') {
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientCaseResolutionOrCertificateEmail({
          eventKind: 'content_removed',
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          sourceUrl: checkedClean || target.source_url,
          status: target.status,
          diagnosticNote: verSummary,
          verificationSealCode: computeVerificationSealCode(target.case_number),
          updatedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
    }
    res.json({ ok: true, case: target });
  });

  app.post('/api/staff/cases/:id/check-url', async (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Case not found.' });
      return;
    }
    const checkedUrl = String(req.body?.checked_url || target.source_url || '').trim();
    const probe = await checkUrlAvailabilitySafe(checkedUrl);
    if (!probe.ok) {
      res.status(400).json({ error: probe.diagnostic_note });
      return;
    }
    const now = new Date().toISOString();
    const verification: VerificationCheckItem = {
      id: 'ver-' + crypto.randomUUID().slice(0, 8),
      result: probe.result,
      checked_url: checkedUrl,
      notes: probe.diagnostic_note,
      checked_at: now,
    };
    target.verifications.push(verification);
    target.updated_at = now;
    if (probe.result === 'confirmed_removed') {
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `Live check confirmed removal on ${target.case_number}`,
        body: probe.diagnostic_note,
        read: false,
        created_at: now,
      });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    }
    recordAudit(
      store,
      user.email,
      'removal_verification_checked',
      'case',
      target.case_number,
      getCustomerWorkspaceName(store, target.customer_email),
      { result: probe.result, http_status: probe.http_status, checked_url: checkedUrl }
    );
    saveStore(store);
    pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
    if (probe.result !== 'confirmed_removed') {
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
    }
    if (probe.result === 'confirmed_removed') {
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientCaseResolutionOrCertificateEmail({
          eventKind: 'content_removed',
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          sourceUrl: checkedUrl || target.source_url,
          status: target.status,
          diagnosticNote: probe.diagnostic_note,
          verificationSealCode: computeVerificationSealCode(target.case_number),
          updatedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
    }
    res.json({
      ok: true,
      verification,
      http_status: probe.http_status,
      diagnostic_note: probe.diagnostic_note,
      case: target,
    });
  });

  app.post('/api/staff/domain-intel', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip, 'domain_intel', 30, 60_000)) {
      res.status(429).json({ error: 'Too many lookup requests. Please wait a moment and try again.' });
      return;
    }

    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;

    let rawTarget = String(req.body?.target || req.body?.domain || req.body?.url || '').trim();
    const caseId = typeof req.body?.case_id === 'string' ? req.body.case_id.trim() : '';
    if (!rawTarget && caseId) {
      const matched = store.cases.find((c) => c.id === caseId);
      if (matched) rawTarget = matched.source_url;
    }

    const intel = await lookupDomainIntelSafe(rawTarget);
    if (!intel.ok) {
      res.status(400).json({ ok: false, error: intel.error || 'Invalid target domain.' });
      return;
    }

    recordAudit(
      store,
      user.email,
      'domain_intel_looked_up',
      'case',
      intel.registrableDomain || intel.domain,
      'Domain Intelligence',
      {
        domain: intel.domain,
        registrar: intel.registrarName,
        ip_asn: intel.ipAsn,
        abuse_emails: intel.allAbuseEmails,
      },
      { actorRole: user.role, category: 'case_workflow', severity: 'info', outcome: 'success' }
    );
    saveStore(store);

    res.json({ ok: true, intel });
  });

  async function executeWatchlistSweep(
    store: StoreData,
    actorEmail: string,
    targetIds?: string[],
    options: { sendEmailAlerts?: boolean; limit?: number } = {}
  ) {
    const safeLimit = Math.max(1, Math.min(50, Number(options.limit ?? 20) || 20));
    const sendEmailAlerts = options.sendEmailAlerts !== false;
    const smtpReady = sendEmailAlerts && isSmtpConfigured();

    const idSet =
      Array.isArray(targetIds) && targetIds.length > 0 ? new Set(targetIds.map(String)) : null;
    const watchedCases = store.cases
      .filter((c) => Boolean(c.monitoring_enabled) && (!idSet || idSet.has(c.id)))
      .slice(0, safeLimit);

    const now = new Date().toISOString();
    const results: Array<WatchlistSweepItemResult & { emailAlertSent: boolean }> = [];
    let emailsSentCount = 0;
    let emailErrorsCount = 0;

    const fallbackStaffEmails = store.staffMembers
      .filter((m) => m.status === 'active' && (m.role === 'owner' || m.role === 'admin'))
      .map((m) => m.email);

    for (let i = 0; i < watchedCases.length; i += 4) {
      const batch = watchedCases.slice(i, i + 4);
      const settled = await Promise.all(
        batch.map(async (c) => {
          const probe = await checkUrlAvailabilitySafe(c.source_url);
          return { c, probe };
        })
      );

      for (const { c, probe } of settled) {
        const previousStatus = c.status;
        const resultType = probe.result;
        const reappearedAlert = isReappearedSweepFinding(previousStatus, resultType);

        const verification: VerificationCheckItem = {
          id: 'ver-' + crypto.randomUUID().slice(0, 8),
          result: resultType,
          checked_url: c.source_url,
          notes: `[Watchlist sweep] ${probe.diagnostic_note}`,
          checked_at: now,
        };
        c.verifications.push(verification);
        c.last_monitored_at = now;
        c.updated_at = now;

        let caseEmailsSent = 0;
        if (reappearedAlert) {
          addAndPushNotification(store, {
            id: 'not-' + crypto.randomUUID().slice(0, 8),
            user_email: c.customer_email,
            title: `Watchlist alert on ${c.case_number}`,
            body: `Automated check detected the link may still be accessible (${probe.diagnostic_note}).`,
            read: false,
            created_at: now,
          });
          pushCustomerEvent(c.customer_email, { type: 'workspace:refresh' });

          if (smtpReady) {
            const emailPayload = buildReappearanceAlertEmail({
              caseNumber: c.case_number,
              title: c.title,
              platform: c.platform,
              sourceUrl: c.source_url,
              previousStatus,
              diagnosticNote: probe.diagnostic_note,
              checkedAt: now,
            });
            const recipients = resolveWatchlistAlertRecipients({
              customerEmail: c.customer_email,
              assignedTo: c.assigned_to,
              configuredAlertEmails: cleanEnv('ALERT_STAFF_EMAILS'),
              fallbackStaffEmails,
            });
            const deliveredRecipients: string[] = [];
            for (const recipient of recipients) {
              try {
                const sent = await sendEmailIfConfigured(
                  recipient,
                  emailPayload.subject,
                  emailPayload.html,
                  emailPayload.text
                );
                if (sent) {
                  emailsSentCount += 1;
                  caseEmailsSent += 1;
                  deliveredRecipients.push(recipient);
                }
              } catch (mailErr) {
                emailErrorsCount += 1;
                console.error(
                  `[Full Remove Cron Alert] Failed sending to ${recipient}:`,
                  mailErr instanceof Error ? mailErr.message : mailErr
                );
              }
            }
            if (caseEmailsSent > 0) {
              recordAudit(
                store,
                actorEmail,
                'watchlist_reappearance_alerted',
                'case',
                c.case_number,
                getCustomerWorkspaceName(store, c.customer_email),
                {
                  previous_status: previousStatus,
                  result: resultType,
                  http_status: probe.http_status,
                  emails_sent: caseEmailsSent,
                  recipients: deliveredRecipients,
                },
                { category: 'case_workflow', severity: 'warning', outcome: 'success' }
              );
            }
          }
        }

        pushCustomerEvent(c.customer_email, {
          type: 'case:updated',
          case: sanitizeCaseForCustomer(c),
        });

        results.push({
          caseId: c.id,
          caseNumber: c.case_number,
          previousStatus,
          checkedUrl: c.source_url,
          result: resultType,
          httpStatus: probe.http_status,
          diagnosticNote: probe.diagnostic_note,
          reappearedAlert,
          emailAlertSent: caseEmailsSent > 0,
        });
      }
    }

    const summary = {
      ...summarizeWatchlistSweep(results),
      emailsSentCount,
      emailErrorsCount,
      smtpConfigured: isSmtpConfigured(),
    };
    recordAudit(
      store,
      actorEmail,
      'watchlist_sweep_completed',
      'case',
      `${summary.checkedCount} watched links`,
      'Watchlist Monitor',
      { ...summary }
    );
    saveStore(store);

    return {
      summary,
      results,
      emails_sent: emailsSentCount,
      email_errors: emailErrorsCount,
      checked_at: now,
    };
  }

  app.post('/api/staff/watchlist/sweep', async (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Read-only role cannot run watchlist sweeps.' });
      return;
    }
    const targetIds = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((id: unknown): id is string => typeof id === 'string')
      : undefined;
    const sweep = await executeWatchlistSweep(store, user.email, targetIds, {
      sendEmailAlerts: true,
      limit: 20,
    });
    res.json({
      ok: true,
      ...sweep,
      cases: store.cases,
    });
  });

  app.all('/api/cron/watchlist-sweep', async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed.' });
      return;
    }

    const configuredSecret = cleanEnv('CRON_SECRET');
    if (!configuredSecret) {
      res.status(503).json({
        ok: false,
        error: 'Cron HTTP trigger is disabled until CRON_SECRET is configured.',
      });
      return;
    }

    const headerToken = String(req.headers['x-cron-token'] || '').trim();
    const authHeader = String(req.headers['authorization'] || '').trim();
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader);
    const providedToken = headerToken || (bearerMatch ? bearerMatch[1].trim() : '');

    const expectedBuf = Buffer.from(configuredSecret, 'utf8');
    const providedBuf = Buffer.from(providedToken, 'utf8');
    const valid =
      providedToken.length > 0 &&
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!valid) {
      const store = loadStore();
      recordAudit(
        store,
        getClientIp(req),
        'cron_auth_denied',
        'cron',
        'watchlist_sweep',
        'Watchlist Cron',
        { method: req.method },
        { actorRole: 'anonymous', category: 'security_role', severity: 'warning', outcome: 'denied' }
      );
      saveStore(store);
      res.status(403).json({
        ok: false,
        error: 'Invalid or missing X-Cron-Token / Authorization Bearer credential.',
      });
      return;
    }

    const parsedLimit = Number(req.query?.limit ?? 50);
    const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(50, Math.round(parsedLimit))) : 50;
    const store = loadStore();
    const sweep = await executeWatchlistSweep(store, 'cron@http', undefined, {
      sendEmailAlerts: true,
      limit,
    });
    res.json({
      ok: true,
      trigger: 'http',
      ...sweep,
    });
  });

  app.post('/api/staff/invitations', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const email = String(req.body?.email || '')
      .trim()
      .toLowerCase();
    const role = req.body?.role === 'admin' || req.body?.role === 'viewer' ? req.body.role : 'analyst';
    if (!validateEmail(email)) {
      res.status(400).json({ error: 'Valid staff email required.' });
      return;
    }
    const inv: StaffInvitation = {
      id: 'inv-' + crypto.randomUUID().slice(0, 8),
      invited_email: email,
      role,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    };
    store.invitations.unshift(inv);
    recordAudit(
      store,
      user.email,
      'staff_invitation_created',
      'staff_invitation',
      inv.invited_email,
      'Full Remove Operations',
      { role }
    );
    saveStore(store);
    res.json({ ok: true, invitation: inv });
  });

  app.post('/api/staff/team/:id/role', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const member = store.staffMembers.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if (req.body?.action === 'suspend') {
      member.status = 'suspended';
    } else if (req.body?.role) {
      member.role = req.body.role;
    }
    recordAudit(
      store,
      user.email,
      req.body?.action === 'suspend' ? 'staff_member_suspended' : 'staff_role_updated',
      'staff_member',
      member.email,
      'Full Remove Operations',
      { role: member.role, status: member.status }
    );
    saveStore(store);
    res.json({ ok: true, member });
  });

  function convertInquiryToCaseRecord(store: StoreData, inq: InquiryRecord, actorEmail: string): ProtectionCase {
    const now = new Date().toISOString();
    const customerEmail = inq.email.trim().toLowerCase();
    if (!store.users[customerEmail]) {
      store.users[customerEmail] = {
        email: customerEmail,
        name: inq.name,
        phone: '',
        workspace_name: `${inq.name} Protection`,
        access_status: 'active',
        role: 'customer',
        created_at: now,
      };
    }
    const nextNum = 1042 + store.cases.length;
    const interestLow = inq.interest.toLowerCase();
    const complaintType: ComplaintType = interestLow.includes('deepfake')
      ? 'deepfake'
      : interestLow.includes('extortion') || interestLow.includes('blackmail')
        ? 'extortion'
        : interestLow.includes('copyright') || interestLow.includes('image')
          ? 'copyright'
          : interestLow.includes('website') || interestLow.includes('impostor') || interestLow.includes('account')
            ? 'impersonation'
            : 'privacy';

    const newCase: ProtectionCase = {
      id: 'case-' + crypto.randomUUID().slice(0, 8),
      case_number: `FR-2026-${nextNum}`,
      customer_email: customerEmail,
      customer_name: inq.name,
      title: `${inq.interest} (${inq.name})`.slice(0, 120),
      platform: 'Submitted via Web Inquiry',
      source_url: 'https://www.fremove.com/intake-pending-url',
      complaint_type: complaintType,
      description: inq.message,
      status: 'reviewing',
      submitted_at: now,
      updated_at: now,
      evidence: [],
      activity: [
        {
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: 'reviewing',
          message: `Converted from public inquiry ${inq.id} by ${actorEmail}.`,
          visibility: 'customer',
          created_at: now,
        },
      ],
      messages: [],
      submissions: [],
      verifications: [],
    };
    store.cases.unshift(newCase);
    inq.status = 'converted';
    inq.converted_case_id = newCase.id;
    addAndPushNotification(store, {
      id: 'not-' + crypto.randomUUID().slice(0, 8),
      user_email: customerEmail,
      title: `Inquiry opened as ${newCase.case_number}`,
      body: `Our operations team opened case ${newCase.case_number} from your confidential inquiry.`,
      read: false,
      created_at: now,
    });
    pushCustomerEvent(customerEmail, { type: 'workspace:refresh' });
    recordAudit(
      store,
      actorEmail,
      'inquiry_converted_to_case',
      'case',
      newCase.case_number,
      getCustomerWorkspaceName(store, customerEmail),
      { inquiry_id: inq.id }
    );
    return newCase;
  }

  app.post('/api/staff/inquiries/:id/action', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;
    const inq = store.inquiries.find((i) => i.id === req.params.id);
    if (!inq) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const { action = 'mark_reviewed' } = req.body || {};
    if (action === 'convert_to_case') {
      if (inq.status === 'converted' && inq.converted_case_id) {
        const existing = store.cases.find((c) => c.id === inq.converted_case_id);
        res.json({ ok: true, inquiry: inq, case: existing });
        return;
      }
      const created = convertInquiryToCaseRecord(store, inq, user.email);
      saveStore(store);
      res.json({ ok: true, inquiry: inq, case: created });
      return;
    }
    inq.status = action === 'archive' ? 'archived' : 'reviewed';
    recordAudit(store, user.email, `inquiry_${inq.status}`, 'inquiry', inq.id, inq.name);
    saveStore(store);
    res.json({ ok: true, inquiry: inq });
  });

  // Central Admin Operations / Platform Control Center API
  const ALL_PLATFORM_SECTIONS = [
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

  function getCustomerWorkspaceName(store: StoreData, email: string): string {
    const u = store.users[email];
    return u?.workspace_name || u?.name || email;
  }

  function resolvePlatformRole(store: StoreData, user: UserAccount): PlatformRoleName {
    if (isCoreAdminEmail(user.email)) {
      return 'operations_admin';
    }
    const match = store.platformRoles.find(
      (r) => r.email.toLowerCase() === user.email.toLowerCase() && r.status === 'active'
    );
    if (match) return match.role;
    return user.role === 'owner' || user.role === 'admin' ? 'operations_admin' : 'case_manager';
  }

  const PLATFORM_VIEW_PERMISSION_MAP: Record<string, PlatformPermission> = {
    overview: 'overview',
    customers: 'customers',
    customer_profile: 'customers',
    payments: 'payments',
    cases: 'cases',
    case: 'cases',
    support: 'support',
    ticket: 'support',
    requests: 'requests',
    audit: 'audit',
    reports: 'reports',
    visitors: 'visitors',
    roles: 'roles',
  };

  app.get('/api/platform/operations', (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;

    const view = String(req.query.view || 'overview');
    const current_role = resolvePlatformRole(store, user);
    const actor = user.email;
    const sections = ALL_PLATFORM_SECTIONS.filter((sec) => {
      const perm = PLATFORM_VIEW_PERMISSION_MAP[sec];
      return perm ? hasPlatformPermission(current_role, perm) : false;
    });

    const requiredViewPerm = PLATFORM_VIEW_PERMISSION_MAP[view];
    if (!requiredViewPerm) {
      res.status(400).json({ error: 'Unknown platform operations view.' });
      return;
    }
    if (!hasPlatformPermission(current_role, requiredViewPerm)) {
      res.status(403).json({
        error: `Role "${current_role}" lacks permission "${requiredViewPerm}" for this section.`,
      });
      return;
    }

    const customerUsers = Object.values(store.users).filter((u) => u.role === 'customer');
    const customerEmails = customerUsers.map((u) => u.email);

    if (view === 'overview') {
      const ov = computePlatformOverview({
        customerEmails,
        cases: store.cases,
        tickets: store.supportTickets,
        requests: store.dataRequests,
        payments: store.payments,
      });
      const slaAttention = store.cases.filter((c) => {
        const sla = computeCaseSla(c);
        return sla.health === 'overdue' || sla.health === 'due_soon';
      }).length;
      const inquiriesNew = store.inquiries.filter((i) => !i.status || i.status === 'new').length;
      const securityPosture = evaluateSecurityPosture({
        runtime: 'node',
        isProductionEnv: IS_PRODUCTION,
        devLoginCodeEnabled: process.env.ALLOW_DEV_LOGIN_CODE !== 'false',
        smtpConfigured: isSmtpConfigured(),
        cronSecretConfigured: Boolean(cleanEnv('CRON_SECRET')),
        configLocalPresent: fs.existsSync(path.join(APP_ROOT, 'php-backend', 'config.local.php')),
      });
      res.json({
        current_role,
        actor,
        sections,
        overview: {
          organizations: ov.organizations,
          cases: { total: ov.casesTotal, open: ov.casesOpen, sla_attention: slaAttention },
          support: { total: ov.supportTotal, open: ov.supportOpen },
          requests: { total: ov.requestsTotal, open: ov.requestsOpen },
          pending_payments: ov.pendingPayments,
          inquiries_new: inquiriesNew,
        },
        security_posture: securityPosture,
        system_controls: getStoreSystemControls(store),
        can_manage_system_controls: canManageSystemControls(user.role, current_role),
        gammal_configured: Boolean(normalizeGammalProjectId(String(process.env.GAMMAL_PROJECT_ID || ''))),
        inquiries: store.inquiries,
        events: store.auditLog.slice(0, 50),
      });
      return;
    }

    if (view === 'customers') {
      const customers = customerUsers.map((u) => {
        const userCases = store.cases.filter((c) => c.customer_email === u.email);
        const userTickets = store.supportTickets.filter((t) => t.customer_email === u.email);
        const userInvoices = store.invoices.filter((i) => i.customer_email === u.email);
        const latestInv = userInvoices[0];
        return {
          organization_id: u.email,
          account_name: u.name || u.email,
          email: u.email,
          phone: u.phone || '',
          workspace_name: u.workspace_name || `${u.name || 'Customer'} Workspace`,
          plan_code: latestInv?.service_code || userCases[0]?.service_code || 'starter',
          subscription_status: latestInv ? latestInv.status : 'none',
          invoice_count: userInvoices.length,
          case_count: userCases.length,
          support_count: userTickets.length,
          registered_at: u.created_at,
          access_status: u.access_status || 'active',
          kyc_status: normalizeKycStatus(u.kyc_status),
          has_id_document_file: Boolean(u.id_document_vault_id),
          has_face_photo_file: Boolean(u.face_photo_vault_id),
        };
      });
      const attention = store.cases.filter((c) => c.status === 'needs_information').length;
      const activeSubs = customers.filter(
        (c) => c.subscription_status === 'paid' || c.subscription_status === 'pending_review'
      ).length;
      res.json({
        current_role,
        actor,
        sections,
        summary: {
          registered: customers.length,
          active_subscriptions: activeSubs,
          attention,
        },
        customers,
      });
      return;
    }

    if (view === 'payments') {
      const payments = store.payments.map((p) => {
        const u = store.users[p.customer_email];
        const inv = store.invoices.find((i) => i.id === p.invoice_id);
        return {
          id: p.id,
          invoice_id: p.invoice_id,
          invoice_number: p.invoice_number,
          plan_code: inv?.service_code || '',
          service_name: inv?.service_name || '',
          customer_reference: p.reference,
          organization_name: getCustomerWorkspaceName(store, p.customer_email),
          customer_name: u?.name || p.customer_email,
          customer_email: p.customer_email,
          phone_number: u?.phone || '',
          amount: p.amount_usd,
          currency: 'USD',
          method: p.method,
          status: p.status,
          invoice_status: inv?.status || 'unpaid',
          whatsapp_status: p.whatsapp_status || 'none',
          payment_type: p.payment_type || 'full',
          payment_link_id: p.payment_link_id || null,
          has_encrypted_receipt: Boolean(p.receipt_vault_id || p.has_encrypted_receipt),
          receipt_file_name: p.receipt_file_name || null,
          receipt_mime_type: p.receipt_mime_type || null,
          receipt_size_bytes: typeof p.receipt_size_bytes === 'number' ? p.receipt_size_bytes : null,
          receipt_sha256_preview: p.receipt_sha256_preview || null,
          admin_note: p.admin_note || '',
          reviewed_by: p.reviewed_by || '',
          reviewed_at: p.reviewed_at || '',
          created_at: p.submitted_at,
        };
      });
      res.json({
        current_role,
        actor,
        account_role: user.role,
        can_manage_wallets: canManageClinicWallets(user.role),
        can_manage_system_controls: canManageSystemControls(user.role, current_role),
        wallets: store.clinicWallets || { ...DEFAULT_CLINIC_WALLETS },
        system_controls: getStoreSystemControls(store),
        gammal_configured: Boolean(normalizeGammalProjectId(String(process.env.GAMMAL_PROJECT_ID || ''))),
        sections,
        payments,
      });
      return;
    }

    if (view === 'customer_profile') {
      const id = String(req.query.id || '');
      const pay = store.payments.find((p) => p.id === id);
      const email = pay?.customer_email || id;
      const u = store.users[email];
      if (!u) {
        res.status(404).json({ error: 'Customer profile not found.' });
        return;
      }
      res.json({
        current_role,
        actor,
        sections,
        customer: {
          ...formatKycSummary(u),
          full_name: u.name,
          phone_number: u.phone,
          workspace_name: getCustomerWorkspaceName(store, u.email),
          access_status: u.access_status || 'active',
          profile_created_at: u.created_at,
          profile_updated_at: u.id_document_uploaded_at || u.created_at,
          identity_document_name: u.id_document_name || '',
          identity_photo_name: u.face_photo_name || '',
        },
      });
      return;
    }

    if (view === 'cases') {
      const orgFilter = String(req.query.organization_id || '').trim().toLowerCase();
      const filteredCases = orgFilter
        ? store.cases.filter((c) => c.customer_email.toLowerCase() === orgFilter)
        : store.cases;
      const cases = filteredCases.map((c) => {
        const inv = store.invoices.find((i) => i.case_id === c.id);
        const pay = inv ? store.payments.find((p) => p.invoice_id === inv.id) : undefined;
        const wf = evaluateCaseWorkflowPipeline(c, store.invoices, store.payments);
        return {
          ...c,
          organization_name: getCustomerWorkspaceName(store, c.customer_email),
          invoice_id: inv?.id || null,
          invoice_number: inv?.invoice_number || null,
          invoice_status: inv?.status || null,
          invoice_amount_usd: inv?.amount_usd || 0,
          approved_paid_usd: wf.approvedPaidUsd,
          payment_cleared: wf.paymentCleared,
          payment_pending_review: wf.paymentPendingReview,
          payment_id: pay?.id || null,
          payment_status: pay?.status || null,
          last_activity_at: c.updated_at,
        };
      });
      res.json({
        current_role,
        actor,
        sections,
        system_controls: getStoreSystemControls(store),
        can_manage_system_controls: canManageSystemControls(user.role, current_role),
        cases,
      });
      return;
    }

    if (view === 'case') {
      const id = String(req.query.id || '');
      const c = store.cases.find((x) => x.id === id);
      if (!c) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const caseInvoices = store.invoices.filter((i) => i.case_id === c.id);
      const invIds = new Set(caseInvoices.map((i) => i.id));
      const casePayments = store.payments.filter((p) => invIds.has(p.invoice_id));
      const wf = evaluateCaseWorkflowPipeline(c, caseInvoices, casePayments);
      res.json({
        current_role,
        actor,
        sections,
        case: {
          ...c,
          organization_name: getCustomerWorkspaceName(store, c.customer_email),
        },
        invoice: caseInvoices[0] || null,
        invoices: caseInvoices,
        payments: casePayments,
        workflow: wf,
        evidence: c.evidence || [],
        activity: c.activity,
        messages: c.messages,
        submissions: c.submissions,
        verifications: c.verifications,
      });
      return;
    }

    if (view === 'support') {
      const tickets = store.supportTickets.map((t) => {
        const u = store.users[t.customer_email];
        const lastMsg = t.messages[t.messages.length - 1];
        return {
          ...t,
          organization_name: getCustomerWorkspaceName(store, t.customer_email),
          customer_name: u?.name || t.customer_email,
          unread_count:
            t.status === 'open' && lastMsg?.sender_role === 'customer' ? 1 : 0,
          last_activity_at: t.updated_at,
        };
      });
      res.json({ current_role, actor, sections, tickets });
      return;
    }

    if (view === 'ticket') {
      const id = String(req.query.id || '');
      const t = store.supportTickets.find((x) => x.id === id);
      if (!t) {
        res.status(404).json({ error: 'Support ticket not found.' });
        return;
      }
      const u = store.users[t.customer_email];
      res.json({
        current_role,
        actor,
        sections,
        ticket: {
          ...t,
          organization_name: getCustomerWorkspaceName(store, t.customer_email),
          customer_name: u?.name || t.customer_email,
        },
        messages: t.messages,
      });
      return;
    }

    if (view === 'requests') {
      const requests = store.dataRequests.map((r) => {
        const u = store.users[r.user_email];
        return {
          id: r.id,
          request_type: r.type,
          notes: r.notes,
          admin_note: r.admin_note || '',
          status: r.status,
          created_at: r.created_at,
          customer_email: r.user_email,
          customer_name: u?.name || r.user_email,
          organization_name: getCustomerWorkspaceName(store, r.user_email),
        };
      });
      res.json({ current_role, actor, sections, requests });
      return;
    }

    if (view === 'audit') {
      res.json({ current_role, actor, sections, events: store.auditLog });
      return;
    }

    if (view === 'roles') {
      res.json({ current_role, actor, sections, roles: store.platformRoles });
      return;
    }

    if (view === 'reports') {
      const startDate = String(req.query.start_date || '');
      const endDate = String(req.query.end_date || '');
      const inRange = (iso?: string) => {
        if (!iso) return true;
        const d = iso.slice(0, 10);
        if (startDate && d < startDate) return false;
        if (endDate && d > endDate) return false;
        return true;
      };

      const filteredCases = store.cases.filter((c) => inRange(c.submitted_at));
      const filteredPayments = store.payments.filter((p) => inRange(p.submitted_at));
      const approvedUsd = filteredPayments
        .filter((p) => p.status === 'approved')
        .reduce((acc, p) => acc + p.amount_usd, 0);

      const reportSections = {
        customers: customerUsers.filter((u) => inRange(u.created_at)),
        cases: filteredCases,
        support: store.supportTickets.filter((t) => inRange(t.created_at)),
        privacy_requests: store.dataRequests.filter((r) => inRange(r.created_at)),
        invoices: store.invoices.filter((i) => inRange(i.created_at)),
        payments: filteredPayments,
        submissions: filteredCases.flatMap((c) =>
          c.submissions.map((s) => ({ case_number: c.case_number, ...s }))
        ),
        verifications: filteredCases.flatMap((c) =>
          c.verifications.map((v) => ({ case_number: c.case_number, ...v }))
        ),
        audit: store.auditLog.filter((a) => inRange(a.created_at)),
        invitations: store.invitations.filter((i) => inRange(i.created_at)),
        notifications: store.notifications.filter((n) => inRange(n.created_at)),
      };

      const counts: Record<string, number> = {};
      for (const [k, list] of Object.entries(reportSections)) {
        counts[k] = list.length;
      }

      res.json({
        current_role,
        actor,
        sections,
        reports: {
          generated_at: new Date().toISOString(),
          range: { start_date: startDate, end_date: endDate },
          revenue: approvedUsd > 0 ? { USD: approvedUsd } : {},
          counts,
          sections: reportSections,
          breakdown: computePlatformAnalyticsBreakdown(filteredCases),
        },
      });
      return;
    }

    if (view === 'visitors') {
      const days = Number(req.query.days || 30) || 30;
      const cutoff = Date.now() - days * 86400000;
      const sessions = store.visitorSessions.filter(
        (v) => new Date(v.last_seen_at).getTime() >= cutoff
      );
      const uniqueVisitors = new Set(sessions.map((s) => s.visitor_key)).size;
      const pageViews = sessions.reduce((acc, s) => acc + s.page_views, 0);
      const inquiries = sessions.filter((s) => s.inquiry_submitted).length;

      const fiveMinAgo = Date.now() - 5 * 60000;
      const online = sessions.filter((s) => new Date(s.last_seen_at).getTime() >= fiveMinAgo);

      const countryCounts: Record<string, number> = {};
      const pageCounts: Record<string, number> = {};
      for (const s of sessions) {
        const c = s.country_code || 'IQ';
        countryCounts[c] = (countryCounts[c] || 0) + 1;
        pageCounts[s.last_page || '/'] = (pageCounts[s.last_page || '/'] || 0) + s.page_views;
      }
      const topCountry =
        Object.entries(countryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

      const traffic = Array.from({ length: 12 }, (_, idx) => {
        const labelMin = (11 - idx) * 5;
        const base = idx >= 9 ? online.length * 2 + 1 : Math.max(1, (idx % 4) + 1);
        return { bucket: `${labelMin}m`, requests: base };
      });

      res.json({
        current_role,
        actor,
        sections,
        analytics: {
          days,
          generated_at: new Date().toISOString(),
          summary: {
            sessions: sessions.length,
            unique_visitors: uniqueVisitors,
            page_views: pageViews,
            inquiries,
          },
          realtime: {
            visitors_online: online.length,
            requests_per_min: Math.max(1, online.length * 2),
            top_country: topCountry,
            traffic,
            top_pages: Object.entries(pageCounts)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map(([page_path, views]) => ({ page_path, views })),
            countries: Object.entries(countryCounts)
              .sort((a, b) => b[1] - a[1])
              .map(([country_code, count]) => ({ country_code, count })),
            locations: online.map((o) => ({ country_code: o.country_code })),
          },
          sessions,
        },
      });
      return;
    }

    res.status(400).json({ error: 'Unknown platform operations view.' });
  });

  const PLATFORM_ACTION_PERMISSION_MAP: Record<string, PlatformPermission> = {
    payment_review: 'write_payments',
    payment_whatsapp_status: 'write_payments',
    wallet_update: 'write_payments',
    system_controls_update: 'write_payments',
    case_note: 'write_cases',
    case_reply: 'write_cases',
    case_status: 'write_cases',
    case_assign: 'write_cases',
    case_toggle_monitor: 'write_cases',
    case_issue_certificate: 'write_cases',
    case_submission: 'write_cases',
    case_verification: 'write_cases',
    check_url: 'write_cases',
    watchlist_sweep: 'write_cases',
    inquiry_convert: 'write_cases',
    support_note: 'write_support',
    support_reply: 'write_support',
    support_status: 'write_support',
    request_review: 'write_requests',
    customer_status: 'write_roles',
    kyc_review: 'write_cases',
    set_role: 'write_roles',
    suspend_role: 'write_roles',
    broadcast_notice: 'broadcast',
  };

  app.post('/api/platform/operations', async (req, res) => {
    const store = loadStore();
    const user = requireStaff(req, res, store);
    if (!user) return;

    const { action = '', id = '' } = req.body || {};
    const current_role = resolvePlatformRole(store, user);
    const requiredActionPerm = PLATFORM_ACTION_PERMISSION_MAP[String(action)];
    if (!requiredActionPerm) {
      res.status(400).json({ error: 'Unsupported platform operation action.' });
      return;
    }
    if (!hasPlatformPermission(current_role, requiredActionPerm)) {
      res.status(403).json({
        error: `Role "${current_role}" does not permit action "${action}".`,
      });
      return;
    }
    const now = new Date().toISOString();

    if (action === 'payment_review') {
      const payment = store.payments.find((p) => p.id === id);
      if (!payment) {
        res.status(404).json({ error: 'Payment not found.' });
        return;
      }
      const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
      const note = String(req.body?.admin_note || '').trim();
      payment.status = decision;
      payment.admin_note = note || undefined;
      payment.reviewed_by = user.email;
      payment.reviewed_at = now;

      const invoice = store.invoices.find((i) => i.id === payment.invoice_id);
      if (decision === 'approved' && payment.payment_link_id && Array.isArray(store.paymentLinks)) {
        const linkedPl = store.paymentLinks.find((l) => l.id === payment.payment_link_id);
        if (linkedPl) {
          linkedPl.status = 'paid';
          linkedPl.paid_at = now;
          linkedPl.payment_id = payment.id;
          linkedPl.transaction_ref = payment.reference;
        }
      }

      let remainingBalanceAfter = 0;
      let linkedCaseNumber = invoice?.case_number || '';
      if (invoice) {
        const bal = computeInvoiceBalanceSummary(
          { ...invoice, status: invoice.status === 'paid' ? 'unpaid' : invoice.status },
          store.payments
        );
        remainingBalanceAfter = bal.remainingUsd;
        invoice.status = bal.remainingUsd <= 0.01 ? 'paid' : bal.pendingUsd > 0 ? 'pending_review' : 'unpaid';
        const linkedCase = store.cases.find((c) => c.id === invoice.case_id);
        if (linkedCase) {
          linkedCaseNumber = linkedCase.case_number;
        }
        if (decision === 'approved') {
          if (linkedCase) {
            linkedCase.updated_at = now;
            linkedCase.activity.push({
              id: 'act-' + crypto.randomUUID().slice(0, 8),
              activity_type: 'payment_confirmed',
              message: `Payment approved for ${invoice.invoice_number} (${payment.reference} · $${payment.amount_usd}) — case unlocked for staff processing.`,
              visibility: 'customer',
              created_at: now,
            });
            pushCustomerEvent(linkedCase.customer_email, {
              type: 'case:updated',
              case: sanitizeCaseForCustomer(linkedCase),
            });
          }
        }
      }

      const orgName = getCustomerWorkspaceName(store, payment.customer_email);
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: payment.customer_email,
        title: `Payment ${decision} for ${payment.invoice_number}`,
        body:
          note ||
          (decision === 'approved'
            ? `Your payment (${payment.reference}) was approved and your case is cleared for action.`
            : `Your payment (${payment.reference}) could not be confirmed. Please contact support.`),
        read: false,
        created_at: now,
      });
      pushCustomerEvent(payment.customer_email, { type: 'workspace:refresh' });
      recordAudit(store, user.email, `payment_review_${decision}`, 'payment', payment.id, orgName, {
        invoice_number: payment.invoice_number,
        amount_usd: payment.amount_usd,
        note,
      });
      saveStore(store);
      dispatchTransactionalEmail(
        [payment.customer_email],
        buildClientPaymentDecisionEmail({
          decision,
          invoiceNumber: payment.invoice_number,
          caseNumber: linkedCaseNumber,
          reference: payment.reference,
          method: payment.method,
          paymentType: payment.payment_type || 'full',
          amountUsd: payment.amount_usd,
          remainingBalanceUsd: remainingBalanceAfter,
          adminNote: note || undefined,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
      res.json({ ok: true, payment: formatPaymentForClient(payment) });
      return;
    }

    if (action === 'payment_whatsapp_status') {
      const payment = store.payments.find((p) => p.id === id);
      if (!payment) {
        res.status(404).json({ error: 'Payment not found.' });
        return;
      }
      const status = req.body?.status === 'sent_confirmed' ? 'sent_confirmed' : 'opened';
      payment.whatsapp_status = status;
      recordAudit(
        store,
        user.email,
        `payment_whatsapp_${status}`,
        'payment',
        payment.id,
        getCustomerWorkspaceName(store, payment.customer_email),
        { invoice_number: payment.invoice_number }
      );
      saveStore(store);
      res.json({ ok: true, payment });
      return;
    }

    if (action === 'wallet_update') {
      if (!canManageClinicWallets(user.role)) {
        res.status(403).json({
          error: 'Only core administrators (Owner or Admin) may update ZainCash, QiCard, and FIB wallets.',
        });
        return;
      }
      const validated = sanitizeWalletConfigInput(req.body || {});
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }
      const nextWallets: ClinicWalletConfig = {
        ...validated.config,
        updated_by: user.email,
        updated_at: now,
      };
      store.clinicWallets = nextWallets;
      recordAudit(
        store,
        user.email,
        'clinic_wallets_updated',
        'clinic_wallets',
        'default',
        'Full Remove Billing',
        {
          has_zaincash: Boolean(nextWallets.zaincash_wallet),
          has_qicard: Boolean(nextWallets.qicard_wallet),
          has_fib: Boolean(nextWallets.fib_wallet),
        },
        { actorRole: user.role, category: 'payment_billing', severity: 'warning' }
      );
      saveStore(store);
      res.json({ ok: true, wallets: nextWallets });
      return;
    }

    if (action === 'system_controls_update') {
      if (!canManageSystemControls(user.role, current_role)) {
        recordAudit(
          store,
          user.email,
          'system_controls_denied',
          'system_controls',
          'default',
          'Central Operations',
          { account_role: user.role, platform_role: current_role },
          { actorRole: current_role, category: 'security_role', severity: 'warning', outcome: 'denied' }
        );
        saveStore(store);
        res.status(403).json({
          error:
            'Only Core Administrators may activate or deactivate payment methods or pause new case submissions.',
        });
        return;
      }

      const existingControls = getStoreSystemControls(store);
      const nextControls = normalizeSystemControls(
        {
          ...(req.body || {}),
          updated_by: user.email,
          updated_at: now,
        },
        existingControls
      );
      store.systemControls = {
        ...nextControls,
        updated_by: user.email,
        updated_at: now,
      };
      recordAudit(
        store,
        user.email,
        'system_controls_updated',
        'system_controls',
        'default',
        'Central Operations',
        {
          payment_methods: store.systemControls.payment_methods,
          case_submissions_paused: store.systemControls.case_submissions_paused,
          has_pause_message: Boolean(store.systemControls.case_pause_message),
        },
        { actorRole: current_role, category: 'system_modification', severity: 'warning', outcome: 'success' }
      );
      saveStore(store);
      res.json({ ok: true, system_controls: store.systemControls });
      return;
    }

    if (action === 'case_note' || action === 'case_reply' || action === 'case_status') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const orgName = getCustomerWorkspaceName(store, target.customer_email);
      const msg = String(req.body?.message || '').trim();
      let statusSummary = '';
      if (action === 'case_note') {
        if (!msg) {
          res.status(400).json({ error: 'Internal note text is required.' });
          return;
        }
        target.activity.push({
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: 'internal_note',
          message: msg,
          visibility: 'staff',
          created_at: now,
        });
        recordAudit(store, user.email, 'case_internal_note', 'case', target.case_number, orgName);
      } else if (action === 'case_reply') {
        if (!msg) {
          res.status(400).json({ error: 'Reply text is required.' });
          return;
        }
        target.messages.push({
          id: 'msg-' + crypto.randomUUID().slice(0, 8),
          sender_role: 'staff',
          sender_email: user.email,
          message: msg,
          created_at: now,
        });
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: target.customer_email,
          title: `New message on ${target.case_number}`,
          body: msg.slice(0, 140),
          read: false,
          created_at: now,
        });
        pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
        recordAudit(store, user.email, 'case_customer_reply', 'case', target.case_number, orgName);
      } else {
        const status = String(req.body?.status || 'reviewing') as CaseStatus;
        const gate = checkStaffProcessingPaymentGate(
          target,
          status,
          store.invoices,
          store.payments,
          'status'
        );
        if (!gate.allowed) {
          res.status(409).json({
            error: gate.error || 'Client invoice payment is required before staff can process this case.',
            code: gate.code || 'PAYMENT_REQUIRED',
            invoice_number: gate.invoiceNumber,
          });
          return;
        }
        target.status = status;
        statusSummary = msg || `Central Admin updated case status to ${status.replaceAll('_', ' ')}.`;
        target.activity.push({
          id: 'act-' + crypto.randomUUID().slice(0, 8),
          activity_type: status,
          message: statusSummary,
          visibility: 'customer',
          created_at: now,
        });
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: target.customer_email,
          title: `Case ${target.case_number} updated`,
          body: statusSummary,
          read: false,
          created_at: now,
        });
        pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
        recordAudit(store, user.email, 'case_status_updated', 'case', target.case_number, orgName, {
          status,
        });
      }
      target.updated_at = now;
      saveStore(store);
      if (action === 'case_reply') {
        pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
        dispatchTransactionalEmail(
          [target.customer_email],
          buildClientStaffReplyEmail({
            caseNumber: target.case_number,
            title: target.title,
            platform: target.platform,
            senderEmail: user.email,
            message: msg,
            sentAt: now,
            appBaseUrl: detectAppBaseUrl(req),
          })
        );
      } else if (action === 'case_status') {
        pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
        if (
          target.status === 'action_taken' ||
          target.status === 'resolved' ||
          target.status === 'closed'
        ) {
          dispatchTransactionalEmail(
            [target.customer_email],
            buildClientCaseResolutionOrCertificateEmail({
              eventKind: target.status === 'action_taken' ? 'content_removed' : 'case_resolved',
              caseNumber: target.case_number,
              title: target.title,
              platform: target.platform,
              sourceUrl: target.source_url,
              status: target.status,
              diagnosticNote: statusSummary,
              verificationSealCode: computeVerificationSealCode(target.case_number),
              updatedAt: now,
              appBaseUrl: detectAppBaseUrl(req),
            })
          );
        }
      }
      res.json({ ok: true, case: target });
      return;
    }

    if (action === 'case_issue_certificate') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const wf = evaluateCaseWorkflowPipeline(target, store.invoices, store.payments);
      if (!wf.paymentCleared) {
        res.status(409).json({
          error: 'Client invoice payment is required before issuing a Final Removal Certificate.',
          code: 'PAYMENT_REQUIRED',
          invoice_number: wf.invoiceNumber,
        });
        return;
      }
      const msg = String(req.body?.message || '').trim();
      const sealCode = computeVerificationSealCode(target.case_number);
      const certMsg = msg
        ? `Final Removal Certificate issued (${sealCode}): ${msg}`
        : `Official Final Removal Certificate issued and emailed (${sealCode}).`;
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'certificate_issued',
        message: certMsg,
        visibility: 'customer',
        created_at: now,
      });
      target.updated_at = now;
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: target.customer_email,
        title: `Final Removal Certificate issued · ${target.case_number}`,
        body: certMsg,
        read: false,
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        'final_certificate_issued',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { seal_code: sealCode, note: msg }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      dispatchTransactionalEmail(
        [target.customer_email],
        buildClientCaseResolutionOrCertificateEmail({
          eventKind: 'certificate_issued',
          caseNumber: target.case_number,
          title: target.title,
          platform: target.platform,
          sourceUrl: target.source_url,
          status: target.status,
          diagnosticNote: certMsg,
          verificationSealCode: sealCode,
          updatedAt: now,
          appBaseUrl: detectAppBaseUrl(req),
        })
      );
      res.json({ ok: true, case: target, seal_code: sealCode, message: certMsg });
      return;
    }

    if (action === 'case_toggle_monitor') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const nextMonitor =
        typeof req.body?.enabled === 'boolean' ? req.body.enabled : !target.monitoring_enabled;
      target.monitoring_enabled = nextMonitor;
      if (nextMonitor) target.last_monitored_at = now;
      target.updated_at = now;
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'watchlist_monitor',
        message: nextMonitor
          ? 'Automated URL watchlist monitoring enabled.'
          : 'Automated URL watchlist monitoring paused.',
        visibility: 'customer',
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        nextMonitor ? 'case_monitor_enabled' : 'case_monitor_paused',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email)
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, {
        type: 'case:updated',
        case: sanitizeCaseForCustomer(target),
      });
      res.json({ ok: true, case: target });
      return;
    }

    if (action === 'case_assign') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const assignee = String(req.body?.assignee || '').trim().toLowerCase();
      target.assigned_to = assignee || undefined;
      target.updated_at = now;
      target.activity.push({
        id: 'act-' + crypto.randomUUID().slice(0, 8),
        activity_type: 'analyst_assigned',
        message: assignee ? `Assigned to analyst ${assignee}.` : 'Case unassigned in Central Admin.',
        visibility: 'staff',
        created_at: now,
      });
      recordAudit(
        store,
        user.email,
        'case_assigned',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { assigned_to: assignee || 'unassigned' }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      res.json({ ok: true, case: target });
      return;
    }

    if (action === 'check_url') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const checkedUrl = String(req.body?.checked_url || target.source_url || '').trim();
      const probe = await checkUrlAvailabilitySafe(checkedUrl);
      if (!probe.ok) {
        res.status(400).json({ error: probe.diagnostic_note });
        return;
      }
      const verification: VerificationCheckItem = {
        id: 'ver-' + crypto.randomUUID().slice(0, 8),
        result: probe.result,
        checked_url: checkedUrl,
        notes: probe.diagnostic_note,
        checked_at: now,
      };
      target.verifications.push(verification);
      target.updated_at = now;
      if (probe.result === 'confirmed_removed') {
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: target.customer_email,
          title: `Live check confirmed removal on ${target.case_number}`,
          body: probe.diagnostic_note,
          read: false,
          created_at: now,
        });
        pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      }
      recordAudit(
        store,
        user.email,
        'removal_verification_checked',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { result: probe.result, http_status: probe.http_status, checked_url: checkedUrl }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      if (probe.result !== 'confirmed_removed') {
        pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      }
      if (probe.result === 'confirmed_removed') {
        dispatchTransactionalEmail(
          [target.customer_email],
          buildClientCaseResolutionOrCertificateEmail({
            eventKind: 'content_removed',
            caseNumber: target.case_number,
            title: target.title,
            platform: target.platform,
            sourceUrl: checkedUrl || target.source_url,
            status: target.status,
            diagnosticNote: probe.diagnostic_note,
            verificationSealCode: computeVerificationSealCode(target.case_number),
            updatedAt: now,
            appBaseUrl: detectAppBaseUrl(req),
          })
        );
      }
      res.json({
        ok: true,
        verification,
        http_status: probe.http_status,
        diagnostic_note: probe.diagnostic_note,
        case: target,
      });
      return;
    }

    if (action === 'watchlist_sweep') {
      const targetIds = Array.isArray(req.body?.ids)
        ? req.body.ids.filter((x: unknown): x is string => typeof x === 'string')
        : undefined;
      const sweep = await executeWatchlistSweep(store, user.email, targetIds);
      res.json({
        ok: true,
        ...sweep,
      });
      return;
    }

    if (action === 'support_note' || action === 'support_reply' || action === 'support_status') {
      const ticket = store.supportTickets.find((t) => t.id === id);
      if (!ticket) {
        res.status(404).json({ error: 'Support ticket not found.' });
        return;
      }
      const orgName = getCustomerWorkspaceName(store, ticket.customer_email);
      const msg = String(req.body?.message || '').trim();
      if (action === 'support_note') {
        if (!msg) {
          res.status(400).json({ error: 'Internal note text is required.' });
          return;
        }
        ticket.messages.push({
          id: 'smsg-' + crypto.randomUUID().slice(0, 8),
          sender_role: 'staff',
          sender_email: user.email,
          visibility: 'internal',
          message: msg,
          created_at: now,
        });
        recordAudit(store, user.email, 'support_internal_note', 'support', ticket.ticket_number, orgName);
      } else if (action === 'support_reply') {
        if (!msg) {
          res.status(400).json({ error: 'Reply text is required.' });
          return;
        }
        ticket.messages.push({
          id: 'smsg-' + crypto.randomUUID().slice(0, 8),
          sender_role: 'staff',
          sender_email: user.email,
          visibility: 'customer',
          message: msg,
          created_at: now,
        });
        ticket.status = 'waiting_customer';
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: ticket.customer_email,
          title: `Support reply on ${ticket.ticket_number}`,
          body: msg.slice(0, 140),
          read: false,
          created_at: now,
        });
        pushCustomerEvent(ticket.customer_email, { type: 'workspace:refresh' });
        recordAudit(store, user.email, 'support_reply', 'support', ticket.ticket_number, orgName);
      } else {
        const status = String(req.body?.status || 'in_progress') as SupportTicket['status'];
        ticket.status = status;
        recordAudit(store, user.email, 'support_status_updated', 'support', ticket.ticket_number, orgName, {
          status,
        });
      }
      ticket.updated_at = now;
      saveStore(store);
      res.json({ ok: true, ticket });
      return;
    }

    if (action === 'request_review') {
      const reqItem = store.dataRequests.find((r) => r.id === id);
      if (!reqItem) {
        res.status(404).json({ error: 'Privacy request not found.' });
        return;
      }
      const status = String(req.body?.status || 'in_review') as DataRequestRecord['status'];
      const note = String(req.body?.admin_note || '').trim();
      reqItem.status = status;
      reqItem.admin_note = note || undefined;
      const orgName = getCustomerWorkspaceName(store, reqItem.user_email);
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: reqItem.user_email,
        title: `Privacy ${reqItem.type} request updated`,
        body: note || `Status updated to ${status.replaceAll('_', ' ')}.`,
        read: false,
        created_at: now,
      });
      pushCustomerEvent(reqItem.user_email, { type: 'workspace:refresh' });
      recordAudit(store, user.email, 'privacy_request_reviewed', 'data_request', reqItem.id, orgName, {
        status,
        note,
      });
      saveStore(store);
      res.json({ ok: true, request: reqItem });
      return;
    }

    if (action === 'customer_status') {
      const email = String(req.body?.organization_id || '').toLowerCase();
      const targetUser = store.users[email];
      if (!targetUser) {
        res.status(404).json({ error: 'Customer account not found.' });
        return;
      }
      const nextStatus = req.body?.status === 'suspended' ? 'suspended' : 'active';
      targetUser.access_status = nextStatus;
      recordAudit(
        store,
        user.email,
        `customer_access_${nextStatus}`,
        'customer',
        email,
        getCustomerWorkspaceName(store, email),
        { status: nextStatus }
      );
      saveStore(store);
      res.json({ ok: true, access_status: nextStatus });
      return;
    }

    if (action === 'kyc_review') {
      const email = String(req.body?.email || id || '').trim().toLowerCase();
      if (!validateEmail(email)) {
        res.status(400).json({ error: 'Valid customer email is required.' });
        return;
      }
      const targetUser =
        Object.values(store.users).find((u) => u.email.toLowerCase() === email) || null;
      if (!targetUser) {
        res.status(404).json({ error: 'Customer account not found.' });
        return;
      }
      const rawStatus = String(req.body?.kyc_status || '').trim().toLowerCase();
      if (rawStatus !== 'pending' && rawStatus !== 'verified' && rawStatus !== 'rejected') {
        res.status(400).json({ error: 'KYC status must be pending, verified, or rejected.' });
        return;
      }
      const nextStatus = rawStatus as KycVerificationStatus;
      const prevStatus = normalizeKycStatus(targetUser.kyc_status);
      const kycNote = String(req.body?.kyc_note || '').trim().slice(0, 500);

      targetUser.kyc_status = nextStatus;
      targetUser.kyc_note = kycNote || undefined;
      targetUser.kyc_reviewed_by = user.email;
      targetUser.kyc_reviewed_at = now;
      store.users[targetUser.email] = targetUser;

      const statusLabel =
        nextStatus === 'verified'
          ? 'verified'
          : nextStatus === 'rejected'
            ? 'rejected'
            : 'returned to pending review';
      addAndPushNotification(store, {
        id: 'not-' + crypto.randomUUID().slice(0, 8),
        user_email: targetUser.email,
        title: `Identity verification ${statusLabel}`,
        body:
          kycNote ||
          (nextStatus === 'verified'
            ? 'Your identity document and verification photo have been verified by our compliance team.'
            : nextStatus === 'rejected'
              ? 'Your KYC verification documents could not be accepted. Please upload clearer files in the Account tab.'
              : 'Your KYC verification status has been returned to pending review.'),
        read: false,
        created_at: now,
      });
      pushCustomerEvent(targetUser.email, { type: 'workspace:refresh' });

      recordAudit(
        store,
        user.email,
        `customer_kyc_${nextStatus}`,
        'customer',
        targetUser.email,
        getCustomerWorkspaceName(store, targetUser.email),
        {
          previous_kyc_status: prevStatus,
          new_kyc_status: nextStatus,
          kyc_note: kycNote,
        },
        {
          actorRole: current_role,
          category: 'security_role',
          severity: nextStatus === 'rejected' ? 'warning' : 'info',
        }
      );
      saveStore(store);
      res.json({
        ok: true,
        customer: {
          ...formatKycSummary(targetUser),
          full_name: targetUser.name,
          phone_number: targetUser.phone,
          workspace_name: getCustomerWorkspaceName(store, targetUser.email),
          access_status: targetUser.access_status || 'active',
          profile_created_at: targetUser.created_at,
          profile_updated_at: targetUser.id_document_uploaded_at || targetUser.created_at,
          identity_document_name: targetUser.id_document_name || '',
          identity_photo_name: targetUser.face_photo_name || '',
        },
      });
      return;
    }

    if (action === 'set_role') {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const role = String(req.body?.role || 'operations_admin') as PlatformRoleName;
      if (!validateEmail(email)) {
        res.status(400).json({ error: 'Valid administrator email is required.' });
        return;
      }
      const existing = store.platformRoles.find((r) => r.email.toLowerCase() === email);
      if (existing) {
        existing.role = role;
        existing.status = 'active';
        existing.granted_by = user.email;
      } else {
        store.platformRoles.unshift({
          id: 'pr-' + crypto.randomUUID().slice(0, 8),
          email,
          role,
          status: 'active',
          granted_by: user.email,
          created_at: now,
        });
      }
      recordAudit(store, user.email, 'platform_role_granted', 'platform_role', email, 'Platform-wide', {
        role,
      });
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    if (action === 'suspend_role') {
      const email = String(req.body?.email || '').trim().toLowerCase();
      if (isCoreAdminEmail(email)) {
        res.status(400).json({ error: 'Protected Core Admin role cannot be suspended.' });
        return;
      }
      const existing = store.platformRoles.find((r) => r.email.toLowerCase() === email);
      if (!existing) {
        res.status(404).json({ error: 'Platform role record not found.' });
        return;
      }
      existing.status = existing.status === 'suspended' ? 'active' : 'suspended';
      recordAudit(
        store,
        user.email,
        `platform_role_${existing.status}`,
        'platform_role',
        email,
        'Platform-wide'
      );
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    if (action === 'case_submission') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const {
        platform = target.platform,
        submission_channel = 'platform_portal',
        status = 'submitted',
        external_reference = '',
        response_summary = '',
      } = req.body || {};
      target.submissions.push({
        id: 'sub-' + crypto.randomUUID().slice(0, 8),
        platform: String(platform).trim() || target.platform,
        submission_channel,
        status,
        external_reference: String(external_reference).trim() || undefined,
        response_summary: String(response_summary).trim() || undefined,
        submitted_at: now,
      });
      target.updated_at = now;
      recordAudit(
        store,
        user.email,
        'platform_submission_logged',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { platform, external_reference }
      );
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      res.json({ ok: true, case: target });
      return;
    }

    if (action === 'case_verification') {
      const target = store.cases.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Case not found.' });
        return;
      }
      const { result = 'confirmed_removed', checked_url = target.source_url, notes = '' } =
        req.body || {};
      target.verifications.push({
        id: 'ver-' + crypto.randomUUID().slice(0, 8),
        result,
        checked_url: String(checked_url).trim() || target.source_url,
        notes: String(notes).trim() || undefined,
        checked_at: now,
      });
      target.updated_at = now;
      recordAudit(
        store,
        user.email,
        'removal_verification_logged',
        'case',
        target.case_number,
        getCustomerWorkspaceName(store, target.customer_email),
        { result, checked_url }
      );
      const checkedClean = String(checked_url).trim() || target.source_url;
      const notesClean = String(notes).trim();
      const verSummary = notesClean || `Removal verified at ${checkedClean}.`;
      if (result === 'confirmed_removed') {
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: target.customer_email,
          title: `Removal verified on ${target.case_number}`,
          body: verSummary,
          read: false,
          created_at: now,
        });
      }
      saveStore(store);
      pushCustomerEvent(target.customer_email, { type: 'case:updated', case: sanitizeCaseForCustomer(target) });
      pushCustomerEvent(target.customer_email, { type: 'workspace:refresh' });
      if (result === 'confirmed_removed') {
        dispatchTransactionalEmail(
          [target.customer_email],
          buildClientCaseResolutionOrCertificateEmail({
            eventKind: 'content_removed',
            caseNumber: target.case_number,
            title: target.title,
            platform: target.platform,
            sourceUrl: checkedClean,
            status: target.status,
            diagnosticNote: verSummary,
            verificationSealCode: computeVerificationSealCode(target.case_number),
            updatedAt: now,
            appBaseUrl: detectAppBaseUrl(req),
          })
        );
      }
      res.json({ ok: true, case: target });
      return;
    }

    if (action === 'broadcast_notice') {
      const title = String(req.body?.title || '').trim();
      const body = String(req.body?.body || '').trim();
      const target = String(req.body?.target || 'all_customers').trim().toLowerCase();
      if (!title || !body) {
        res.status(400).json({ error: 'Notice title and message are required.' });
        return;
      }
      const recipients =
        target === 'all_customers'
          ? Object.values(store.users)
              .filter((u) => u.role === 'customer')
              .map((u) => u.email)
          : [target];
      for (const recipient of recipients) {
        addAndPushNotification(store, {
          id: 'not-' + crypto.randomUUID().slice(0, 8),
          user_email: recipient,
          title,
          body,
          read: false,
          created_at: now,
        });
        pushCustomerEvent(recipient, { type: 'workspace:refresh' });
      }
      recordAudit(
        store,
        user.email,
        'customer_notice_broadcast',
        'notification',
        target,
        target === 'all_customers'
          ? 'All Customer Workspaces'
          : getCustomerWorkspaceName(store, target),
        { title, recipient_count: recipients.length }
      );
      saveStore(store);
      res.json({ ok: true, recipient_count: recipients.length });
      return;
    }

    if (action === 'inquiry_convert') {
      const inq = store.inquiries.find((i) => i.id === id);
      if (!inq) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      if (inq.status === 'converted' && inq.converted_case_id) {
        const existing = store.cases.find((c) => c.id === inq.converted_case_id);
        res.json({ ok: true, inquiry: inq, case: existing });
        return;
      }
      const created = convertInquiryToCaseRecord(store, inq, user.email);
      saveStore(store);
      res.json({ ok: true, inquiry: inq, case: created });
      return;
    }

    res.status(400).json({ error: 'Unsupported platform operation action.' });
  });

  const rawPort = process.env.PORT?.trim();
  const listenTarget: string | number =
    rawPort && Number.isNaN(Number(rawPort)) ? rawPort : Number(rawPort || 3000);
  const listenHost = process.env.HOST?.trim() || '0.0.0.0';
  const httpServer = http.createServer(app);

  if (IS_PRODUCTION) {
    const distDir = path.join(APP_ROOT, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) {
      console.warn(
        `[Full Remove] Production bundle not found at ${indexHtmlPath}. Run "npm run build" before starting.`
      );
    }
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.use('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    app.get('*', (_req, res) => {
      if (!fs.existsSync(indexHtmlPath)) {
        res
          .status(503)
          .type('text/plain')
          .send('Application build missing. Run "npm run build" and restart the Node.js app.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtmlPath);
    });
  } else {
    app.use('/api/*', (_req, res) => {
      res.status(404).json({ ok: false, error: 'API endpoint not found.' });
    });
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: typeof listenTarget === 'number' ? listenTarget : undefined,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Ensure API errors always return structured JSON rather than default HTML error pages
  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api/')) {
      console.error('[API Error]', req.method, req.path, err instanceof Error ? err.message : err);
      res.status(500).json({ ok: false, error: 'Unexpected server error. Please try again.' });
      return;
    }
    next(err);
  });

  const wss = new WebSocketServer({ noServer: true });
  activityWss = wss;
  const customerSocketServer = new WebSocketServer({ noServer: true });
  customerWss = customerSocketServer;

  function parseRawCookieHeader(cookieHeader: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx > -1) {
        out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
    return out;
  }

  function broadcastPresence(): void {
    broadcastPlatformActivity({
      type: 'presence:update',
      connected_operators: wss.clients.size,
    });
  }

  httpServer.on('upgrade', (req, socket, head) => {
    const host = req.headers.host || 'localhost:3000';
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(req.url || '/', `http://${host}`);
    } catch {
      socket.destroy();
      return;
    }

    if (
      parsedUrl.pathname !== '/ws/platform-activity' &&
      parsedUrl.pathname !== '/ws/customer-notifications'
    ) {
      return;
    }

    const store = loadStore();
    const cookies = parseRawCookieHeader(req.headers.cookie || '');
    const queryToken = parsedUrl.searchParams.get('token')?.trim() || '';
    const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    const token = queryToken || authHeader || cookies.fr_session || '';
    const email = token ? store.sessions[token] : '';
    const user = email ? store.users[email] : null;

    if (parsedUrl.pathname === '/ws/customer-notifications') {
      if (!user || user.access_status === 'suspended') {
        socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      customerSocketServer.handleUpgrade(req, socket, head, (ws) => {
        customerSocketServer.emit('connection', ws, req, user);
      });
      return;
    }

    if (!user || !['owner', 'admin', 'analyst', 'viewer'].includes(user.role)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req, user);
    });
  });

  wss.on('connection', (ws: WebSocket, _req: http.IncomingMessage, user: UserAccount) => {
    const store = loadStore();
    ws.send(
      JSON.stringify({
        type: 'activity:init',
        events: store.auditLog.slice(0, 100),
        connected_operators: wss.clients.size,
        operator_email: user.email,
      })
    );
    broadcastPresence();

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      broadcastPresence();
    });
  });

  customerSocketServer.on(
    'connection',
    (ws: WebSocket, _req: http.IncomingMessage, user: UserAccount) => {
      customerSocketEmails.set(ws, user.email.toLowerCase());
      ws.send(
        JSON.stringify({
          type: 'customer_ws:ready',
          email: user.email,
        })
      );
      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(String(raw));
          if (msg?.type === 'ping') {
            ws.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
          }
        } catch {
          // Ignore malformed messages
        }
      });
      ws.on('close', () => {
        customerSocketEmails.delete(ws);
      });
    }
  );

  // Keep WebSocket connections alive through Hostinger Nginx/LiteSpeed reverse proxies
  const wsHeartbeatTimer = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
    for (const client of customerSocketServer.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25_000);
  wsHeartbeatTimer.unref();

  const rawIntervalMinutes = Number(cleanEnv('WATCHLIST_INTERVAL_MINUTES') || 0);
  let watchlistCronTimer: ReturnType<typeof setInterval> | null = null;
  let watchlistSweepActive = false;
  if (Number.isFinite(rawIntervalMinutes) && rawIntervalMinutes > 0) {
    const intervalMs = Math.max(60_000, Math.round(rawIntervalMinutes * 60_000));
    watchlistCronTimer = setInterval(() => {
      if (watchlistSweepActive) return;
      watchlistSweepActive = true;
      const store = loadStore();
      executeWatchlistSweep(store, 'cron@interval', undefined, {
        sendEmailAlerts: true,
        limit: 50,
      })
        .catch((err) => {
          console.error('[Full Remove Cron] Scheduled watchlist sweep failed:', err);
        })
        .finally(() => {
          watchlistSweepActive = false;
        });
    }, intervalMs);
    watchlistCronTimer.unref();
  }

  const handleShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down Full Remove server...`);
    clearInterval(wsHeartbeatTimer);
    if (watchlistCronTimer) {
      clearInterval(watchlistCronTimer);
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));

  if (typeof listenTarget === 'string') {
    httpServer.listen(listenTarget, () => {
      console.log(`Full Remove server running on socket ${listenTarget} (${IS_PRODUCTION ? 'production' : 'development'})`);
    });
  } else {
    httpServer.listen(listenTarget, listenHost, () => {
      console.log(`Full Remove server running on http://${listenHost}:${listenTarget} (${IS_PRODUCTION ? 'production' : 'development'})`);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
