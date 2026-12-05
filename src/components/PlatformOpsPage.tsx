import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Globe2,
  History,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  PORTAL_TRANSLATIONS,
  translateRole,
  translateSlaLabel,
  translateStatus,
} from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch, clearAuthToken } from '../lib/authClient';
import {
  buildCsv,
  buildPlatformAnalyticsCsv,
  buildSingleCaseCertificateData,
  buildStaffQueueCsv,
  computeCaseSla,
  computePlatformAnalyticsBreakdown,
  evaluateCaseWorkflowPipeline,
  filterStaffCasesQueue,
  formatCurrencyUsd,
  formatFileSizeLabel,
  hasPlatformPermission,
  isStaffProcessingTargetStatus,
  mergeActivityEventsIdempotent,
  normalizeKycStatus,
  type AuditEventRecord,
  type CaseWorkflowSummary,
  type InquiryRecord,
  type KycVerificationStatus,
  type PlatformAnalyticsBreakdown,
  type PlatformPermission,
  type PlatformRoleName,
  type PlatformRoleRecord,
  type ProtectionCase,
  type SecurityPostureSummary,
  type StaffQueueStatusFilter,
  type VisitorSessionRecord,
} from '../lib/caseLogic';
import { triggerBlobDownload } from '../lib/downloadFile';
import { buildGammalDashboardSetupValues } from '../lib/gammalPay';
import {
  DEFAULT_SYSTEM_CONTROLS,
  normalizeSystemControls,
  type ClinicWalletConfig,
  type SystemControlsConfig,
} from '../lib/paymentLinks';
import { BrandLogoMark } from './BrandLogoMark';
import { CaseWorkflowPipeline } from './CaseWorkflowPipeline';
import { ClinicWalletSettingsCard } from './ClinicWalletSettingsCard';
import type { StagedEvidencePreviewFile } from './FilePreviewModal';
import { PayLinksPanel } from './PayLinksPanel';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';
import { QuickJumpModal } from './QuickJumpModal';
import { SystemControlsCard } from './SystemControlsCard';

const RealTimeActivityLog = lazy(() =>
  import('./RealTimeActivityLog').then((m) => ({ default: m.RealTimeActivityLog }))
);
const TakedownNoticeModal = lazy(() =>
  import('./TakedownNoticeModal').then((m) => ({ default: m.TakedownNoticeModal }))
);
const FilePreviewModal = lazy(() =>
  import('./FilePreviewModal').then((m) => ({ default: m.FilePreviewModal }))
);

interface PlatformOpsPageProps {
  onNavigate: (path: string) => void;
  lang?: LangCode;
  onChangeLang?: (lang: LangCode) => void;
}

type PlatformView =
  | 'overview'
  | 'customers'
  | 'payments'
  | 'cases'
  | 'support'
  | 'requests'
  | 'audit'
  | 'reports'
  | 'visitors'
  | 'roles';

function statusTone(status: string): string {
  if (
    [
      'approved',
      'paid',
      'resolved',
      'closed',
      'completed',
      'active',
      'confirmed_removed',
      'action_taken',
      'converted',
    ].includes(status)
  ) {
    return 'text-emerald-700';
  }
  if (['pending_review', 'needs_information', 'open', 'received', 'overdue', 'new'].includes(status)) {
    return 'text-amber-700';
  }
  if (['rejected', 'suspended', 'disputed'].includes(status)) {
    return 'text-rose-700';
  }
  return 'text-[#0B4EA2]';
}

