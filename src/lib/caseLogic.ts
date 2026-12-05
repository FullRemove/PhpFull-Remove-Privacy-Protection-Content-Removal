export type CaseStatus =
  | 'submitted'
  | 'reviewing'
  | 'needs_information'
  | 'approved'
  | 'submitted_to_platform'
  | 'action_taken'
  | 'resolved'
  | 'rejected'
  | 'disputed'
  | 'closed';

export type ComplaintType =
  | 'copyright'
  | 'privacy'
  | 'impersonation'
  | 'harassment'
  | 'deepfake'
  | 'extortion'
  | 'other';

export type EvidenceCategory =
  | 'screenshot'
  | 'ownership_proof'
  | 'identity'
  | 'correspondence'
  | 'threat_log';

export interface EvidenceItem {
  id: string;
  title: string;
  category: EvidenceCategory;
  reference_url?: string;
  file_name?: string;
  sha256_preview?: string;
  has_encrypted_file?: boolean;
  mime_type?: string;
  file_size_bytes?: number;
  notes?: string;
  uploaded_by_role: 'customer' | 'staff';
  uploaded_by_email: string;
  created_at: string;
}

export interface CaseActivityItem {
  id: string;
  activity_type: string;
  message: string;
  visibility: 'customer' | 'staff';
  created_at: string;
}

export interface CaseMessageItem {
  id: string;
  sender_role: 'customer' | 'staff';
  sender_email: string;
  message: string;
  created_at: string;
}

export interface PlatformSubmissionItem {
  id: string;
  platform: string;
  submission_channel: 'web_form' | 'email' | 'platform_portal' | 'api' | 'other';
  status:
    | 'prepared'
    | 'submitted'
    | 'acknowledged'
    | 'under_review'
    | 'action_taken'
    | 'rejected'
    | 'disputed'
    | 'withdrawn';
  external_reference?: string;
  response_summary?: string;
  submitted_at: string;
}

export interface VerificationCheckItem {
  id: string;
  result:
    | 'confirmed_removed'
    | 'still_accessible'
    | 'redirected'
    | 'login_required'
    | 'not_found_unclear';
  checked_url: string;
  notes?: string;
  checked_at: string;
}

export interface ProtectionCase {
  id: string;
  case_number: string;
  customer_email: string;
  customer_name: string;
  title: string;
  platform: string;
  source_url: string;
  complaint_type: ComplaintType;
  description: string;
  status: CaseStatus;
  service_code?: string;
  assigned_to?: string;
  submitted_at: string;
  updated_at: string;
  monitoring_enabled?: boolean;
  last_monitored_at?: string;
  authorization_accepted?: boolean;
  authorization_accepted_at?: string;
  authorization_signer_name?: string;
  mirrors?: MirrorLinkItem[];
  evidence?: EvidenceItem[];
  activity: CaseActivityItem[];
  messages: CaseMessageItem[];
  submissions: PlatformSubmissionItem[];
  verifications: VerificationCheckItem[];
}

export interface MirrorLinkItem {
  id: string;
  url: string;
  platform?: string;
  status: 'active' | 'removed' | 'pending';
  checked_at?: string;
}

export interface MirrorSummary {
  total: number;
  removed: number;
  active: number;
  pending: number;
}

export type InquiryStatus = 'new' | 'reviewed' | 'converted' | 'archived';

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  interest: string;
  message: string;
  language: string;
  status?: InquiryStatus;
  converted_case_id?: string;
  created_at: string;
}

export interface ServicePackage {
  code: string;
  name: string;
  description: string;
  priceUsd: number;
  unitLabel: string;
  slaHours: number;
  badge?: string;
  featured?: boolean;
  ctaLabel: string;
  features: string[];
}

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  case_id: string;
  case_number: string;
  customer_email: string;
  service_code: string;
  service_name: string;
  amount_usd: number;
  status: 'unpaid' | 'pending_review' | 'paid';
  created_at: string;
}

export interface PaymentSubmission {
  id: string;
  invoice_id: string;
  invoice_number: string;
  customer_email: string;
  method:
    | 'bank_transfer'
    | 'cash'
    | 'manual'
    | 'card_gateway'
    | 'gammal_tech'
    | 'zaincash'
    | 'qicard'
    | 'fib'
    | 'card_transfer';
  reference: string;
  amount_usd: number;
  status: 'pending_review' | 'approved' | 'rejected';
  payment_type?: 'full' | 'deposit' | 'installment';
  payment_link_id?: string;
  whatsapp_status?: 'none' | 'opened' | 'sent_confirmed';
  receipt_file_name?: string;
  receipt_mime_type?: string;
  receipt_size_bytes?: number;
  has_encrypted_receipt?: boolean;
  receipt_sha256_preview?: string;
  admin_note?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  submitted_at: string;
}

export type PlatformRoleName =
  | 'operations_admin'
  | 'case_manager'
  | 'support_agent'
  | 'privacy_officer'
  | 'auditor';

export interface PlatformRoleRecord {
  id: string;
  email: string;
  role: PlatformRoleName;
  status: 'active' | 'suspended';
  granted_by: string;
  created_at: string;
}

export interface AuditEventRecord {
  id: string;
  actor: string;
  actor_role?: string;
  action: string;
  category?: string;
  severity?: 'info' | 'warning' | 'critical' | string;
  outcome?: 'success' | 'failure' | 'denied' | string;
  entity_type: string;
  entity_id: string;
  organization_name: string;
  ip_address?: string;
  user_agent?: string;
  request_method?: string;
  request_path?: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface VisitorSessionRecord {
  id: string;
  visitor_key: string;
  session_key: string;
  ip_address: string;
  country_code: string;
  region: string;
  city: string;
  device_type: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  operating_system: string;
  referrer_domain: string;
  landing_page: string;
  last_page: string;
  page_views: number;
  inquiry_submitted: boolean;
  started_at: string;
  last_seen_at: string;
}

export const SERVICE_PACKAGES: ServicePackage[] = [
  {
    code: 'fake_website',
    name: 'Fake Website & Brand Impersonation Removal',
    description:
      'Protect your business from fraudulent websites, cloned pages and fake online stores using your company name, branding or identity to mislead customers.',
    priceUsd: 1500,
    unitLabel: '/ case',
    slaHours: 48,
    ctaLabel: 'Request website removal',
    features: [
      'Website and impersonation evidence review',
      'Documentation of brand misuse and customer deception',
      'Preparation of targeted abuse and hosting-provider reports',
      'Submission coordination and follow-up',
    ],
  },
  {
    code: 'deepfake_video',
    name: 'Deepfake & AI-Generated Video Removal',
    description:
      'Respond to videos that misuse your face, voice or likeness without permission. We help identify reported copies, organize evidence and prepare removal requests for the platforms hosting them.',
    priceUsd: 1000,
    unitLabel: '/ case',
    slaHours: 24,
    badge: 'Specialist review',
    featured: true,
    ctaLabel: 'Discuss deepfake removal',
    features: [
      'Review of reported videos, links and available evidence',
      'Documentation of unauthorized likeness or voice use',
      'Platform-specific reporting and removal requests',
      'Follow-up and outcome updates',
    ],
  },
  {
    code: 'copyright_protection',
    name: 'Copyright & Content Protection',
    description:
      'Take action when your original work is copied, republished, distributed or used without authorization. We help organize ownership evidence and prepare copyright-related removal requests.',
    priceUsd: 900,
    unitLabel: '/ case',
    slaHours: 72,
    ctaLabel: 'Protect my content',
    features: [
      'Review of the original work and reported use',
      'Ownership and infringement evidence checklist',
      'Preparation of copyright complaint materials',
      'Submission follow-up and status updates',
    ],
  },
  {
    code: 'news_reputation',
    name: 'News Article Removal & Reputation Support',
    description:
      'Explore appropriate options for an online news article affecting you or your business. Depending on the facts, possible routes may include a publisher correction, update, anonymization, removal request or search-result de-indexing request.',
    priceUsd: 1400,
    unitLabel: '/ case',
    slaHours: 96,
    ctaLabel: 'Review my article',
    features: [
      'Article and publisher review',
      'Assessment of available correction or removal routes',
      'Preparation of a documented publisher or search-platform request',
      'Follow-up and progress reporting',
    ],
  },
  {
    code: 'image_removal',
    name: 'Image Removal',
    description:
      'Request the removal of an unauthorized or infringing image published on a website or platform. Each request is reviewed individually and supported with relevant evidence and direct URLs.',
    priceUsd: 100,
    unitLabel: '/ image',
    slaHours: 48,
    ctaLabel: 'Request image removal',
    features: [
      'Single-image case review',
      'Evidence and URL assessment',
      'Platform reporting and follow-up',
    ],
  },
  {
    code: 'impostor_account',
    name: 'Impostor Account Removal',
    description:
      'Request action against fake profiles or accounts impersonating you, your business or your brand. We help document the impersonation and prepare the appropriate platform reports.',
    priceUsd: 150,
    unitLabel: '/ account',
    slaHours: 48,
    ctaLabel: 'Request account removal',
    features: [
      'Impersonation evidence review',
      'Account and profile reporting',
      'Follow-up and outcome updates',
    ],
  },
  {
    code: 'video_extortion',
    name: 'Video Takedown (Extortion/Blackmail)',
    description:
      'Request removal of recorded videos shared without authorization, including cases involving extortion, blackmail or demands for money. We help organize the evidence and coordinate platform reports and follow-up.',
    priceUsd: 1000,
    unitLabel: '/ case',
    slaHours: 12,
    badge: 'Priority escalation',
    featured: true,
    ctaLabel: 'Discuss video takedown',
    features: [
      'Review of video links and evidence',
      'Support documenting extortion or blackmail demands',
      'Platform reporting coordination and follow-up',
    ],
  },
  {
    code: 'page_takedown',
    name: 'Page Takedown',
    description:
      'Request the removal of an unauthorized or infringing webpage or page published across relevant platforms. We assess the reported page and help prepare evidence-backed reports.',
    priceUsd: 1250,
    unitLabel: '/ case',
    slaHours: 72,
    ctaLabel: 'Request page takedown',
    features: [
      'Page and infringement assessment',
      'Evidence-backed platform reports',
      'Follow-up across relevant platforms',
    ],
  },
];

export type CaseActionType =
  | 'start_review'
  | 'request_information'
  | 'approve'
  | 'reject'
  | 'mark_submitted'
  | 'mark_action_taken'
  | 'resolve'
  | 'finish_process'
  | 'close'
  | 'reopen_dispute';

export const CASE_ACTION_LABELS: Record<CaseActionType, string> = {
  start_review: 'Start review',
  request_information: 'Request information',
  approve: 'Approve',
  reject: 'Reject',
  mark_submitted: 'Mark submitted to platform',
  mark_action_taken: 'Record platform action',
  resolve: 'Mark resolved',
  finish_process: 'Finish process',
  close: 'Close case',
  reopen_dispute: 'Reopen as disputed',
};

const CASE_TRANSITIONS: Record<CaseStatus, CaseActionType[]> = {
  submitted: ['start_review', 'request_information', 'approve', 'reject'],
  reviewing: ['request_information', 'approve', 'finish_process', 'reject'],
  needs_information: ['start_review', 'reject'],
  approved: ['mark_submitted', 'finish_process', 'request_information', 'reject'],
  submitted_to_platform: ['mark_action_taken', 'finish_process', 'request_information', 'reject'],
  action_taken: ['finish_process', 'resolve', 'request_information'],
  resolved: ['close', 'reopen_dispute'],
  rejected: ['close', 'reopen_dispute'],
  disputed: ['start_review', 'close'],
  closed: [],
};

const ACTION_TARGET_STATUS: Record<CaseActionType, CaseStatus> = {
  start_review: 'reviewing',
  request_information: 'needs_information',
  approve: 'approved',
  reject: 'rejected',
  mark_submitted: 'submitted_to_platform',
  mark_action_taken: 'action_taken',
  resolve: 'resolved',
  finish_process: 'resolved',
  close: 'closed',
  reopen_dispute: 'disputed',
};

export function getNextCaseActions(status: CaseStatus): { action: CaseActionType; label: string }[] {
  const actions = CASE_TRANSITIONS[status] || [];
  return actions.map((action) => ({
    action,
    label: CASE_ACTION_LABELS[action],
  }));
}

export function applyCaseTransition(
  currentStatus: CaseStatus,
  action: CaseActionType
): CaseStatus | null {
  const allowed = CASE_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(action)) {
    return null;
  }
  return ACTION_TARGET_STATUS[action];
}

export function formatStatusLabel(status: string): string {
  return String(status || 'submitted').replaceAll('_', ' ');
}

export function formatCurrencyUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getServiceByCode(code: string): ServicePackage | undefined {
  return SERVICE_PACKAGES.find((pkg) => pkg.code === code);
}

export type SlaHealth = 'on_track' | 'due_soon' | 'overdue' | 'completed';

export function computeCaseSla(
  c: Pick<ProtectionCase, 'status' | 'complaint_type' | 'service_code' | 'submitted_at'>,
  nowMs: number = Date.now()
): {
  health: SlaHealth;
  targetHours: number;
  elapsedHours: number;
  remainingHours: number;
  label: string;
} {
  if (c.status === 'resolved' || c.status === 'closed' || c.status === 'rejected') {
    const startMs = new Date(c.submitted_at).getTime();
    const elapsedHours = Math.max(1, Math.round((nowMs - startMs) / 3600000));
    return {
      health: 'completed',
      targetHours: 48,
      elapsedHours,
      remainingHours: 0,
      label: 'Closed / completed',
    };
  }

  if (c.status === 'submitted_to_platform' || c.status === 'action_taken') {
    const startMs = new Date(c.submitted_at).getTime();
    const elapsedHours = Math.max(1, Math.round((nowMs - startMs) / 3600000));
    return {
      health: 'on_track',
      targetHours: 72,
      elapsedHours,
      remainingHours: 48,
      label: 'With platform queue',
    };
  }

  const pkg = c.service_code ? getServiceByCode(c.service_code) : undefined;
  let targetHours = pkg?.slaHours ?? 48;
  if (c.complaint_type === 'extortion') targetHours = Math.min(targetHours, 12);
  if (c.complaint_type === 'deepfake') targetHours = Math.min(targetHours, 24);

  const startMs = new Date(c.submitted_at).getTime();
  const elapsedHours = Math.max(0, Math.round((nowMs - startMs) / 3600000));
  const remainingHours = targetHours - elapsedHours;

  if (remainingHours < 0) {
    return {
      health: 'overdue',
      targetHours,
      elapsedHours,
      remainingHours,
      label: `${Math.abs(remainingHours)}h overdue`,
    };
  }
  if (remainingHours <= Math.max(6, Math.round(targetHours * 0.25))) {
    return {
      health: 'due_soon',
      targetHours,
      elapsedHours,
      remainingHours,
      label: `${remainingHours}h remaining`,
    };
  }
  return {
    health: 'on_track',
    targetHours,
    elapsedHours,
    remainingHours,
    label: `${remainingHours}h SLA window`,
  };
}

export type TriageIssueCategory =
  | 'impostor_account'
  | 'fake_website'
  | 'deepfake_video'
  | 'video_extortion'
  | 'image_removal'
  | 'copyright_protection'
  | 'news_reputation'
  | 'page_takedown';

export function evaluateCaseReadiness(input: {
  issueCategory: TriageIssueCategory;
  platform: string;
  hasDirectUrl: boolean;
  hasOwnershipOrId: boolean;
  activeExtortionThreat: boolean;
}): {
  recommendedPackage: ServicePackage;
  readinessScore: number;
  escalationChannel: string;
  turnaroundLabel: string;
  checklist: string[];
} {
  const pkg =
    getServiceByCode(input.issueCategory) || SERVICE_PACKAGES[0];
  let score = 35;
  if (input.hasDirectUrl) score += 30;
  if (input.hasOwnershipOrId) score += 25;
  if (input.platform.trim().length >= 2) score += 10;

  const urgent = input.activeExtortionThreat || input.issueCategory === 'video_extortion';
  const turnaroundHours = urgent ? 12 : pkg.slaHours;

  const channelMap: Record<string, string> = {
    Instagram: 'Meta Rights & Impersonation Queue',
    Facebook: 'Meta IP & Privacy Operations Desk',
    TikTok: 'TikTok Trust & Safety Counter-Abuse Portal',
    YouTube: 'Google / YouTube Legal & Privacy Removal Flow',
    'Website / Domain': 'Registrar WHOIS Abuse & Upstream Host Legal Notice',
    Google: 'Search De-indexing & Publisher Escalation',
  };
  const escalationChannel =
    channelMap[input.platform] || `${input.platform || 'Platform'} Official Trust & Abuse Channel`;

  const checklist: string[] = [
    input.hasDirectUrl
      ? 'Direct offending URL ready for timestamped archival.'
      : 'Collect exact public URL(s) of the profile, post, or webpage.',
    input.hasOwnershipOrId
      ? 'Identity or ownership proof verified for submission packet.'
      : 'Prepare government ID, trademark certificate, or original media proof.',
  ];

  if (urgent) {
    checklist.push('Preserve threatening messages, handles, and payment demands without altering timestamps.');
  } else if (input.issueCategory === 'fake_website') {
    checklist.push('Capture domain WHOIS snapshot and legitimate official website URL for contrast.');
  } else if (input.issueCategory === 'deepfake_video') {
    checklist.push('Include unaltered reference footage or official source publication links.');
  } else {
    checklist.push('Document clear visual screenshots showing how the content affects you.');
  }

  return {
    recommendedPackage: pkg,
    readinessScore: Math.min(100, score),
    escalationChannel,
    turnaroundLabel: `${turnaroundHours}h initial triage SLA`,
    checklist,
  };
}

export function computeCaseStats(cases: ProtectionCase[]): {
  total: number;
  inProgress: number;
  resolved: number;
  needsAttention: number;
} {
  let inProgress = 0;
  let resolved = 0;
  let needsAttention = 0;

  for (const item of cases) {
    if (item.status === 'resolved' || item.status === 'closed') {
      resolved += 1;
    } else if (item.status === 'needs_information') {
      needsAttention += 1;
      inProgress += 1;
    } else if (item.status !== 'rejected') {
      inProgress += 1;
    }
  }

  return {
    total: cases.length,
    inProgress,
    resolved,
    needsAttention,
  };
}

export interface WorkspaceSummaryMetrics {
  totalCases: number;
  activeCases: number;
  resolvedCases: number;
  needsAttentionCases: number;
  rejectedCases: number;
  completionRatePercent: number;
  averageTurnaroundHours: number | null;
  averageTurnaroundLabel: string;
  resolvedAverageHours: number | null;
  resolvedAverageLabel: string;
}

export function formatTurnaroundDuration(hours: number | null): string {
  if (hours === null || Number.isNaN(hours) || !Number.isFinite(hours)) {
    return '—';
  }
  const safeHours = Math.max(0, hours);
  if (safeHours < 1) {
    return '< 1h';
  }
  if (safeHours < 48) {
    return `${safeHours.toFixed(1).replace(/\.0$/, '')}h`;
  }
  const days = Math.floor(safeHours / 24);
  const remHours = Math.round(safeHours % 24);
  if (remHours === 24) {
    return `${days + 1}d`;
  }
  if (remHours === 0) {
    return `${days}d`;
  }
  return `${days}d ${remHours}h`;
}

export function computeWorkspaceSummaryMetrics(
  cases: Pick<ProtectionCase, 'status' | 'submitted_at' | 'updated_at' | 'activity'>[],
  nowMs: number = Date.now()
): WorkspaceSummaryMetrics {
  const stats = computeCaseStats(cases as ProtectionCase[]);
  let rejectedCases = 0;
  let totalTurnaroundHours = 0;
  let validCount = 0;
  let resolvedTurnaroundHours = 0;
  let resolvedCount = 0;

  for (const item of cases) {
    if (item.status === 'rejected') {
      rejectedCases += 1;
    }

    const startMs = new Date(item.submitted_at).getTime();
    if (Number.isNaN(startMs)) continue;

    const isTerminal =
      item.status === 'resolved' || item.status === 'closed' || item.status === 'rejected';

    let endMs = nowMs;
    if (isTerminal) {
      const terminalAct = (item.activity || []).find(
        (a) =>
          a.activity_type === 'resolved' ||
          a.activity_type === 'closed' ||
          a.activity_type === 'rejected'
      );
      const parsedEnd = new Date(terminalAct?.created_at || item.updated_at).getTime();
      endMs = Number.isNaN(parsedEnd) ? nowMs : parsedEnd;
    }

    const durationHours = Math.max(0, (endMs - startMs) / 3600000);
    totalTurnaroundHours += durationHours;
    validCount += 1;

    if (item.status === 'resolved' || item.status === 'closed') {
      resolvedTurnaroundHours += durationHours;
      resolvedCount += 1;
    }
  }

  const averageTurnaroundHours = validCount > 0 ? totalTurnaroundHours / validCount : null;
  const resolvedAverageHours = resolvedCount > 0 ? resolvedTurnaroundHours / resolvedCount : null;
  const completionRatePercent =
    stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  return {
    totalCases: stats.total,
    activeCases: stats.inProgress,
    resolvedCases: stats.resolved,
    needsAttentionCases: stats.needsAttention,
    rejectedCases,
    completionRatePercent,
    averageTurnaroundHours,
    averageTurnaroundLabel: formatTurnaroundDuration(averageTurnaroundHours),
    resolvedAverageHours,
    resolvedAverageLabel: formatTurnaroundDuration(resolvedAverageHours),
  };
}

export function filterAndSortCases(
  cases: ProtectionCase[],
  query: string,
  sort: 'newest' | 'oldest' | 'case_az' | 'status' | 'sla_urgent',
  nowMs: number = Date.now(),
  statusLabelResolver?: (status: CaseStatus) => string
): ProtectionCase[] {
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? cases.filter((c) =>
        [
          c.id,
          c.case_number,
          c.title,
          c.platform,
          c.status,
          c.status.replace(/_/g, ' '),
          statusLabelResolver ? statusLabelResolver(c.status) : '',
          c.customer_name,
          c.customer_email,
        ].some((val) => String(val || '').toLowerCase().includes(normalized))
      )
    : [...cases];

  const slaRank = (c: ProtectionCase): number => {
    if (c.status === 'disputed') return 0;
    const sla = computeCaseSla(c, nowMs);
    if (sla.health === 'overdue') return 1;
    if (c.status === 'needs_information') return 2;
    if (sla.health === 'due_soon') return 3;
    if (sla.health === 'on_track') return 4;
    return 5;
  };

  filtered.sort((a, b) => {
    if (sort === 'oldest') {
      return new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime();
    }
    if (sort === 'case_az') {
      return a.case_number.localeCompare(b.case_number);
    }
    if (sort === 'status') {
      return a.status.localeCompare(b.status);
    }
    if (sort === 'sla_urgent') {
      const rankDiff = slaRank(a) - slaRank(b);
      if (rankDiff !== 0) return rankDiff;
      const slaA = computeCaseSla(a, nowMs);
      const slaB = computeCaseSla(b, nowMs);
      if (slaA.remainingHours !== slaB.remainingHours) {
        return slaA.remainingHours - slaB.remainingHours;
      }
      return new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime();
    }
    return new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime();
  });

  return filtered;
}