export function PlatformOpsPage({
  onNavigate,
  lang = 'en',
  onChangeLang,
}: PlatformOpsPageProps) {
  const [view, setView] = useState<PlatformView>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [actor, setActor] = useState('');
  const [currentRole, setCurrentRole] = useState('operations_admin');

  // View Payloads
  const [overview, setOverview] = useState<any>(null);
  const [securityPosture, setSecurityPosture] = useState<SecurityPostureSummary | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerSummary, setCustomerSummary] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [cases, setCases] = useState<(ProtectionCase & { organization_name?: string })[]>([]);
  const [caseOrgFilter, setCaseOrgFilter] = useState('');
  const [tickets, setTickets] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);
  const [reportsData, setReportsData] = useState<any>(null);
  const [visitorsData, setVisitorsData] = useState<any>(null);
  const [roles, setRoles] = useState<PlatformRoleRecord[]>([]);

  // Filters & Controls
  const [searchTerm, setSearchTerm] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState<StaffQueueStatusFilter>('all');
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [reportStart, setReportStart] = useState('');
  const [reportEnd, setReportEnd] = useState('');
  const [visitorDays, setVisitorDays] = useState(30);

  // Modals
  const [customerProfileModal, setCustomerProfileModal] = useState<any>(null);
  const [caseModalData, setCaseModalData] = useState<{
    case: ProtectionCase & { organization_name?: string };
    evidence: any[];
    activity: any[];
    messages: any[];
    submissions: any[];
    verifications: any[];
    workflow?: CaseWorkflowSummary | null;
    invoices?: any[];
    payments?: any[];
  } | null>(null);
  const [ticketModalData, setTicketModalData] = useState<any>(null);

  // Modal Form Inputs
  const [caseNote, setCaseNote] = useState('');
  const [caseReply, setCaseReply] = useState('');
  const [caseStatusInput, setCaseStatusInput] = useState('reviewing');
  const [caseAssigneeInput, setCaseAssigneeInput] = useState('');
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [urlCheckBusy, setUrlCheckBusy] = useState(false);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [urlCheckDiagnostic, setUrlCheckDiagnostic] = useState('');
  const [subPlatform, setSubPlatform] = useState('');
  const [subRef, setSubRef] = useState('');
  const [subSummary, setSubSummary] = useState('');
  const [verResult, setVerResult] = useState('confirmed_removed');
  const [verNotes, setVerNotes] = useState('');

  const [ticketNote, setTicketNote] = useState('');
  const [ticketReply, setTicketReply] = useState('');
  const [ticketStatus, setTicketStatus] = useState('in_progress');
  const [paymentNotes, setPaymentNotes] = useState<Record<string, string>>({});
  const [receiptPreviewFile, setReceiptPreviewFile] = useState<StagedEvidencePreviewFile | null>(
    null
  );
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [customerKycNote, setCustomerKycNote] = useState('');
  const [customerKycBusy, setCustomerKycBusy] = useState(false);

  const handleCloseReceiptPreview = () => {
    if (receiptPreviewFile?.objectUrl) {
      URL.revokeObjectURL(receiptPreviewFile.objectUrl);
    }
    setReceiptPreviewFile(null);
  };

  const openAdminReceiptPreview = async (p: any) => {
    if (!p?.id || receiptLoadingId) return;
    setReceiptLoadingId(p.id);
    try {
      const res = await authFetch(
        `/api/billing-receipt-download.php?payment_id=${encodeURIComponent(p.id)}`
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setBanner({ kind: 'error', text: json.error || t.admin.loadError });
        return;
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setReceiptPreviewFile({
        fileName: p.receipt_file_name || `${p.invoice_number}-receipt.png`,
        mimeType: p.receipt_mime_type || blob.type || 'image/png',
        fileSizeBytes: p.receipt_size_bytes || blob.size,
        objectUrl,
        title: `${p.invoice_number} · ${p.customer_reference}`,
      });
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    } finally {
      setReceiptLoadingId(null);
    }
  };

  const downloadAdminReceiptFile = async (p: any) => {
    if (!p?.id) return;
    try {
      const res = await authFetch(
        `/api/billing-receipt-download.php?payment_id=${encodeURIComponent(p.id)}&download=1`
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setBanner({ kind: 'error', text: json.error || t.admin.loadError });
        return;
      }
      const blob = await res.blob();
      triggerBlobDownload(blob, p.receipt_file_name || `${p.invoice_number}-receipt.png`);
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    }
  };

  // Broadcast Notice Form
  const [broadcastTarget, setBroadcastTarget] = useState('all_customers');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');

  // Role Management Form
  const [newRoleEmail, setNewRoleEmail] = useState('');
  const [newRoleName, setNewRoleName] = useState<PlatformRoleName>('operations_admin');
  const [gammalGatewayInfo, setGammalGatewayInfo] = useState<{
    configured: boolean;
    currency: string;
    setup: ReturnType<typeof buildGammalDashboardSetupValues>;
  } | null>(null);
  const [copiedSetupKey, setCopiedSetupKey] = useState<string | null>(null);
  const [gammalDetailsOpen, setGammalDetailsOpen] = useState(false);
  const [clinicWallets, setClinicWallets] = useState<ClinicWalletConfig | null>(null);
  const [canManageWallets, setCanManageWallets] = useState(false);
  const [systemControls, setSystemControls] = useState<SystemControlsConfig>(DEFAULT_SYSTEM_CONTROLS);
  const [canManageSystemControlsFlag, setCanManageSystemControlsFlag] = useState(false);
  const [paySearch, setPaySearch] = useState('');
  const [payStatusFilter, setPayStatusFilter] = useState('all');
  const [payMethodFilter, setPayMethodFilter] = useState('all');

  useEffect(() => {
    const fallbackSetup = buildGammalDashboardSetupValues(window.location.origin);
    let active = true;
    fetch('/api/billing-gammal-config.php')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (!active) return;
        if (cfg && cfg.setup) {
          setGammalGatewayInfo({
            configured: Boolean(cfg.configured),
            currency: String(cfg.currency || 'USD'),
            setup: {
              projectName: String(cfg.setup.project_name || fallbackSetup.projectName),
              publicProjectName: String(
                cfg.setup.public_project_name || fallbackSetup.publicProjectName
              ),
              primaryDomain: String(cfg.setup.primary_domain || fallbackSetup.primaryDomain),
              wwwDomain: String(cfg.setup.www_domain || fallbackSetup.wwwDomain),
              verificationFileName: String(
                cfg.setup.verification_file_name || fallbackSetup.verificationFileName
              ),
              verificationFileUrl: String(
                cfg.setup.verification_file_url || fallbackSetup.verificationFileUrl
              ),
              loginCallbackUrl: String(
                cfg.setup.login_callback_url || fallbackSetup.loginCallbackUrl
              ),
              paymentCallbackUrl: String(
                cfg.setup.payment_callback_url || fallbackSetup.paymentCallbackUrl
              ),
              webhookUrl: String(cfg.setup.webhook_url || fallbackSetup.webhookUrl),
            },
          });
        } else {
          setGammalGatewayInfo({ configured: false, currency: 'USD', setup: fallbackSetup });
        }
      })
      .catch(() => {
        if (active) {
          setGammalGatewayInfo({ configured: false, currency: 'USD', setup: fallbackSetup });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyGammalValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedSetupKey(key);
      window.setTimeout(() => {
        setCopiedSetupKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const t = PORTAL_TRANSLATIONS[lang];
  const langRef = useRef<LangCode>(lang);
  langRef.current = lang;

  const paymentSummary = useMemo(() => {
    let collectedUsd = 0;
    let pendingUsd = 0;
    let approvedCount = 0;
    for (const p of payments) {
      const amt = Number(p.amount || 0);
      if (p.status === 'approved') {
        collectedUsd += amt;
        approvedCount += 1;
      } else if (p.status === 'pending_review') {
        pendingUsd += amt;
      }
    }
    return {
      collectedUsd: Number(collectedUsd.toFixed(2)),
      pendingUsd: Number(pendingUsd.toFixed(2)),
      approvedCount,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const needle = paySearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (payStatusFilter !== 'all' && p.status !== payStatusFilter) return false;
      if (payMethodFilter !== 'all' && p.method !== payMethodFilter) return false;
      if (!needle) return true;
      const hay = `${p.invoice_number || ''} ${p.customer_reference || ''} ${p.organization_name || ''} ${p.customer_email || ''} ${p.method || ''}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [payments, paySearch, payStatusFilter, payMethodFilter]);

  const fetchView = useCallback(
    async (targetView: PlatformView = view) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ view: targetView });
        if (targetView === 'cases' && caseOrgFilter) {
          params.set('organization_id', caseOrgFilter);
        }
        if (targetView === 'reports') {
          if (reportStart) params.set('start_date', reportStart);
          if (reportEnd) params.set('end_date', reportEnd);
        }
        if (targetView === 'visitors') {
          params.set('days', String(visitorDays));
        }

        const res = await authFetch(`/api/platform/operations.php?${params.toString()}`);
        if (res.status === 401 || res.status === 403) {
          onNavigate('/login');
          return;
        }
        const json = await res.json();
        setActor(json.actor || '');
        setCurrentRole(json.current_role || 'operations_admin');

        if (json.system_controls) {
          setSystemControls(normalizeSystemControls(json.system_controls));
        }
        if (typeof json.can_manage_system_controls === 'boolean') {
          setCanManageSystemControlsFlag(json.can_manage_system_controls);
        }

        if (targetView === 'overview') {
          setOverview(json.overview);
          setSecurityPosture(json.security_posture ?? null);
          setInquiries(json.inquiries || []);
          if (Array.isArray(json.events)) {
            setAuditEvents((prev) => mergeActivityEventsIdempotent(prev, json.events, 200));
          }
        } else if (targetView === 'customers') {
          setCustomers(json.customers || []);
          setCustomerSummary(json.summary || null);
        } else if (targetView === 'payments') {
          setPayments(json.payments || []);
          setClinicWallets(json.wallets || null);
          setCanManageWallets(Boolean(json.can_manage_wallets));
        } else if (targetView === 'cases') {
          setCases(json.cases || []);
        } else if (targetView === 'support') {
          setTickets(json.tickets || []);
        } else if (targetView === 'requests') {
          setRequests(json.requests || []);
        } else if (targetView === 'audit') {
          setAuditEvents(json.events || []);
        } else if (targetView === 'reports') {
          setReportsData(json.reports || null);
        } else if (targetView === 'visitors') {
          setVisitorsData(json.analytics || null);
        } else if (targetView === 'roles') {
          setRoles(json.roles || []);
        }
      } catch {
        setBanner({ kind: 'error', text: PORTAL_TRANSLATIONS[langRef.current].admin.loadError });
      } finally {
        setLoading(false);
      }
    },
    [caseOrgFilter, onNavigate, reportEnd, reportStart, view, visitorDays]
  );

  useEffect(() => {
    fetchView(view);
  }, [fetchView, view]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const postOperation = async (payload: Record<string, unknown>, successMsg: string) => {
    setBanner(null);
    const res = await authFetch('/api/platform/operations.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner({ kind: 'error', text: json.error || t.admin.loadError });
      return null;
    }
    setBanner({ kind: 'success', text: successMsg });
    await fetchView(view);
    return json;
  };

  const openCaseModal = async (caseId: string) => {
    setUrlCheckDiagnostic('');
    const res = await authFetch(`/api/platform/operations.php?view=case&id=${encodeURIComponent(caseId)}`);
    if (res.ok) {
      const json = await res.json();
      setCaseModalData({
        case: json.case,
        evidence: json.evidence || [],
        activity: json.activity || [],
        messages: json.messages || [],
        submissions: json.submissions || [],
        verifications: json.verifications || [],
        workflow: json.workflow || null,
        invoices: json.invoices || [],
        payments: json.payments || [],
      });
      setCaseStatusInput(json.case.status);
      setCaseAssigneeInput(json.case.assigned_to || '');
    }
  };

  const handleDownloadEvidence = async (
    caseId: string,
    evidenceId: string,
    fallbackName: string
  ) => {
    try {
      const res = await authFetch(
        `/api/case-evidence-download.php?case_id=${encodeURIComponent(caseId)}&evidence_id=${encodeURIComponent(evidenceId)}`
      );
      if (!res.ok) {
        setBanner({ kind: 'error', text: t.admin.loadError });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackName || 'evidence-file';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    }
  };

  const handleRunLiveUrlCheck = async (caseId: string, checkedUrl: string) => {
    setUrlCheckBusy(true);
    setUrlCheckDiagnostic('');
    try {
      const out = await postOperation(
        { action: 'check_url', id: caseId, checked_url: checkedUrl },
        t.staff.caseModal.verifySaved
      );
      if (out?.diagnostic_note) {
        setUrlCheckDiagnostic(String(out.diagnostic_note));
      }
      await openCaseModal(caseId);
    } finally {
      setUrlCheckBusy(false);
    }
  };

  const openTicketModal = async (ticketId: string) => {
    const res = await authFetch(
      `/api/platform/operations.php?view=ticket&id=${encodeURIComponent(ticketId)}`
    );
    if (res.ok) {
      const json = await res.json();
      setTicketModalData({ ...json.ticket, messages: json.messages || [] });
      setTicketStatus(json.ticket.status);
    }
  };

  const openCustomerProfile = async (id: string) => {
    const res = await authFetch(
      `/api/platform/operations.php?view=customer_profile&id=${encodeURIComponent(id)}`
    );
    if (res.ok) {
      const json = await res.json();
      setCustomerProfileModal(json.customer);
      setCustomerKycNote(json.customer?.kyc_note || '');
    }
  };

  const handleDownloadCustomerKyc = async (
    customerEmail: string,
    slot: 'id_document' | 'face_photo',
    fallbackName: string
  ) => {
    try {
      const res = await authFetch(
        `/api/kyc-file-download.php?type=${encodeURIComponent(slot)}&email=${encodeURIComponent(customerEmail)}`
      );
      if (!res.ok) {
        setBanner({ kind: 'error', text: t.admin.loadError });
        return;
      }
      const blob = await res.blob();
      triggerBlobDownload(blob, fallbackName || `${slot}.bin`);
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    }
  };

  const handleAdminKycReview = async (
    customerEmail: string,
    kycStatus: KycVerificationStatus
  ) => {
    if (customerKycBusy) return;
    setCustomerKycBusy(true);
    try {
      const out = await postOperation(
        {
          action: 'kyc_review',
          email: customerEmail,
          kyc_status: kycStatus,
          kyc_note: customerKycNote.trim(),
        },
        t.staff.caseModal.kycUpdatedToast(t.workspace.accountTab.kycStatuses[kycStatus])
      );
      if (out?.customer) {
        setCustomerProfileModal(out.customer);
      } else {
        await openCustomerProfile(customerEmail);
      }
    } finally {
      setCustomerKycBusy(false);
    }
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    const out = await postOperation(
      {
        action: 'broadcast_notice',
        target: broadcastTarget,
        title: broadcastTitle,
        body: broadcastBody,
      },
      t.admin.broadcast.sentToast
    );
    if (out) {
      setBroadcastTitle('');
      setBroadcastBody('');
    }
  };

  const handleGrantRole = async (e: FormEvent) => {
    e.preventDefault();
    const out = await postOperation(
      { action: 'set_role', email: newRoleEmail, role: newRoleName },
      `${translateRole(newRoleName, lang)} · ${newRoleEmail}`
    );
    if (out) {
      setNewRoleEmail('');
    }
  };

  const downloadSectionCsv = (sectionKey: string, rows: Record<string, unknown>[]) => {
    if (!rows || rows.length === 0) {
      setBanner({ kind: 'error', text: t.common.noResults });
      return;
    }
    const keys = Object.keys(rows[0]);
    const csv = buildCsv(keys, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fullremove-${sectionKey}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSignOut = async () => {
    await authFetch('/api/auth/signout.php', { method: 'POST' });
    clearAuthToken();
    onNavigate('/');
  };

  const navGroups: {
    id: PlatformView;
    label: string;
    icon: typeof LayoutDashboard;
    permission: PlatformPermission;
  }[] = [
    { id: 'overview', label: t.admin.nav.overview, icon: LayoutDashboard, permission: 'overview' },
    { id: 'customers', label: t.admin.nav.customers, icon: Building2, permission: 'customers' },
    { id: 'payments', label: t.admin.nav.payments, icon: CreditCard, permission: 'payments' },
    { id: 'cases', label: t.admin.nav.cases, icon: Briefcase, permission: 'cases' },
    { id: 'support', label: t.admin.nav.support, icon: LifeBuoy, permission: 'support' },
    { id: 'requests', label: t.admin.nav.requests, icon: Lock, permission: 'requests' },
    { id: 'audit', label: t.admin.nav.audit, icon: History, permission: 'audit' },
    { id: 'reports', label: t.admin.nav.reports, icon: BarChart3, permission: 'reports' },
    { id: 'visitors', label: t.admin.nav.visitors, icon: Globe2, permission: 'visitors' },
    { id: 'roles', label: t.admin.nav.roles, icon: UserCheck, permission: 'roles' },
  ];

  const can = (perm: PlatformPermission): boolean =>
    hasPlatformPermission(currentRole as PlatformRoleName, perm);

  const visibleNavGroups = navGroups.filter((item) => can(item.permission));

  const handleLiveActivityEvent = useCallback((event: AuditEventRecord) => {
    setAuditEvents((prev) => mergeActivityEventsIdempotent(prev, event, 200));
  }, []);

  const lcSearch = searchTerm.trim().toLowerCase();

  const visibleAdminCases = useMemo(() => {
    const statusFiltered = filterStaffCasesQueue(cases, { statusFilter: caseStatusFilter });
    if (!lcSearch) return statusFiltered;
    return statusFiltered.filter((c) =>
      [
        c.case_number,
        c.organization_name,
        c.title,
        c.platform,
        c.assigned_to,
        c.status,
      ].some((v) => String(v || '').toLowerCase().includes(lcSearch))
    );
  }, [cases, caseStatusFilter, lcSearch]);

  const handleExportAdminCasesCsv = () => {
    if (visibleAdminCases.length === 0) return;
    const csv = buildStaffQueueCsv(visibleAdminCases);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `full-remove-admin-cases-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleRunAdminWatchlistSweep = async () => {
    setSweepBusy(true);
    setBanner(null);
    try {
      const res = await authFetch('/api/platform/operations.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'watchlist_sweep' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', text: json.error || t.admin.loadError });
        return;
      }
      const s = json.summary || {
        checkedCount: 0,
        removedCount: 0,
        stillOnlineCount: 0,
        flaggedReappearedCount: 0,
      };
      setBanner({
        kind: 'success',
        text: t.enhancements.watchlistSweep.summaryBanner(
          s.checkedCount,
          s.removedCount,
          s.stillOnlineCount,
          s.flaggedReappearedCount
        ),
      });
      await fetchView(view);
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    } finally {
      setSweepBusy(false);
    }
  };

  const handleDownloadCaseCertificate = async (c: ProtectionCase) => {
    try {
      const cert = buildSingleCaseCertificateData(c);
      const { generateSingleCaseCertificatePdfBlob } = await import('../lib/caseReportPdf');
      const blob = await generateSingleCaseCertificatePdfBlob(cert);
      triggerBlobDownload(blob, `full-remove-certificate-${c.case_number}.pdf`);
      setBanner({
        kind: 'success',
        text: t.enhancements.certificate.toastDownloaded(c.case_number),
      });
    } catch {
      setBanner({ kind: 'error', text: t.admin.loadError });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#081121] flex overflow-x-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-[#081121]/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-30 w-64 shrink-0 border-e border-slate-200/80 bg-white flex flex-col justify-between transition-transform lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto ${
          sidebarOpen ? 'translate-x-0' : 'max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center cursor-pointer"
            >
              <BrandLogoMark size="sm" tone="light" label={t.admin.brandTitle} />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t.common.close}
              className="text-slate-500 hover:text-[#081121] lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border-b border-slate-100 bg-[#F7F9FC] px-4 py-3.5">
            <div className="truncate text-[11px] font-semibold text-[#0E7490]">
              {translateRole(currentRole, lang) === t.admin.brandTitle
                ? t.admin.brandTitle
                : `${t.admin.brandTitle} · ${translateRole(currentRole, lang)}`}
            </div>
            <div className="mt-1 truncate font-mono text-[11px] text-slate-600" dir="ltr">
              {actor || 'fullremove2026@gmail.com'}
            </div>
          </div>

          <nav className="p-2.5 space-y-1" aria-label={t.admin.brandTitle}>
            {visibleNavGroups.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setSearchTerm('');
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#081121] text-white font-semibold'
                      : 'text-slate-600 hover:bg-[#EEF2F7]/80 hover:text-[#081121] border border-transparent'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#7DD3FC]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200/80 p-3 space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('/staff')}
            className="w-full rounded-xl border border-[#0B4EA2]/20 bg-[#EEF2F7]/80 px-3 py-2 text-start text-xs font-semibold text-[#0B4EA2] hover:bg-[#EEF2F7] transition cursor-pointer"
          >
            {t.admin.openStaffConsole}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/workspace')}
            className="w-full rounded-xl border border-slate-200/90 px-3 py-2 text-start text-xs font-medium text-slate-600 hover:bg-[#F7F9FC] hover:text-[#081121] transition cursor-pointer"
          >
            {t.admin.openClientWorkspace}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-[#EEF2F7]/80 hover:text-[#081121] transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.common.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 sm:gap-3 border-b border-slate-200/80 bg-white/95 px-3 sm:px-6 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.workspace.openMenu}
              className="shrink-0 rounded-lg border border-slate-200/90 p-1.5 text-slate-600 hover:text-[#081121] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden sm:inline text-slate-400">{t.admin.breadcrumbRoot}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="truncate font-semibold text-[#081121]">
                {navGroups.find((g) => g.id === view)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="admin-quick-jump-btn"
              onClick={() => setQuickJumpOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2 sm:px-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-white hover:text-[#081121] transition cursor-pointer"
              aria-label={t.enhancements.quickJump.buttonLabel}
            >
              <Search className="h-3.5 w-3.5 text-[#0B4EA2]" />
              <span className="hidden md:inline">{t.enhancements.quickJump.buttonLabel}</span>
              <kbd
                dir="ltr"
                className="hidden sm:inline rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
              >
                ⌘K
              </kbd>
            </button>
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChange={onChangeLang} />}
            <button
              type="button"
              onClick={() => fetchView(view)}
              className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2.5 sm:px-3 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-white hover:text-[#081121] transition cursor-pointer"
            >
              {t.common.refresh}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full mx-auto space-y-6">
          {banner && (
            <div
              className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs font-medium ${
                banner.kind === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setBanner(null)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {loading &&
          !overview &&
          customers.length === 0 &&
          payments.length === 0 &&
          cases.length === 0 &&
          !visitorsData ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-xs text-slate-500">
              {t.admin.loadingText}
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {view === 'overview' && overview && (
                <div className="space-y-6">
                  {securityPosture?.needs_attention && (
                    <div
                      data-testid="platform-security-posture-alert"
                      role="alert"
                      className={`rounded-2xl border p-5 ${
                        securityPosture.critical_production_warning
                          ? 'border-rose-300 bg-rose-50/90 text-rose-950'
                          : 'border-amber-300 bg-amber-50/90 text-amber-950'
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                              securityPosture.critical_production_warning
                                ? 'border-rose-200 bg-rose-100 text-rose-700'
                                : 'border-amber-200 bg-amber-100 text-amber-700'
                            }`}
                          >
                            <ShieldAlert className="h-4 w-4" />
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                              <span
                                className={`font-semibold ${
                                  securityPosture.critical_production_warning
                                    ? 'text-rose-800'
                                    : 'text-amber-800'
                                }`}
                              >
                                {securityPosture.critical_production_warning
                                  ? t.admin.securityPosture.criticalBadge
                                  : t.admin.securityPosture.advisoryBadge}
                              </span>
                              {securityPosture.dev_login_code_enabled && (
                                <span className="text-slate-600">
                                  · {t.admin.securityPosture.chips.devCodeActive}
                                </span>
                              )}
                              {!securityPosture.smtp_configured && (
                                <span className="text-slate-600">
                                  · {t.admin.securityPosture.chips.smtpMissing}
                                </span>
                              )}
                              {!securityPosture.cron_secret_configured && (
                                <span className="text-slate-600">
                                  · {t.admin.securityPosture.chips.cronMissing}
                                </span>
                              )}
                            </div>
                            <h2 className="font-display text-sm font-bold">
                              {securityPosture.critical_production_warning
                                ? t.admin.securityPosture.criticalTitle
                                : t.admin.securityPosture.advisoryTitle}
                            </h2>
                            <p className="text-xs opacity-90">
                              {securityPosture.critical_production_warning
                                ? t.admin.securityPosture.criticalSubtitle
                                : t.admin.securityPosture.advisorySubtitle}
                            </p>
                            <ul className="mt-2 space-y-1 text-xs">
                              {securityPosture.alerts.map((code) => (
                                <li key={code} className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                                  <span>{t.admin.securityPosture.alerts[code]}</span>
                                </li>
                              ))}
                            </ul>
                            <p className="pt-1 font-mono text-[11px] opacity-85" dir="ltr">
                              {t.admin.securityPosture.configHint}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-200/80">
                    {[
                      {
                        label: t.admin.overviewKpis.customers.label,
                        value: overview.organizations,
                        sub: t.admin.overviewKpis.customers.sub,
                        action: () => setView('customers'),
                      },
                      {
                        label: t.admin.overviewKpis.cases.label,
                        value: `${overview.cases.open} / ${overview.cases.total}`,
                        sub: t.admin.overviewKpis.cases.sub(overview.cases.sla_attention || 0),
                        action: () => setView('cases'),
                      },
                      {
                        label: t.admin.overviewKpis.payments.label,
                        value: overview.pending_payments,
                        sub: t.admin.overviewKpis.payments.sub,
                        action: () => setView('payments'),
                      },
                      {
                        label: t.admin.overviewKpis.support.label,
                        value: `${overview.support.open} / ${overview.support.total}`,
                        sub: t.admin.overviewKpis.support.sub,
                        action: () => setView('support'),
                      },
                      {
                        label: t.admin.overviewKpis.requests.label,
                        value: `${overview.requests.open} / ${overview.requests.total}`,
                        sub: t.admin.overviewKpis.requests.sub,
                        action: () => setView('requests'),
                      },
                      {
                        label: t.admin.overviewKpis.inquiries.label,
                        value: overview.inquiries_new ?? inquiries.length,
                        sub: t.admin.overviewKpis.inquiries.sub,
                        action: () => setView('visitors'),
                      },
                    ].map((card) => (
                      <button
                        key={card.label}
                        type="button"
                        onClick={card.action}
                        className="bg-white p-5 text-start transition hover:bg-[#F7F9FC] cursor-pointer"
                      >
                        <div className="text-xs font-medium text-slate-500">
                          {card.label}
                        </div>
                        <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#081121]">
                          <span dir="ltr" className="inline-block">
                            {card.value}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
                      </button>
                    ))}
                  </div>

                  <SystemControlsCard
                    lang={lang}
                    controls={systemControls}
                    canManage={canManageSystemControlsFlag}
                    gammalConfigured={gammalGatewayInfo?.configured}
                    mode="full"
                    onUpdated={(next) => setSystemControls(next)}
                    onNotify={(kind, text) => setBanner({ kind, text })}
                  />

                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Customer Broadcast Notice */}
                    <form
                      onSubmit={handleBroadcast}
                      className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4 lg:col-span-5"
                    >
                      <div className="flex items-center gap-2">
                        <Megaphone className="h-4 w-4 text-[#0E7490]" />
                        <h2 className="font-display text-sm font-bold text-[#081121]">
                          {t.admin.broadcast.title}
                        </h2>
                      </div>
                      <select
                        value={broadcastTarget}
                        onChange={(e) => setBroadcastTarget(e.target.value)}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                      >
                        <option value="all_customers">{t.admin.broadcast.allClients}</option>
                        {customers.map((c) => (
                          <option key={c.email} value={c.email}>
                            {c.account_name || c.email} ({c.email})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder={t.admin.broadcast.subjectPlaceholder}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                      />
                      <textarea
                        rows={3}
                        required
                        value={broadcastBody}
                        onChange={(e) => setBroadcastBody(e.target.value)}
                        placeholder={t.admin.broadcast.bodyPlaceholder}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-[#081121] py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                      >
                        {t.admin.broadcast.sendBtn}
                      </button>
                    </form>

                    {/* Recent Public Inquiries with 1-click conversion */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 lg:col-span-7">
                      <h2 className="font-display text-sm font-bold text-[#081121] border-b border-slate-100 pb-3.5">
                        {t.admin.intake.title}
                      </h2>
                      <div className="mt-2 divide-y divide-slate-100">
                        {inquiries.slice(0, 5).map((inq) => (
                          <div
                            key={inq.id}
                            className="flex items-start justify-between gap-4 py-3.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#081121]">
                                {inq.name}{' '}
                                <span className="font-mono text-[11px] font-normal text-slate-500" dir="ltr">
                                  ({inq.email})
                                </span>
                              </div>
                              <div className="mt-0.5 font-medium text-[#0B4EA2]" dir="auto">
                                {inq.interest}
                              </div>
                              <p className="mt-1 text-slate-600" dir="auto">
                                {inq.message}
                              </p>
                            </div>
                            <div className="shrink-0">
                              {inq.status === 'converted' ? (
                                <span className="text-xs font-semibold text-emerald-700">
                                  {t.admin.intake.converted}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    postOperation(
                                      { action: 'inquiry_convert', id: inq.id },
                                      t.admin.intake.convertedToast
                                    )
                                  }
                                  className="rounded-lg bg-[#081121] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                                >
                                  {t.admin.intake.convertBtn}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Suspense
                    fallback={
                      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-xs text-slate-500">
                        {t.admin.loadingText}
                      </div>
                    }
                  >
                    <RealTimeActivityLog
                      lang={lang}
                      mode="compact"
                      initialEvents={auditEvents}
                      onOpenFullView={() => setView('audit')}
                      onLiveEvent={handleLiveActivityEvent}
                    />
                  </Suspense>
                </div>
              )}

              {/* 2. CUSTOMERS */}
              {view === 'customers' && (
                <div className="space-y-4">
                  {customerSummary && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-px overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-200/80">
                      <div className="bg-white p-5">
                        <div className="text-xs font-medium text-slate-500">
                          {t.admin.customersView.registered}
                        </div>
                        <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#081121]">
                          {customerSummary.registered}
                        </div>
                      </div>
                      <div className="bg-white p-5">
                        <div className="text-xs font-medium text-slate-500">
                          {t.admin.customersView.activeBilling}
                        </div>
                        <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#081121]">
                          {customerSummary.active_subscriptions}
                        </div>
                      </div>
                      <div className="bg-white p-5">
                        <div className="text-xs font-medium text-slate-500">
                          {t.admin.customersView.needingAttention}
                        </div>
                        <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-amber-700">
                          {customerSummary.attention}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                    <table className="w-full text-start text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3.5 text-start">{t.admin.customersView.cols.organization}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.customersView.cols.contact}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.customersView.cols.cases}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.customersView.cols.invoices}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.customersView.cols.kyc}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.customersView.cols.access}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.customersView.cols.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {customers.map((c) => {
                          const kycStatus = normalizeKycStatus(c.kyc_status);
                          const kycTone =
                            kycStatus === 'verified'
                              ? 'text-emerald-700'
                              : kycStatus === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700';
                          return (
                          <tr key={c.organization_id} className="hover:bg-[#F7F9FC]">
                            <td className="px-5 py-3.5 font-semibold text-[#081121]">
                              {c.workspace_name}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-slate-600" dir="ltr">
                              {c.email}
                            </td>
                            <td className="px-5 py-3.5 text-end font-mono tabular-nums text-slate-700">
                              {c.case_count}
                            </td>
                            <td className="px-5 py-3.5 text-end font-mono tabular-nums text-slate-700">
                              {c.invoice_count}
                            </td>
                            <td
                              data-testid={`admin-customer-kyc-${c.email}`}
                              className={`px-5 py-3.5 text-xs font-semibold ${kycTone}`}
                            >
                              {t.workspace.accountTab.kycStatuses[kycStatus]}
                            </td>
                            <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(c.access_status)}`}>
                              {translateStatus(c.access_status, lang)}
                            </td>
                            <td className="px-5 py-3.5 text-end space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openCustomerProfile(c.email)}
                                className="rounded-lg border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-[#F7F9FC] hover:text-[#081121] cursor-pointer"
                              >
                                {t.admin.customersView.profileBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCaseOrgFilter(c.email);
                                  setView('cases');
                                }}
                                className="rounded-lg border border-[#0B4EA2]/25 bg-[#0B4EA2]/[0.06] px-3 py-1 text-xs font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/10 cursor-pointer"
                              >
                                {t.admin.customersView.viewCasesBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  postOperation(
                                    {
                                      action: 'customer_status',
                                      organization_id: c.email,
                                      status:
                                        c.access_status === 'suspended' ? 'active' : 'suspended',
                                    },
                                    translateStatus(
                                      c.access_status === 'suspended' ? 'active' : 'suspended',
                                      lang
                                    )
                                  )
                                }
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                {c.access_status === 'suspended'
                                  ? t.admin.customersView.restoreBtn
                                  : t.admin.customersView.suspendBtn}
                              </button>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. PAYMENTS */}
              {view === 'payments' && (
                <div className="space-y-6">
                  {/* Core Admin Financial Summary Strip */}
                  <div
                    data-testid="admin-payments-summary"
                    className="grid grid-cols-1 sm:grid-cols-3 gap-px rounded-2xl border border-slate-200/90 bg-slate-200/80 overflow-hidden"
                  >
                    <div className="bg-white px-5 py-4">
                      <div className="text-xs font-medium text-slate-500">
                        {t.admin.paymentsView.summaryCollected}
                      </div>
                      <div
                        dir="ltr"
                        className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700"
                      >
                        {formatCurrencyUsd(paymentSummary.collectedUsd)}
                      </div>
                    </div>
                    <div className="bg-white px-5 py-4">
                      <div className="text-xs font-medium text-slate-500">
                        {t.admin.paymentsView.summaryPending}
                      </div>
                      <div
                        dir="ltr"
                        className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700"
                      >
                        {formatCurrencyUsd(paymentSummary.pendingUsd)}
                      </div>
                    </div>
                    <div className="bg-white px-5 py-4">
                      <div className="text-xs font-medium text-slate-500">
                        {t.admin.paymentsView.summaryApprovedCount}
                      </div>
                      <div
                        dir="ltr"
                        className="mt-1 font-mono text-xl font-bold tabular-nums text-[#081121]"
                      >
                        {paymentSummary.approvedCount}
                      </div>
                    </div>
                  </div>

                  {/* Core Admin Payment Method Controls */}
                  <SystemControlsCard
                    lang={lang}
                    controls={systemControls}
                    canManage={canManageSystemControlsFlag}
                    gammalConfigured={gammalGatewayInfo?.configured}
                    mode="payments"
                    onUpdated={(next) => setSystemControls(next)}
                    onNotify={(kind, text) => setBanner({ kind, text })}
                  />

                  {/* Admin-Only ZainCash, QiCard & FIB Wallet Management */}
                  <ClinicWalletSettingsCard
                    lang={lang}
                    initialWallets={clinicWallets}
                    canManage={canManageWallets}
                    onUpdated={(next) => setClinicWallets(next)}
                    onNotify={(kind, text) => setBanner({ kind, text })}
                  />

                  {/* Staff & Central Admin Bill QR Links & WhatsApp Reminders */}
                  <PayLinksPanel
                    mode="staff"
                    lang={lang}
                    externalWallets={clinicWallets}
                    externalSystemControls={systemControls}
                    onLinkActivity={() => void fetchView('payments')}
                    onNotify={(kind, text) => setBanner({ kind, text })}
                  />

                  {/* Payment Review Ledger with Search & Filters */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
                      <h2 className="font-display text-sm font-bold text-[#081121]">
                        {t.admin.paymentsView.ledgerTitle}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="search"
                          data-testid="admin-payments-search"
                          value={paySearch}
                          onChange={(e) => setPaySearch(e.target.value)}
                          placeholder={t.admin.paymentsView.searchPlaceholder}
                          className="w-56 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-1.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                        />
                        <select
                          data-testid="admin-payments-method-filter"
                          value={payMethodFilter}
                          onChange={(e) => setPayMethodFilter(e.target.value)}
                          className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2]"
                        >
                          <option value="all">{t.admin.paymentsView.allMethods}</option>
                          {Object.entries(t.paymentsModule.paymentHistory.methodLabels).map(
                            ([k, lbl]) => (
                              <option key={k} value={k}>
                                {lbl}
                              </option>
                            )
                          )}
                        </select>
                        <select
                          data-testid="admin-payments-status-filter"
                          value={payStatusFilter}
                          onChange={(e) => setPayStatusFilter(e.target.value)}
                          className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2]"
                        >
                          <option value="all">{t.admin.paymentsView.allStatuses}</option>
                          <option value="pending_review">{translateStatus('pending_review', lang)}</option>
                          <option value="approved">{translateStatus('approved', lang)}</option>
                          <option value="rejected">{translateStatus('rejected', lang)}</option>
                        </select>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                            <th className="px-5 py-3 text-start">{t.admin.paymentsView.cols.invoiceRef}</th>
                            <th className="px-5 py-3 text-start">{t.admin.paymentsView.cols.client}</th>
                            <th className="px-5 py-3 text-end">{t.admin.paymentsView.cols.amount}</th>
                            <th className="px-5 py-3 text-start">{t.admin.paymentsView.cols.status}</th>
                            <th className="px-5 py-3 text-start">{t.admin.paymentsView.cols.decision}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredPayments.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                                {t.common.noResults}
                              </td>
                            </tr>
                          ) : (
                            filteredPayments.map((p) => {
                              const methodDisplay =
                                t.paymentsModule.paymentHistory.methodLabels[p.method] || p.method;
                              return (
                                <tr key={p.id} className="hover:bg-[#F7F9FC]">
                                    <td className="px-5 py-3.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono font-bold text-[#081121]" dir="ltr">
                                          {p.invoice_number}
                                        </span>
                                        {p.payment_type && p.payment_type !== 'full' && (
                                          <span className="rounded bg-[#0B4EA2]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B4EA2]">
                                            {translateStatus(p.payment_type, lang)}
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-0.5 text-[11px] font-medium text-[#0B4EA2]">
                                        <span>{methodDisplay}</span>
                                        <span className="text-slate-300"> · </span>
                                        <span className="font-mono" dir="ltr">
                                          {p.customer_reference}
                                        </span>
                                      </div>
                                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                        {p.has_encrypted_receipt ? (
                                          <>
                                            <button
                                              type="button"
                                              data-testid={`admin-preview-receipt-${p.id}`}
                                              disabled={receiptLoadingId === p.id}
                                              onClick={() => void openAdminReceiptPreview(p)}
                                              className="inline-flex items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-[#0B4EA2]/5 px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:border-[#0B4EA2] hover:bg-white disabled:opacity-60 cursor-pointer transition"
                                            >
                                              <Eye className="h-3 w-3" />
                                              <span>{t.admin.paymentsView.previewReceiptBtn}</span>
                                            </button>
                                            <button
                                              type="button"
                                              data-testid={`admin-download-receipt-${p.id}`}
                                              onClick={() => void downloadAdminReceiptFile(p)}
                                              aria-label={t.admin.paymentsView.downloadReceiptBtn}
                                              title={
                                                p.receipt_file_name ||
                                                t.admin.paymentsView.downloadReceiptBtn
                                              }
                                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-slate-300 hover:text-[#081121] cursor-pointer transition"
                                            >
                                              <Download className="h-3 w-3" />
                                              {p.receipt_file_name && (
                                                <span
                                                  className="max-w-[120px] truncate font-mono"
                                                  dir="ltr"
                                                >
                                                  {p.receipt_file_name}
                                                </span>
                                              )}
                                            </button>
                                          </>
                                        ) : (
                                          <span className="text-[11px] text-slate-400">
                                            {t.admin.paymentsView.noReceiptFile}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  <td className="px-5 py-3.5">
                                    <button
                                      type="button"
                                      onClick={() => openCustomerProfile(p.customer_email)}
                                      className="font-semibold text-[#081121] hover:text-[#0B4EA2] cursor-pointer"
                                    >
                                      {p.organization_name}
                                    </button>
                                    <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                                      {p.customer_email}
                                    </div>
                                  </td>
                                  <td
                                    dir="ltr"
                                    className="px-5 py-3.5 text-end font-mono font-bold tabular-nums text-[#081121]"
                                  >
                                    {formatCurrencyUsd(p.amount)}
                                  </td>
                                  <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(p.status)}`}>
                                    {translateStatus(p.status, lang)}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    {p.status === 'pending_review' ? (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <input
                                          type="text"
                                          value={paymentNotes[p.id] ?? p.admin_note ?? ''}
                                          onChange={(e) =>
                                            setPaymentNotes((prev) => ({
                                              ...prev,
                                              [p.id]: e.target.value,
                                            }))
                                          }
                                          placeholder={t.admin.paymentsView.notePlaceholder}
                                          className="w-40 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-1.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            postOperation(
                                              {
                                                action: 'payment_review',
                                                id: p.id,
                                                decision: 'approved',
                                                admin_note: paymentNotes[p.id] || '',
                                              },
                                              `${p.invoice_number} · ${translateStatus('approved', lang)}`
                                            )
                                          }
                                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                        >
                                          {t.admin.paymentsView.approveBtn}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            postOperation(
                                              {
                                                action: 'payment_review',
                                                id: p.id,
                                                decision: 'rejected',
                                                admin_note: paymentNotes[p.id] || '',
                                              },
                                              `${p.invoice_number} · ${translateStatus('rejected', lang)}`
                                            )
                                          }
                                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                                        >
                                          {t.admin.paymentsView.rejectBtn}
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-slate-600 space-y-0.5">
                                        {p.reviewed_by && (
                                          <div className="font-mono text-slate-500" dir="ltr">
                                            {t.admin.paymentsView.reviewedByPrefix}: {p.reviewed_by}
                                          </div>
                                        )}
                                        {p.admin_note && (
                                          <div className="text-slate-700">{p.admin_note}</div>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Gammal Tech Gateway Setup Values (compact bar when configured) */}
                  {gammalGatewayInfo && (
                    <div
                      data-testid="platform-gammal-setup-card"
                      className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <CreditCard className="h-4 w-4 text-[#0B4EA2]" />
                            <h2 className="font-display text-sm font-bold text-[#081121]">
                              {t.admin.gammalSetup.title}
                            </h2>
                            <span
                              className={`text-[11px] font-semibold ${
                                gammalGatewayInfo.configured ? 'text-emerald-700' : 'text-amber-800'
                              }`}
                            >
                              {gammalGatewayInfo.configured
                                ? t.admin.gammalSetup.configuredBadge
                                : t.admin.gammalSetup.pendingBadge}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{t.admin.gammalSetup.subtitle}</p>
                        </div>
                        {gammalGatewayInfo.configured && (
                          <button
                            type="button"
                            onClick={() => setGammalDetailsOpen((v) => !v)}
                            className="rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                          >
                            {gammalDetailsOpen
                              ? t.admin.gammalSetup.hideDetailsBtn
                              : t.admin.gammalSetup.showDetailsBtn}
                          </button>
                        )}
                      </div>

                      {(!gammalGatewayInfo.configured || gammalDetailsOpen) && (
                        <>
                          <div className="grid gap-3 md:grid-cols-2">
                            {[
                              {
                                key: 'projectName',
                                label: t.admin.gammalSetup.projectNameLabel,
                                value: gammalGatewayInfo.setup.projectName,
                              },
                              {
                                key: 'domains',
                                label: t.admin.gammalSetup.domainsLabel,
                                value: gammalGatewayInfo.setup.wwwDomain
                                  ? `${gammalGatewayInfo.setup.primaryDomain}, ${gammalGatewayInfo.setup.wwwDomain}`
                                  : gammalGatewayInfo.setup.primaryDomain,
                              },
                              {
                                key: 'verificationFile',
                                label: t.admin.gammalSetup.verificationFileLabel,
                                value: gammalGatewayInfo.setup.verificationFileUrl,
                              },
                              {
                                key: 'loginCallback',
                                label: t.admin.gammalSetup.loginCallbackLabel,
                                value: gammalGatewayInfo.setup.loginCallbackUrl,
                              },
                              {
                                key: 'paymentCallback',
                                label: t.admin.gammalSetup.paymentCallbackLabel,
                                value: gammalGatewayInfo.setup.paymentCallbackUrl,
                              },
                              {
                                key: 'webhookUrl',
                                label: t.admin.gammalSetup.webhookLabel,
                                value: gammalGatewayInfo.setup.webhookUrl,
                              },
                            ].map((row) => (
                              <div
                                key={row.key}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-semibold text-slate-500">
                                    {row.label}
                                  </div>
                                  <div
                                    dir="ltr"
                                    className="truncate font-mono text-xs font-semibold text-[#081121]"
                                  >
                                    {row.value}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyGammalValue(row.key, row.value)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#F7F9FC] cursor-pointer"
                                >
                                  {copiedSetupKey === row.key ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-600" />
                                      <span>{t.admin.gammalSetup.copiedBtn}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>{t.admin.gammalSetup.copyBtn}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1 text-[11px] text-slate-600">
                            <p>{t.admin.gammalSetup.uploadHint}</p>
                            {!gammalGatewayInfo.configured && (
                              <p className="font-medium text-amber-800">{t.admin.gammalSetup.envHint}</p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 4. CASES */}
              {view === 'cases' && (
                <div className="space-y-4">
                  <SystemControlsCard
                    lang={lang}
                    controls={systemControls}
                    canManage={canManageSystemControlsFlag}
                    mode="intake"
                    onUpdated={(next) => setSystemControls(next)}
                    onNotify={(kind, text) => setBanner({ kind, text })}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        'all',
                        'open',
                        'submitted',
                        'reviewing',
                        'needs_information',
                        'submitted_to_platform',
                        'resolved',
                        'watched',
                      ] as const
                    ).map((filterKey) => {
                      const active = caseStatusFilter === filterKey;
                      return (
                        <button
                          key={filterKey}
                          type="button"
                          data-testid={`admin-status-filter-${filterKey}`}
                          onClick={() => setCaseStatusFilter(filterKey)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-[#081121] bg-[#081121] text-white'
                              : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-[#081121]'
                          }`}
                        >
                          {t.enhancements.queueFilters[filterKey]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t.admin.casesView.searchPlaceholder}
                      className="w-full sm:w-80 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs text-[#081121] placeholder:text-slate-400 outline-none focus:border-[#0B4EA2]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {caseOrgFilter && (
                        <button
                          type="button"
                          onClick={() => setCaseOrgFilter('')}
                          className="rounded-lg border border-[#0B4EA2]/25 bg-[#0B4EA2]/[0.06] px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] cursor-pointer"
                        >
                          {t.admin.casesView.clearOrgFilter(caseOrgFilter)} ×
                        </button>
                      )}
                      {can('write_cases') && (
                        <button
                          type="button"
                          data-testid="admin-watchlist-sweep-btn"
                          disabled={sweepBusy}
                          onClick={handleRunAdminWatchlistSweep}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-45 cursor-pointer"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${sweepBusy ? 'animate-spin' : ''}`} />
                          <span>
                            {sweepBusy
                              ? t.enhancements.watchlistSweep.runningBtn
                              : t.enhancements.watchlistSweep.runBtn}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="admin-export-csv-btn"
                        disabled={visibleAdminCases.length === 0}
                        onClick={handleExportAdminCasesCsv}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:text-[#081121] disabled:opacity-45 cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{t.enhancements.queueFilters.exportCsv}</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                    <table className="w-full text-start text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.caseNum}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.client}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.subject}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.platform}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.owner}</th>
                          <th className="px-5 py-3.5 text-start">{t.workflowPipeline.staffPaymentCol}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.casesView.cols.status}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.casesView.cols.response}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleAdminCases.map((c: any) => {
                          const sla = computeCaseSla(c);
                          return (
                            <tr
                              key={c.id}
                              onClick={() => openCaseModal(c.id)}
                              className="hover:bg-[#F7F9FC] cursor-pointer"
                            >
                              <td
                                className="px-5 py-3.5 font-mono font-bold text-[#0B4EA2] whitespace-nowrap"
                                dir="ltr"
                              >
                                {c.case_number}
                              </td>
                              <td className="px-5 py-3.5 text-slate-700">{c.organization_name}</td>
                              <td className="px-5 py-3.5 font-semibold text-[#081121] max-w-xs truncate" dir="auto">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="truncate">{c.title}</span>
                                  {c.monitoring_enabled && (
                                    <Eye
                                      className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                                      aria-label={t.enhancements.watchlist.active}
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-slate-600">{c.platform}</td>
                              <td className="px-5 py-3.5 font-mono text-[11px] text-slate-600" dir="ltr">
                                {c.assigned_to || t.common.unassigned}
                              </td>
                              <td
                                className={`px-5 py-3.5 text-xs font-semibold whitespace-nowrap ${
                                  c.payment_cleared
                                    ? 'text-emerald-700'
                                    : c.payment_pending_review
                                      ? 'text-amber-700'
                                      : 'text-blue-700'
                                }`}
                              >
                                {c.payment_cleared
                                  ? t.workflowPipeline.staffPaymentPaid
                                  : c.payment_pending_review
                                    ? t.workflowPipeline.staffPaymentReview
                                    : t.workflowPipeline.staffPaymentDue}
                              </td>
                              <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(c.status)}`}>
                                {translateStatus(c.status, lang)}
                              </td>
                              <td className="px-5 py-3.5 text-end text-xs tabular-nums text-slate-500">
                                {translateSlaLabel(sla, lang)}
                              </td>
                            </tr>
                          );
                        })}
                        {visibleAdminCases.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-5 py-8 text-center text-xs text-slate-500">
                              {t.common.noResults}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 5. SUPPORT */}
              {view === 'support' && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                        <th className="px-5 py-3.5 text-start">{t.admin.supportView.cols.ticket}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.supportView.cols.client}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.supportView.cols.subject}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.supportView.cols.priority}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.supportView.cols.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tickets.map((ticket) => (
                        <tr
                          key={ticket.id}
                          onClick={() => openTicketModal(ticket.id)}
                          className="hover:bg-[#F7F9FC] cursor-pointer"
                        >
                          <td className="px-5 py-3.5 font-mono font-bold text-[#0B4EA2]" dir="ltr">
                            {ticket.ticket_number}
                          </td>
                          <td className="px-5 py-3.5 text-slate-700">{ticket.organization_name}</td>
                          <td className="px-5 py-3.5 font-semibold text-[#081121]">{ticket.subject}</td>
                          <td className="px-5 py-3.5 font-semibold text-amber-700">
                            {ticket.priority === 'high'
                              ? t.workspace.supportTab.priorities.high
                              : t.workspace.supportTab.priorities.normal}
                          </td>
                          <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(ticket.status)}`}>
                            {translateStatus(ticket.status, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 6. PRIVACY REQUESTS */}
              {view === 'requests' && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                        <th className="px-5 py-3.5 text-start">{t.admin.requestsView.cols.client}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.requestsView.cols.type}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.requestsView.cols.notes}</th>
                        <th className="px-5 py-3.5 text-start">{t.admin.requestsView.cols.status}</th>
                        <th className="px-5 py-3.5 text-end">{t.admin.requestsView.cols.action}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {requests.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F7F9FC]">
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#081121]">{r.organization_name}</div>
                            <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                              {r.customer_email}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-[#0B4EA2]">
                            {r.request_type === 'deletion'
                              ? t.workspace.accountTab.requestDeletion
                              : t.workspace.accountTab.requestExport}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 max-w-xs">{r.notes}</td>
                          <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(r.status)}`}>
                            {translateStatus(r.status, lang)}
                          </td>
                          <td className="px-5 py-3.5 text-end space-x-2">
                            <input
                              type="text"
                              value={requestNotes[r.id] ?? r.admin_note ?? ''}
                              onChange={(e) =>
                                setRequestNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              placeholder={t.admin.requestsView.notePlaceholder}
                              className="w-36 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-1 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                postOperation(
                                  {
                                    action: 'request_review',
                                    id: r.id,
                                    status: 'completed',
                                    admin_note: requestNotes[r.id] || '',
                                  },
                                  translateStatus('completed', lang)
                                )
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              {t.admin.requestsView.completeBtn}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 7. LIVE ACTIVITY & AUDIT LOG */}
              {view === 'audit' && (
                <Suspense
                  fallback={
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-xs text-slate-500">
                      {t.admin.loadingText}
                    </div>
                  }
                >
                  <RealTimeActivityLog
                    lang={lang}
                    mode="full"
                    initialEvents={auditEvents}
                    onLiveEvent={handleLiveActivityEvent}
                  />
                </Suspense>
              )}

              {/* 8. DETAILED REPORTS */}
              {view === 'reports' && reportsData && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5">
                    <div className="flex flex-wrap gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-500">
                          {t.admin.reportsView.startDate}
                        </label>
                        <input
                          type="date"
                          dir="ltr"
                          value={reportStart}
                          onChange={(e) => setReportStart(e.target.value)}
                          className="mt-1 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500">
                          {t.admin.reportsView.endDate}
                        </label>
                        <input
                          type="date"
                          dir="ltr"
                          value={reportEnd}
                          onChange={(e) => setReportEnd(e.target.value)}
                          className="mt-1 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                        />
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="text-xs font-medium text-slate-500">
                        {t.admin.reportsView.approvedRevenue}
                      </div>
                      <div className="font-display text-2xl font-extrabold tabular-nums text-emerald-700" dir="ltr">
                        {formatCurrencyUsd(reportsData.revenue?.USD || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries(reportsData.counts || {}).map(([key, count]) => (
                      <div
                        key={key}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:border-slate-300"
                      >
                        <div>
                          <div className="text-xs font-medium text-slate-500">
                            {translateStatus(key, lang)}
                          </div>
                          <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#081121]">
                            {String(count)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            downloadSectionCsv(key, reportsData.sections?.[key] || [])
                          }
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4EA2] hover:underline cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{t.admin.reportsView.exportCsv}</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {(() => {
                    const breakdown: PlatformAnalyticsBreakdown =
                      reportsData.breakdown ||
                      computePlatformAnalyticsBreakdown(reportsData.sections?.cases || []);
                    const categoryLabels = t.workspace.submitForm.categories as Record<string, string>;
                    return (
                      <div
                        data-testid="admin-analytics-breakdown"
                        className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#081121]">
                              {t.enhancements.analytics.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {t.enhancements.analytics.subtitle}
                            </p>
                          </div>
                          <button
                            type="button"
                            data-testid="admin-export-platform-csv-btn"
                            disabled={breakdown.totalCases === 0}
                            onClick={() => {
                              const csv = buildPlatformAnalyticsCsv(breakdown);
                              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                              triggerBlobDownload(
                                blob,
                                `fullremove-platform-analytics-${new Date().toISOString().slice(0, 10)}.csv`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-[#EEF2F7] hover:text-[#081121] disabled:opacity-45 cursor-pointer"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{t.enhancements.analytics.exportPlatformCsv}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-xl border border-slate-200/90 bg-slate-200/80">
                          <div className="bg-[#F7F9FC] px-4 py-3">
                            <div className="text-[11px] font-medium text-slate-500">
                              {t.enhancements.analytics.slaCompliance}
                            </div>
                            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-emerald-700" dir="ltr">
                              {breakdown.slaCompliancePercent}%
                            </div>
                          </div>
                          <div className="bg-[#F7F9FC] px-4 py-3">
                            <div className="text-[11px] font-medium text-slate-500">
                              {t.enhancements.analytics.resolutionRate}
                            </div>
                            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#0B4EA2]" dir="ltr">
                              {breakdown.overallResolutionRatePercent}%
                            </div>
                          </div>
                          <div className="bg-[#F7F9FC] px-4 py-3">
                            <div className="text-[11px] font-medium text-slate-500">
                              {t.enhancements.analytics.watchedLinks}
                            </div>
                            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#081121]" dir="ltr">
                              {breakdown.watchedCount}
                            </div>
                          </div>
                          <div className="bg-[#F7F9FC] px-4 py-3">
                            <div className="text-[11px] font-medium text-slate-500">
                              {t.enhancements.analytics.overdueCases}
                            </div>
                            <div
                              className={`mt-1 font-display text-xl font-extrabold tabular-nums ${
                                breakdown.overdueCount > 0 ? 'text-amber-700' : 'text-[#081121]'
                              }`}
                              dir="ltr"
                            >
                              {breakdown.overdueCount}
                            </div>
                          </div>
                        </div>

                        {breakdown.totalCases === 0 ? (
                          <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-6 text-center text-xs text-slate-500">
                            {t.enhancements.analytics.emptyText}
                          </div>
                        ) : (
                          <div className="grid gap-5 lg:grid-cols-2 min-w-0">
                            <div className="min-w-0 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3">
                              <div className="text-xs font-semibold text-[#081121]">
                                {t.enhancements.analytics.byPlatform}
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-start text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200/90 text-[11px] text-slate-500">
                                      <th className="py-2 pe-3 text-start">{t.enhancements.analytics.platformCol}</th>
                                      <th className="py-2 px-2 text-end">{t.enhancements.analytics.totalCol}</th>
                                      <th className="py-2 px-2 text-end">{t.enhancements.analytics.resolvedCol}</th>
                                      <th className="py-2 px-2 text-end">{t.enhancements.analytics.rateCol}</th>
                                      <th className="py-2 ps-2 text-end">{t.enhancements.analytics.avgTurnaroundCol}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200/70">
                                    {breakdown.byPlatform.map((row) => (
                                      <tr key={row.platform}>
                                        <td className="py-2.5 pe-3 font-medium text-[#081121]">
                                          <div>{row.platform}</div>
                                          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                                            <div
                                              className="h-full rounded-full bg-[#0B4EA2]"
                                              style={{ width: `${row.resolutionRatePercent}%` }}
                                            />
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-2 text-end tabular-nums text-slate-600" dir="ltr">
                                          {row.total}
                                        </td>
                                        <td className="py-2.5 px-2 text-end tabular-nums font-medium text-emerald-700" dir="ltr">
                                          {row.resolved}
                                        </td>
                                        <td className="py-2.5 px-2 text-end tabular-nums font-semibold text-[#081121]" dir="ltr">
                                          {row.resolutionRatePercent}%
                                        </td>
                                        <td className="py-2.5 ps-2 text-end tabular-nums text-slate-500" dir="ltr">
                                          {row.averageLabel || '—'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            <div className="min-w-0 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3">
                              <div className="text-xs font-semibold text-[#081121]">
                                {t.enhancements.analytics.byCategory}
                              </div>
                              <div className="space-y-3">
                                {breakdown.byCategory.map((row) => (
                                  <div key={row.complaintType} className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-medium text-slate-700 truncate">
                                        {categoryLabels[row.complaintType] || row.complaintType}
                                      </span>
                                      <span className="shrink-0 tabular-nums text-slate-600 font-medium" dir="ltr">
                                        {row.resolved}/{row.total} · {row.resolutionRatePercent}%
                                      </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                      <div
                                        className="h-full rounded-full bg-emerald-600"
                                        style={{ width: `${row.resolutionRatePercent}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* 9. WEBSITE VISITORS */}
              {view === 'visitors' && visitorsData && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      <span>
                        {t.admin.visitorsView.liveSummary(
                          visitorsData.realtime.visitors_online,
                          visitorsData.realtime.requests_per_min,
                          visitorsData.realtime.top_country
                        )}
                      </span>
                    </div>
                    <select
                      value={visitorDays}
                      onChange={(e) => setVisitorDays(Number(e.target.value))}
                      className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2]"
                    >
                      <option value={7}>{t.admin.visitorsView.last7Days}</option>
                      <option value={30}>{t.admin.visitorsView.last30Days}</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-200/80">
                    {[
                      { label: t.admin.visitorsView.sessions, value: visitorsData.summary.sessions },
                      {
                        label: t.admin.visitorsView.uniqueVisitors,
                        value: visitorsData.summary.unique_visitors,
                      },
                      { label: t.admin.visitorsView.pageViews, value: visitorsData.summary.page_views },
                      { label: t.admin.visitorsView.conversions, value: visitorsData.summary.inquiries },
                    ].map((s) => (
                      <div key={s.label} className="bg-white p-5">
                        <div className="text-xs font-medium text-slate-500">
                          {s.label}
                        </div>
                        <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#081121]">
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Activity className="h-4 w-4 text-[#0E7490]" />
                      <span>{t.admin.visitorsView.trafficTitle}</span>
                    </div>
                    <div className="mt-4 flex items-end gap-2 h-28" dir="ltr">
                      {visitorsData.realtime.traffic.map((bucket: any) => (
                        <div
                          key={bucket.bucket}
                          className="flex-1 h-full flex flex-col justify-end items-center gap-1.5"
                        >
                          <div className="w-full flex-1 flex items-end">
                            <div
                              className="w-full rounded-t bg-[#0B4EA2] hover:bg-[#081121] transition-colors min-h-[4px]"
                              style={{
                                height: `${Math.min(100, Math.max(10, bucket.requests * 12))}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-slate-500">{bucket.bucket}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                    <table className="w-full text-start text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3.5 text-start">{t.admin.visitorsView.cols.session}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.visitorsView.cols.location}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.visitorsView.cols.device}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.visitorsView.cols.pages}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.visitorsView.cols.views}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.visitorsView.cols.inquiry}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visitorsData.sessions.map((s: VisitorSessionRecord) => (
                          <tr key={s.id} className="hover:bg-[#F7F9FC]">
                            <td className="px-5 py-3.5 font-mono text-slate-600" dir="ltr">
                              {s.session_key}
                            </td>
                            <td className="px-5 py-3.5 font-medium text-[#081121]">
                              {s.country_code} {s.city ? `· ${s.city}` : ''}
                            </td>
                            <td className="px-5 py-3.5 text-slate-600">
                              {s.device_type} · {s.browser} ({s.operating_system})
                            </td>
                            <td className="px-5 py-3.5 font-mono text-[#0B4EA2]" dir="ltr">
                              {s.landing_page} → {s.last_page}
                            </td>
                            <td className="px-5 py-3.5 text-end font-mono tabular-nums text-slate-700">
                              {s.page_views}
                            </td>
                            <td className="px-5 py-3.5 text-end">
                              {s.inquiry_submitted ? (
                                <span className="text-emerald-700 font-semibold">
                                  {t.admin.visitorsView.convertedTag}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 10. PLATFORM STAFF ROLES */}
              {view === 'roles' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleGrantRole}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4 lg:col-span-4"
                  >
                    <h2 className="font-display text-base font-bold text-[#081121]">
                      {t.admin.rolesView.formTitle}
                    </h2>
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={newRoleEmail}
                      onChange={(e) => setNewRoleEmail(e.target.value)}
                      placeholder={t.admin.rolesView.emailPlaceholder}
                      className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white text-start"
                    />
                    <select
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value as PlatformRoleName)}
                      className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                    >
                      <option value="operations_admin">{translateRole('operations_admin', lang)}</option>
                      <option value="case_manager">{translateRole('case_manager', lang)}</option>
                      <option value="support_agent">{translateRole('support_agent', lang)}</option>
                      <option value="privacy_officer">{translateRole('privacy_officer', lang)}</option>
                      <option value="auditor">{translateRole('auditor', lang)}</option>
                    </select>
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#081121] py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                    >
                      {t.admin.rolesView.assignBtn}
                    </button>
                  </form>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white lg:col-span-8">
                    <table className="w-full text-start text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/90 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3.5 text-start">{t.admin.rolesView.cols.email}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.rolesView.cols.role}</th>
                          <th className="px-5 py-3.5 text-start">{t.admin.rolesView.cols.status}</th>
                          <th className="px-5 py-3.5 text-end">{t.admin.rolesView.cols.manage}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {roles.map((r) => (
                          <tr key={r.id} className="hover:bg-[#F7F9FC]">
                            <td className="px-5 py-3.5 font-mono font-semibold text-[#081121]" dir="ltr">
                              {r.email}
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-[#0B4EA2]">
                              {translateRole(r.role, lang)}
                            </td>
                            <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(r.status)}`}>
                              {translateStatus(r.status, lang)}
                            </td>
                            <td className="px-5 py-3.5 text-end">
                              <button
                                type="button"
                                onClick={() =>
                                  postOperation(
                                    { action: 'suspend_role', email: r.email },
                                    `${r.email} · ${translateStatus(
                                      r.status === 'suspended' ? 'active' : 'suspended',
                                      lang
                                    )}`
                                  )
                                }
                                className="rounded-lg border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-[#F7F9FC] hover:text-[#081121] cursor-pointer"
                              >
                                {r.status === 'suspended'
                                  ? t.admin.rolesView.activate
                                  : t.admin.rolesView.suspend}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Customer Profile Modal */}
      {customerProfileModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081121]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#081121]/20 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200/90 pb-3.5">
              <div>
                <div className="text-[11px] font-semibold text-[#0E7490]">
                  {t.admin.profileModal.eyebrow}
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#081121]">
                  {customerProfileModal.full_name}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setCustomerProfileModal(null)}
                className="rounded-lg border border-slate-200/90 p-1 text-slate-500 hover:text-[#081121] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">{t.admin.profileModal.email}</span>{' '}
                <span className="font-mono text-[#081121]" dir="ltr">
                  {customerProfileModal.email}
                </span>
              </div>
              <div>
                <span className="text-slate-500">{t.admin.profileModal.phone}</span>{' '}
                <span className="font-mono text-[#081121]" dir="ltr">
                  {customerProfileModal.phone_number || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">{t.admin.profileModal.workspace}</span>{' '}
                <span className="font-medium text-[#081121]">{customerProfileModal.workspace_name}</span>
              </div>
              <div>
                <span className="text-slate-500">{t.workspace.accountTab.kycStatusLabel}</span>{' '}
                {(() => {
                  const kycStatus = normalizeKycStatus(customerProfileModal.kyc_status);
                  const tone =
                    kycStatus === 'verified'
                      ? 'text-emerald-700'
                      : kycStatus === 'rejected'
                        ? 'text-rose-700'
                        : 'text-amber-700';
                  return (
                    <span
                      data-testid="admin-profile-kyc-badge"
                      className={`font-semibold ${tone}`}
                    >
                      {t.workspace.accountTab.kycStatuses[kycStatus]}
                    </span>
                  );
                })()}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3">
              <div className="text-xs font-semibold text-[#081121]">
                {t.admin.profileModal.kycTitle}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">{t.admin.profileModal.idDoc}</div>
                    <div className="truncate font-mono text-xs font-medium text-[#081121]" dir="ltr">
                      {customerProfileModal.identity_document_name || t.common.none}
                    </div>
                    {typeof customerProfileModal.id_document_size_bytes === 'number' &&
                      customerProfileModal.id_document_size_bytes > 0 && (
                        <div className="font-mono text-[10px] text-slate-500" dir="ltr">
                          {formatFileSizeLabel(customerProfileModal.id_document_size_bytes)}
                        </div>
                      )}
                  </div>
                  {customerProfileModal.has_id_document_file && (
                    <button
                      type="button"
                      data-testid="admin-kyc-id-download"
                      onClick={() =>
                        handleDownloadCustomerKyc(
                          customerProfileModal.email,
                          'id_document',
                          customerProfileModal.identity_document_name || 'kyc-id-document'
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/10 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>{t.common.download}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">{t.admin.profileModal.facePhoto}</div>
                    <div className="truncate font-mono text-xs font-medium text-[#081121]" dir="ltr">
                      {customerProfileModal.face_photo_name || t.common.none}
                    </div>
                    {typeof customerProfileModal.face_photo_size_bytes === 'number' &&
                      customerProfileModal.face_photo_size_bytes > 0 && (
                        <div className="font-mono text-[10px] text-slate-500" dir="ltr">
                          {formatFileSizeLabel(customerProfileModal.face_photo_size_bytes)}
                        </div>
                      )}
                  </div>
                  {customerProfileModal.has_face_photo_file && (
                    <button
                      type="button"
                      data-testid="admin-kyc-face-download"
                      onClick={() =>
                        handleDownloadCustomerKyc(
                          customerProfileModal.email,
                          'face_photo',
                          customerProfileModal.face_photo_name || 'kyc-face-photo'
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/10 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>{t.common.download}</span>
                    </button>
                  )}
                </div>
              </div>

              {hasPlatformPermission(currentRole, 'write_cases') && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    data-testid="admin-kyc-note-input"
                    value={customerKycNote}
                    onChange={(e) => setCustomerKycNote(e.target.value)}
                    placeholder={t.staff.caseModal.kycNotePlaceholder}
                    className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={customerKycBusy}
                      data-testid="admin-kyc-verify-btn"
                      onClick={() =>
                        handleAdminKycReview(customerProfileModal.email, 'verified')
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{t.staff.caseModal.kycVerifyBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={customerKycBusy}
                      data-testid="admin-kyc-reject-btn"
                      onClick={() =>
                        handleAdminKycReview(customerProfileModal.email, 'rejected')
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>{t.staff.caseModal.kycRejectBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={customerKycBusy}
                      data-testid="admin-kyc-pending-btn"
                      onClick={() =>
                        handleAdminKycReview(customerProfileModal.email, 'pending')
                      }
                      className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#F7F9FC] disabled:opacity-50 cursor-pointer"
                    >
                      {t.staff.caseModal.kycResetPendingBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Central Admin Case Workbench Modal */}
      {caseModalData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081121]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-[920px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#081121]/20 space-y-5">
            <div className="space-y-3 border-b border-slate-200/90 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0B4EA2]" dir="ltr">
                      {caseModalData.case.case_number}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600">{caseModalData.case.organization_name}</span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#081121]">
                    {caseModalData.case.title}
                  </h2>
                  <div className="mt-1 font-mono text-[11px] text-slate-500 break-all" dir="ltr">
                    {caseModalData.case.source_url}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t.common.close}
                  onClick={() => setCaseModalData(null)}
                  className="shrink-0 rounded-lg border border-slate-200/90 p-1.5 text-slate-500 hover:bg-[#F7F9FC] hover:text-[#081121] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {can('write_cases') && (
                  <button
                    type="button"
                    data-testid="admin-toggle-monitor-btn"
                    onClick={async () => {
                      await postOperation(
                        { action: 'case_toggle_monitor', id: caseModalData.case.id },
                        caseModalData.case.monitoring_enabled
                          ? t.enhancements.watchlist.paused
                          : t.enhancements.watchlist.active
                      );
                      await openCaseModal(caseModalData.case.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      caseModalData.case.monitoring_enabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200/90 bg-[#F7F9FC] text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      {caseModalData.case.monitoring_enabled
                        ? t.enhancements.watchlist.pauseBtn
                        : t.enhancements.watchlist.enableBtn}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="admin-certificate-pdf-btn"
                  onClick={() => handleDownloadCaseCertificate(caseModalData.case)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{t.enhancements.certificate.downloadBtn}</span>
                </button>
                {can('write_cases') && (() => {
                  const hdrWf =
                    caseModalData.workflow ||
                    evaluateCaseWorkflowPipeline(
                      caseModalData.case,
                      caseModalData.invoices || [],
                      caseModalData.payments || []
                    );
                  return (
                    <button
                      type="button"
                      disabled={!hdrWf.paymentCleared}
                      title={!hdrWf.paymentCleared ? t.workflowPipeline.adminStatusLockedNote : undefined}
                      data-testid="admin-issue-cert-btn"
                      onClick={async () => {
                        await postOperation(
                          {
                            action: 'case_issue_certificate',
                            id: caseModalData.case.id,
                            message: caseReply.trim(),
                          },
                          t.enhancements.certificate.issueEmailSent(caseModalData.case.case_number)
                        );
                        setCaseReply('');
                        await openCaseModal(caseModalData.case.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{t.enhancements.certificate.issueEmailBtn}</span>
                    </button>
                  );
                })()}
                {can('write_cases') && (
                  <button
                    type="button"
                    onClick={() => setNoticeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4EA2]/25 bg-[#0B4EA2]/[0.06] px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/10 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>{t.staff.caseModal.draftNoticeBtn}</span>
                  </button>
                )}
              </div>
            </div>

            <CaseWorkflowPipeline
              summary={
                caseModalData.workflow ||
                evaluateCaseWorkflowPipeline(
                  caseModalData.case,
                  caseModalData.invoices || [],
                  caseModalData.payments || []
                )
              }
              lang={lang}
              variant="detail"
            />

            <div className="grid gap-4 lg:grid-cols-4">
              {(() => {
                const modalWf =
                  caseModalData.workflow ||
                  evaluateCaseWorkflowPipeline(
                    caseModalData.case,
                    caseModalData.invoices || [],
                    caseModalData.payments || []
                  );
                const statusGateBlocked =
                  !modalWf.paymentCleared && isStaffProcessingTargetStatus(caseStatusInput);
                const canFinishQuickly =
                  can('write_cases') &&
                  modalWf.paymentCleared &&
                  caseModalData.case.status !== 'resolved' &&
                  caseModalData.case.status !== 'closed' &&
                  caseModalData.case.status !== 'rejected';
                return (
                  <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">
                      {t.admin.caseModal.statusControl}
                    </div>
                    <select
                      value={caseStatusInput}
                      onChange={(e) => setCaseStatusInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                    >
                      {[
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
                      ].map((s) => (
                        <option
                          key={s}
                          value={s}
                          disabled={!modalWf.paymentCleared && isStaffProcessingTargetStatus(s)}
                        >
                          {translateStatus(s, lang)}
                        </option>
                      ))}
                    </select>
                    {!modalWf.paymentCleared && (
                      <p
                        data-testid="admin-payment-lock-note"
                        className="text-[11px] leading-snug text-amber-800"
                      >
                        {t.workflowPipeline.adminStatusLockedNote}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={!can('write_cases') || statusGateBlocked}
                      onClick={async () => {
                        await postOperation(
                          {
                            action: 'case_status',
                            id: caseModalData.case.id,
                            status: caseStatusInput,
                          },
                          translateStatus(caseStatusInput, lang)
                        );
                        await openCaseModal(caseModalData.case.id);
                      }}
                      className="w-full rounded-lg bg-[#081121] py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
                    >
                      {t.admin.caseModal.updateStatusBtn}
                    </button>
                    {canFinishQuickly && (
                      <button
                        type="button"
                        data-testid="admin-finish-process-btn"
                        onClick={async () => {
                          await postOperation(
                            {
                              action: 'case_status',
                              id: caseModalData.case.id,
                              status: 'resolved',
                            },
                            t.workflowPipeline.finishProcessBtn
                          );
                          await openCaseModal(caseModalData.case.id);
                        }}
                        className="w-full rounded-lg bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        {t.workflowPipeline.finishProcessBtn}
                      </button>
                    )}
                  </div>
                );
              })()}

              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  {t.admin.caseModal.ownerTitle}
                </div>
                <select
                  aria-label={t.admin.caseModal.ownerTitle}
                  value={caseAssigneeInput}
                  onChange={(e) => setCaseAssigneeInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                >
                  <option value="">{t.common.unassigned}</option>
                  {Array.from(
                    new Set(
                      [
                        actor,
                        ...roles.map((r) => r.email),
                        ...cases.map((c) => c.assigned_to || ''),
                        caseAssigneeInput,
                      ].filter((v): v is string => Boolean(v && v.trim()))
                    )
                  ).map((assigneeEmail) => (
                    <option key={assigneeEmail} value={assigneeEmail}>
                      {assigneeEmail}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!can('write_cases')}
                  onClick={async () => {
                    await postOperation(
                      {
                        action: 'case_assign',
                        id: caseModalData.case.id,
                        assignee: caseAssigneeInput,
                      },
                      caseAssigneeInput || t.common.unassigned
                    );
                    await openCaseModal(caseModalData.case.id);
                  }}
                  className="w-full rounded-lg border border-slate-200/90 bg-white py-2 text-xs font-semibold text-slate-800 hover:bg-[#EEF2F7] disabled:opacity-40 cursor-pointer transition"
                >
                  {t.admin.caseModal.assignBtn}
                </button>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#0B4EA2]">
                  {t.admin.caseModal.replyTitle}
                </div>
                {can('write_cases') && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      {t.enhancements.quickReplies.heading}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {t.enhancements.quickReplies.items.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`admin-quick-reply-${preset.id}`}
                          onClick={() => setCaseReply(preset.text)}
                          className="rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0B4EA2] hover:text-[#0B4EA2] cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <input
                  type="text"
                  value={caseReply}
                  onChange={(e) => setCaseReply(e.target.value)}
                  placeholder={t.admin.caseModal.replyPlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <button
                  type="button"
                  disabled={!can('write_cases')}
                  onClick={async () => {
                    await postOperation(
                      { action: 'case_reply', id: caseModalData.case.id, message: caseReply },
                      t.workspace.caseModal.messageSent
                    );
                    setCaseReply('');
                    await openCaseModal(caseModalData.case.id);
                  }}
                  className="w-full rounded-lg bg-[#081121] py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-40 cursor-pointer transition"
                >
                  {t.admin.caseModal.sendBtn}
                </button>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-amber-700">
                  {t.admin.caseModal.privateNoteTitle}
                </div>
                <input
                  type="text"
                  value={caseNote}
                  onChange={(e) => setCaseNote(e.target.value)}
                  placeholder={t.admin.caseModal.privateNotePlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  disabled={!can('write_cases')}
                  onClick={async () => {
                    await postOperation(
                      { action: 'case_note', id: caseModalData.case.id, message: caseNote },
                      t.staff.caseModal.saveNoteBtn
                    );
                    setCaseNote('');
                    await openCaseModal(caseModalData.case.id);
                  }}
                  className="w-full rounded-lg border border-amber-200 bg-amber-50 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                >
                  {t.admin.caseModal.saveNoteBtn}
                </button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#0B4EA2]">
                  {t.admin.caseModal.filingTitle}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={subPlatform}
                    onChange={(e) => setSubPlatform(e.target.value)}
                    placeholder={caseModalData.case.platform}
                    className="rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  />
                  <input
                    type="text"
                    value={subRef}
                    onChange={(e) => setSubRef(e.target.value)}
                    placeholder={t.admin.caseModal.refPlaceholder}
                    className="rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  />
                </div>
                <input
                  type="text"
                  value={subSummary}
                  onChange={(e) => setSubSummary(e.target.value)}
                  placeholder={t.admin.caseModal.filingNotePlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <button
                  type="button"
                  disabled={!can('write_cases')}
                  onClick={async () => {
                    await postOperation(
                      {
                        action: 'case_submission',
                        id: caseModalData.case.id,
                        platform: subPlatform || caseModalData.case.platform,
                        external_reference: subRef,
                        response_summary: subSummary,
                      },
                      t.staff.caseModal.submissionSaved
                    );
                    setSubRef('');
                    setSubSummary('');
                    await openCaseModal(caseModalData.case.id);
                  }}
                  className="rounded-lg bg-[#081121] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-40 cursor-pointer transition"
                >
                  {t.admin.caseModal.saveFilingBtn}
                </button>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-emerald-700">
                    {t.admin.caseModal.verifyTitle}
                  </div>
                  {can('write_cases') && (
                    <button
                      type="button"
                      disabled={urlCheckBusy}
                      onClick={() =>
                        handleRunLiveUrlCheck(
                          caseModalData.case.id,
                          caseModalData.case.source_url
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#0E7490]/25 bg-[#0E7490]/[0.06] px-3 py-1 text-xs font-semibold text-[#0E7490] hover:bg-[#0E7490]/10 disabled:opacity-60 cursor-pointer"
                    >
                      <Globe2 className="h-3.5 w-3.5" />
                      <span>
                        {urlCheckBusy ? t.staff.caseModal.checkingUrl : t.staff.caseModal.runUrlCheck}
                      </span>
                    </button>
                  )}
                </div>
                {urlCheckDiagnostic && (
                  <div
                    dir="ltr"
                    className="rounded-lg border border-[#0B4EA2]/25 bg-white px-3 py-2 font-mono text-[11px] text-slate-700 text-start"
                  >
                    {urlCheckDiagnostic}
                  </div>
                )}
                <select
                  value={verResult}
                  onChange={(e) => setVerResult(e.target.value)}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                >
                  <option value="confirmed_removed">{translateStatus('confirmed_removed', lang)}</option>
                  <option value="still_accessible">{translateStatus('still_accessible', lang)}</option>
                  <option value="redirected">{translateStatus('redirected', lang)}</option>
                </select>
                <input
                  type="text"
                  value={verNotes}
                  onChange={(e) => setVerNotes(e.target.value)}
                  placeholder={t.admin.caseModal.verifyNotePlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <button
                  type="button"
                  disabled={!can('write_cases')}
                  onClick={async () => {
                    await postOperation(
                      {
                        action: 'case_verification',
                        id: caseModalData.case.id,
                        result: verResult,
                        checked_url: caseModalData.case.source_url,
                        notes: verNotes,
                      },
                      t.staff.caseModal.verifySaved
                    );
                    setVerNotes('');
                    await openCaseModal(caseModalData.case.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{t.admin.caseModal.saveVerifyBtn}</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">
                {t.admin.caseModal.evidenceTitle(caseModalData.evidence.length)}
              </div>
              {caseModalData.evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 text-xs border-b border-slate-200/80 pb-2 last:border-b-0"
                >
                  <span className="flex items-center gap-2 font-medium text-[#081121]">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#0B4EA2]" />
                    <span>{ev.title}</span>
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] font-medium text-emerald-700" dir="ltr">
                      {ev.sha256_preview}
                    </span>
                    {ev.has_encrypted_file && (
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadEvidence(
                            caseModalData.case.id,
                            ev.id,
                            ev.file_name || `${ev.id}.bin`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/[0.06] cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        <span>{t.common.download}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {caseModalData && noticeModalOpen && (
        <Suspense fallback={null}>
          <TakedownNoticeModal
            lang={lang}
            caseItem={caseModalData.case}
            onClose={() => setNoticeModalOpen(false)}
            onRecordSubmission={async ({
              platform,
              submission_channel,
              external_reference,
              response_summary,
            }) => {
              await postOperation(
                {
                  action: 'case_submission',
                  id: caseModalData.case.id,
                  platform,
                  submission_channel,
                  external_reference,
                  response_summary,
                },
                t.staff.caseModal.noticeRecorded(caseModalData.case.case_number)
              );
              await openCaseModal(caseModalData.case.id);
            }}
          />
        </Suspense>
      )}

      {/* Support Ticket Modal */}
      {ticketModalData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081121]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#081121]/20 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200/90 pb-3.5">
              <div>
                <div className="text-xs font-semibold text-[#0B4EA2]">
                  <span className="font-mono" dir="ltr">
                    {ticketModalData.ticket_number}
                  </span>{' '}
                  · {ticketModalData.organization_name}
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#081121]">
                  {ticketModalData.subject}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setTicketModalData(null)}
                className="rounded-lg border border-slate-200/90 p-1 text-slate-500 hover:text-[#081121] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {ticketModalData.messages.map((m: any) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    m.visibility === 'internal'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-slate-200/90 bg-[#F7F9FC] text-slate-800'
                  }`}
                >
                  <div className="text-[11px] text-slate-500">
                    {translateRole(m.sender_role, lang)} ({m.visibility || 'customer'}) ·{' '}
                    <span className="font-mono" dir="ltr">
                      {m.sender_email}
                    </span>
                  </div>
                  <p className="mt-1">{m.message}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 border-t border-slate-200/90 pt-4">
              <div className="space-y-2">
                <input
                  type="text"
                  value={ticketReply}
                  onChange={(e) => setTicketReply(e.target.value)}
                  placeholder={t.admin.ticketModal.replyPlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await postOperation(
                      { action: 'support_reply', id: ticketModalData.id, message: ticketReply },
                      t.workspace.supportTab.replyPosted
                    );
                    setTicketReply('');
                    await openTicketModal(ticketModalData.id);
                  }}
                  className="w-full rounded-lg bg-[#081121] py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] cursor-pointer transition"
                >
                  {t.admin.ticketModal.sendReply}
                </button>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={ticketNote}
                  onChange={(e) => setTicketNote(e.target.value)}
                  placeholder={t.admin.ticketModal.notePlaceholder}
                  className="w-full rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-amber-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await postOperation(
                      { action: 'support_note', id: ticketModalData.id, message: ticketNote },
                      t.staff.caseModal.saveNoteBtn
                    );
                    setTicketNote('');
                    await openTicketModal(ticketModalData.id);
                  }}
                  className="w-full rounded-lg border border-amber-200 bg-amber-50 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  {t.admin.ticketModal.saveNote}
                </button>
              </div>

              <div className="space-y-2">
                <select
                  value={ticketStatus}
                  onChange={(e) => setTicketStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                >
                  <option value="open">{translateStatus('open', lang)}</option>
                  <option value="in_progress">{translateStatus('in_progress', lang)}</option>
                  <option value="waiting_customer">{translateStatus('waiting_customer', lang)}</option>
                  <option value="resolved">{translateStatus('resolved', lang)}</option>
                  <option value="closed">{translateStatus('closed', lang)}</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await postOperation(
                      { action: 'support_status', id: ticketModalData.id, status: ticketStatus },
                      translateStatus(ticketStatus, lang)
                    );
                    await openTicketModal(ticketModalData.id);
                  }}
                  className="w-full rounded-lg bg-[#081121] py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] cursor-pointer transition"
                >
                  {t.admin.ticketModal.saveStatus}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <QuickJumpModal
        open={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
        lang={lang}
        sections={[
          ...visibleNavGroups.map((item) => ({
            id: item.id,
            label: item.label,
            onSelect: () => {
              setView(item.id);
              setSearchTerm('');
            },
          })),
          {
            id: 'staff-console',
            label: t.admin.openStaffConsole,
            onSelect: () => onNavigate('/staff'),
          },
        ]}
        cases={cases.map((c) => ({
          id: c.id,
          case_number: c.case_number,
          title: c.title,
          platform: c.platform,
          status: c.status,
          onSelect: () => {
            setView('cases');
            openCaseModal(c.id);
          },
        }))}
      />

      {receiptPreviewFile && (
        <Suspense fallback={null}>
          <FilePreviewModal
            isOpen={Boolean(receiptPreviewFile)}
            file={receiptPreviewFile}
            onClose={handleCloseReceiptPreview}
            lang={lang}
          />
        </Suspense>
      )}
    </div>
  );
}