export function filterAndSortInvoices(
  invoices: InvoiceRecord[],
  query: string,
  sort: 'newest' | 'oldest' | 'amount_high' | 'amount_low' | 'status'
): InvoiceRecord[] {
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? invoices.filter((inv) =>
        [inv.invoice_number, inv.case_number, inv.service_name, inv.status].some((val) =>
          String(val || '').toLowerCase().includes(normalized)
        )
      )
    : [...invoices];

  filtered.sort((a, b) => {
    if (sort === 'oldest') {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (sort === 'amount_high') {
      return b.amount_usd - a.amount_usd;
    }
    if (sort === 'amount_low') {
      return a.amount_usd - b.amount_usd;
    }
    if (sort === 'status') {
      return a.status.localeCompare(b.status);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return filtered;
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function validateInquiryInput(input: {
  name: string;
  email: string;
  interest: string;
  message: string;
  website?: string;
}): { ok: boolean; error?: string } {
  if (input.website && input.website.trim().length > 0) {
    return { ok: false, error: 'Invalid submission.' };
  }
  if (!input.name || input.name.trim().length < 2) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!validateEmail(input.email || '')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!input.message || input.message.trim().length < 5) {
    return { ok: false, error: 'Please briefly describe how we can help.' };
  }
  return { ok: true };
}

export function validateCaseInput(input: {
  title: string;
  platform: string;
  source_url: string;
}): { ok: boolean; error?: string } {
  if (!input.title || input.title.trim().length < 3) {
    return { ok: false, error: 'Please provide a descriptive case title.' };
  }
  if (!input.platform || input.platform.trim().length < 2) {
    return { ok: false, error: 'Please specify the affected platform or website.' };
  }
  try {
    const parsed = new URL(input.source_url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Content link must start with http:// or https://.' };
    }
  } catch {
    return { ok: false, error: 'Please provide a valid URL to the reported content.' };
  }
  return { ok: true };
}

export function sanitizeCsvCell(value: unknown): string {
  const raw =
    typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsv(keys: string[], rows: Record<string, unknown>[]): string {
  const header = keys.map((k) => sanitizeCsvCell(k)).join(',');
  const lines = rows.map((row) => keys.map((k) => sanitizeCsvCell(row[k])).join(','));
  return [header, ...lines].join('\r\n');
}

export function computePlatformOverview(input: {
  customerEmails: string[];
  cases: { status: CaseStatus }[];
  tickets: { status: string }[];
  requests: { status: string }[];
  payments: { status: string }[];
}): {
  organizations: number;
  casesTotal: number;
  casesOpen: number;
  supportTotal: number;
  supportOpen: number;
  requestsTotal: number;
  requestsOpen: number;
  pendingPayments: number;
} {
  const casesOpen = input.cases.filter(
    (c) => c.status !== 'resolved' && c.status !== 'closed' && c.status !== 'rejected'
  ).length;
  const supportOpen = input.tickets.filter(
    (t) => t.status !== 'resolved' && t.status !== 'closed'
  ).length;
  const requestsOpen = input.requests.filter(
    (r) => r.status !== 'completed' && r.status !== 'rejected'
  ).length;
  const pendingPayments = input.payments.filter((p) => p.status === 'pending_review').length;

  return {
    organizations: new Set(input.customerEmails).size,
    casesTotal: input.cases.length,
    casesOpen,
    supportTotal: input.tickets.length,
    supportOpen,
    requestsTotal: input.requests.length,
    requestsOpen,
    pendingPayments,
  };
}

export type ActivityCategory =
  | 'security_role'
  | 'payment_billing'
  | 'case_workflow'
  | 'support_privacy'
  | 'system_modification';

export function classifyAuditCategory(action: string, entityType: string): ActivityCategory {
  const act = String(action || '').toLowerCase();
  const ent = String(entityType || '').toLowerCase();

  if (
    ent === 'platform_role' ||
    ent === 'staff_member' ||
    ent === 'staff_invitation' ||
    ent === 'customer' ||
    ent === 'auth' ||
    ent === 'security_role' ||
    ent === 'platform_view' ||
    ent === 'platform_action' ||
    act.includes('role') ||
    act.includes('access') ||
    act.includes('invitation') ||
    act.includes('auth') ||
    act.includes('login') ||
    act.includes('signed_out') ||
    act.includes('otp_') ||
    act.includes('session') ||
    act.includes('denied') ||
    act.includes('blocked') ||
    act.includes('_deleted') ||
    act.includes('deletion_completed') ||
    act.includes('_revoked')
  ) {
    return 'security_role';
  }

  if (ent === 'payment' || ent === 'invoice' || act.includes('payment') || act.includes('invoice')) {
    return 'payment_billing';
  }

  if (
    ent === 'case' ||
    act.includes('case_') ||
    act.includes('submission') ||
    act.includes('verification') ||
    act.includes('evidence')
  ) {
    return 'case_workflow';
  }

  if (
    ent === 'support' ||
    ent === 'data_request' ||
    ent === 'user' ||
    act.includes('support') ||
    act.includes('privacy') ||
    act.includes('profile') ||
    act.includes('data_request')
  ) {
    return 'support_privacy';
  }

  return 'system_modification';
}

export function formatActivityActionLabel(action: string): string {
  const cleaned = String(action || 'system_event').replaceAll('_', ' ').trim();
  if (!cleaned) return 'System event';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function mergeActivityEventsIdempotent(
  existing: AuditEventRecord[],
  incoming: AuditEventRecord | AuditEventRecord[],
  maxItems = 200
): AuditEventRecord[] {
  const list = Array.isArray(incoming) ? incoming : [incoming];
  const byId = new Map<string, AuditEventRecord>();

  for (const item of existing) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }
  for (const item of list) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, maxItems);
}

export function filterActivityEvents(
  events: AuditEventRecord[],
  opts: { query: string; category: ActivityCategory | 'all' }
): AuditEventRecord[] {
  const q = opts.query.trim().toLowerCase();
  return events.filter((ev) => {
    if (opts.category !== 'all' && classifyAuditCategory(ev.action, ev.entity_type) !== opts.category) {
      return false;
    }
    if (!q) return true;
    const detailsText = ev.details ? JSON.stringify(ev.details) : '';
    return [
      ev.actor,
      ev.actor_role,
      ev.action,
      ev.severity,
      ev.outcome,
      ev.entity_type,
      ev.entity_id,
      ev.organization_name,
      ev.ip_address,
      detailsText,
    ].some((v) => String(v || '').toLowerCase().includes(q));
  });
}

export type PlatformPermission =
  | 'overview'
  | 'customers'
  | 'payments'
  | 'cases'
  | 'support'
  | 'requests'
  | 'audit'
  | 'reports'
  | 'visitors'
  | 'roles'
  | 'write_cases'
  | 'write_payments'
  | 'write_support'
  | 'write_requests'
  | 'write_roles'
  | 'broadcast';

export const ROLE_PERMISSIONS: Record<PlatformRoleName, PlatformPermission[]> = {
  operations_admin: [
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
    'write_cases',
    'write_payments',
    'write_support',
    'write_requests',
    'write_roles',
    'broadcast',
  ],
  case_manager: [
    'overview',
    'customers',
    'cases',
    'support',
    'audit',
    'reports',
    'write_cases',
    'write_support',
  ],
  support_agent: [
    'overview',
    'customers',
    'cases',
    'support',
    'audit',
    'write_support',
  ],
  privacy_officer: [
    'overview',
    'customers',
    'requests',
    'audit',
    'reports',
    'write_requests',
  ],
  auditor: [
    'overview',
    'customers',
    'payments',
    'cases',
    'support',
    'requests',
    'audit',
    'reports',
    'visitors',
  ],
};

export function hasPlatformPermission(
  role: PlatformRoleName | string,
  permission: PlatformPermission
): boolean {
  const perms = ROLE_PERMISSIONS[role as PlatformRoleName];
  if (!perms) return false;
  return perms.includes(permission);
}

export function getInquiryTrackingCode(inquiryId: string): string {
  const cleaned = String(inquiryId || '')
    .replace(/^inq-/i, '')
    .trim()
    .toUpperCase();
  return `INQ-${cleaned}`;
}

export function normalizeTrackingCode(code: string): string {
  return String(code || '').trim().toUpperCase();
}

export interface DomainIntelLookupResult {
  ok: boolean;
  domain: string;
  registrableDomain: string;
  registrarName: string | null;
  registrarIanaId: string | null;
  registrarAbuseEmail: string | null;
  registrarAbusePhone: string | null;
  nameservers: string[];
  resolvedIps: string[];
  ipAsn: string | null;
  ipOrg: string | null;
  ipCountry: string | null;
  hostingAbuseEmail: string | null;
  allAbuseEmails: string[];
  rdapSourceUrl: string | null;
  ipRdapSourceUrl: string | null;
  statusFlags: string[];
  checkedAt: string;
  error?: string;
}

const MULTI_PART_PUBLIC_SUFFIXES = new Set([
  'co.uk',
  'org.uk',
  'me.uk',
  'ac.uk',
  'gov.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.jp',
  'or.jp',
  'ne.jp',
  'com.br',
  'com.tr',
  'co.za',
  'com.iq',
  'net.iq',
  'org.iq',
  'edu.iq',
  'gov.iq',
  'co.in',
  'com.mx',
  'com.cn',
  'com.sg',
  'co.nz',
  'com.my',
  'com.pk',
]);

export function extractLookupHostname(rawInput: string): {
  ok: boolean;
  hostname?: string;
  registrableDomain?: string;
  error?: string;
} {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid public domain name or http(s) URL.' };
  }

  const candidateUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const safeCheck = isPublicHttpUrlSafe(candidateUrl);
  if (!safeCheck.ok || !safeCheck.url) {
    return { ok: false, error: safeCheck.error || 'Target domain is not valid or public.' };
  }

  const host = safeCheck.url.hostname.replace(/\.+$/, '').toLowerCase();
  if (!host || !host.includes('.') || /^[0-9.]+$/.test(host) || host.includes(':')) {
    return {
      ok: false,
      error: 'Please enter a valid public domain hostname (for example, fake-brand.com).',
    };
  }
  if (
    host.endsWith('.internal') ||
    host.endsWith('.arpa') ||
    host.endsWith('.home') ||
    host.endsWith('.lan')
  ) {
    return { ok: false, error: 'Internal and reserved domain suffixes are blocked.' };
  }
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
    return { ok: false, error: 'Hostname contains invalid domain characters.' };
  }

  const labels = host.split('.');
  let registrableDomain = host;
  if (labels.length >= 3) {
    const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
    if (MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo)) {
      registrableDomain = labels.slice(-3).join('.');
    } else {
      registrableDomain = lastTwo;
    }
  }

  return { ok: true, hostname: host, registrableDomain };
}

function extractVcardField(vcardArray: unknown, fieldName: string): string | null {
  if (!Array.isArray(vcardArray) || vcardArray.length < 2 || !Array.isArray(vcardArray[1])) {
    return null;
  }
  for (const prop of vcardArray[1]) {
    if (!Array.isArray(prop) || prop.length < 4) continue;
    const key = String(prop[0] || '').toLowerCase();
    if (key !== fieldName) continue;
    const rawVal = prop[3];
    if (typeof rawVal === 'string' && rawVal.trim()) {
      return rawVal.replace(/[\r\n\0]+/g, ' ').trim();
    }
    if (Array.isArray(rawVal)) {
      const joined = rawVal.filter((v) => typeof v === 'string' && v.trim()).join(' ').trim();
      if (joined) return joined.replace(/[\r\n\0]+/g, ' ').trim();
    }
  }
  return null;
}

function extractAllEmailsFromVcard(vcardArray: unknown): string[] {
  const out: string[] = [];
  if (!Array.isArray(vcardArray) || vcardArray.length < 2 || !Array.isArray(vcardArray[1])) {
    return out;
  }
  for (const prop of vcardArray[1]) {
    if (!Array.isArray(prop) || prop.length < 4) continue;
    if (String(prop[0] || '').toLowerCase() !== 'email') continue;
    const val = String(prop[3] || '').replace(/[\r\n\0]+/g, '').trim().toLowerCase();
    if (validateEmail(val) && !out.includes(val)) {
      out.push(val);
    }
  }
  return out;
}

function collectRdapEntities(entities: unknown): Array<Record<string, unknown>> {
  const collected: Array<Record<string, unknown>> = [];
  if (!Array.isArray(entities)) return collected;
  for (const item of entities) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    collected.push(rec);
    if (Array.isArray(rec.entities)) {
      collected.push(...collectRdapEntities(rec.entities));
    }
  }
  return collected;
}

export function parseRdapDomainResponse(rawJson: unknown): {
  registrarName: string | null;
  registrarIanaId: string | null;
  registrarAbuseEmail: string | null;
  registrarAbusePhone: string | null;
  nameservers: string[];
  statusFlags: string[];
  relatedRdapUrl: string | null;
} {
  if (!rawJson || typeof rawJson !== 'object') {
    return {
      registrarName: null,
      registrarIanaId: null,
      registrarAbuseEmail: null,
      registrarAbusePhone: null,
      nameservers: [],
      statusFlags: [],
      relatedRdapUrl: null,
    };
  }

  const data = rawJson as Record<string, unknown>;

  const nameservers: string[] = [];
  if (Array.isArray(data.nameservers)) {
    for (const ns of data.nameservers) {
      if (ns && typeof ns === 'object') {
        const ldh = String((ns as Record<string, unknown>).ldhName || '')
          .replace(/\.+$/, '')
          .trim()
          .toLowerCase();
        if (ldh && !nameservers.includes(ldh)) {
          nameservers.push(ldh);
        }
      }
    }
  }

  const statusFlags: string[] = [];
  if (Array.isArray(data.status)) {
    for (const st of data.status) {
      if (typeof st === 'string' && st.trim()) {
        statusFlags.push(st.trim());
      }
    }
  }

  let relatedRdapUrl: string | null = null;
  if (Array.isArray(data.links)) {
    for (const link of data.links) {
      if (!link || typeof link !== 'object') continue;
      const l = link as Record<string, unknown>;
      const rel = String(l.rel || '').toLowerCase();
      const href = String(l.href || '').trim();
      const type = String(l.type || '').toLowerCase();
      if (rel === 'related' && href.startsWith('https://') && (type.includes('rdap') || href.includes('/domain/'))) {
        relatedRdapUrl = href;
        break;
      }
    }
  }

  const allEntities = collectRdapEntities(data.entities);
  let registrarName: string | null = null;
  let registrarIanaId: string | null = null;
  let registrarAbuseEmail: string | null = null;
  let registrarAbusePhone: string | null = null;

  for (const ent of allEntities) {
    const roles = Array.isArray(ent.roles) ? ent.roles.map((r) => String(r).toLowerCase()) : [];
    const vcardEmails = extractAllEmailsFromVcard(ent.vcardArray);

    if (roles.includes('registrar')) {
      if (!registrarName) {
        registrarName =
          extractVcardField(ent.vcardArray, 'fn') ||
          extractVcardField(ent.vcardArray, 'org') ||
          null;
      }
      if (!registrarIanaId && Array.isArray(ent.publicIds)) {
        for (const pid of ent.publicIds) {
          if (!pid || typeof pid !== 'object') continue;
          const p = pid as Record<string, unknown>;
          if (String(p.type || '').toLowerCase().includes('iana') && p.identifier) {
            registrarIanaId = String(p.identifier).trim();
            break;
          }
        }
      }
      if (!registrarAbuseEmail && vcardEmails.length > 0 && roles.includes('abuse')) {
        registrarAbuseEmail = vcardEmails[0];
      }
    }

    if (roles.includes('abuse')) {
      if (!registrarAbuseEmail && vcardEmails.length > 0) {
        registrarAbuseEmail = vcardEmails[0];
      }
      if (!registrarAbusePhone) {
        const rawTel = extractVcardField(ent.vcardArray, 'tel');
        if (rawTel) {
          registrarAbusePhone = rawTel.replace(/^tel:/i, '').trim();
        }
      }
    }
  }

  // Fallback: if registrar entity had an email directly without explicit 'abuse' role tag
  if (!registrarAbuseEmail) {
    for (const ent of allEntities) {
      const roles = Array.isArray(ent.roles) ? ent.roles.map((r) => String(r).toLowerCase()) : [];
      if (!roles.includes('registrar')) continue;
      const vcardEmails = extractAllEmailsFromVcard(ent.vcardArray);
      const abuseLike = vcardEmails.find((e) => e.includes('abuse')) || vcardEmails[0];
      if (abuseLike) {
        registrarAbuseEmail = abuseLike;
        break;
      }
    }
  }

  return {
    registrarName,
    registrarIanaId,
    registrarAbuseEmail,
    registrarAbusePhone,
    nameservers,
    statusFlags,
    relatedRdapUrl,
  };
}

export function parseRdapIpResponse(rawJson: unknown): {
  ipAsn: string | null;
  ipOrg: string | null;
  ipCountry: string | null;
  hostingAbuseEmail: string | null;
  allEmails: string[];
} {
  if (!rawJson || typeof rawJson !== 'object') {
    return {
      ipAsn: null,
      ipOrg: null,
      ipCountry: null,
      hostingAbuseEmail: null,
      allEmails: [],
    };
  }
  const data = rawJson as Record<string, unknown>;

  let ipAsn: string | null = null;
  if (Array.isArray(data.arin_originas0_originautnums) && data.arin_originas0_originautnums.length > 0) {
    const first = String(data.arin_originas0_originautnums[0] || '').trim();
    if (first) ipAsn = first.toUpperCase().startsWith('AS') ? first.toUpperCase() : `AS${first}`;
  } else if (typeof data.asn === 'string' || typeof data.asn === 'number') {
    const rawAsn = String(data.asn).trim();
    if (rawAsn) ipAsn = rawAsn.toUpperCase().startsWith('AS') ? rawAsn.toUpperCase() : `AS${rawAsn}`;
  }

  const netName = typeof data.name === 'string' ? data.name.trim() : '';
  const ipCountry = typeof data.country === 'string' ? data.country.trim().toUpperCase() : null;

  const allEntities = collectRdapEntities(data.entities);
  let ipOrg: string | null = null;
  let hostingAbuseEmail: string | null = null;
  const allEmails: string[] = [];
  const genericRoleNames = new Set(['abuse', 'admin', 'noc', 'technical', 'hostmaster', 'security', 'postmaster']);
  const pickEntityOrgName = (vcard: unknown): string | null => {
    const orgVal = extractVcardField(vcard, 'org');
    const fnVal = extractVcardField(vcard, 'fn');
    if (fnVal && !genericRoleNames.has(fnVal.toLowerCase())) {
      return fnVal;
    }
    if (orgVal) return orgVal;
    if (fnVal && !genericRoleNames.has(fnVal.toLowerCase())) return fnVal;
    return null;
  };

  for (const ent of allEntities) {
    const roles = Array.isArray(ent.roles) ? ent.roles.map((r) => String(r).toLowerCase()) : [];
    const emails = extractAllEmailsFromVcard(ent.vcardArray);
    for (const em of emails) {
      if (!allEmails.includes(em)) allEmails.push(em);
    }

    if (roles.includes('registrant') && !ipOrg) {
      ipOrg = pickEntityOrgName(ent.vcardArray);
    }

    if (roles.includes('abuse')) {
      if (!hostingAbuseEmail && emails.length > 0) {
        hostingAbuseEmail = emails.find((e) => e.includes('abuse')) || emails[0];
      }
      if (!ipOrg) {
        ipOrg = pickEntityOrgName(ent.vcardArray);
      }
    } else if (!ipOrg && (roles.includes('technical') || roles.includes('noc') || roles.includes('administrative'))) {
      ipOrg = pickEntityOrgName(ent.vcardArray);
    }
  }

  if (!hostingAbuseEmail && allEmails.length > 0) {
    hostingAbuseEmail = allEmails.find((e) => e.includes('abuse')) || allEmails[0];
  }
  if (!ipOrg && netName) {
    ipOrg = netName;
  } else if (ipOrg && netName && !ipOrg.toLowerCase().includes(netName.toLowerCase())) {
    ipOrg = `${ipOrg} (${netName})`;
  }

  return {
    ipAsn,
    ipOrg,
    ipCountry,
    hostingAbuseEmail,
    allEmails,
  };
}

export function findRdapBaseUrlFromDnsBootstrap(tld: string, bootstrapJson: unknown): string | null {
  const cleanTld = String(tld || '').replace(/^\.+/, '').trim().toLowerCase();
  if (!cleanTld || !bootstrapJson || typeof bootstrapJson !== 'object') return null;
  const services = (bootstrapJson as { services?: unknown }).services;
  if (!Array.isArray(services)) return null;

  for (const entry of services) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const tlds = Array.isArray(entry[0]) ? entry[0] : [];
    const urls = Array.isArray(entry[1]) ? entry[1] : [];
    if (tlds.some((item) => String(item || '').toLowerCase() === cleanTld)) {
      const httpsUrl = urls.find((u) => typeof u === 'string' && u.startsWith('https://'));
      if (typeof httpsUrl === 'string') {
        return httpsUrl.endsWith('/') ? httpsUrl : `${httpsUrl}/`;
      }
    }
  }
  return null;
}

function ipv4ToUint32(ip: string): number | null {
  const m = ip.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const octets = m.slice(1).map(Number);
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return (((octets[0] << 24) >>> 0) + ((octets[1] << 16) >>> 0) + ((octets[2] << 8) >>> 0) + octets[3]) >>> 0;
}

export function findRdapBaseUrlFromIpBootstrap(ip: string, bootstrapJson: unknown): string | null {
  const targetInt = ipv4ToUint32(ip);
  if (targetInt === null || !bootstrapJson || typeof bootstrapJson !== 'object') return null;
  const services = (bootstrapJson as { services?: unknown }).services;
  if (!Array.isArray(services)) return null;

  let bestMaskBits = -1;
  let bestUrl: string | null = null;

  for (const entry of services) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const cidrs = Array.isArray(entry[0]) ? entry[0] : [];
    const urls = Array.isArray(entry[1]) ? entry[1] : [];
    const httpsUrl = urls.find((u) => typeof u === 'string' && u.startsWith('https://'));
    if (typeof httpsUrl !== 'string') continue;

    for (const cidrRaw of cidrs) {
      const cidr = String(cidrRaw || '').trim();
      const [netIp, prefixStr] = cidr.split('/');
      const netInt = ipv4ToUint32(netIp || '');
      const prefixLen = Number(prefixStr);
      if (netInt === null || !Number.isInteger(prefixLen) || prefixLen < 0 || prefixLen > 32) {
        continue;
      }
      const mask = prefixLen === 0 ? 0 : (0xffffffff << (32 - prefixLen)) >>> 0;
      if (((targetInt & mask) >>> 0) === ((netInt & mask) >>> 0) && prefixLen > bestMaskBits) {
        bestMaskBits = prefixLen;
        bestUrl = httpsUrl.endsWith('/') ? httpsUrl : `${httpsUrl}/`;
      }
    }
  }

  return bestUrl;
}

export function generateTakedownNoticePacket(input: {
  caseItem: ProtectionCase;
  customerName: string;
  customerEmail: string;
  organizationName?: string;
  targetChannel?: 'platform_rights' | 'registrar_whois' | 'search_deindex' | 'publisher_legal';
  domainIntel?: DomainIntelLookupResult | null;
}): { subject: string; channelHint: string; body: string } {
  const { caseItem, customerName, customerEmail, domainIntel } = input;
  const org = input.organizationName || customerName;
  const channel = input.targetChannel || 'platform_rights';

  const hasValidIntel = Boolean(domainIntel && domainIntel.ok && domainIntel.domain);
  const abuseTargets = hasValidIntel && domainIntel ? domainIntel.allAbuseEmails : [];

  const registrarDeskSummary =
    hasValidIntel && domainIntel
      ? [
          domainIntel.registrarName || 'Domain Registrar & Hosting Abuse Desk',
          domainIntel.registrarAbuseEmail || domainIntel.hostingAbuseEmail || '',
        ]
          .filter(Boolean)
          .join(' — ')
      : 'Domain Registrar & Upstream Hosting Abuse Compliance Desk';

  const publisherDeskSummary =
    hasValidIntel && domainIntel && (domainIntel.ipOrg || domainIntel.hostingAbuseEmail)
      ? [
          domainIntel.ipOrg || 'Online Publisher & Hosting Legal Desk',
          domainIntel.hostingAbuseEmail || domainIntel.registrarAbuseEmail || '',
        ]
          .filter(Boolean)
          .join(' — ')
      : 'Online Publisher Legal & Editorial Corrections Desk';

  const channelTitles: Record<typeof channel, string> = {
    platform_rights: `${caseItem.platform} Trust, Safety & Intellectual Property Operations`,
    registrar_whois: registrarDeskSummary,
    search_deindex: 'Search Engine Legal Removal & De-Indexing Review Team',
    publisher_legal: publisherDeskSummary,
  };

  const routeLabel =
    caseItem.complaint_type === 'copyright'
      ? 'DMCA Copyright Infringement Takedown Notice (17 U.S.C. § 512(c))'
      : caseItem.complaint_type === 'deepfake'
        ? 'Unauthorized Synthetic / Deepfake Likeness Removal Notice'
        : caseItem.complaint_type === 'extortion'
          ? 'URGENT: Non-Consensual Content & Extortion Escalation Notice'
          : caseItem.complaint_type === 'impersonation'
            ? 'Brand & Identity Impersonation Takedown Notice'
            : 'Formal Privacy & Unauthorized Content Removal Request';

  const evidenceLines =
    caseItem.evidence && caseItem.evidence.length > 0
      ? caseItem.evidence
          .map(
            (ev, idx) =>
              `${idx + 1}. ${ev.title} [${ev.category}]${
                ev.sha256_preview ? ` — SHA-256 prefix: ${ev.sha256_preview}` : ''
              }${ev.reference_url ? ` — Ref: ${ev.reference_url}` : ''}`
          )
          .join('\n')
      : '1. Supporting identity/ownership documentation archived in Full Remove encrypted vault.';

  const intelBlock =
    hasValidIntel && domainIntel
      ? [
          '',
          '1B. NETWORK & REGISTRAR INTELLIGENCE (RDAP / DNS)',
          `Target Domain: ${domainIntel.domain} (Registrable: ${domainIntel.registrableDomain})`,
          `Registrar: ${domainIntel.registrarName || 'Unavailable via public RDAP'}${
            domainIntel.registrarIanaId ? ` (IANA #${domainIntel.registrarIanaId})` : ''
          }`,
          `Registrar Abuse Contact: ${domainIntel.registrarAbuseEmail || 'Not published in RDAP'}${
            domainIntel.registrarAbusePhone ? ` · Tel: ${domainIntel.registrarAbusePhone}` : ''
          }`,
          `Hosting / IP Network: ${
            [domainIntel.ipOrg, domainIntel.ipAsn, domainIntel.ipCountry]
              .filter(Boolean)
              .join(' · ') || 'Unavailable'
          }`,
          `Resolved IP(s): ${
            domainIntel.resolvedIps.length > 0 ? domainIntel.resolvedIps.join(', ') : 'None resolved'
          }`,
          `Hosting Abuse Contact: ${domainIntel.hostingAbuseEmail || 'Not published in IP RDAP'}`,
          `Nameservers: ${
            domainIntel.nameservers.length > 0 ? domainIntel.nameservers.join(', ') : 'None returned'
          }`,
        ]
      : [];

  const subject = `[${caseItem.case_number}] ${routeLabel} — ${caseItem.platform}`;
  const toHeader =
    (channel === 'registrar_whois' || channel === 'publisher_legal') && abuseTargets.length > 0
      ? `${channelTitles[channel]} (${abuseTargets.join(', ')})`
      : channelTitles[channel];

  const body = [
    `TO: ${toHeader}`,
    `FROM: Full Remove Operations Desk on behalf of ${org} (${customerEmail})`,
    `CASE REFERENCE: ${caseItem.case_number}`,
    `DATE (UTC): ${new Date().toISOString()}`,
    `SUBJECT: ${subject}`,
    '',
    '1. REPORTED INFRINGING / UNAUTHORIZED URL',
    `Platform / Host: ${caseItem.platform}`,
    `Direct URL: ${caseItem.source_url}`,
    `Classification: ${formatStatusLabel(caseItem.complaint_type).toUpperCase()}`,
    ...intelBlock,
    '',
    '2. SUMMARY OF VIOLATION & BASIS FOR REMOVAL',
    caseItem.description || caseItem.title,
    '',
    '3. VERIFIED EVIDENCE INVENTORY',
    evidenceLines,
    '',
    '4. GOOD-FAITH & AUTHORIZATION STATEMENT',
    `We state in good faith that the use or publication of the material at the URL above is not authorized by ${customerName}, their legal representatives, or applicable law. We represent that the information in this notice is accurate and respectfully request expeditious removal or disabling of access.`,
    '',
    'Respectfully submitted,',
    'Full Remove Content Protection & Escalation Operations',
    `Authorized Representative Contact: fullremove2026@gmail.com (Ref: ${caseItem.case_number})`,
  ].join('\n');

  return {
    subject,
    channelHint: channelTitles[channel],
    body,
  };
}

export function isPublicHttpUrlSafe(rawUrl: string): { ok: boolean; url?: URL; error?: string } {
  let parsed: URL;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs can be checked.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]'
  ) {
    return { ok: false, error: 'Internal and loopback hostnames are blocked.' };
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return { ok: false, error: 'Private and link-local IP ranges are blocked.' };
    }
  }
  return { ok: true, url: parsed };
}

export function classifyHttpCheckResult(statusCode: number): VerificationCheckItem['result'] {
  if (statusCode === 404 || statusCode === 410 || statusCode === 451) {
    return 'confirmed_removed';
  }
  if (statusCode === 401 || statusCode === 403) {
    return 'login_required';
  }
  if (statusCode >= 300 && statusCode < 400) {
    return 'redirected';
  }
  if (statusCode >= 200 && statusCode < 300) {
    return 'still_accessible';
  }
  return 'not_found_unclear';
}

export type CaseProgressionPhaseId =
  | 'investigation'
  | 'submission'
  | 'pending_verification'
  | 'resolved';

export interface CaseProgressionStep {
  id: CaseProgressionPhaseId;
  stepNumber: string;
  label: string;
  description: string;
  state: 'completed' | 'current' | 'upcoming' | 'attention';
}

export interface CaseProgressionState {
  currentPhaseId: CaseProgressionPhaseId;
  currentPhaseLabel: string;
  progressPercent: number;
  exceptionFlag: 'none' | 'needs_information' | 'rejected' | 'disputed';
  exceptionNote: string | null;
  phases: CaseProgressionStep[];
}

export function computeCaseProgression(
  c: Pick<ProtectionCase, 'status' | 'submissions' | 'verifications'>
): CaseProgressionState {
  const baseSteps: { id: CaseProgressionPhaseId; stepNumber: string; label: string; description: string }[] = [
    {
      id: 'investigation',
      stepNumber: '01',
      label: 'Investigation',
      description: 'Evidence audit, URL capture & legal route review',
    },
    {
      id: 'submission',
      stepNumber: '02',
      label: 'Submission',
      description: 'Formal takedown filed with platform or host',
    },
    {
      id: 'pending_verification',
      stepNumber: '03',
      label: 'Pending Verification',
      description: 'Platform action logged; live URL permanence checks',
    },
    {
      id: 'resolved',
      stepNumber: '04',
      label: 'Resolved',
      description: 'Removal verified & file archived',
    },
  ];

  const status = c.status;
  let activeIdx = 0;
  let progressPercent = 25;
  let exceptionFlag: CaseProgressionState['exceptionFlag'] = 'none';
  let exceptionNote: string | null = null;
  let allDone = false;

  if (status === 'resolved' || status === 'closed') {
    activeIdx = 3;
    progressPercent = 100;
    allDone = true;
  } else if (status === 'action_taken') {
    activeIdx = 2;
    progressPercent = 75;
  } else if (status === 'submitted_to_platform') {
    activeIdx = 1;
    progressPercent = 50;
  } else if (status === 'approved') {
    activeIdx = 0;
    progressPercent = 35;
  } else if (status === 'needs_information') {
    activeIdx = 0;
    progressPercent = 25;
    exceptionFlag = 'needs_information';
    exceptionNote = 'Awaiting requested documentation or clarification from customer.';
  } else if (status === 'disputed') {
    activeIdx = (c.submissions?.length || 0) > 0 ? 1 : 0;
    progressPercent = activeIdx === 1 ? 50 : 25;
    exceptionFlag = 'disputed';
    exceptionNote = 'Escalated for secondary dispute or counter-notice review.';
  } else if (status === 'rejected') {
    activeIdx = (c.submissions?.length || 0) > 0 ? 1 : 0;
    progressPercent = activeIdx === 1 ? 50 : 25;
    exceptionFlag = 'rejected';
    exceptionNote = 'Case rejected or halted by platform / compliance review.';
  } else {
    // 'submitted' | 'reviewing'
    activeIdx = 0;
    progressPercent = status === 'reviewing' ? 30 : 20;
  }

  const phases: CaseProgressionStep[] = baseSteps.map((step, idx) => {
    let state: CaseProgressionStep['state'] = 'upcoming';
    if (allDone) {
      state = 'completed';
    } else if (idx < activeIdx) {
      state = 'completed';
    } else if (idx === activeIdx) {
      state = exceptionFlag !== 'none' ? 'attention' : 'current';
    }
    return {
      ...step,
      state,
    };
  });

  return {
    currentPhaseId: baseSteps[activeIdx].id,
    currentPhaseLabel: baseSteps[activeIdx].label,
    progressPercent,
    exceptionFlag,
    exceptionNote,
    phases,
  };
}

export type CaseTimelineEventCategory =
  | 'submitted'
  | 'status'
  | 'evidence'
  | 'submission'
  | 'platform_response'
  | 'verification'
  | 'message';

export interface CaseTimelineEvent {
  id: string;
  timestamp: string;
  label: string;
  detail: string;
  category: CaseTimelineEventCategory;
  meta?: string;
}

export function formatTimelineTimestampUtc(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || '');
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

function activityTypeMeta(activityType: string): {
  label: string;
  category: CaseTimelineEventCategory;
  rank: number;
} {
  switch (activityType) {
    case 'submitted':
      return { label: 'Case submitted', category: 'submitted', rank: 10 };
    case 'evidence_added':
      return { label: 'Evidence uploaded', category: 'evidence', rank: 20 };
    case 'reviewing':
      return { label: 'Investigation started', category: 'status', rank: 30 };
    case 'needs_information':
      return { label: 'Information requested', category: 'status', rank: 32 };
    case 'approved':
      return { label: 'Approved for filing', category: 'status', rank: 35 };
    case 'submitted_to_platform':
      return { label: 'Submitted to platform', category: 'submission', rank: 40 };
    case 'action_taken':
      return { label: 'Platform action taken', category: 'platform_response', rank: 55 };
    case 'resolved':
      return { label: 'Case resolved', category: 'status', rank: 70 };
    case 'rejected':
      return { label: 'Case rejected', category: 'status', rank: 70 };
    case 'disputed':
      return { label: 'Dispute reopened', category: 'status', rank: 70 };
    case 'closed':
      return { label: 'Case closed', category: 'status', rank: 75 };
    default:
      return { label: formatActivityActionLabel(activityType), category: 'status', rank: 38 };
  }
}

export function buildCaseChronologicalLog(
  caseItem: Pick<
    ProtectionCase,
    'evidence' | 'activity' | 'messages' | 'submissions' | 'verifications'
  >,
  order: 'asc' | 'desc' = 'asc'
): CaseTimelineEvent[] {
  interface RankedEvent {
    event: CaseTimelineEvent;
    ms: number;
    rank: number;
  }

  const items: RankedEvent[] = [];
  const evidenceList = caseItem.evidence || [];
  const evidenceTitles = new Set(evidenceList.map((ev) => ev.title.trim().toLowerCase()));
  const evidenceHashes = new Set(
    evidenceList.map((ev) => (ev.sha256_preview || '').trim().toLowerCase()).filter(Boolean)
  );

  // 1. Evidence vault items -> 'Evidence uploaded'
  for (const ev of evidenceList) {
    const filePart = ev.file_name ? ` (${ev.file_name})` : '';
    const notesPart = ev.notes ? ` — ${ev.notes}` : '';
    const metaParts = [
      ev.uploaded_by_role === 'staff' ? 'Analyst upload' : 'Customer upload',
      ev.sha256_preview ? `SHA256:${ev.sha256_preview}` : '',
      ev.has_encrypted_file ? 'AES-256-GCM' : '',
    ].filter(Boolean);

    items.push({
      ms: new Date(ev.created_at).getTime() || 0,
      rank: 20,
      event: {
        id: `ev-${ev.id}`,
        timestamp: ev.created_at,
        label: 'Evidence uploaded',
        detail: `${ev.title}${filePart}${notesPart}`,
        category: 'evidence',
        meta: metaParts.join(' · ') || undefined,
      },
    });
  }

  // 2. Customer-visible workflow activity (deduplicating redundant evidence_added entries)
  for (const act of caseItem.activity || []) {
    if (act.visibility !== 'customer') continue;

    if (act.activity_type === 'evidence_added') {
      const msgLower = act.message.toLowerCase();
      const matchedExisting =
        Array.from(evidenceTitles).some((t) => t && msgLower.includes(t)) ||
        Array.from(evidenceHashes).some((h) => h && msgLower.includes(h));
      if (matchedExisting) {
        continue;
      }
    }

    const meta = activityTypeMeta(act.activity_type);
    items.push({
      ms: new Date(act.created_at).getTime() || 0,
      rank: meta.rank,
      event: {
        id: `act-${act.id}`,
        timestamp: act.created_at,
        label: meta.label,
        detail: act.message,
        category: meta.category,
      },
    });
  }

  // 3. Platform filings & platform responses
  for (const sub of caseItem.submissions || []) {
    const hasPlatformResponse =
      Boolean(sub.response_summary && sub.response_summary.trim()) ||
      ['acknowledged', 'under_review', 'action_taken', 'rejected', 'disputed'].includes(sub.status);

    const metaParts = [
      formatStatusLabel(sub.status),
      sub.external_reference ? `Ref #${sub.external_reference}` : '',
    ].filter(Boolean);

    if (hasPlatformResponse) {
      items.push({
        ms: new Date(sub.submitted_at).getTime() || 0,
        rank: 50,
        event: {
          id: `sub-${sub.id}`,
          timestamp: sub.submitted_at,
          label: 'Platform responded',
          detail: `${sub.platform}: ${sub.response_summary || formatStatusLabel(sub.status)}`,
          category: 'platform_response',
          meta: metaParts.join(' · ') || undefined,
        },
      });
    } else {
      items.push({
        ms: new Date(sub.submitted_at).getTime() || 0,
        rank: 42,
        event: {
          id: `sub-${sub.id}`,
          timestamp: sub.submitted_at,
          label: 'Platform filing submitted',
          detail: `${sub.platform} via ${formatStatusLabel(sub.submission_channel)}`,
          category: 'submission',
          meta: metaParts.join(' · ') || undefined,
        },
      });
    }
  }

  // 4. Case messages (customer & staff)
  for (const msg of caseItem.messages || []) {
    items.push({
      ms: new Date(msg.created_at).getTime() || 0,
      rank: 58,
      event: {
        id: `msg-${msg.id}`,
        timestamp: msg.created_at,
        label: msg.sender_role === 'staff' ? 'Specialist message' : 'Customer message',
        detail: msg.message,
        category: 'message',
        meta: msg.sender_email,
      },
    });
  }

  // 5. Live URL removal verification checks
  for (const ver of caseItem.verifications || []) {
    items.push({
      ms: new Date(ver.checked_at).getTime() || 0,
      rank: 65,
      event: {
        id: `ver-${ver.id}`,
        timestamp: ver.checked_at,
        label: 'Verification check',
        detail: `${formatStatusLabel(ver.result)}${ver.notes ? ` — ${ver.notes}` : ''}`,
        category: 'verification',
        meta: ver.checked_url,
      },
    });
  }

  items.sort((a, b) => {
    const diff = order === 'desc' ? b.ms - a.ms : a.ms - b.ms;
    if (diff !== 0) return diff;
    return order === 'desc' ? b.rank - a.rank : a.rank - b.rank;
  });

  return items.map((entry) => entry.event);
}

export type PreviewFileKind = 'image' | 'pdf' | 'video' | 'text' | 'unsupported';

export function classifyPreviewFileKind(mimeType?: string, fileName?: string): PreviewFileKind {
  const mime = String(mimeType || '').trim().toLowerCase();
  const ext = String(fileName || '').trim().toLowerCase().split('.').pop() || '';

  if (
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/webp' ||
    mime === 'image/gif' ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)
  ) {
    return 'image';
  }

  if (mime === 'application/pdf' || ext === 'pdf') {
    return 'pdf';
  }

  if (
    mime === 'video/mp4' ||
    mime === 'video/webm' ||
    mime === 'video/quicktime' ||
    mime.startsWith('video/') ||
    ['mp4', 'webm', 'mov', 'm4v'].includes(ext)
  ) {
    return 'video';
  }

  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    ['txt', 'csv', 'json', 'log', 'md'].includes(ext)
  ) {
    return 'text';
  }

  return 'unsupported';
}

export function formatFileSizeLabel(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) {
    return `${Math.round(safe)} B`;
  }
  if (safe < 1024 * 1024) {
    return `${Math.max(1, Math.round(safe / 1024))} KB`;
  }
  return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
}

export function decodeBase64ToUtf8Preview(
  base64: string,
  maxChars = 12000
): { text: string; truncated: boolean } {
  const cleaned = String(base64 || '')
    .replace(/^data:[^;]+;base64,/, '')
    .trim();
  if (!cleaned) {
    return { text: '', truncated: false };
  }
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (decoded.length > maxChars) {
      return { text: decoded.slice(0, maxChars), truncated: true };
    }
    return { text: decoded, truncated: false };
  } catch {
    return { text: '', truncated: false };
  }
}

export type CasePendingPriorityTier = 'normal' | 'high_priority' | 'urgent';

export interface CasePendingThresholdConfig {
  highPriorityHours: number;
  urgentHours: number;
}

export type PendingThresholdPresetId = 'strict' | 'standard' | 'relaxed';

export interface PendingThresholdPreset extends CasePendingThresholdConfig {
  id: PendingThresholdPresetId;
  label: string;
}

export const PENDING_THRESHOLD_PRESETS: PendingThresholdPreset[] = [
  {
    id: 'strict',
    label: 'Threshold: 24h / 72h',
    highPriorityHours: 24,
    urgentHours: 72,
  },
  {
    id: 'standard',
    label: 'Threshold: 48h / 120h',
    highPriorityHours: 48,
    urgentHours: 120,
  },
  {
    id: 'relaxed',
    label: 'Threshold: 72h / 168h',
    highPriorityHours: 72,
    urgentHours: 168,
  },
];

export const DEFAULT_PENDING_THRESHOLDS: CasePendingThresholdConfig = {
  highPriorityHours: 48,
  urgentHours: 120,
};

export function getPendingThresholdPreset(
  presetId: PendingThresholdPresetId | string
): PendingThresholdPreset {
  return (
    PENDING_THRESHOLD_PRESETS.find((p) => p.id === presetId) || PENDING_THRESHOLD_PRESETS[1]
  );
}

export interface CasePendingPriorityResult {
  tier: CasePendingPriorityTier;
  badgeLabel: 'High Priority' | 'Urgent' | null;
  pendingHours: number;
  pendingDurationLabel: string;
  thresholdExceededHours: number | null;
}

export function computeCasePendingPriority(
  c: Pick<ProtectionCase, 'status' | 'submitted_at'>,
  thresholds: CasePendingThresholdConfig = DEFAULT_PENDING_THRESHOLDS,
  nowMs: number = Date.now()
): CasePendingPriorityResult {
  if (c.status === 'resolved' || c.status === 'closed' || c.status === 'rejected') {
    return {
      tier: 'normal',
      badgeLabel: null,
      pendingHours: 0,
      pendingDurationLabel: '—',
      thresholdExceededHours: null,
    };
  }

  const startMs = new Date(c.submitted_at).getTime();
  if (Number.isNaN(startMs)) {
    return {
      tier: 'normal',
      badgeLabel: null,
      pendingHours: 0,
      pendingDurationLabel: '—',
      thresholdExceededHours: null,
    };
  }

  const highPriorityHours = Math.max(0, thresholds.highPriorityHours);
  const urgentHours = Math.max(highPriorityHours, thresholds.urgentHours);
  const pendingHours = Math.max(0, (nowMs - startMs) / 3600000);
  const pendingDurationLabel = formatTurnaroundDuration(pendingHours);

  if (pendingHours > urgentHours) {
    return {
      tier: 'urgent',
      badgeLabel: 'Urgent',
      pendingHours,
      pendingDurationLabel,
      thresholdExceededHours: urgentHours,
    };
  }

  if (pendingHours > highPriorityHours) {
    return {
      tier: 'high_priority',
      badgeLabel: 'High Priority',
      pendingHours,
      pendingDurationLabel,
      thresholdExceededHours: highPriorityHours,
    };
  }

  return {
    tier: 'normal',
    badgeLabel: null,
    pendingHours,
    pendingDurationLabel,
    thresholdExceededHours: null,
  };
}

export interface CaseReportRow {
  caseNumber: string;
  title: string;
  platform: string;
  sourceUrl: string;
  complaintType: string;
  statusLabel: string;
  progressionPhase: string;
  progressPercent: number;
  priorityLabel: 'Normal' | 'High Priority' | 'Urgent';
  priorityTier: CasePendingPriorityTier;
  pendingDuration: string;
  slaLabel: string;
  evidenceCount: number;
  evidenceSummary: string[];
  submissionsCount: number;
  submissionsSummary: string[];
  verificationsCount: number;
  verificationsSummary: string[];
  submittedAtUtc: string;
  updatedAtUtc: string;
  description: string;
  timeline: CaseTimelineEvent[];
}

export interface CaseReportDocument {
  generatedAtIso: string;
  generatedAtUtcLabel: string;
  accountName: string;
  accountEmail: string;
  thresholdSpec: CasePendingThresholdConfig;
  summary: WorkspaceSummaryMetrics;
  rows: CaseReportRow[];
}

export function buildReportExportFilename(
  extension: 'csv' | 'pdf',
  scope: string = 'all',
  nowMs: number = Date.now()
): string {
  const isoDate = new Date(nowMs).toISOString().slice(0, 10);
  const cleanedScope = String(scope || 'all')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!cleanedScope || cleanedScope === 'all') {
    return `full-remove-case-report-${isoDate}.${extension}`;
  }
  return `full-remove-case-report-${cleanedScope}-${isoDate}.${extension}`;
}

export function buildCaseReportDocument(input: {
  cases: ProtectionCase[];
  user: { name?: string; email?: string };
  thresholds?: CasePendingThresholdConfig;
  nowMs?: number;
}): CaseReportDocument {
  const nowMs = input.nowMs ?? Date.now();
  const thresholds = input.thresholds ?? DEFAULT_PENDING_THRESHOLDS;
  const generatedAtIso = new Date(nowMs).toISOString();
  const generatedAtUtcLabel = formatTimelineTimestampUtc(generatedAtIso);
  const summary = computeWorkspaceSummaryMetrics(input.cases, nowMs);

  const rows: CaseReportRow[] = input.cases.map((c) => {
    const prog = computeCaseProgression(c);
    const sla = computeCaseSla(c, nowMs);
    const priority = computeCasePendingPriority(c, thresholds, nowMs);
    const timeline = buildCaseChronologicalLog(c, 'asc');
    const evidenceList = c.evidence || [];
    const submissionsList = c.submissions || [];
    const verificationsList = c.verifications || [];

    return {
      caseNumber: c.case_number,
      title: c.title,
      platform: c.platform,
      sourceUrl: c.source_url,
      complaintType: formatStatusLabel(c.complaint_type),
      statusLabel: formatStatusLabel(c.status),
      progressionPhase: prog.currentPhaseLabel,
      progressPercent: prog.progressPercent,
      priorityLabel: priority.badgeLabel || 'Normal',
      priorityTier: priority.tier,
      pendingDuration: priority.pendingDurationLabel,
      slaLabel: sla.label,
      evidenceCount: evidenceList.length,
      evidenceSummary: evidenceList.map(
        (ev) =>
          `${ev.title} [${formatStatusLabel(ev.category)}]${ev.file_name ? ` (${ev.file_name})` : ''}${
            ev.sha256_preview ? ` · SHA256:${ev.sha256_preview}` : ''
          }`
      ),
      submissionsCount: submissionsList.length,
      submissionsSummary: submissionsList.map(
        (sub) =>
          `${sub.platform} (${formatStatusLabel(sub.status)})${
            sub.external_reference ? ` · Ref #${sub.external_reference}` : ''
          }${sub.response_summary ? ` — ${sub.response_summary}` : ''}`
      ),
      verificationsCount: verificationsList.length,
      verificationsSummary: verificationsList.map(
        (ver) =>
          `${formatStatusLabel(ver.result)} · ${ver.checked_url}${
            ver.notes ? ` — ${ver.notes}` : ''
          }`
      ),
      submittedAtUtc: formatTimelineTimestampUtc(c.submitted_at),
      updatedAtUtc: formatTimelineTimestampUtc(c.updated_at),
      description: c.description || '',
      timeline,
    };
  });

  return {
    generatedAtIso,
    generatedAtUtcLabel,
    accountName: input.user.name?.trim() || 'Workspace Customer',
    accountEmail: input.user.email?.trim() || '',
    thresholdSpec: {
      highPriorityHours: thresholds.highPriorityHours,
      urgentHours: thresholds.urgentHours,
    },
    summary,
    rows,
  };
}

export function buildCaseHistoryCsv(input: {
  cases: ProtectionCase[];
  user: { name?: string; email?: string };
  thresholds?: CasePendingThresholdConfig;
  nowMs?: number;
}): string {
  const report = buildCaseReportDocument(input);
  const headers = [
    'Case Number',
    'Title',
    'Platform',
    'Complaint Type',
    'Target URL',
    'Status',
    'Progression Phase',
    'Progress %',
    'Priority Badge',
    'Pending Duration',
    'SLA Status',
    'Submitted (UTC)',
    'Updated (UTC)',
    'Evidence Count',
    'Evidence Vault Inventory',
    'Platform Submissions',
    'Verification Checks',
    'Chronological Events Count',
    'Chronological Activity History',
  ];

  const csvRows = report.rows.map((row) => ({
    'Case Number': row.caseNumber,
    Title: row.title,
    Platform: row.platform,
    'Complaint Type': row.complaintType,
    'Target URL': row.sourceUrl,
    Status: row.statusLabel.toUpperCase(),
    'Progression Phase': row.progressionPhase,
    'Progress %': `${row.progressPercent}%`,
    'Priority Badge': row.priorityLabel,
    'Pending Duration': row.pendingDuration,
    'SLA Status': row.slaLabel,
    'Submitted (UTC)': row.submittedAtUtc,
    'Updated (UTC)': row.updatedAtUtc,
    'Evidence Count': row.evidenceCount,
    'Evidence Vault Inventory': row.evidenceSummary.join(' | ') || 'None',
    'Platform Submissions': row.submissionsSummary.join(' | ') || 'None',
    'Verification Checks': row.verificationsSummary.join(' | ') || 'None',
    'Chronological Events Count': row.timeline.length,
    'Chronological Activity History':
      row.timeline
        .map(
          (ev) =>
            `[${formatTimelineTimestampUtc(ev.timestamp)}] ${ev.label}: ${ev.detail}${
              ev.meta ? ` (${ev.meta})` : ''
            }`
        )
        .join(' | ') || 'No recorded events',
  }));

  return buildCsv(headers, csvRows);
}

export type WorkspaceCaseAlertKind = 'resolved' | 'urgent_input';

export interface WorkspaceCaseAlert {
  id: string;
  dedupeKey: string;
  caseId: string;
  caseNumber: string;
  title: string;
  platform: string;
  kind: WorkspaceCaseAlertKind;
  status: CaseStatus;
  headline: string;
  detail: string;
  createdAt: string;
}

export interface WorkspaceAlertBadgeItem {
  caseItem: ProtectionCase;
  reason: 'needs_information' | 'urgent_threshold';
  label: string;
}

export interface WorkspaceAlertSummary {
  urgentInputCases: WorkspaceAlertBadgeItem[];
  resolvedCases: ProtectionCase[];
  urgentCount: number;
  resolvedCount: number;
}

function isCaseMarkedRemoved(caseItem: ProtectionCase): boolean {
  if (caseItem.status === 'resolved') return true;
  const verifications = caseItem.verifications;
  if (!verifications || verifications.length === 0) return false;
  let latest = verifications[verifications.length - 1];
  for (const v of verifications) {
    if (v.checked_at && latest?.checked_at && v.checked_at > latest.checked_at) {
      latest = v;
    }
  }
  return latest?.result === 'confirmed_removed';
}

export function isCaseRemovedTransition(
  prevCase: ProtectionCase | undefined,
  nextCase: ProtectionCase
): boolean {
  if (!prevCase) return false;
  return !isCaseMarkedRemoved(prevCase) && isCaseMarkedRemoved(nextCase);
}

export function classifyCaseTransitionAlert(
  prevCase: ProtectionCase | undefined,
  nextCase: ProtectionCase,
  thresholds: CasePendingThresholdConfig = DEFAULT_PENDING_THRESHOLDS,
  nowMs: number = Date.now()
): WorkspaceCaseAlert | null {
  if (!prevCase) {
    return null;
  }

  const timestamp = nextCase.updated_at || new Date(nowMs).toISOString();

  if (
    (nextCase.status === 'resolved' && prevCase.status !== 'resolved') ||
    isCaseRemovedTransition(prevCase, nextCase)
  ) {
    return {
      id: `alert-${nextCase.id}-resolved-${timestamp}`,
      dedupeKey: `${nextCase.id}:resolved:${timestamp}`,
      caseId: nextCase.id,
      caseNumber: nextCase.case_number,
      title: nextCase.title,
      platform: nextCase.platform,
      kind: 'resolved',
      status: nextCase.status,
      headline: `${nextCase.case_number} marked Resolved`,
      detail: `${nextCase.platform} case "${nextCase.title}" has been verified and completed.`,
      createdAt: timestamp,
    };
  }

  const prevPriority = computeCasePendingPriority(prevCase, thresholds, nowMs);
  const nextPriority = computeCasePendingPriority(nextCase, thresholds, nowMs);

  const becameNeedsInfo =
    nextCase.status === 'needs_information' && prevCase.status !== 'needs_information';
  const escalatedUrgent = nextPriority.tier === 'urgent' && prevPriority.tier !== 'urgent';

  if (becameNeedsInfo || escalatedUrgent) {
    return {
      id: `alert-${nextCase.id}-urgent-${timestamp}`,
      dedupeKey: `${nextCase.id}:urgent_input:${nextCase.status}:${nextPriority.tier}:${timestamp}`,
      caseId: nextCase.id,
      caseNumber: nextCase.case_number,
      title: nextCase.title,
      platform: nextCase.platform,
      kind: 'urgent_input',
      status: nextCase.status,
      headline: becameNeedsInfo
        ? `${nextCase.case_number} requires urgent input`
        : `${nextCase.case_number} escalated to Urgent`,
      detail: becameNeedsInfo
        ? `Clarification or supporting documentation requested for ${nextCase.platform}.`
        : `Case pending ${nextPriority.pendingDurationLabel} without resolution (${nextCase.platform}).`,
      createdAt: timestamp,
    };
  }

  return null;
}

export function computeWorkspaceAlertSummary(
  cases: ProtectionCase[],
  thresholds: CasePendingThresholdConfig = DEFAULT_PENDING_THRESHOLDS,
  nowMs: number = Date.now()
): WorkspaceAlertSummary {
  const urgentInputCases: WorkspaceAlertBadgeItem[] = [];
  const resolvedCases: ProtectionCase[] = [];

  for (const item of cases) {
    if (item.status === 'resolved') {
      resolvedCases.push(item);
      continue;
    }

    const priority = computeCasePendingPriority(item, thresholds, nowMs);
    if (item.status === 'needs_information') {
      urgentInputCases.push({
        caseItem: item,
        reason: 'needs_information',
        label: 'Needs customer input',
      });
    } else if (priority.tier === 'urgent') {
      urgentInputCases.push({
        caseItem: item,
        reason: 'urgent_threshold',
        label: `Urgent · Pending ${priority.pendingDurationLabel}`,
      });
    }
  }

  return {
    urgentInputCases,
    resolvedCases,
    urgentCount: urgentInputCases.length,
    resolvedCount: resolvedCases.length,
  };
}

export function mergeWorkspaceToastAlerts(
  existing: WorkspaceCaseAlert[],
  incoming: WorkspaceCaseAlert,
  maxItems = 4
): WorkspaceCaseAlert[] {
  const filtered = existing.filter((item) => item.dedupeKey !== incoming.dedupeKey);
  return [incoming, ...filtered].slice(0, maxItems);
}

export function isCaseActiveStatus(status: CaseStatus): boolean {
  return status !== 'resolved' && status !== 'closed' && status !== 'rejected';
}

export function filterWorkspaceCases(
  cases: ProtectionCase[],
  opts: {
    query: string;
    activeOnly?: boolean;
    sort?: 'newest' | 'oldest' | 'case_az' | 'status';
    statusLabelResolver?: (status: CaseStatus) => string;
  }
): ProtectionCase[] {
  const pool = opts.activeOnly ? cases.filter((c) => isCaseActiveStatus(c.status)) : cases;
  return filterAndSortCases(
    pool,
    opts.query,
    opts.sort || 'newest',
    Date.now(),
    opts.statusLabelResolver
  );
}

export type CaseJourneyMilestoneId =
  | 'submission'
  | 'investigation'
  | 'platform_action'
  | 'verification';

export interface CaseJourneyMilestone {
  id: CaseJourneyMilestoneId;
  label: string;
  shortLabel: string;
  state: 'completed' | 'current' | 'upcoming' | 'attention';
  dateLabel?: string;
}

export interface CaseJourneyTimelineState {
  progressPercent: number;
  tone: 'sky' | 'emerald' | 'amber' | 'rose';
  currentStageLabel: string;
  milestones: CaseJourneyMilestone[];
}

export function computeCaseJourneyTimeline(
  c: Pick<
    ProtectionCase,
    'status' | 'submitted_at' | 'updated_at' | 'submissions' | 'verifications'
  >
): CaseJourneyTimelineState {
  const status = c.status;
  const submittedDate = c.submitted_at ? c.submitted_at.slice(0, 10) : undefined;
  const platformDate = c.submissions?.[0]?.submitted_at
    ? c.submissions[0].submitted_at.slice(0, 10)
    : undefined;
  const verificationDate = c.verifications?.[0]?.checked_at
    ? c.verifications[0].checked_at.slice(0, 10)
    : status === 'resolved' || status === 'closed'
      ? c.updated_at?.slice(0, 10)
      : undefined;

  let stepState: [
    CaseJourneyMilestone['state'],
    CaseJourneyMilestone['state'],
    CaseJourneyMilestone['state'],
    CaseJourneyMilestone['state'],
  ] = ['current', 'upcoming', 'upcoming', 'upcoming'];
  let progressPercent = 18;
  let tone: CaseJourneyTimelineState['tone'] = 'sky';
  let currentStageLabel = 'Submitted for intake';

  if (status === 'resolved' || status === 'closed') {
    stepState = ['completed', 'completed', 'completed', 'completed'];
    progressPercent = 100;
    tone = 'emerald';
    currentStageLabel = 'Verification complete';
  } else if (status === 'action_taken') {
    stepState = ['completed', 'completed', 'completed', 'current'];
    progressPercent = 85;
    tone = 'sky';
    currentStageLabel = 'Pending final verification';
  } else if (status === 'submitted_to_platform') {
    stepState = ['completed', 'completed', 'current', 'upcoming'];
    progressPercent = 66;
    tone = 'sky';
    currentStageLabel = 'Awaiting platform action';
  } else if (status === 'approved') {
    stepState = ['completed', 'completed', 'current', 'upcoming'];
    progressPercent = 52;
    tone = 'sky';
    currentStageLabel = 'Ready for platform filing';
  } else if (status === 'reviewing') {
    stepState = ['completed', 'current', 'upcoming', 'upcoming'];
    progressPercent = 38;
    tone = 'sky';
    currentStageLabel = 'Under analyst review';
  } else if (status === 'needs_information') {
    stepState = ['completed', 'attention', 'upcoming', 'upcoming'];
    progressPercent = 32;
    tone = 'amber';
    currentStageLabel = 'Awaiting customer input';
  } else if (status === 'disputed') {
    const hasSub = (c.submissions?.length || 0) > 0;
    stepState = hasSub
      ? ['completed', 'completed', 'attention', 'upcoming']
      : ['completed', 'attention', 'upcoming', 'upcoming'];
    progressPercent = hasSub ? 60 : 35;
    tone = 'amber';
    currentStageLabel = 'Dispute under review';
  } else if (status === 'rejected') {
    const hasSub = (c.submissions?.length || 0) > 0;
    stepState = hasSub
      ? ['completed', 'completed', 'attention', 'upcoming']
      : ['completed', 'attention', 'upcoming', 'upcoming'];
    progressPercent = hasSub ? 55 : 28;
    tone = 'rose';
    currentStageLabel = 'Halted / rejected';
  }

  return {
    progressPercent,
    tone,
    currentStageLabel,
    milestones: [
      {
        id: 'submission',
        label: 'Submission',
        shortLabel: 'Submitted',
        state: stepState[0],
        dateLabel: submittedDate,
      },
      {
        id: 'investigation',
        label: 'Investigation',
        shortLabel: 'Review',
        state: stepState[1],
      },
      {
        id: 'platform_action',
        label: 'Platform Action',
        shortLabel: 'Platform',
        state: stepState[2],
        dateLabel: platformDate,
      },
      {
        id: 'verification',
        label: 'Verification',
        shortLabel: 'Verified',
        state: stepState[3],
        dateLabel: verificationDate,
      },
    ],
  };
}

export type StaffQueueStatusFilter =
  | 'all'
  | 'open'
  | 'submitted'
  | 'reviewing'
  | 'needs_information'
  | 'submitted_to_platform'
  | 'resolved'
  | 'watched';

export function filterStaffCasesQueue<T extends ProtectionCase>(
  cases: T[],
  opts: {
    query?: string;
    statusFilter?: StaffQueueStatusFilter;
    assigneeEmail?: string;
    sort?: 'newest' | 'oldest' | 'case_az' | 'status' | 'sla_urgent';
    nowMs?: number;
  }
): T[] {
  const statusFilter = opts.statusFilter || 'all';
  let pool = cases;
  if (statusFilter === 'open') {
    pool = pool.filter((c) => isCaseActiveStatus(c.status));
  } else if (statusFilter === 'resolved') {
    pool = pool.filter((c) => c.status === 'resolved' || c.status === 'closed');
  } else if (statusFilter === 'submitted_to_platform') {
    pool = pool.filter((c) => c.status === 'submitted_to_platform' || c.status === 'action_taken');
  } else if (statusFilter === 'watched') {
    pool = pool.filter((c) => Boolean(c.monitoring_enabled));
  } else if (statusFilter !== 'all') {
    pool = pool.filter((c) => c.status === statusFilter);
  }
  if (opts.assigneeEmail) {
    const target = opts.assigneeEmail.toLowerCase();
    pool = pool.filter((c) => (c.assigned_to || '').toLowerCase() === target);
  }
  return filterAndSortCases(pool, opts.query || '', opts.sort || 'newest', opts.nowMs) as T[];
}

export function buildStaffQueueCsv(cases: ProtectionCase[], nowMs = Date.now()): string {
  const headers = [
    'Case Number',
    'Customer',
    'Customer Email',
    'Title',
    'Platform',
    'Complaint Type',
    'Status',
    'Assigned To',
    'Watchlist Monitoring',
    'SLA Health',
    'Target URL',
    'Submitted At',
    'Updated At',
  ];
  const rows = cases.map((c) => {
    const sla = computeCaseSla(c, nowMs);
    return {
      'Case Number': c.case_number,
      Customer: c.customer_name,
      'Customer Email': c.customer_email,
      Title: c.title,
      Platform: c.platform,
      'Complaint Type': c.complaint_type,
      Status: c.status,
      'Assigned To': c.assigned_to || 'Unassigned',
      'Watchlist Monitoring': c.monitoring_enabled ? 'Active' : 'Off',
      'SLA Health': sla.label,
      'Target URL': c.source_url,
      'Submitted At': c.submitted_at,
      'Updated At': c.updated_at,
    };
  });
  return buildCsv(headers, rows);
}

export interface CaseScenarioTemplate {
  id: 'impostor' | 'private_media' | 'deepfake' | 'brand_clone' | 'copyright';
  complaintType: ComplaintType;
  defaultPlatform: string;
  recommendedEvidence: EvidenceCategory[];
}

export const CASE_SCENARIO_TEMPLATES: CaseScenarioTemplate[] = [
  {
    id: 'impostor',
    complaintType: 'impersonation',
    defaultPlatform: 'Instagram',
    recommendedEvidence: ['screenshot', 'identity'],
  },
  {
    id: 'private_media',
    complaintType: 'privacy',
    defaultPlatform: 'Telegram',
    recommendedEvidence: ['screenshot', 'ownership_proof'],
  },
  {
    id: 'deepfake',
    complaintType: 'deepfake',
    defaultPlatform: 'TikTok',
    recommendedEvidence: ['screenshot', 'identity'],
  },
  {
    id: 'brand_clone',
    complaintType: 'impersonation',
    defaultPlatform: 'Website / Domain',
    recommendedEvidence: ['ownership_proof', 'screenshot'],
  },
  {
    id: 'copyright',
    complaintType: 'copyright',
    defaultPlatform: 'YouTube',
    recommendedEvidence: ['ownership_proof', 'screenshot'],
  },
];

export function computeMirrorSummary(c: ProtectionCase): MirrorSummary {
  const mirrors = Array.isArray(c.mirrors) ? c.mirrors : [];
  if (mirrors.length > 0) {
    let removed = 0;
    let active = 0;
    let pending = 0;
    for (const m of mirrors) {
      if (m.status === 'removed') removed += 1;
      else if (m.status === 'active') active += 1;
      else pending += 1;
    }
    return { total: mirrors.length, removed, active, pending };
  }
  const hasConfirmedRemoval =
    c.status === 'resolved' ||
    c.status === 'closed' ||
    c.verifications?.some((v) => v.result === 'confirmed_removed');
  return {
    total: 1,
    removed: hasConfirmedRemoval ? 1 : 0,
    active: hasConfirmedRemoval ? 0 : 1,
    pending: 0,
  };
}

export function computeVerificationSealCode(caseNumber: string): string {
  const clean = String(caseNumber || '').trim().toUpperCase();
  const tailDigits = clean.split('-').pop()?.replace(/[^A-Z0-9]/g, '') || '0000';
  let sum = 35;
  for (let i = 0; i < clean.length; i += 1) {
    sum = (sum + clean.charCodeAt(i)) % 256;
  }
  const suffix = sum.toString(16).toUpperCase().padStart(2, '0');
  return `FR-SEAL-${tailDigits}${suffix}`;
}

export interface SingleCaseCertificateData {
  caseNumber: string;
  verificationSealCode: string;
  title: string;
  customerName: string;
  customerEmail: string;
  platform: string;
  sourceUrl: string;
  complaintType: ComplaintType;
  status: CaseStatus;
  submittedAt: string;
  updatedAt: string;
  monitoringEnabled: boolean;
  mirrorSummary: MirrorSummary;
  latestSubmission: {
    platform: string;
    channel: string;
    externalRef: string;
    submittedAt: string;
    summary: string;
  } | null;
  latestVerification: {
    result: VerificationCheckItem['result'];
    checkedUrl: string;
    checkedAt: string;
    notes: string;
  } | null;
  evidenceHashes: Array<{
    title: string;
    category: EvidenceCategory;
    sha256: string;
    createdAt: string;
  }>;
}

export function buildSingleCaseCertificateData(c: ProtectionCase): SingleCaseCertificateData {
  const latestSub = c.submissions && c.submissions.length > 0 ? c.submissions[0] : null;
  const latestVer = c.verifications && c.verifications.length > 0 ? c.verifications[0] : null;
  return {
    caseNumber: c.case_number,
    verificationSealCode: computeVerificationSealCode(c.case_number),
    title: c.title,
    customerName: c.customer_name,
    customerEmail: c.customer_email,
    platform: c.platform,
    sourceUrl: c.source_url,
    complaintType: c.complaint_type,
    status: c.status,
    submittedAt: c.submitted_at,
    updatedAt: c.updated_at,
    monitoringEnabled: Boolean(c.monitoring_enabled),
    mirrorSummary: computeMirrorSummary(c),
    latestSubmission: latestSub
      ? {
          platform: latestSub.platform,
          channel: latestSub.submission_channel,
          externalRef: latestSub.external_reference || 'Internal Filing',
          submittedAt: latestSub.submitted_at,
          summary: latestSub.response_summary || 'Submitted to platform team.',
        }
      : null,
    latestVerification: latestVer
      ? {
          result: latestVer.result,
          checkedUrl: latestVer.checked_url,
          checkedAt: latestVer.checked_at,
          notes: latestVer.notes || '',
        }
      : null,
    evidenceHashes: (c.evidence || []).map((ev) => ({
      title: ev.title,
      category: ev.category,
      sha256: ev.sha256_preview || 'unhashed',
      createdAt: ev.created_at,
    })),
  };
}

export interface CaseEvidencePrintEntry {
  id: string;
  title: string;
  category: EvidenceCategory;
  fileName: string;
  referenceUrl: string;
  sha256: string;
  encryptedVault: boolean;
  uploadedByRole: 'customer' | 'staff';
  uploadedByEmail: string;
  notes: string;
  createdAt: string;
}

export interface CaseEvidencePrintSection {
  certificate: SingleCaseCertificateData;
  description: string;
  evidenceItems: CaseEvidencePrintEntry[];
}

export interface CaseEvidencePrintReport {
  generatedAt: string;
  accountName: string;
  accountEmail: string;
  isMultiCase: boolean;
  totalCases: number;
  totalEvidenceItems: number;
  encryptedEvidenceCount: number;
  sections: CaseEvidencePrintSection[];
}

export function buildCaseEvidencePrintReport(
  cases: ProtectionCase[],
  user?: { name?: string; email?: string },
  nowMs: number = Date.now()
): CaseEvidencePrintReport {
  const safeCases = Array.isArray(cases) ? cases : [];
  const sections: CaseEvidencePrintSection[] = safeCases.map((c) => ({
    certificate: buildSingleCaseCertificateData(c),
    description: c.description || '',
    evidenceItems: (c.evidence || []).map((ev) => ({
      id: ev.id,
      title: ev.title,
      category: ev.category,
      fileName: ev.file_name || '',
      referenceUrl: ev.reference_url || '',
      sha256: ev.sha256_preview || 'unhashed',
      encryptedVault: Boolean(ev.has_encrypted_file),
      uploadedByRole: ev.uploaded_by_role,
      uploadedByEmail: ev.uploaded_by_email,
      notes: ev.notes || '',
      createdAt: ev.created_at,
    })),
  }));

  const totalEvidenceItems = sections.reduce((sum, sec) => sum + sec.evidenceItems.length, 0);
  const encryptedEvidenceCount = sections.reduce(
    (sum, sec) => sum + sec.evidenceItems.filter((item) => item.encryptedVault).length,
    0
  );

  return {
    generatedAt: new Date(nowMs).toISOString(),
    accountName: user?.name || safeCases[0]?.customer_name || 'Client Workspace',
    accountEmail: user?.email || safeCases[0]?.customer_email || '',
    isMultiCase: safeCases.length !== 1,
    totalCases: safeCases.length,
    totalEvidenceItems,
    encryptedEvidenceCount,
    sections,
  };
}

export function canCustomerRequestRecheck(status: CaseStatus): boolean {
  return (
    status === 'resolved' ||
    status === 'closed' ||
    status === 'rejected' ||
    status === 'action_taken'
  );
}

export function validateRecheckRequestInput(input: {
  reason: string;
  url?: string;
}): { ok: boolean; error?: string; reason: string; reappearedUrl?: string } {
  const reason = String(input.reason || '').trim();
  if (reason.length < 8) {
    return {
      ok: false,
      error: 'Please write a short note (at least 8 characters) explaining why a re-check is needed.',
      reason,
    };
  }
  const rawUrl = String(input.url || '').trim();
  if (rawUrl) {
    const guard = isPublicHttpUrlSafe(rawUrl);
    if (!guard.ok || !guard.url) {
      return {
        ok: false,
        error: guard.error || 'Please provide a valid public http:// or https:// link.',
        reason,
      };
    }
    return { ok: true, reason: reason.slice(0, 1200), reappearedUrl: guard.url.toString() };
  }
  return { ok: true, reason: reason.slice(0, 1200) };
}

export interface WatchlistSweepItemResult {
  caseId: string;
  caseNumber: string;
  previousStatus: CaseStatus;
  checkedUrl: string;
  result: VerificationCheckItem['result'];
  httpStatus: number | null;
  diagnosticNote: string;
  reappearedAlert: boolean;
}

export interface WatchlistSweepSummary {
  checkedCount: number;
  removedCount: number;
  stillOnlineCount: number;
  flaggedReappearedCount: number;
  otherCount: number;
}

export function isReappearedSweepFinding(
  previousStatus: CaseStatus,
  probeResult: VerificationCheckItem['result']
): boolean {
  return (
    (previousStatus === 'resolved' ||
      previousStatus === 'closed' ||
      previousStatus === 'action_taken') &&
    probeResult === 'still_accessible'
  );
}

export function summarizeWatchlistSweep(items: WatchlistSweepItemResult[]): WatchlistSweepSummary {
  let removedCount = 0;
  let stillOnlineCount = 0;
  let flaggedReappearedCount = 0;
  let otherCount = 0;
  for (const item of items) {
    if (item.result === 'confirmed_removed') {
      removedCount += 1;
    } else if (item.result === 'still_accessible') {
      stillOnlineCount += 1;
    } else {
      otherCount += 1;
    }
    if (item.reappearedAlert) {
      flaggedReappearedCount += 1;
    }
  }
  return {
    checkedCount: items.length,
    removedCount,
    stillOnlineCount,
    flaggedReappearedCount,
    otherCount,
  };
}

export interface WatchlistReappearanceEmailInput {
  caseNumber: string;
  title: string;
  platform: string;
  sourceUrl: string;
  previousStatus: string;
  diagnosticNote: string;
  checkedAt?: string;
}

export interface WatchlistReappearanceEmailPayload {
  subject: string;
  html: string;
  text: string;
}

function stripEmailHeaderControlChars(value: string): string {
  return String(value || '').replace(/[\r\n\0]+/g, ' ').trim();
}

function escapeHtmlForEmail(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReappearanceAlertEmail(
  input: WatchlistReappearanceEmailInput
): WatchlistReappearanceEmailPayload {
  const caseNumber = stripEmailHeaderControlChars(input.caseNumber || 'CASE');
  const title = stripEmailHeaderControlChars(input.title || 'Monitored Content');
  const platform = stripEmailHeaderControlChars(input.platform || 'Platform');
  const sourceUrl = stripEmailHeaderControlChars(input.sourceUrl || '');
  const previousStatus = stripEmailHeaderControlChars(
    String(input.previousStatus || 'resolved').replace(/_/g, ' ')
  );
  const diagnosticNote = stripEmailHeaderControlChars(
    input.diagnosticNote || 'URL returned accessible HTTP status'
  );
  const checkedAt = stripEmailHeaderControlChars(input.checkedAt || new Date().toISOString());

  const subject = `[Full Remove Watchlist Alert] ${caseNumber}: Previously removed content may be back online`;
  const text = [
    `FULL REMOVE - WATCHLIST REAPPEARANCE ALERT`,
    ``,
    `Automated watchlist monitoring checked case ${caseNumber} (previously marked "${previousStatus}") and found that the reported URL appears accessible again.`,
    ``,
    `Case: ${caseNumber} — ${title}`,
    `Platform: ${platform}`,
    `Monitored URL: ${sourceUrl}`,
    `Probe Result: ${diagnosticNote}`,
    `Checked (UTC): ${checkedAt}`,
    ``,
    `Log in to your Full Remove portal to review the verification probe and initiate a follow-up takedown or re-check.`,
  ].join('\n');

  const html =
    `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #FCA5A5;border-radius:12px;background:#FFFFFF;color:#041E4A;">` +
    `<p style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:#B91C1C;margin:0 0 8px;">FULL REMOVE · WATCHLIST REAPPEARANCE ALERT</p>` +
    `<h2 style="margin:0 0 12px;font-size:20px;color:#041E4A;">Monitored URL detected active again</h2>` +
    `<p style="font-size:14px;line-height:1.55;color:#334155;margin:0 0 16px;">Automated watchlist monitoring checked case <strong>${escapeHtmlForEmail(caseNumber)}</strong> (previously marked <em>${escapeHtmlForEmail(previousStatus)}</em>) and found that the reported URL appears accessible again.</p>` +
    `<div style="padding:14px 16px;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;margin-bottom:16px;font-size:13px;line-height:1.6;color:#1E293B;">` +
    `<div><strong>Case:</strong> ${escapeHtmlForEmail(caseNumber)} — ${escapeHtmlForEmail(title)}</div>` +
    `<div><strong>Platform:</strong> ${escapeHtmlForEmail(platform)}</div>` +
    `<div><strong>Monitored URL:</strong> ${escapeHtmlForEmail(sourceUrl)}</div>` +
    `<div><strong>Probe Result:</strong> ${escapeHtmlForEmail(diagnosticNote)}</div>` +
    `<div><strong>Checked (UTC):</strong> ${escapeHtmlForEmail(checkedAt)}</div>` +
    `</div>` +
    `<p style="font-size:13px;line-height:1.5;color:#475569;margin:0;">Log in to your Full Remove portal to review the verification probe and initiate a follow-up takedown or re-check.</p>` +
    `</div>`;

  return { subject, html, text };
}

export function resolveWatchlistAlertRecipients(input: {
  customerEmail?: string | null;
  assignedTo?: string | null;
  configuredAlertEmails?: string | null;
  fallbackStaffEmails?: string[];
}): string[] {
  const candidates: string[] = [];
  if (input.customerEmail) {
    candidates.push(String(input.customerEmail).trim().toLowerCase());
  }
  if (input.assignedTo) {
    candidates.push(String(input.assignedTo).trim().toLowerCase());
  }

  const configuredRaw = String(input.configuredAlertEmails || '').trim();
  if (configuredRaw) {
    for (const part of configuredRaw.split(',')) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) candidates.push(cleaned);
    }
  } else if (Array.isArray(input.fallbackStaffEmails)) {
    for (const staffEmail of input.fallbackStaffEmails) {
      const cleaned = String(staffEmail || '').trim().toLowerCase();
      if (cleaned) candidates.push(cleaned);
    }
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const email of candidates) {
    if (validateEmail(email) && !seen.has(email)) {
      seen.add(email);
      unique.push(email);
    }
  }
  return unique;
}

export interface PlatformBreakdownRow {
  platform: string;
  total: number;
  active: number;
  resolved: number;
  needsAttention: number;
  resolutionRatePercent: number;
  averageHours: number | null;
  averageLabel: string;
}

export interface CategoryBreakdownRow {
  complaintType: ComplaintType;
  total: number;
  active: number;
  resolved: number;
  resolutionRatePercent: number;
}

export interface PlatformAnalyticsBreakdown {
  totalCases: number;
  watchedCount: number;
  overdueCount: number;
  slaCompliancePercent: number;
  overallResolutionRatePercent: number;
  byPlatform: PlatformBreakdownRow[];
  byCategory: CategoryBreakdownRow[];
}

export function computePlatformAnalyticsBreakdown(
  cases: ProtectionCase[],
  nowMs: number = Date.now()
): PlatformAnalyticsBreakdown {
  if (cases.length === 0) {
    return {
      totalCases: 0,
      watchedCount: 0,
      overdueCount: 0,
      slaCompliancePercent: 0,
      overallResolutionRatePercent: 0,
      byPlatform: [],
      byCategory: [],
    };
  }

  let watchedCount = 0;
  let overdueCount = 0;
  let resolvedTotal = 0;

  const platformBuckets = new Map<string, ProtectionCase[]>();
  const categoryBuckets = new Map<ComplaintType, ProtectionCase[]>();

  for (const c of cases) {
    if (c.monitoring_enabled) watchedCount += 1;
    const sla = computeCaseSla(c, nowMs);
    if (sla.health === 'overdue') overdueCount += 1;
    if (c.status === 'resolved' || c.status === 'closed') resolvedTotal += 1;

    const pKey = (c.platform || 'Other').trim() || 'Other';
    const pList = platformBuckets.get(pKey);
    if (pList) pList.push(c);
    else platformBuckets.set(pKey, [c]);

    const catKey = c.complaint_type || 'other';
    const cList = categoryBuckets.get(catKey);
    if (cList) cList.push(c);
    else categoryBuckets.set(catKey, [c]);
  }

  const byPlatform: PlatformBreakdownRow[] = Array.from(platformBuckets.entries())
    .map(([platform, list]) => {
      const stats = computeCaseStats(list);
      const metrics = computeWorkspaceSummaryMetrics(list, nowMs);
      return {
        platform,
        total: list.length,
        active: stats.inProgress,
        resolved: stats.resolved,
        needsAttention: stats.needsAttention,
        resolutionRatePercent: list.length > 0 ? Math.round((stats.resolved / list.length) * 100) : 0,
        averageHours: metrics.averageTurnaroundHours,
        averageLabel: metrics.averageTurnaroundLabel,
      };
    })
    .sort((a, b) => b.total - a.total || a.platform.localeCompare(b.platform));

  const byCategory: CategoryBreakdownRow[] = Array.from(categoryBuckets.entries())
    .map(([complaintType, list]) => {
      const stats = computeCaseStats(list);
      return {
        complaintType,
        total: list.length,
        active: stats.inProgress,
        resolved: stats.resolved,
        resolutionRatePercent: list.length > 0 ? Math.round((stats.resolved / list.length) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total || a.complaintType.localeCompare(b.complaintType));

  return {
    totalCases: cases.length,
    watchedCount,
    overdueCount,
    slaCompliancePercent: Math.round(((cases.length - overdueCount) / cases.length) * 100),
    overallResolutionRatePercent: Math.round((resolvedTotal / cases.length) * 100),
    byPlatform,
    byCategory,
  };
}

export function buildPlatformAnalyticsCsv(breakdown: PlatformAnalyticsBreakdown): string {
  const headers = [
    'Platform',
    'Total Cases',
    'Active Cases',
    'Resolved Cases',
    'Needs Attention',
    'Resolution Rate %',
    'Average Turnaround',
  ];
  const rows = breakdown.byPlatform.map((row) => ({
    Platform: row.platform,
    'Total Cases': row.total,
    'Active Cases': row.active,
    'Resolved Cases': row.resolved,
    'Needs Attention': row.needsAttention,
    'Resolution Rate %': `${row.resolutionRatePercent}%`,
    'Average Turnaround': row.averageLabel,
  }));
  return buildCsv(headers, rows);
}

export type CaseActivityLogKind = 'status_update' | 'admin_action';
export type CaseActivityActorRole = 'client' | 'staff' | 'platform' | 'system';

export interface CaseActivityLogEntry {
  id: string;
  caseId: string;
  caseNumber: string;
  caseTitle: string;
  timestamp: string;
  kind: CaseActivityLogKind;
  eventType: string;
  actorRole: CaseActivityActorRole;
  description: string;
  statusTag?: string;
  referenceMeta?: string;
}

export interface CaseActivityLogFilterOptions {
  kind?: 'all' | CaseActivityLogKind;
  caseId?: string;
  query?: string;
  order?: 'asc' | 'desc';
}

export interface CaseActivityLogSummary {
  total: number;
  statusUpdates: number;
  adminActions: number;
}

const CASE_STATUS_ACTIVITY_TYPES = new Set<string>([
  'submitted',
  'reviewing',
  'needs_information',
  'approved',
  'submitted_to_platform',
  'action_taken',
  'resolved',
  'rejected',
  'disputed',
  'closed',
]);

const ACTIVITY_TYPE_SORT_RANK: Record<string, number> = {
  submitted: 10,
  evidence_added: 20,
  staff_evidence: 22,
  reviewing: 30,
  needs_information: 32,
  approved: 35,
  submitted_to_platform: 40,
  platform_submission: 42,
  platform_response: 50,
  action_taken: 55,
  staff_message: 58,
  watchlist_monitor: 60,
  verification_check: 65,
  watchlist_sweep: 66,
  resolved: 70,
  rejected: 70,
  disputed: 72,
  closed: 75,
};

export function buildCaseActivityLogEntries(caseItem: ProtectionCase): CaseActivityLogEntry[] {
  interface RankedLogEntry {
    entry: CaseActivityLogEntry;
    ms: number;
    rank: number;
  }

  const ranked: RankedLogEntry[] = [];
  const staffEvidence = (caseItem.evidence || []).filter((ev) => ev.uploaded_by_role === 'staff');
  const staffEvidenceTitles = new Set(staffEvidence.map((ev) => ev.title.trim().toLowerCase()));
  const staffEvidenceHashes = new Set(
    staffEvidence.map((ev) => (ev.sha256_preview || '').trim().toLowerCase()).filter(Boolean)
  );

  // 1. Historical status updates & customer-visible administrative workflow actions
  for (const act of caseItem.activity || []) {
    if (act.visibility === 'staff') continue;

    if (act.activity_type === 'evidence_added') {
      const msgLower = (act.message || '').toLowerCase();
      const matchesStaffUpload =
        Array.from(staffEvidenceTitles).some((title) => title && msgLower.includes(title)) ||
        Array.from(staffEvidenceHashes).some((hash) => hash && msgLower.includes(hash));
      if (matchesStaffUpload) {
        continue;
      }
    }

    const isStatusUpdate = CASE_STATUS_ACTIVITY_TYPES.has(act.activity_type);
    const isClientSubmittedOrRecheck =
      act.activity_type === 'submitted' ||
      (act.activity_type === 'disputed' && (act.message || '').toLowerCase().startsWith('re-check'));

    const actorRole: CaseActivityActorRole = isClientSubmittedOrRecheck ? 'client' : 'staff';

    ranked.push({
      ms: new Date(act.created_at).getTime() || 0,
      rank: ACTIVITY_TYPE_SORT_RANK[act.activity_type] ?? 38,
      entry: {
        id: `log-act-${act.id}`,
        caseId: caseItem.id,
        caseNumber: caseItem.case_number,
        caseTitle: caseItem.title,
        timestamp: act.created_at,
        kind: isStatusUpdate ? 'status_update' : 'admin_action',
        eventType: act.activity_type,
        actorRole,
        description: act.message,
        statusTag: isStatusUpdate ? act.activity_type : undefined,
      },
    });
  }

  // 2. Administrative platform filings & platform responses
  for (const sub of caseItem.submissions || []) {
    const hasPlatformResponse =
      Boolean(sub.response_summary && sub.response_summary.trim()) ||
      ['acknowledged', 'under_review', 'action_taken', 'rejected', 'disputed'].includes(sub.status);

    const eventType = hasPlatformResponse ? 'platform_response' : 'platform_submission';
    const referenceMeta = sub.external_reference
      ? `Ref #${sub.external_reference}`
      : formatActivityActionLabel(sub.submission_channel);

    ranked.push({
      ms: new Date(sub.submitted_at).getTime() || 0,
      rank: ACTIVITY_TYPE_SORT_RANK[eventType],
      entry: {
        id: `log-sub-${sub.id}`,
        caseId: caseItem.id,
        caseNumber: caseItem.case_number,
        caseTitle: caseItem.title,
        timestamp: sub.submitted_at,
        kind: 'admin_action',
        eventType,
        actorRole: hasPlatformResponse ? 'platform' : 'staff',
        description: hasPlatformResponse
          ? `${sub.platform}: ${sub.response_summary || formatStatusLabel(sub.status)}`
          : `${sub.platform} (${formatActivityActionLabel(sub.submission_channel)})`,
        statusTag: sub.status,
        referenceMeta,
      },
    });
  }

  // 3. Administrative link availability & removal verification checks
  for (const ver of caseItem.verifications || []) {
    const isSweep = Boolean(ver.notes && ver.notes.startsWith('[Watchlist sweep]'));
    const eventType = isSweep ? 'watchlist_sweep' : 'verification_check';
    ranked.push({
      ms: new Date(ver.checked_at).getTime() || 0,
      rank: ACTIVITY_TYPE_SORT_RANK[eventType],
      entry: {
        id: `log-ver-${ver.id}`,
        caseId: caseItem.id,
        caseNumber: caseItem.case_number,
        caseTitle: caseItem.title,
        timestamp: ver.checked_at,
        kind: 'admin_action',
        eventType,
        actorRole: isSweep ? 'system' : 'staff',
        description: ver.notes || ver.checked_url,
        statusTag: ver.result,
        referenceMeta: ver.checked_url,
      },
    });
  }

  // 4. Staff-archived verification evidence
  for (const ev of staffEvidence) {
    const refParts = [
      ev.file_name || '',
      ev.sha256_preview ? `SHA256:${ev.sha256_preview}` : '',
    ].filter(Boolean);

    ranked.push({
      ms: new Date(ev.created_at).getTime() || 0,
      rank: ACTIVITY_TYPE_SORT_RANK.staff_evidence,
      entry: {
        id: `log-ev-${ev.id}`,
        caseId: caseItem.id,
        caseNumber: caseItem.case_number,
        caseTitle: caseItem.title,
        timestamp: ev.created_at,
        kind: 'admin_action',
        eventType: 'staff_evidence',
        actorRole: 'staff',
        description: ev.notes ? `${ev.title} — ${ev.notes}` : ev.title,
        referenceMeta: refParts.join(' · ') || undefined,
      },
    });
  }

  // 5. Specialist administrative messages sent to client
  for (const msg of caseItem.messages || []) {
    if (msg.sender_role !== 'staff') continue;
    ranked.push({
      ms: new Date(msg.created_at).getTime() || 0,
      rank: ACTIVITY_TYPE_SORT_RANK.staff_message,
      entry: {
        id: `log-msg-${msg.id}`,
        caseId: caseItem.id,
        caseNumber: caseItem.case_number,
        caseTitle: caseItem.title,
        timestamp: msg.created_at,
        kind: 'admin_action',
        eventType: 'staff_message',
        actorRole: 'staff',
        description: msg.message,
      },
    });
  }

  ranked.sort((a, b) => b.ms - a.ms || b.rank - a.rank || a.entry.id.localeCompare(b.entry.id));
  return ranked.map((r) => r.entry);
}

export function filterCaseActivityLogEntries(
  entries: CaseActivityLogEntry[],
  options: CaseActivityLogFilterOptions = {}
): CaseActivityLogEntry[] {
  const kind = options.kind || 'all';
  const caseId = options.caseId && options.caseId !== 'all' ? options.caseId : '';
  const query = (options.query || '').trim().toLowerCase();
  const order = options.order || 'desc';

  const filtered = entries.filter((entry) => {
    if (kind !== 'all' && entry.kind !== kind) return false;
    if (caseId && entry.caseId !== caseId) return false;
    if (query) {
      const haystack = [
        entry.caseNumber,
        entry.caseTitle,
        entry.eventType,
        entry.description,
        entry.statusTag || '',
        entry.referenceMeta || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const msA = new Date(a.timestamp).getTime() || 0;
    const msB = new Date(b.timestamp).getTime() || 0;
    if (msA !== msB) return order === 'asc' ? msA - msB : msB - msA;
    const rankA = ACTIVITY_TYPE_SORT_RANK[a.eventType] ?? 38;
    const rankB = ACTIVITY_TYPE_SORT_RANK[b.eventType] ?? 38;
    if (rankA !== rankB) return order === 'asc' ? rankA - rankB : rankB - rankA;
    return a.id.localeCompare(b.id);
  });

  return sorted;
}

export function buildWorkspaceCaseActivityLog(
  cases: ProtectionCase[],
  options: CaseActivityLogFilterOptions = {}
): CaseActivityLogEntry[] {
  const allEntries = cases.flatMap((c) => buildCaseActivityLogEntries(c));
  return filterCaseActivityLogEntries(allEntries, options);
}

export function summarizeCaseActivityLog(
  entries: CaseActivityLogEntry[]
): CaseActivityLogSummary {
  let statusUpdates = 0;
  let adminActions = 0;
  for (const entry of entries) {
    if (entry.kind === 'status_update') statusUpdates += 1;
    else adminActions += 1;
  }
  return {
    total: entries.length,
    statusUpdates,
    adminActions,
  };
}

export type CaseActivityVisualStatus = 'pending' | 'in_progress' | 'resolved' | 'attention';

export function resolveCaseActivityVisualStatus(
  entry: Pick<CaseActivityLogEntry, 'eventType' | 'statusTag' | 'description'>
): CaseActivityVisualStatus {
  const tag = (entry.statusTag || '').toLowerCase();
  const evType = (entry.eventType || '').toLowerCase();

  if (
    tag === 'resolved' ||
    tag === 'closed' ||
    tag === 'action_taken' ||
    tag === 'confirmed_removed' ||
    evType === 'resolved' ||
    evType === 'closed' ||
    evType === 'action_taken'
  ) {
    return 'resolved';
  }

  if (tag === 'rejected' || tag === 'withdrawn' || evType === 'rejected') {
    return 'attention';
  }

  if (
    tag === 'submitted' ||
    tag === 'needs_information' ||
    tag === 'prepared' ||
    tag === 'still_accessible' ||
    tag === 'redirected' ||
    tag === 'login_required' ||
    tag === 'not_found_unclear' ||
    evType === 'submitted' ||
    evType === 'needs_information'
  ) {
    return 'pending';
  }

  if (
    evType === 'watchlist_monitor' &&
    (entry.description || '').toLowerCase().includes('paused')
  ) {
    return 'pending';
  }

  return 'in_progress';
}

export const SUPPORTED_EVIDENCE_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'] as const;
export const SUPPORTED_EVIDENCE_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;
export const MAX_EVIDENCE_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_KYC_FILE_BYTES = 10 * 1024 * 1024;

export type EvidenceUploadValidationError = 'unsupported_type' | 'file_too_large';

export type EvidenceUploadNormalizedMime =
  | 'application/pdf'
  | 'image/jpeg'
  | 'image/png'
  | 'video/mp4'
  | 'video/webm'
  | 'video/quicktime';

export type EvidenceUploadExtension = 'pdf' | 'jpg' | 'jpeg' | 'png' | 'mp4' | 'webm' | 'mov';

export type EvidenceUploadValidationResult =
  | {
      ok: true;
      kind: 'pdf' | 'image' | 'video';
      normalizedMime: EvidenceUploadNormalizedMime;
      extension: EvidenceUploadExtension;
    }
  | {
      ok: false;
      reason: EvidenceUploadValidationError;
    };

export function sanitizeUploadFilename(rawName: string, fallback: string = 'upload.bin'): string {
  const base = String(rawName || '')
    .split(/[\\/]/)
    .pop()
    ?.trim() || '';
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^_+/, '');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return fallback;
  }
  return cleaned.slice(0, 160);
}

export function validateEvidenceUploadFile(file: {
  name: string;
  type?: string;
  size: number;
}): EvidenceUploadValidationResult {
  const name = String(file.name || '').trim().toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  const mime = String(file.type || '').trim().toLowerCase();

  let normalizedMime: EvidenceUploadNormalizedMime | null = null;
  let extension: EvidenceUploadExtension | null = null;
  let kind: 'pdf' | 'image' | 'video' | null = null;

  if (mime === 'application/pdf' || ext === 'pdf') {
    normalizedMime = 'application/pdf';
    extension = 'pdf';
    kind = 'pdf';
  } else if (mime === 'image/png' || ext === 'png') {
    normalizedMime = 'image/png';
    extension = 'png';
    kind = 'image';
  } else if (mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg') {
    normalizedMime = 'image/jpeg';
    extension = ext === 'jpeg' ? 'jpeg' : 'jpg';
    kind = 'image';
  } else if (mime === 'video/mp4' || ext === 'mp4') {
    normalizedMime = 'video/mp4';
    extension = 'mp4';
    kind = 'video';
  } else if (mime === 'video/webm' || ext === 'webm') {
    normalizedMime = 'video/webm';
    extension = 'webm';
    kind = 'video';
  } else if (mime === 'video/quicktime' || ext === 'mov') {
    normalizedMime = 'video/quicktime';
    extension = 'mov';
    kind = 'video';
  }

  if (!normalizedMime || !extension || !kind) {
    return { ok: false, reason: 'unsupported_type' };
  }

  if (!Number.isFinite(file.size) || file.size < 0 || file.size > MAX_EVIDENCE_FILE_BYTES) {
    return { ok: false, reason: 'file_too_large' };
  }

  return {
    ok: true,
    kind,
    normalizedMime,
    extension,
  };
}

export type KycVerificationStatus = 'pending' | 'verified' | 'rejected';

export function normalizeKycStatus(raw?: string | null): KycVerificationStatus {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'verified' || s === 'rejected' || s === 'pending') {
    return s;
  }
  return 'pending';
}

export type KycUploadSlot = 'id_document' | 'face_photo';

export type KycUploadValidationResult =
  | {
      ok: true;
      kind: 'pdf' | 'image';
      normalizedMime: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
      extension: 'pdf' | 'jpg' | 'jpeg' | 'png' | 'webp';
    }
  | {
      ok: false;
      reason: EvidenceUploadValidationError;
    };

export function validateKycUploadFile(
  file: { name: string; type?: string; size: number },
  slot: KycUploadSlot
): KycUploadValidationResult {
  const name = String(file.name || '').trim().toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  const mime = String(file.type || '').trim().toLowerCase();

  let normalizedMime: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp' | null = null;
  let extension: 'pdf' | 'jpg' | 'jpeg' | 'png' | 'webp' | null = null;
  let kind: 'pdf' | 'image' | null = null;

  if (slot === 'id_document' && (mime === 'application/pdf' || ext === 'pdf')) {
    normalizedMime = 'application/pdf';
    extension = 'pdf';
    kind = 'pdf';
  } else if (mime === 'image/png' || ext === 'png') {
    normalizedMime = 'image/png';
    extension = 'png';
    kind = 'image';
  } else if (mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg') {
    normalizedMime = 'image/jpeg';
    extension = ext === 'jpeg' ? 'jpeg' : 'jpg';
    kind = 'image';
  } else if (slot === 'face_photo' && (mime === 'image/webp' || ext === 'webp')) {
    normalizedMime = 'image/webp';
    extension = 'webp';
    kind = 'image';
  }

  if (!normalizedMime || !extension || !kind) {
    return { ok: false, reason: 'unsupported_type' };
  }

  if (!Number.isFinite(file.size) || file.size < 0 || file.size > MAX_KYC_FILE_BYTES) {
    return { ok: false, reason: 'file_too_large' };
  }

  return {
    ok: true,
    kind,
    normalizedMime,
    extension,
  };
}

export function deriveDefaultEvidenceTitle(fileName: string): string {
  const cleaned = String(fileName || '').trim().replace(/\.[^.]+$/, '');
  return cleaned || 'Supporting evidence';
}

export function pickDefaultActiveCaseForUpload(cases: ProtectionCase[]): ProtectionCase | null {
  const active = cases.filter((c) => isCaseActiveStatus(c.status));
  if (active.length === 0) return null;
  return [...active].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  )[0];
}

export type AuditSeverityLevel = 'info' | 'warning' | 'critical';

export interface AuditDailyActivityPoint {
  date: string;
  total: number;
  info: number;
  warning: number;
  critical: number;
  deniedOrFailed: number;
}

export interface AuditActivitySummaryStats {
  windowDays: number;
  startDate: string;
  endDate: string;
  totalEvents: number;
  activeDays: number;
  dailyAverage: number;
  peakDay: string | null;
  peakCount: number;
  infoCount: number;
  warningCount: number;
  criticalCount: number;
  deniedOrFailedCount: number;
}

export interface AuditThirtyDayActivitySeries {
  days: AuditDailyActivityPoint[];
  summary: AuditActivitySummaryStats;
}

export function resolveAuditEventCategoryKey(
  ev: Pick<AuditEventRecord, 'action' | 'entity_type' | 'category'>
): string {
  if (ev.category && ev.category.trim().length > 0) {
    return ev.category.trim().toLowerCase();
  }
  const a = String(ev.action || '').toLowerCase();
  const e = String(ev.entity_type || '').toLowerCase();

  if (
    e === 'auth' ||
    a.includes('login') ||
    a.includes('authenticated') ||
    a.includes('signed_out') ||
    a.includes('session')
  ) {
    return 'auth';
  }
  if (
    a.includes('deleted') ||
    a.includes('revoked') ||
    a.includes('erasure') ||
    a.includes('purged')
  ) {
    return 'deletion';
  }
  if (e === 'payment' || a.includes('payment') || a.includes('invoice') || a.includes('package')) {
    return 'payment_billing';
  }
  if (
    e === 'platform_role' ||
    e === 'staff_member' ||
    e === 'staff_invitation' ||
    e === 'customer' ||
    a.includes('role') ||
    a.includes('access_') ||
    a.includes('permission_denied') ||
    a.includes('suspended')
  ) {
    return 'security_role';
  }
  if (
    e === 'support' ||
    e === 'data_request' ||
    e === 'user' ||
    a.includes('privacy') ||
    a.includes('support')
  ) {
    return 'support_privacy';
  }
  if (e === 'case' || e === 'inquiry') {
    return 'case_workflow';
  }
  return 'system_modification';
}

export function resolveAuditEventSeverity(
  ev: Pick<AuditEventRecord, 'action' | 'severity' | 'outcome'>
): AuditSeverityLevel {
  if (ev.severity === 'critical' || ev.severity === 'warning' || ev.severity === 'info') {
    return ev.severity;
  }
  const a = String(ev.action || '').toLowerCase();
  const outcome = String(ev.outcome || 'success').toLowerCase();

  if (
    a.includes('deleted') ||
    a.includes('purged') ||
    a.includes('erasure') ||
    a.includes('sessions_revoked') ||
    a.includes('suspended') ||
    a.includes('platform_role_granted') ||
    a.includes('staff_role_updated') ||
    a.includes('privacy_deletion_completed')
  ) {
    return 'critical';
  }
  if (
    outcome !== 'success' ||
    a.includes('failed') ||
    a.includes('blocked') ||
    a.includes('denied') ||
    a.includes('rejected') ||
    a.includes('disputed') ||
    a.includes('revoked')
  ) {
    return 'warning';
  }
  return 'info';
}

export function summarizeAuditDailySeries(
  days: AuditDailyActivityPoint[],
  windowDays: number
): AuditActivitySummaryStats {
  let totalEvents = 0;
  let activeDays = 0;
  let peakDay: string | null = null;
  let peakCount = 0;
  let infoCount = 0;
  let warningCount = 0;
  let criticalCount = 0;
  let deniedOrFailedCount = 0;

  for (const d of days) {
    totalEvents += d.total;
    if (d.total > 0) activeDays += 1;
    if (d.total > peakCount) {
      peakCount = d.total;
      peakDay = d.date;
    }
    infoCount += d.info;
    warningCount += d.warning;
    criticalCount += d.critical;
    deniedOrFailedCount += d.deniedOrFailed;
  }

  const safeWindow = Math.max(1, days.length || windowDays);
  const dailyAverage = Math.round((totalEvents / safeWindow) * 10) / 10;

  return {
    windowDays: safeWindow,
    startDate: days[0]?.date || '',
    endDate: days[days.length - 1]?.date || '',
    totalEvents,
    activeDays,
    dailyAverage,
    peakDay,
    peakCount,
    infoCount,
    warningCount,
    criticalCount,
    deniedOrFailedCount,
  };
}

export function buildThirtyDayAuditSeries(
  events: AuditEventRecord[],
  opts: {
    nowMs?: number;
    windowDays?: number;
    category?: string;
  } = {}
): AuditThirtyDayActivitySeries {
  const nowMs = typeof opts.nowMs === 'number' && Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
  const windowDays = Math.max(1, Math.min(90, Math.round(opts.windowDays ?? 30)));
  const categoryFilter = String(opts.category || 'all').trim().toLowerCase();

  const endUtc = new Date(nowMs);
  const endDayMidnightMs = Date.UTC(
    endUtc.getUTCFullYear(),
    endUtc.getUTCMonth(),
    endUtc.getUTCDate()
  );

  const dayMap = new Map<string, AuditDailyActivityPoint>();
  const orderedDates: string[] = [];

  for (let offset = windowDays - 1; offset >= 0; offset--) {
    const dayStr = new Date(endDayMidnightMs - offset * 86400000).toISOString().slice(0, 10);
    orderedDates.push(dayStr);
    dayMap.set(dayStr, {
      date: dayStr,
      total: 0,
      info: 0,
      warning: 0,
      critical: 0,
      deniedOrFailed: 0,
    });
  }

  for (const ev of events) {
    if (!ev || !ev.created_at) continue;
    const ms = new Date(ev.created_at).getTime();
    if (Number.isNaN(ms)) continue;
    const dayKey = new Date(ms).toISOString().slice(0, 10);
    const bucket = dayMap.get(dayKey);
    if (!bucket) continue;

    if (categoryFilter !== '' && categoryFilter !== 'all') {
      if (resolveAuditEventCategoryKey(ev) !== categoryFilter) {
        continue;
      }
    }

    const sev = resolveAuditEventSeverity(ev);
    const outcome = String(ev.outcome || 'success').toLowerCase();

    bucket.total += 1;
    if (sev === 'critical') {
      bucket.critical += 1;
    } else if (sev === 'warning') {
      bucket.warning += 1;
    } else {
      bucket.info += 1;
    }
    if (outcome !== 'success') {
      bucket.deniedOrFailed += 1;
    }
  }

  const days = orderedDates.map((d) => dayMap.get(d)!);
  return {
    days,
    summary: summarizeAuditDailySeries(days, windowDays),
  };
}

export function computeAuditChartNiceMax(maxTotal: number): number {
  if (!Number.isFinite(maxTotal) || maxTotal <= 0) return 4;
  if (maxTotal <= 4) return 4;
  if (maxTotal <= 10) return Math.ceil(maxTotal / 2) * 2;
  if (maxTotal <= 50) return Math.ceil(maxTotal / 5) * 5;
  return Math.ceil(maxTotal / 10) * 10;
}

export interface StaffAuditEntryRecord {
  id: string;
  actor: string;
  actor_role?: string;
  action: string;
  category?: string;
  severity?: 'info' | 'warning' | 'critical' | string;
  outcome?: 'success' | 'failure' | 'denied' | string;
  entity_type: string;
  entity_id: string;
  organization_name: string;
  created_at: string;
}

export function sanitizeAuditEntryForStaff(ev: AuditEventRecord): StaffAuditEntryRecord {
  return {
    id: ev.id,
    actor: ev.actor,
    actor_role: ev.actor_role,
    action: ev.action,
    category: resolveAuditEventCategoryKey(ev),
    severity: resolveAuditEventSeverity(ev),
    outcome: ev.outcome || 'success',
    entity_type: ev.entity_type,
    entity_id: ev.entity_id,
    organization_name: ev.organization_name,
    created_at: ev.created_at,
  };
}

export function filterStaffAuditEntriesByActorOrAction(
  entries: StaffAuditEntryRecord[],
  opts: {
    query?: string;
    category?: string;
    actorDisplayNames?: Record<string, string>;
  } = {}
): StaffAuditEntryRecord[] {
  const categoryFilter = String(opts.category || 'all').trim().toLowerCase();
  const rawQuery = String(opts.query || '').trim().toLowerCase();
  const normalizedSpaceQuery = rawQuery.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const actorMap = opts.actorDisplayNames || {};

  return entries.filter((entry) => {
    if (!entry) return false;
    if (categoryFilter && categoryFilter !== 'all') {
      if (resolveAuditEventCategoryKey(entry) !== categoryFilter) {
        return false;
      }
    }
    if (!rawQuery) {
      return true;
    }

    const actorEmail = String(entry.actor || '').toLowerCase();
    const actorLocalUsername = actorEmail.includes('@') ? actorEmail.split('@')[0] : actorEmail;
    const displayName = String(actorMap[actorEmail] || '').toLowerCase();
    const rawAction = String(entry.action || '').toLowerCase();
    const spacedAction = rawAction.replace(/_/g, ' ');

    const haystacks = [actorEmail, actorLocalUsername, displayName, rawAction, spacedAction];

    return haystacks.some(
      (h) =>
        h.length > 0 &&
        (h.includes(rawQuery) || (normalizedSpaceQuery.length > 0 && h.includes(normalizedSpaceQuery)))
    );
  });
}

export const MAX_OTP_VERIFY_ATTEMPTS = 5;

export interface OtpCodeState {
  code: string;
  expires_at: number;
  failed_attempts?: number;
}

export type OtpVerificationEvaluation =
  | { outcome: 'valid' }
  | { outcome: 'missing_or_expired'; shouldDeleteRecord: boolean }
  | { outcome: 'invalid_incremented'; failedAttempts: number; remainingAttempts: number }
  | { outcome: 'locked_invalidated'; failedAttempts: number; shouldDeleteRecord: true };

export function evaluateOtpVerificationAttempt(input: {
  record: OtpCodeState | null | undefined;
  submittedCode: string;
  nowMs?: number;
  maxAttempts?: number;
}): OtpVerificationEvaluation {
  const nowMs = input.nowMs ?? Date.now();
  const maxAttempts = input.maxAttempts ?? MAX_OTP_VERIFY_ATTEMPTS;
  const record = input.record;

  if (!record || !record.code) {
    return { outcome: 'missing_or_expired', shouldDeleteRecord: false };
  }
  if (Number(record.expires_at) < nowMs) {
    return { outcome: 'missing_or_expired', shouldDeleteRecord: true };
  }

  const submitted = String(input.submittedCode || '').trim();
  if (submitted.length > 0 && submitted === String(record.code)) {
    return { outcome: 'valid' };
  }

  const nextAttempts = Math.max(0, Number(record.failed_attempts || 0)) + 1;
  if (nextAttempts >= maxAttempts) {
    return {
      outcome: 'locked_invalidated',
      failedAttempts: nextAttempts,
      shouldDeleteRecord: true,
    };
  }

  return {
    outcome: 'invalid_incremented',
    failedAttempts: nextAttempts,
    remainingAttempts: Math.max(1, maxAttempts - nextAttempts),
  };
}

export type SecurityPostureAlertCode =
  | 'dev_login_code_active'
  | 'smtp_unconfigured'
  | 'smtp_auth_failed'
  | 'cron_secret_missing';

export interface SecurityPostureSummary {
  runtime: 'php-mysql' | 'node';
  is_production_env: boolean;
  dev_login_code_enabled: boolean;
  smtp_configured: boolean;
  smtp_auth_failed?: boolean;
  cron_secret_configured: boolean;
  config_local_present: boolean;
  alerts: SecurityPostureAlertCode[];
  needs_attention: boolean;
  critical_production_warning: boolean;
}

export function evaluateSecurityPosture(input: {
  runtime: 'php-mysql' | 'node';
  isProductionEnv: boolean;
  devLoginCodeEnabled: boolean;
  smtpConfigured: boolean;
  smtpAuthFailed?: boolean;
  cronSecretConfigured: boolean;
  configLocalPresent?: boolean;
}): SecurityPostureSummary {
  const alerts: SecurityPostureAlertCode[] = [];
  if (input.devLoginCodeEnabled) alerts.push('dev_login_code_active');
  if (!input.smtpConfigured) alerts.push('smtp_unconfigured');
  else if (input.smtpAuthFailed) alerts.push('smtp_auth_failed');
  if (!input.cronSecretConfigured) alerts.push('cron_secret_missing');

  return {
    runtime: input.runtime,
    is_production_env: input.isProductionEnv,
    dev_login_code_enabled: input.devLoginCodeEnabled,
    smtp_configured: input.smtpConfigured,
    smtp_auth_failed: Boolean(input.smtpConfigured && input.smtpAuthFailed),
    cron_secret_configured: input.cronSecretConfigured,
    config_local_present: Boolean(input.configLocalPresent),
    alerts,
    needs_attention: alerts.length > 0,
    critical_production_warning:
      input.isProductionEnv && input.devLoginCodeEnabled,
  };
}

export type NetworkHealthState = 'online' | 'offline' | 'server_unreachable';
export type SessionHealthState = 'unknown' | 'active' | 'none' | 'expired' | 'suspended';

export function isProtectedPortalPath(route: string): boolean {
  const normalized = (route || '/').split('?')[0].replace(/\.html$/, '');
  return (
    normalized === '/workspace' ||
    normalized === '/staff' ||
    normalized === '/platform-ops'
  );
}

export interface EvaluateHealthPollInput {
  fetchSucceeded: boolean;
  httpStatus?: number;
  payload?: {
    ok?: boolean;
    status?: string;
    server_time?: string;
    session_valid?: boolean;
    session_status?: string;
  } | null;
  navigatorOnline: boolean;
  hasLocalToken: boolean;
  hadActiveSession: boolean;
  isProtectedRoute: boolean;
}

export interface HealthPollOutcome {
  networkState: NetworkHealthState;
  sessionState: SessionHealthState;
  serverTime: string | null;
  nextHadActiveSession: boolean;
  sessionLost: boolean;
  shouldClearToken: boolean;
}

export function evaluateHealthPollResult(input: EvaluateHealthPollInput): HealthPollOutcome {
  if (!input.fetchSucceeded) {
    return {
      networkState: input.navigatorOnline ? 'server_unreachable' : 'offline',
      sessionState: 'unknown',
      serverTime: null,
      nextHadActiveSession: input.hadActiveSession,
      sessionLost: false,
      shouldClearToken: false,
    };
  }

  const httpStatus = input.httpStatus ?? 200;
  const payload = input.payload;
  if (httpStatus >= 500 || !payload || payload.ok === false || payload.status === 'degraded') {
    return {
      networkState: input.navigatorOnline ? 'server_unreachable' : 'offline',
      sessionState: 'unknown',
      serverTime: payload?.server_time || null,
      nextHadActiveSession: input.hadActiveSession,
      sessionLost: false,
      shouldClearToken: false,
    };
  }

  let sessionState: SessionHealthState = 'none';
  if (payload.session_status === 'active' || payload.session_valid === true) {
    sessionState = 'active';
  } else if (payload.session_status === 'suspended') {
    sessionState = 'suspended';
  } else if (payload.session_status === 'expired') {
    sessionState = 'expired';
  } else {
    sessionState = 'none';
  }

  if (sessionState === 'active') {
    return {
      networkState: 'online',
      sessionState: 'active',
      serverTime: payload.server_time || null,
      nextHadActiveSession: true,
      sessionLost: false,
      shouldClearToken: false,
    };
  }

  const shouldClearToken =
    sessionState === 'expired' ||
    sessionState === 'suspended' ||
    (sessionState === 'none' && input.hasLocalToken);

  const sessionLost = input.isProtectedRoute
    ? true
    : input.hadActiveSession &&
      (sessionState === 'expired' || sessionState === 'suspended' || sessionState === 'none');

  return {
    networkState: 'online',
    sessionState,
    serverTime: payload.server_time || null,
    nextHadActiveSession: sessionLost ? input.hadActiveSession : false,
    sessionLost,
    shouldClearToken,
  };
}

// ── End-to-End 4-Stage Case Workflow & Payment Gate ──────────────────────────────

export type WorkflowStageId = 'submitted' | 'payment' | 'processing' | 'finished';

export type WorkflowStageState =
  | 'completed'
  | 'current'
  | 'ready'
  | 'pending_review'
  | 'locked'
  | 'upcoming'
  | 'rejected';

export interface WorkflowStageItem {
  id: WorkflowStageId;
  stepNumber: 1 | 2 | 3 | 4;
  state: WorkflowStageState;
}

export interface CaseWorkflowSummary {
  caseId: string;
  caseNumber: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  serviceCode: string | null;
  serviceName: string | null;
  totalBilledUsd: number;
  approvedPaidUsd: number;
  pendingReviewUsd: number;
  remainingUsd: number;
  invoiceStatus: InvoiceRecord['status'] | 'none';
  paymentCleared: boolean;
  paymentPendingReview: boolean;
  isProcessingStarted: boolean;
  isFinished: boolean;
  isRejected: boolean;
  activeStep: 1 | 2 | 3 | 4;
  stages: WorkflowStageItem[];
}

export interface StaffPaymentGateResult {
  allowed: boolean;
  code?: 'PAYMENT_REQUIRED';
  invoiceNumber: string | null;
  remainingUsd: number;
  error?: string;
}

export const STAFF_PROCESSING_ACTIONS: CaseActionType[] = [
  'start_review',
  'approve',
  'mark_submitted',
  'mark_action_taken',
  'resolve',
  'finish_process',
  'close',
];

const STAFF_PROCESSING_TARGET_STATUSES: CaseStatus[] = [
  'reviewing',
  'approved',
  'submitted_to_platform',
  'action_taken',
  'resolved',
  'closed',
];

const COMPLAINT_DEFAULT_PACKAGE: Record<ComplaintType, string> = {
  impersonation: 'impostor_account',
  deepfake: 'deepfake_video',
  copyright: 'copyright_protection',
  extortion: 'video_extortion',
  privacy: 'page_takedown',
  harassment: 'news_reputation',
  other: 'image_removal',
};

export function resolveServicePackageForCase(
  serviceCode?: string | null,
  complaintType?: string | null
): ServicePackage {
  const cleanCode = String(serviceCode || '').trim();
  if (cleanCode) {
    const explicit = getServiceByCode(cleanCode);
    if (explicit) return explicit;
  }
  const cleanType = String(complaintType || '').trim() as ComplaintType;
  const mappedCode = COMPLAINT_DEFAULT_PACKAGE[cleanType] || 'image_removal';
  return getServiceByCode(mappedCode) || SERVICE_PACKAGES[0];
}

export function isStaffProcessingAction(action: string): boolean {
  return (STAFF_PROCESSING_ACTIONS as string[]).includes(action);
}

export function isStaffProcessingTargetStatus(status: string): boolean {
  return (STAFF_PROCESSING_TARGET_STATUSES as string[]).includes(status);
}

export function evaluateCaseWorkflowPipeline(
  caseItem: Pick<ProtectionCase, 'id' | 'case_number' | 'status' | 'service_code'>,
  invoices: ReadonlyArray<
    Pick<
      InvoiceRecord,
      'id' | 'invoice_number' | 'case_id' | 'service_code' | 'service_name' | 'amount_usd' | 'status' | 'created_at'
    >
  >,
  payments: ReadonlyArray<Pick<PaymentSubmission, 'invoice_id' | 'amount_usd' | 'status'>>
): CaseWorkflowSummary {
  const caseInvoices = invoices
    .filter((inv) => inv.case_id === caseItem.id)
    .slice()
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  const primaryInvoice = caseInvoices[0] || null;

  let totalBilledUsd = 0;
  let approvedPaidUsd = 0;
  let pendingReviewUsd = 0;

  if (caseInvoices.length > 0) {
    const invoiceIds = new Set(caseInvoices.map((i) => i.id));
    totalBilledUsd = caseInvoices.reduce((acc, inv) => acc + Math.max(0, Number(inv.amount_usd || 0)), 0);
    for (const p of payments) {
      if (!invoiceIds.has(p.invoice_id)) continue;
      if (p.status === 'approved') {
        approvedPaidUsd += Math.max(0, Number(p.amount_usd || 0));
      } else if (p.status === 'pending_review') {
        pendingReviewUsd += Math.max(0, Number(p.amount_usd || 0));
      }
    }
  }

  const remainingUsd = Math.max(0, totalBilledUsd - approvedPaidUsd);
  const anyInvoicePaid = caseInvoices.some((inv) => inv.status === 'paid');
  const anyInvoicePendingReview = caseInvoices.some((inv) => inv.status === 'pending_review');

  const isFinished = caseItem.status === 'resolved' || caseItem.status === 'closed';
  const isRejected = caseItem.status === 'rejected';
  const isProcessingStarted = [
    'reviewing',
    'approved',
    'submitted_to_platform',
    'action_taken',
    'resolved',
    'closed',
  ].includes(caseItem.status);

  // Payment is cleared when an invoice is paid/deposit-approved, OR on historical invoice-less completed seed cases.
  const paymentCleared =
    caseInvoices.length > 0
      ? anyInvoicePaid || approvedPaidUsd > 0
      : ['resolved', 'closed', 'action_taken', 'submitted_to_platform'].includes(caseItem.status);

  const paymentPendingReview = !paymentCleared && (anyInvoicePendingReview || pendingReviewUsd > 0);

  const stage1: WorkflowStageItem = {
    id: 'submitted',
    stepNumber: 1,
    state: 'completed',
  };

  const stage2: WorkflowStageItem = {
    id: 'payment',
    stepNumber: 2,
    state: paymentCleared ? 'completed' : paymentPendingReview ? 'pending_review' : 'current',
  };

  let stage3State: WorkflowStageState = 'locked';
  if (isFinished) {
    stage3State = 'completed';
  } else if (isRejected) {
    stage3State = 'rejected';
  } else if (!paymentCleared) {
    stage3State = 'locked';
  } else if (isProcessingStarted || caseItem.status === 'needs_information' || caseItem.status === 'disputed') {
    stage3State = 'current';
  } else {
    stage3State = 'ready';
  }

  const stage3: WorkflowStageItem = {
    id: 'processing',
    stepNumber: 3,
    state: stage3State,
  };

  const stage4: WorkflowStageItem = {
    id: 'finished',
    stepNumber: 4,
    state: isFinished ? 'completed' : isRejected ? 'rejected' : 'upcoming',
  };

  const activeStep: 1 | 2 | 3 | 4 = isFinished ? 4 : paymentCleared ? 3 : 2;

  return {
    caseId: caseItem.id,
    caseNumber: caseItem.case_number,
    invoiceId: primaryInvoice?.id || null,
    invoiceNumber: primaryInvoice?.invoice_number || null,
    serviceCode: primaryInvoice?.service_code || caseItem.service_code || null,
    serviceName: primaryInvoice?.service_name || null,
    totalBilledUsd,
    approvedPaidUsd,
    pendingReviewUsd,
    remainingUsd,
    invoiceStatus: primaryInvoice?.status || 'none',
    paymentCleared,
    paymentPendingReview,
    isProcessingStarted,
    isFinished,
    isRejected,
    activeStep,
    stages: [stage1, stage2, stage3, stage4],
  };
}

export function checkStaffProcessingPaymentGate(
  caseItem: Pick<ProtectionCase, 'id' | 'case_number' | 'status' | 'service_code'>,
  actionOrTargetStatus: string,
  invoices: ReadonlyArray<
    Pick<
      InvoiceRecord,
      'id' | 'invoice_number' | 'case_id' | 'service_code' | 'service_name' | 'amount_usd' | 'status' | 'created_at'
    >
  >,
  payments: ReadonlyArray<Pick<PaymentSubmission, 'invoice_id' | 'amount_usd' | 'status'>>,
  mode: 'action' | 'status' = 'action'
): StaffPaymentGateResult {
  const needsGate =
    mode === 'action'
      ? isStaffProcessingAction(actionOrTargetStatus)
      : isStaffProcessingTargetStatus(actionOrTargetStatus);

  const summary = evaluateCaseWorkflowPipeline(caseItem, invoices, payments);

  if (!needsGate) {
    return {
      allowed: true,
      invoiceNumber: summary.invoiceNumber,
      remainingUsd: summary.remainingUsd,
    };
  }

  if (summary.paymentCleared) {
    return {
      allowed: true,
      invoiceNumber: summary.invoiceNumber,
      remainingUsd: summary.remainingUsd,
    };
  }

  const invLabel = summary.invoiceNumber || caseItem.case_number;
  return {
    allowed: false,
    code: 'PAYMENT_REQUIRED',
    invoiceNumber: summary.invoiceNumber,
    remainingUsd: summary.remainingUsd,
    error: summary.paymentPendingReview
      ? `Client payment for ${invLabel} is awaiting Core Admin approval before staff can process this case.`
      : `Client invoice ${invLabel} must be paid before staff can process this case.`,
  };
}

export function isPlaceholderConfigValue(rawValue?: string | null): boolean {
  let val = String(rawValue ?? '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  if (!val) return true;
  if (/^[*•]{4,}$/.test(val)) return true;
  if (/^secret value$/i.test(val)) return true;
  if (/^my[-_]/i.test(val)) return true;
  if (/^your[-_]/i.test(val)) return true;
  if (/^(?:<[^>]+>|\[[^\]]+\]|\{\{[^}]+\}\})$/.test(val)) return true;
  if (/^(?:changeme|placeholder|replace[-_]?me|none|null|undefined)$/i.test(val)) return true;
  if (/^(?:smtp\.example\.com|mail\.example\.com|example\.com)$/i.test(val)) return true;
  if (/^(?:user|you|admin|noreply|test)@example\.com$/i.test(val)) return true;
  return false;
}

export function sanitizeConfigValue(rawValue?: string | null): string {
  let val = String(rawValue ?? '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return isPlaceholderConfigValue(val) ? '' : val;
}

export function normalizeSmtpAuthUser(rawUser?: string | null): string {
  const cleaned = sanitizeConfigValue(rawUser);
  if (!cleaned) return '';
  const angleMatch = cleaned.match(/<([^<>\s]+@[^<>\s]+)>/);
  const extracted = angleMatch ? angleMatch[1] : cleaned;
  return extracted.replace(/[\r\n\0\s\u00A0]+/g, '').trim();
}

export function resolveSmtpPassCandidates(host: string, rawPass?: string | null): string[] {
  const normalizedRaw = String(rawPass ?? '').replace(/\u00A0/g, ' ');
  const cleaned = sanitizeConfigValue(normalizedRaw);
  if (!cleaned) return [];
  const lowerHost = sanitizeConfigValue(host).toLowerCase();
  const isGoogleSmtp =
    lowerHost === 'smtp.gmail.com' ||
    lowerHost === 'smtp.googlemail.com' ||
    lowerHost.endsWith('.gmail.com');

  const isGroupedAppPassword = /^[a-zA-Z0-9]{4}(?:[\s-]+[a-zA-Z0-9]{4}){3}$/.test(cleaned);
  if (isGoogleSmtp && isGroupedAppPassword) {
    const compact = cleaned.replace(/[\s-]+/g, '');
    return compact !== cleaned ? [compact, cleaned] : [cleaned];
  }

  return [cleaned];
}

export interface SmtpFailureClassification {
  code: 'EAUTH' | 'ECONN' | 'SMTP_ERROR';
  isAuthFailure: boolean;
  safeMessage: string;
}

export function classifySmtpError(err: unknown): SmtpFailureClassification {
  const errObj =
    err && typeof err === 'object'
      ? (err as { code?: unknown; responseCode?: unknown; message?: unknown })
      : undefined;
  const rawCode = String(errObj?.code || '').trim().toUpperCase();
  const responseCode = Number(errObj?.responseCode || 0);
  const rawMsg =
    err instanceof Error
      ? err.message
      : String(errObj?.message ?? (typeof err === 'string' ? err : 'SMTP delivery failed'));
  const normalizedMsg = rawMsg.replace(/[\r\n\0]+/g, ' ').trim();

  if (
    rawCode === 'EAUTH' ||
    responseCode === 535 ||
    /\b535\b|5\.7\.8|invalid login|authentication failed/i.test(normalizedMsg)
  ) {
    return {
      code: 'EAUTH',
      isAuthFailure: true,
      safeMessage: 'SMTP authentication failed (535 5.7.8). Verify SMTP_USER and App Password / mailbox password.',
    };
  }

  if (
    rawCode === 'ETIMEDOUT' ||
    rawCode === 'ECONNREFUSED' ||
    rawCode === 'ENOTFOUND' ||
    rawCode === 'ESOCKET' ||
    /timed out|connect|socket|ehostunreach|econnreset/i.test(normalizedMsg)
  ) {
    return {
      code: 'ECONN',
      isAuthFailure: false,
      safeMessage: normalizedMsg || 'Unable to reach SMTP server.',
    };
  }

  return {
    code: 'SMTP_ERROR',
    isAuthFailure: false,
    safeMessage: normalizedMsg || 'SMTP delivery failed.',
  };
}

export interface SmtpTransportAttempt {
  port: number;
  secure: boolean;
}

export function resolveSmtpTransportPlan(input: {
  port?: string | number | null;
  secure?: string | boolean | null;
}): SmtpTransportAttempt[] {
  const rawPort = input.port === undefined || input.port === null ? '' : String(input.port).trim();
  const parsedPort = Number(rawPort || 465);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 465;

  const rawSecure =
    typeof input.secure === 'boolean'
      ? String(input.secure)
      : String(input.secure ?? '').trim().toLowerCase();

  // Port 587 uses explicit STARTTLS (secure: false), whereas 465 uses implicit TLS (secure: true).
  const primarySecure =
    port === 587 ? false : port === 465 ? (rawSecure === 'false' ? false : true) : rawSecure === 'true';

  const plan: SmtpTransportAttempt[] = [{ port, secure: primarySecure }];

  // If primary is 465 (or default unset port) add 587 STARTTLS fallback in case 465 egress is blocked.
  if (port === 465 || !rawPort) {
    plan.push({ port: 587, secure: false });
  }

  return plan;
}

export interface OtpStartDeliveryEvaluation {
  httpStatus: number;
  ok: boolean;
  delivery: 'email' | 'preview' | 'failed';
  exposeDevCode: boolean;
  fallbackUsed: boolean;
  auditAction: 'otp_login_requested' | 'otp_delivery_fallback' | 'otp_delivery_failed';
  error?: string;
}

export function evaluateOtpStartDelivery(input: {
  smtpConfigured: boolean;
  smtpSent: boolean;
  allowDevLoginCode: boolean;
  isProductionEnv: boolean;
}): OtpStartDeliveryEvaluation {
  if (input.smtpConfigured && input.smtpSent) {
    return {
      httpStatus: 200,
      ok: true,
      delivery: 'email',
      exposeDevCode: false,
      fallbackUsed: false,
      auditAction: 'otp_login_requested',
    };
  }

  if (!input.smtpConfigured) {
    return {
      httpStatus: 200,
      ok: true,
      delivery: 'preview',
      exposeDevCode: input.allowDevLoginCode,
      fallbackUsed: false,
      auditAction: 'otp_login_requested',
    };
  }

  // SMTP is configured but failed: fall back to preview OTP only in non-production environments when permitted.
  const canFallbackToPreview = input.allowDevLoginCode && !input.isProductionEnv;

  if (canFallbackToPreview) {
    return {
      httpStatus: 200,
      ok: true,
      delivery: 'preview',
      exposeDevCode: true,
      fallbackUsed: true,
      auditAction: 'otp_delivery_fallback',
    };
  }

  return {
    httpStatus: 503,
    ok: false,
    delivery: 'failed',
    exposeDevCode: false,
    fallbackUsed: false,
    auditAction: 'otp_delivery_failed',
    error: 'Unable to send verification email. Please verify your SMTP configuration.',
  };
}

export function parseApiJsonResponse<T extends object = Record<string, unknown>>(
  rawText: string,
  httpStatus: number,
  fallbackError: string
): { parsed: boolean; data: T | null; errorMessage: string } {
  const trimmed = String(rawText ?? '').trim();
  if (!trimmed) {
    return {
      parsed: false,
      data: null,
      errorMessage: httpStatus >= 500 ? `${fallbackError} (HTTP ${httpStatus})` : fallbackError,
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as T;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const apiError =
        typeof (parsed as Record<string, unknown>).error === 'string'
          ? String((parsed as Record<string, unknown>).error).trim()
          : '';
      return {
        parsed: true,
        data: parsed,
        errorMessage: apiError || fallbackError,
      };
    }
  } catch {
    // Non-JSON body (for example HTML 502/504 from an upstream reverse proxy)
  }
  return {
    parsed: false,
    data: null,
    errorMessage: httpStatus >= 400 ? `${fallbackError} (HTTP ${httpStatus})` : fallbackError,
  };
}

export const CORE_ADMIN_EMAILS = ['fullremove2026@gmail.com'] as const;

export function isCoreAdminEmail(email?: string | null): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  return (CORE_ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export function resolveDefaultAccountRoleForEmail(
  email: string,
  staffRole?: string | null
): 'owner' | 'admin' | 'analyst' | 'viewer' | 'customer' {
  const normalized = String(email || '').trim().toLowerCase();
  if (isCoreAdminEmail(normalized)) {
    return 'owner';
  }
  if (
    staffRole === 'owner' ||
    staffRole === 'admin' ||
    staffRole === 'analyst' ||
    staffRole === 'viewer'
  ) {
    return staffRole;
  }
  if (normalized.endsWith('@fremove.com')) {
    return 'admin';
  }
  return 'customer';
}

export function resolvePostLoginRoute(
  role?: string | null,
  targetPath?: string | null
): string {
  const explicit = String(targetPath || '').trim();
  if (explicit) return explicit;
  const cleanRole = String(role || '').trim().toLowerCase();
  if (cleanRole === 'owner') return '/platform-ops';
  if (cleanRole === 'admin' || cleanRole === 'analyst' || cleanRole === 'viewer') {
    return '/staff';
  }
  return '/workspace';
}

export type ClientPortalStage =
  | 'new_request'
  | 'payment'
  | 'payment_approval'
  | 'workspace_unlocked';

export type GuidedPaymentMethod =
  | 'zaincash'
  | 'qicard'
  | 'fib'
  | 'bank_transfer'
  | 'cash'
  | 'card_transfer'
  | 'manual';

export const ALLOWED_MANUAL_PROOF_METHODS: readonly GuidedPaymentMethod[] = [
  'zaincash',
  'qicard',
  'fib',
  'bank_transfer',
  'cash',
  'card_transfer',
  'manual',
] as const;

export function normalizeGuidedPaymentMethod(rawMethod?: string | null): GuidedPaymentMethod {
  const clean = String(rawMethod || '')
    .trim()
    .toLowerCase();
  if ((ALLOWED_MANUAL_PROOF_METHODS as readonly string[]).includes(clean)) {
    return clean as GuidedPaymentMethod;
  }
  return 'bank_transfer';
}

export interface ClientPortalStageResolution {
  stage: ClientPortalStage;
  isCustomerGuided: boolean;
  workspaceLocked: boolean;
  timelineStep: 1 | 2 | 3 | 4 | 5;
  activeCase: ProtectionCase | null;
  activeInvoice: InvoiceRecord | null;
  pendingPayment: PaymentSubmission | null;
  rejectedPayment: PaymentSubmission | null;
  approvedCaseCount: number;
}

/**
 * Resolves the active guided stage for a client account:
 * - Stage 2 ('new_request'): customer has 0 cases yet (only request form shown, no workspace modules)
 * - Stage 3 ('payment'): customer submitted case(s), no cleared payment and no pending review yet
 * - Stage 4 ('payment_approval'): payment proof submitted and pending Core Admin review (workspace stays strictly locked)
 * - Stage 5 ('workspace_unlocked'): at least one case payment is approved/cleared (full workspace + monitoring unlocked)
 *
 * Non-customer team accounts ('owner', 'admin', 'analyst', 'viewer') always bypass the client lock.
 */
export function resolveClientPortalStage(params: {
  userRole?: string | null;
  cases: ReadonlyArray<ProtectionCase>;
  invoices: ReadonlyArray<InvoiceRecord>;
  payments: ReadonlyArray<PaymentSubmission>;
}): ClientPortalStageResolution {
  const role = String(params.userRole || 'customer')
    .trim()
    .toLowerCase();
  const isCustomerGuided = role === 'customer';

  const casesSorted = params.cases
    .slice()
    .sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')));
  const invoicesSorted = params.invoices
    .slice()
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  const paymentsSorted = params.payments
    .slice()
    .sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')));

  let approvedCaseCount = 0;
  for (const c of casesSorted) {
    const wf = evaluateCaseWorkflowPipeline(c, invoicesSorted, paymentsSorted);
    if (wf.paymentCleared) {
      approvedCaseCount += 1;
    }
  }

  const activeInvoice =
    invoicesSorted.find((inv) => inv.status === 'pending_review') ||
    invoicesSorted.find((inv) => inv.status === 'unpaid') ||
    invoicesSorted[0] ||
    null;

  const activeCase =
    (activeInvoice
      ? casesSorted.find((c) => c.id === activeInvoice.case_id) || null
      : null) ||
    casesSorted[0] ||
    null;

  const pendingPayment =
    paymentsSorted.find((p) => p.status === 'pending_review') || null;

  const rejectedPayment = !pendingPayment
    ? paymentsSorted.find(
        (p) =>
          p.status === 'rejected' &&
          (!activeInvoice || p.invoice_id === activeInvoice.id)
      ) || null
    : null;

  if (!isCustomerGuided) {
    return {
      stage: 'workspace_unlocked',
      isCustomerGuided: false,
      workspaceLocked: false,
      timelineStep: 5,
      activeCase,
      activeInvoice,
      pendingPayment,
      rejectedPayment,
      approvedCaseCount,
    };
  }

  if (approvedCaseCount > 0) {
    return {
      stage: 'workspace_unlocked',
      isCustomerGuided: true,
      workspaceLocked: false,
      timelineStep: 5,
      activeCase,
      activeInvoice,
      pendingPayment,
      rejectedPayment,
      approvedCaseCount,
    };
  }

  if (casesSorted.length === 0) {
    return {
      stage: 'new_request',
      isCustomerGuided: true,
      workspaceLocked: true,
      timelineStep: 2,
      activeCase: null,
      activeInvoice: null,
      pendingPayment: null,
      rejectedPayment: null,
      approvedCaseCount: 0,
    };
  }

  const hasPendingWorkflow =
    Boolean(pendingPayment) ||
    invoicesSorted.some((inv) => inv.status === 'pending_review') ||
    casesSorted.some(
      (c) => evaluateCaseWorkflowPipeline(c, invoicesSorted, paymentsSorted).paymentPendingReview
    );

  if (hasPendingWorkflow) {
    return {
      stage: 'payment_approval',
      isCustomerGuided: true,
      workspaceLocked: true,
      timelineStep: 4,
      activeCase,
      activeInvoice,
      pendingPayment,
      rejectedPayment: null,
      approvedCaseCount: 0,
    };
  }

  return {
    stage: 'payment',
    isCustomerGuided: true,
    workspaceLocked: true,
    timelineStep: 3,
    activeCase,
    activeInvoice,
    pendingPayment: null,
    rejectedPayment,
    approvedCaseCount: 0,
  };
}

export type GuidedPaymentPlan =
  | 'full'
  | 'deposit_50'
  | 'deposit_30'
  | 'installment_3'
  | 'pay_link';

export interface GuidedPaymentAllocation {
  plan: GuidedPaymentPlan;
  paymentType: 'full' | 'deposit' | 'installment';
  amountUsd: number;
  remainingBeforeUsd: number;
  remainingAfterUsd: number;
  depositPercent?: number;
  installmentNumber?: number;
  installmentTotal?: number;
  paymentLinkId?: string;
}

export function computeGuidedPaymentAllocation(params: {
  remainingUsd: number;
  plan?: string | null;
  activePayLink?: {
    id: string;
    amount_usd: number;
    payment_type: 'full' | 'deposit' | 'installment';
    installment_number?: number;
    installment_total?: number;
  } | null;
}): GuidedPaymentAllocation {
  const remaining = Math.max(0, Number(Number(params.remainingUsd || 0).toFixed(2)));
  const rawPlan = String(params.plan || 'full').trim().toLowerCase();

  if (
    rawPlan === 'pay_link' &&
    params.activePayLink &&
    Number(params.activePayLink.amount_usd) > 0 &&
    remaining > 0
  ) {
    const linkAmt = Math.min(
      remaining,
      Math.max(1, Number(Number(params.activePayLink.amount_usd).toFixed(2)))
    );
    const remainingAfterUsd = Math.max(0, Number((remaining - linkAmt).toFixed(2)));
    const pt =
      remainingAfterUsd <= 0.01
        ? 'full'
        : params.activePayLink.payment_type || 'deposit';
    return {
      plan: 'pay_link',
      paymentType: pt,
      amountUsd: linkAmt,
      remainingBeforeUsd: remaining,
      remainingAfterUsd,
      installmentNumber: params.activePayLink.installment_number,
      installmentTotal: params.activePayLink.installment_total,
      paymentLinkId: params.activePayLink.id,
    };
  }

  if ((rawPlan === 'deposit_50' || rawPlan === 'deposit_30') && remaining > 1) {
    const pct = rawPlan === 'deposit_30' ? 30 : 50;
    const rawAmt = Number(((remaining * pct) / 100).toFixed(2));
    const amountUsd = Math.min(remaining, Math.max(1, rawAmt));
    const remainingAfterUsd = Math.max(0, Number((remaining - amountUsd).toFixed(2)));
    return {
      plan: rawPlan === 'deposit_30' ? 'deposit_30' : 'deposit_50',
      paymentType: remainingAfterUsd <= 0.01 ? 'full' : 'deposit',
      amountUsd,
      remainingBeforeUsd: remaining,
      remainingAfterUsd,
      depositPercent: pct,
    };
  }

  if (rawPlan === 'installment_3' && remaining > 1) {
    const rawAmt = Number((remaining / 3).toFixed(2));
    const amountUsd = Math.min(remaining, Math.max(1, rawAmt));
    const remainingAfterUsd = Math.max(0, Number((remaining - amountUsd).toFixed(2)));
    return {
      plan: 'installment_3',
      paymentType: remainingAfterUsd <= 0.01 ? 'full' : 'installment',
      amountUsd,
      remainingBeforeUsd: remaining,
      remainingAfterUsd,
      installmentNumber: 1,
      installmentTotal: 3,
    };
  }

  return {
    plan: 'full',
    paymentType: 'full',
    amountUsd: remaining,
    remainingBeforeUsd: remaining,
    remainingAfterUsd: 0,
  };
}

export const MAX_RECEIPT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export type ReceiptUploadNormalizedMime =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'application/pdf';

export function validateGuidedReceiptFile(file: {
  name: string;
  type?: string;
  size: number;
}):
  | { ok: true; normalizedMime: ReceiptUploadNormalizedMime; kind: 'image' | 'pdf' }
  | { ok: false; reason: 'unsupported_type' | 'file_too_large' | 'empty_file' } {
  const name = String(file.name || '').trim().toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  const mime = String(file.type || '').trim().toLowerCase();

  let normalizedMime: ReceiptUploadNormalizedMime | null = null;
  let kind: 'image' | 'pdf' | null = null;
  if (mime === 'application/pdf' || ext === 'pdf') {
    normalizedMime = 'application/pdf';
    kind = 'pdf';
  } else if (mime === 'image/png' || ext === 'png') {
    normalizedMime = 'image/png';
    kind = 'image';
  } else if (mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg') {
    normalizedMime = 'image/jpeg';
    kind = 'image';
  } else if (mime === 'image/webp' || ext === 'webp') {
    normalizedMime = 'image/webp';
    kind = 'image';
  }

  if (!normalizedMime || !kind) {
    return { ok: false, reason: 'unsupported_type' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, reason: 'empty_file' };
  }
  if (file.size > MAX_RECEIPT_FILE_BYTES) {
    return { ok: false, reason: 'file_too_large' };
  }
  return { ok: true, normalizedMime, kind };
}

export function validateCaseAuthorizationInput(params: {
  accepted: boolean;
  signerName?: string;
}): { ok: true; signerName: string } | { ok: false; error: string } {
  if (!params.accepted) {
    return {
      ok: false,
      error:
        'Please confirm the Authority to Act & Takedown Authorization checkbox before submitting.',
    };
  }
  const cleanSigner = String(params.signerName || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .trim()
    .slice(0, 140);
  return { ok: true, signerName: cleanSigner };
}

export const ADMIN_OPERATIONAL_ALERT_EMAILS = [
  'fullremove2026@gmail.com',
  'contact@fremove.com',
] as const;

export interface TransactionalEmailPayload {
  subject: string;
  html: string;
  text: string;
}

export function normalizePublicAppBaseUrl(candidate?: string | null): string {
  const raw = String(candidate || '').trim();
  if (!raw || /[\r\n\0\s]/.test(raw)) return 'https://fremove.com';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'https://fremove.com';
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !/^[a-z0-9.-]+$/i.test(hostname)) {
      return 'https://fremove.com';
    }
    const portSuffix = parsed.port ? `:${parsed.port}` : '';
    return `${parsed.protocol}//${hostname}${portSuffix}`;
  } catch {
    return 'https://fremove.com';
  }
}

export function resolveCoreAdminAlertRecipients(configuredAlertEmails?: string | null): string[] {
  const candidates: string[] = [...ADMIN_OPERATIONAL_ALERT_EMAILS];
  const extraRaw = stripEmailHeaderControlChars(configuredAlertEmails || '');
  if (extraRaw) {
    for (const part of extraRaw.split(',')) {
      const em = part.trim().toLowerCase();
      if (em) candidates.push(em);
    }
  }
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of candidates) {
    const clean = stripEmailHeaderControlChars(raw).toLowerCase();
    if (!clean || seen.has(clean)) continue;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      seen.add(clean);
      valid.push(clean);
    }
  }
  return valid;
}

function renderFullRemoveBrandedEmailHtml(opts: {
  accentHex: string;
  badgeText: string;
  headline: string;
  introText: string;
  rows: Array<{ label: string; value: string }>;
  highlightBox?: {
    bgHex: string;
    borderHex: string;
    titleColorHex: string;
    title: string;
    body: string;
  };
  ctaLabel: string;
  ctaUrl: string;
  secondaryCta?: { label: string; url: string };
  footerNote: string;
}): string {
  const safeUrl = (u: string) => {
    const trimmed = stripEmailHeaderControlChars(u);
    return /^https?:\/\//i.test(trimmed) ? escapeHtmlForEmail(trimmed) : 'https://fremove.com';
  };

  const rowsHtml = opts.rows
    .filter((r) => String(r.value || '').trim() !== '')
    .map(
      (r) =>
        `<tr>` +
        `<td style="padding:7px 10px 7px 0;font-size:12px;font-weight:700;color:#64748B;vertical-align:top;white-space:nowrap;">${escapeHtmlForEmail(r.label)}</td>` +
        `<td style="padding:7px 0;font-size:13px;color:#0F172A;word-break:break-word;">${escapeHtmlForEmail(r.value)}</td>` +
        `</tr>`
    )
    .join('');

  const highlightHtml = opts.highlightBox
    ? `<div style="margin:16px 0;padding:14px 16px;background:${opts.highlightBox.bgHex};border:1px solid ${opts.highlightBox.borderHex};border-radius:10px;">` +
      `<div style="font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:${opts.highlightBox.titleColorHex};margin-bottom:5px;">${escapeHtmlForEmail(opts.highlightBox.title)}</div>` +
      `<div style="font-size:13px;line-height:1.55;color:#1E293B;white-space:pre-line;">${escapeHtmlForEmail(opts.highlightBox.body)}</div>` +
      `</div>`
    : '';

  const secondaryHtml = opts.secondaryCta
    ? `<a href="${safeUrl(opts.secondaryCta.url)}" style="display:inline-block;margin-left:10px;padding:11px 18px;border-radius:10px;border:1px solid #CBD5E1;background:#FFFFFF;color:#081121;font-size:13px;font-weight:700;text-decoration:none;">${escapeHtmlForEmail(opts.secondaryCta.label)}</a>`
    : '';

  return (
    `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F9FC;padding:20px;">` +
    `<div style="background:#FFFFFF;border:1px solid #DCE7F2;border-radius:16px;overflow:hidden;">` +
    `<div style="background:#081121;padding:18px 24px;color:#FFFFFF;">` +
    `<div style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:#38BDF8;text-transform:uppercase;">FULL REMOVE · PRIVACY &amp; CONTENT REMOVAL</div>` +
    `</div>` +
    `<div style="padding:24px;">` +
    `<span style="display:inline-block;padding:4px 10px;border-radius:6px;background:#F1F5F9;border:1px solid #E2E8F0;font-size:11px;font-weight:700;letter-spacing:0.04em;color:${opts.accentHex};text-transform:uppercase;">${escapeHtmlForEmail(opts.badgeText)}</span>` +
    `<h2 style="margin:12px 0 8px;font-size:21px;line-height:1.3;color:#081121;">${escapeHtmlForEmail(opts.headline)}</h2>` +
    `<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">${escapeHtmlForEmail(opts.introText)}</p>` +
    `<div style="padding:14px 16px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:16px;">` +
    `<table style="width:100%;border-collapse:collapse;">${rowsHtml}</table>` +
    `</div>` +
    highlightHtml +
    `<div style="margin-top:20px;">` +
    `<a href="${safeUrl(opts.ctaUrl)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:${opts.accentHex};color:#FFFFFF;font-size:13px;font-weight:700;text-decoration:none;">${escapeHtmlForEmail(opts.ctaLabel)}</a>` +
    secondaryHtml +
    `</div>` +
    `<p style="margin:22px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.5;color:#64748B;">${escapeHtmlForEmail(opts.footerNote)}</p>` +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

export function buildAdminNewCaseAlertEmail(input: {
  caseNumber: string;
  title: string;
  customerName: string;
  customerEmail: string;
  platform: string;
  complaintType: string;
  sourceUrl: string;
  serviceName: string;
  invoiceNumber: string;
  amountUsd: number;
  signerName?: string;
  hasInitialProof?: boolean;
  submittedAt?: string;
  appBaseUrl?: string | null;
}): TransactionalEmailPayload {
  const baseUrl = normalizePublicAppBaseUrl(input.appBaseUrl);
  const opsUrl = `${baseUrl}/platform-ops`;
  const caseNumber = stripEmailHeaderControlChars(input.caseNumber || 'CASE');
  const platform = stripEmailHeaderControlChars(input.platform || 'Platform');
  const title = stripEmailHeaderControlChars(input.title || 'New removal request');
  const customerLabel = stripEmailHeaderControlChars(
    input.customerName && input.customerName !== input.customerEmail
      ? `${input.customerName} (${input.customerEmail})`
      : input.customerEmail
  );
  const amountLabel = `$${Number(input.amountUsd || 0).toFixed(2)} USD`;
  const authLabel = input.signerName
    ? `Signed by ${stripEmailHeaderControlChars(input.signerName)}`
    : 'Recorded on file';
  const proofLabel = input.hasInitialProof
    ? 'Attached & AES-256-GCM encrypted in Vault'
    : 'None attached at intake';
  const submittedAt = stripEmailHeaderControlChars(input.submittedAt || new Date().toISOString());

  const subject = `[Full Remove Admin Alert] New case ${caseNumber} submitted (${platform})`;
  const introText = `A client submitted a new takedown case (${caseNumber}) and received invoice ${input.invoiceNumber} for ${amountLabel}.`;
  const html = renderFullRemoveBrandedEmailHtml({
    accentHex: '#0B4EA2',
    badgeText: 'Admin Alert · New Case Submitted',
    headline: `New intake case ${caseNumber} ready for ops tracking`,
    introText,
    rows: [
      { label: 'Case Number', value: `${caseNumber} — ${title}` },
      { label: 'Client', value: customerLabel },
      { label: 'Platform / Category', value: `${platform} · ${input.complaintType}` },
      { label: 'Target URL', value: input.sourceUrl },
      { label: 'Package & Invoice', value: `${input.serviceName} (${input.invoiceNumber} · ${amountLabel})` },
      { label: 'Authority to Act', value: authLabel },
      { label: 'Initial Proof', value: proofLabel },
      { label: 'Submitted (UTC)', value: submittedAt },
    ],
    ctaLabel: 'Open Central Admin (/platform-ops)',
    ctaUrl: opsUrl,
    footerNote: `Direct admin link: ${opsUrl} — Case processing remains locked until payment proof is approved.`,
  });

  const text = [
    `FULL REMOVE · ADMIN ALERT — NEW CASE SUBMITTED`,
    ``,
    introText,
    `Case: ${caseNumber} — ${title}`,
    `Client: ${customerLabel}`,
    `Platform: ${platform} (${input.complaintType})`,
    `Target URL: ${input.sourceUrl}`,
    `Package & Invoice: ${input.serviceName} (${input.invoiceNumber} · ${amountLabel})`,
    `Authority to Act: ${authLabel}`,
    `Initial Proof: ${proofLabel}`,
    `Submitted (UTC): ${submittedAt}`,
    ``,
    `Open Central Admin: ${opsUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildAdminPendingPaymentAlertEmail(input: {
  paymentId: string;
  invoiceNumber: string;
  caseNumber?: string;
  customerName?: string;
  customerEmail: string;
  method: string;
  paymentType?: string;
  reference: string;
  amountUsd: number;
  adminNote?: string;
  hasEncryptedReceipt?: boolean;
  receiptFileName?: string;
  submittedAt?: string;
  appBaseUrl?: string | null;
}): TransactionalEmailPayload {
  const baseUrl = normalizePublicAppBaseUrl(input.appBaseUrl);
  const opsUrl = `${baseUrl}/platform-ops`;
  const invoiceNumber = stripEmailHeaderControlChars(input.invoiceNumber || 'INV');
  const amountLabel = `$${Number(input.amountUsd || 0).toFixed(2)} USD`;
  const methodLabel = stripEmailHeaderControlChars(input.method || 'manual').toUpperCase();
  const typeLabel = stripEmailHeaderControlChars(input.paymentType || 'full').toUpperCase();
  const customerLabel = stripEmailHeaderControlChars(
    input.customerName && input.customerName !== input.customerEmail
      ? `${input.customerName} (${input.customerEmail})`
      : input.customerEmail
  );
  const receiptLabel = input.hasEncryptedReceipt
    ? `Encrypted receipt attached (${stripEmailHeaderControlChars(input.receiptFileName || 'receipt')}) — preview in Central Admin`
    : 'Reference-only submission (no receipt file uploaded)';
  const submittedAt = stripEmailHeaderControlChars(input.submittedAt || new Date().toISOString());

  const subject = `[Full Remove Billing Alert] Payment proof pending review · ${invoiceNumber} (${amountLabel})`;
  const introText = `A client payment submission for ${invoiceNumber} has entered pending review and requires verification before the client workspace unlocks.`;

  const html = renderFullRemoveBrandedEmailHtml({
    accentHex: '#B45309',
    badgeText: 'Billing Alert · Pending Review',
    headline: `Payment proof awaiting approval (${amountLabel})`,
    introText,
    rows: [
      { label: 'Payment ID', value: input.paymentId },
      { label: 'Invoice / Case', value: input.caseNumber ? `${invoiceNumber} · ${input.caseNumber}` : invoiceNumber },
      { label: 'Client', value: customerLabel },
      { label: 'Method & Plan', value: `${methodLabel} · ${typeLabel}` },
      { label: 'Amount Due', value: amountLabel },
      { label: 'Reference', value: input.reference },
      { label: 'Receipt File', value: receiptLabel },
      { label: 'Submitted (UTC)', value: submittedAt },
    ],
    highlightBox: input.adminNote
      ? {
          bgHex: '#FFFBEB',
          borderHex: '#FDE68A',
          titleColorHex: '#92400E',
          title: 'Submission Notes',
          body: input.adminNote,
        }
      : undefined,
    ctaLabel: 'Review Receipt in Central Admin',
    ctaUrl: opsUrl,
    footerNote: `Direct link to review & approve or reject: ${opsUrl}`,
  });

  const text = [
    `FULL REMOVE · BILLING ALERT — PAYMENT PENDING REVIEW`,
    ``,
    introText,
    `Payment ID: ${input.paymentId}`,
    `Invoice: ${invoiceNumber}${input.caseNumber ? ` (${input.caseNumber})` : ''}`,
    `Client: ${customerLabel}`,
    `Method & Plan: ${methodLabel} · ${typeLabel}`,
    `Amount: ${amountLabel}`,
    `Reference: ${input.reference}`,
    `Receipt: ${receiptLabel}`,
    ...(input.adminNote ? [`Notes: ${input.adminNote}`] : []),
    `Submitted (UTC): ${submittedAt}`,
    ``,
    `Review in Central Admin: ${opsUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildClientPaymentDecisionEmail(input: {
  decision: 'approved' | 'rejected';
  invoiceNumber: string;
  caseNumber?: string;
  reference: string;
  method: string;
  amountUsd: number;
  remainingBalanceUsd?: number;
  paymentType?: string;
  adminNote?: string;
  appBaseUrl?: string | null;
}): TransactionalEmailPayload {
  const baseUrl = normalizePublicAppBaseUrl(input.appBaseUrl);
  const workspaceUrl = `${baseUrl}/workspace`;
  const stage3Url = `${baseUrl}/workspace?stage=payment`;
  const invoiceNumber = stripEmailHeaderControlChars(input.invoiceNumber || 'INV');
  const reference = stripEmailHeaderControlChars(input.reference || 'N/A');
  const methodLabel = stripEmailHeaderControlChars(input.method || 'manual').toUpperCase();
  const amountLabel = `$${Number(input.amountUsd || 0).toFixed(2)} USD`;

  if (input.decision === 'approved') {
    const remainingUsd = Math.max(0, Number(input.remainingBalanceUsd || 0));
    const balanceLabel =
      remainingUsd > 0.01
        ? `$${remainingUsd.toFixed(2)} USD remaining on your payment plan`
        : '$0.00 USD — Paid in full';
    const subject = `[Full Remove] Payment Approved · Your workspace is unlocked (${invoiceNumber})`;
    const headline = 'Your workspace is unlocked—track your case live';
    const introText = `We have verified your ${methodLabel} payment (${reference}) for invoice ${invoiceNumber}. Your removal specialists can now begin case execution, and you have full access to your live tracking workspace.`;

    const html = renderFullRemoveBrandedEmailHtml({
      accentHex: '#047857',
      badgeText: 'Payment Approved · Workspace Unlocked',
      headline,
      introText,
      rows: [
        { label: 'Invoice / Case', value: input.caseNumber ? `${invoiceNumber} · ${input.caseNumber}` : invoiceNumber },
        { label: 'Approved Amount', value: amountLabel },
        { label: 'Payment Method', value: `${methodLabel}${input.paymentType ? ` (${input.paymentType})` : ''}` },
        { label: 'Reference', value: reference },
        { label: 'Balance Status', value: balanceLabel },
      ],
      highlightBox: input.adminNote
        ? {
            bgHex: '#ECFDF5',
            borderHex: '#A7F3D0',
            titleColorHex: '#065F46',
            title: 'Billing Desk Note',
            body: input.adminNote,
          }
        : undefined,
      ctaLabel: 'Open Live Workspace',
      ctaUrl: workspaceUrl,
      footerNote: `Sign in anytime at ${workspaceUrl} to upload additional evidence, message your removal analyst, and monitor live status updates.`,
    });

    const text = [
      `FULL REMOVE · ${headline.toUpperCase()}`,
      ``,
      introText,
      `Invoice: ${invoiceNumber}${input.caseNumber ? ` (${input.caseNumber})` : ''}`,
      `Approved Amount: ${amountLabel}`,
      `Reference: ${reference}`,
      `Balance Status: ${balanceLabel}`,
      ...(input.adminNote ? [`Billing Desk Note: ${input.adminNote}`] : []),
      ``,
      `Open Live Workspace: ${workspaceUrl}`,
    ].join('\n');

    return { subject, html, text };
  }

  const rejectionReason =
    stripEmailHeaderControlChars(input.adminNote || '') ||
    'The payment reference or transfer receipt could not be matched against our settlement ledger. Please double-check your reference and upload a clear receipt screenshot or PDF.';
  const subject = `[Full Remove] Payment Proof Rejected · Action required for ${invoiceNumber}`;
  const headline = 'Payment verification requires resubmission';
  const introText = `Your recent ${methodLabel} payment submission (${reference}) for invoice ${invoiceNumber} could not be approved. Please review the reason below and submit updated payment details in Stage 3.`;

  const html = renderFullRemoveBrandedEmailHtml({
    accentHex: '#B91C1C',
    badgeText: 'Payment Rejected · Action Required',
    headline,
    introText,
    rows: [
      { label: 'Invoice / Case', value: input.caseNumber ? `${invoiceNumber} · ${input.caseNumber}` : invoiceNumber },
      { label: 'Submitted Amount', value: amountLabel },
      { label: 'Method', value: methodLabel },
      { label: 'Reference', value: reference },
    ],
    highlightBox: {
      bgHex: '#FEF2F2',
      borderHex: '#FECACA',
      titleColorHex: '#991B1B',
      title: 'Reason from Billing Review',
      body: rejectionReason,
    },
    ctaLabel: 'Return to Stage 3 & Resubmit Payment',
    ctaUrl: stage3Url,
    footerNote: `Open ${stage3Url} to upload a clearer receipt or choose another payment method.`,
  });

  const text = [
    `FULL REMOVE · PAYMENT REJECTED`,
    ``,
    introText,
    `Reason from Billing Review: ${rejectionReason}`,
    `Invoice: ${invoiceNumber}`,
    `Submitted Amount: ${amountLabel}`,
    `Reference: ${reference}`,
    ``,
    `Return to Stage 3 & Resubmit Payment: ${stage3Url}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildClientStaffReplyEmail(input: {
  caseNumber: string;
  title: string;
  platform: string;
  senderEmail: string;
  message: string;
  sentAt?: string;
  appBaseUrl?: string | null;
}): TransactionalEmailPayload {
  const baseUrl = normalizePublicAppBaseUrl(input.appBaseUrl);
  const workspaceUrl = `${baseUrl}/workspace`;
  const caseNumber = stripEmailHeaderControlChars(input.caseNumber || 'CASE');
  const title = stripEmailHeaderControlChars(input.title || 'Active case');
  const platform = stripEmailHeaderControlChars(input.platform || 'Platform');
  const senderLabel = stripEmailHeaderControlChars(input.senderEmail || 'Full Remove Team');
  const sentAt = stripEmailHeaderControlChars(input.sentAt || new Date().toISOString());

  const subject = `[Full Remove] New team message on case ${caseNumber}`;
  const headline = `Your removal team replied on ${caseNumber}`;
  const introText = `A specialist on your case sent a new message in your private Full Remove workspace.`;

  const html = renderFullRemoveBrandedEmailHtml({
    accentHex: '#0E7490',
    badgeText: 'Team Update · Case Message',
    headline,
    introText,
    rows: [
      { label: 'Case', value: `${caseNumber} — ${title}` },
      { label: 'Platform', value: platform },
      { label: 'From', value: senderLabel },
      { label: 'Sent (UTC)', value: sentAt },
    ],
    highlightBox: {
      bgHex: '#EFF6FF',
      borderHex: '#BFDBFE',
      titleColorHex: '#1D4ED8',
      title: 'Message from Specialist',
      body: input.message,
    },
    ctaLabel: 'Reply in Case Workspace',
    ctaUrl: workspaceUrl,
    footerNote: `Respond securely inside your encrypted case thread at ${workspaceUrl}.`,
  });

  const text = [
    `FULL REMOVE · NEW TEAM MESSAGE ON ${caseNumber}`,
    ``,
    `Case: ${caseNumber} — ${title}`,
    `Platform: ${platform}`,
    `From: ${senderLabel}`,
    `Sent (UTC): ${sentAt}`,
    ``,
    `Message:`,
    input.message,
    ``,
    `Reply in Case Workspace: ${workspaceUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildClientCaseResolutionOrCertificateEmail(input: {
  eventKind: 'content_removed' | 'case_resolved' | 'certificate_issued';
  caseNumber: string;
  title: string;
  platform: string;
  sourceUrl: string;
  status: string;
  diagnosticNote?: string;
  verificationSealCode?: string;
  updatedAt?: string;
  appBaseUrl?: string | null;
}): TransactionalEmailPayload {
  const baseUrl = normalizePublicAppBaseUrl(input.appBaseUrl);
  const workspaceUrl = `${baseUrl}/workspace`;
  const caseNumber = stripEmailHeaderControlChars(input.caseNumber || 'CASE');
  const title = stripEmailHeaderControlChars(input.title || 'Takedown case');
  const platform = stripEmailHeaderControlChars(input.platform || 'Platform');
  const sealCode = stripEmailHeaderControlChars(
    input.verificationSealCode || computeVerificationSealCode(caseNumber)
  );
  const verifyUrl = `${baseUrl}/verify?code=${encodeURIComponent(sealCode)}`;
  const updatedAt = stripEmailHeaderControlChars(input.updatedAt || new Date().toISOString());
  const statusLabel = stripEmailHeaderControlChars(String(input.status || 'resolved').replace(/_/g, ' '));

  let badgeText = 'Removal Confirmed';
  let subject = `[Full Remove] Content Removed on ${caseNumber} · ${platform}`;
  let headline = `Content confirmed removed for ${caseNumber}`;
  let introText = `Our takedown verification recorded confirmed removal of the reported content on ${platform}. Your verification seal is active for public and legal verification.`;

  if (input.eventKind === 'case_resolved') {
    badgeText = 'Case Resolved · Certificate Ready';
    subject = `[Full Remove] Case ${caseNumber} Resolved · Final Removal Certificate Ready`;
    headline = `Case ${caseNumber} is resolved—your Final Removal Certificate is ready`;
    introText = `Processing on case ${caseNumber} is complete. Your official Final Removal Certificate and verification seal (${sealCode}) are ready in your workspace.`;
  } else if (input.eventKind === 'certificate_issued') {
    badgeText = 'Official Final Removal Certificate';
    subject = `[Full Remove] Final Removal Certificate Issued · ${caseNumber} (${sealCode})`;
    headline = `Official Final Removal Certificate issued for ${caseNumber}`;
    introText = `Your removal specialist issued your official Final Removal Certificate for ${platform}. Use the verification link below to validate authenticity or download your PDF dossier in the workspace.`;
  }

  const html = renderFullRemoveBrandedEmailHtml({
    accentHex: '#047857',
    badgeText,
    headline,
    introText,
    rows: [
      { label: 'Case Number', value: `${caseNumber} — ${title}` },
      { label: 'Platform', value: platform },
      { label: 'Reported URL', value: input.sourceUrl },
      { label: 'Case Status', value: statusLabel },
      { label: 'Verification Seal', value: sealCode },
      { label: 'Updated (UTC)', value: updatedAt },
    ],
    highlightBox: input.diagnosticNote
      ? {
          bgHex: '#ECFDF5',
          borderHex: '#A7F3D0',
          titleColorHex: '#065F46',
          title: 'Verification & Resolution Summary',
          body: input.diagnosticNote,
        }
      : undefined,
    ctaLabel: 'Verify Final Removal Certificate',
    ctaUrl: verifyUrl,
    secondaryCta: {
      label: 'Download Certificate in Workspace',
      url: workspaceUrl,
    },
    footerNote: `Public verification link: ${verifyUrl} · Workspace: ${workspaceUrl}`,
  });

  const text = [
    `FULL REMOVE · ${badgeText.toUpperCase()}`,
    ``,
    introText,
    `Case: ${caseNumber} — ${title}`,
    `Platform: ${platform}`,
    `Reported URL: ${input.sourceUrl}`,
    `Case Status: ${statusLabel}`,
    `Verification Seal: ${sealCode}`,
    ...(input.diagnosticNote ? [`Summary: ${input.diagnosticNote}`] : []),
    `Updated (UTC): ${updatedAt}`,
    ``,
    `Verify Certificate: ${verifyUrl}`,
    `Open Workspace: ${workspaceUrl}`,
  ].join('\n');

  return { subject, html, text };
}


