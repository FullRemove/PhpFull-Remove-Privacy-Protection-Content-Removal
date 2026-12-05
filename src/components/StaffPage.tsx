import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Globe2,
  Inbox,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  PORTAL_TRANSLATIONS,
  translateActionLabel,
  translateRole,
  translateSlaLabel,
  translateStatus,
} from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch, clearAuthToken } from '../lib/authClient';
import {
  buildSingleCaseCertificateData,
  buildStaffQueueCsv,
  checkStaffProcessingPaymentGate,
  computeCaseSla,
  computePlatformAnalyticsBreakdown,
  evaluateCaseWorkflowPipeline,
  filterAndSortCases,
  filterStaffCasesQueue,
  formatFileSizeLabel,
  getNextCaseActions,
  normalizeKycStatus,
  type AuditActivitySummaryStats,
  type AuditDailyActivityPoint,
  type CaseWorkflowSummary,
  type InquiryRecord,
  type InvoiceRecord,
  type KycVerificationStatus,
  type PaymentSubmission,
  type ProtectionCase,
  type StaffAuditEntryRecord,
  type StaffQueueStatusFilter,
} from '../lib/caseLogic';
import { triggerBlobDownload } from '../lib/downloadFile';
import { canManageClinicWallets, type ClinicWalletConfig } from '../lib/paymentLinks';
import { BrandLogoMark } from './BrandLogoMark';
import { CaseWorkflowPipeline } from './CaseWorkflowPipeline';
import { ClinicWalletSettingsCard } from './ClinicWalletSettingsCard';
import { PayLinksPanel } from './PayLinksPanel';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';
import { QuickJumpModal } from './QuickJumpModal';

const AuditActivityChartSection = lazy(() =>
  import('./AuditActivityChartSection').then((m) => ({ default: m.AuditActivityChartSection }))
);
const TakedownNoticeModal = lazy(() =>
  import('./TakedownNoticeModal').then((m) => ({ default: m.TakedownNoticeModal }))
);

interface StaffPageProps {
  onNavigate: (path: string) => void;
  lang?: LangCode;
  onChangeLang?: (lang: LangCode) => void;
}

type StaffTab = 'cases' | 'inquiries' | 'billing' | 'team';

interface CustomerKycSummary {
  email: string;
  full_name: string;
  kyc_status: KycVerificationStatus;
  kyc_note?: string;
  kyc_reviewed_by?: string | null;
  kyc_reviewed_at?: string | null;
  id_document_name?: string;
  has_id_document_file?: boolean;
  id_document_mime?: string | null;
  id_document_size_bytes?: number | null;
  face_photo_name?: string;
  has_face_photo_file?: boolean;
  face_photo_mime?: string | null;
  face_photo_size_bytes?: number | null;
}

interface StaffWorkspaceData {
  organization: { name: string };
  current_role: string;
  user: { email: string; name: string };
  totals: { total: number; open: number; needs_information: number; resolved: number };
  cases: ProtectionCase[];
  invoices?: InvoiceRecord[];
  payments?: PaymentSubmission[];
  inquiries: InquiryRecord[];
  staff: { id: string; email: string; display_name: string; role: string; status: string }[];
  invitations: { id: string; invited_email: string; role: string; expires_at: string }[];
  customer_kyc?: Record<string, CustomerKycSummary>;
}

function slaColor(health: string): string {
  if (health === 'overdue') return 'text-rose-700';
  if (health === 'due_soon') return 'text-amber-700';
  if (health === 'completed') return 'text-emerald-700';
  return 'text-[#0B4EA2]';
}

function statusColor(status: string): string {
  if (['resolved', 'closed', 'converted', 'confirmed_removed', 'action_taken'].includes(status)) {
    return 'text-emerald-700';
  }
  if (['rejected', 'disputed'].includes(status)) {
    return 'text-rose-700';
  }
  if (['needs_information', 'new'].includes(status)) {
    return 'text-amber-700';
  }
  if (['reviewing', 'submitted_to_platform', 'under_review'].includes(status)) {
    return 'text-[#0B4EA2]';
  }
  return 'text-slate-600';
}

export function StaffPage({
  onNavigate,
  lang = 'en',
  onChangeLang,
}: StaffPageProps) {
  const [tab, setTab] = useState<StaffTab>('cases');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<StaffWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StaffQueueStatusFilter>('all');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'case_az' | 'status' | 'sla_urgent'>('newest');
  const [onlyAssignedToMe, setOnlyAssignedToMe] = useState(false);
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);

  // Modal Workbench Forms
  const [actionNote, setActionNote] = useState('');
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [kycNote, setKycNote] = useState('');
  const [kycBusy, setKycBusy] = useState(false);
  const [subPlatform, setSubPlatform] = useState('');
  const [subChannel, setSubChannel] = useState('platform_portal');
  const [subRef, setSubRef] = useState('');
  const [subSummary, setSubSummary] = useState('');
  const [verResult, setVerResult] = useState('confirmed_removed');
  const [verUrl, setVerUrl] = useState('');
  const [verNotes, setVerNotes] = useState('');
  const [urlCheckBusy, setUrlCheckBusy] = useState(false);
  const [urlCheckDiagnostic, setUrlCheckDiagnostic] = useState('');

  // Invite form
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<'admin' | 'analyst' | 'viewer'>('analyst');

  // 30-day audit_logs D3 activity chart & entries state
  const [auditDays, setAuditDays] = useState<AuditDailyActivityPoint[]>([]);
  const [auditEntries, setAuditEntries] = useState<StaffAuditEntryRecord[]>([]);
  const [auditSummary, setAuditSummary] = useState<AuditActivitySummaryStats | null>(null);
  const [auditCategories, setAuditCategories] = useState<string[]>([]);
  const [auditCategory, setAuditCategory] = useState<string>('all');
  const [auditLoading, setAuditLoading] = useState<boolean>(true);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [staffWallets, setStaffWallets] = useState<ClinicWalletConfig | null>(null);
  const [staffBillingSummary, setStaffBillingSummary] = useState<{
    unpaidInvoices: number;
    pendingLinks: number;
    paidLinks: number;
  }>({ unpaidInvoices: 0, pendingLinks: 0, paidLinks: 0 });

  const t = PORTAL_TRANSLATIONS[lang];
  const langRef = useRef<LangCode>(lang);
  langRef.current = lang;
  const auditCategoryRef = useRef<string>(auditCategory);
  auditCategoryRef.current = auditCategory;

  const loadAuditActivity = useCallback(
    async (categoryOverride?: string) => {
      const targetCategory = categoryOverride ?? auditCategoryRef.current;
      setAuditLoading(true);
      setAuditError(null);
      try {
        const res = await authFetch(
          `/api/staff/audit-activity.php?days=30&category=${encodeURIComponent(targetCategory)}`
        );
        if (res.status === 401 || res.status === 403) {
          onNavigate('/login');
          return;
        }
        if (!res.ok) {
          setAuditError(PORTAL_TRANSLATIONS[langRef.current].staff.auditActivity.errorText);
          return;
        }
        const json = (await res.json()) as {
          days?: AuditDailyActivityPoint[];
          entries?: StaffAuditEntryRecord[];
          summary?: AuditActivitySummaryStats;
          categories?: string[];
        };
        setAuditDays(Array.isArray(json.days) ? json.days : []);
        setAuditEntries(Array.isArray(json.entries) ? json.entries : []);
        setAuditSummary(json.summary ?? null);
        if (Array.isArray(json.categories)) {
          setAuditCategories(json.categories);
        }
      } catch {
        setAuditError(PORTAL_TRANSLATIONS[langRef.current].staff.auditActivity.errorText);
      } finally {
        setAuditLoading(false);
      }
    },
    [onNavigate]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/staff/workspace.php');
      if (res.status === 401 || res.status === 403) {
        onNavigate('/login');
        return;
      }
      const json = (await res.json()) as StaffWorkspaceData;
      setData(json);
      void loadAuditActivity(auditCategoryRef.current);
    } catch {
      setBanner({ kind: 'error', text: PORTAL_TRANSLATIONS[langRef.current].staff.loadError });
    } finally {
      setLoading(false);
    }
  }, [loadAuditActivity, onNavigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadAuditActivity(auditCategory);
  }, [auditCategory, loadAuditActivity]);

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

  const isReadOnly = data?.current_role === 'viewer';

  const visibleCases = useMemo(() => {
    if (!data) return [];
    const filtered = filterStaffCasesQueue(data.cases, {
      query,
      statusFilter,
      assigneeEmail: onlyAssignedToMe ? data.user.email : undefined,
    });
    return filterAndSortCases(filtered, '', sort);
  }, [data, onlyAssignedToMe, query, sort, statusFilter]);

  const queuePulse = useMemo(
    () => computePlatformAnalyticsBreakdown(data?.cases || []),
    [data?.cases]
  );

  const auditActorDisplayNames = useMemo(() => {
    const map: Record<string, string> = {};
    if (!data) return map;
    if (data.user?.email && data.user?.name) {
      map[data.user.email.toLowerCase()] = data.user.name;
    }
    for (const s of data.staff || []) {
      if (s.email && s.display_name) {
        map[s.email.toLowerCase()] = s.display_name;
      }
    }
    for (const c of data.cases || []) {
      if (c.customer_email && c.customer_name && !map[c.customer_email.toLowerCase()]) {
        map[c.customer_email.toLowerCase()] = c.customer_name;
      }
    }
    return map;
  }, [data]);

  const workflowByCaseId = useMemo(() => {
    const map: Record<string, CaseWorkflowSummary> = {};
    const cases = data?.cases || [];
    const invoices = data?.invoices || [];
    const payments = data?.payments || [];
    for (const c of cases) {
      map[c.id] = evaluateCaseWorkflowPipeline(c, invoices, payments);
    }
    return map;
  }, [data?.cases, data?.invoices, data?.payments]);

  const selectedCase = useMemo(
    () => data?.cases.find((c) => c.id === selectedCaseId) || null,
    [data, selectedCaseId]
  );

  const selectedCaseWorkflow = useMemo(
    () =>
      selectedCase
        ? workflowByCaseId[selectedCase.id] ||
          evaluateCaseWorkflowPipeline(selectedCase, data?.invoices || [], data?.payments || [])
        : null,
    [selectedCase, workflowByCaseId, data?.invoices, data?.payments]
  );

  const visibleCaseIds = useMemo(() => visibleCases.map((c) => c.id), [visibleCases]);
  const allVisibleSelected =
    visibleCaseIds.length > 0 && visibleCaseIds.every((id) => selectedCaseIds.includes(id));

  const toggleSelectCase = (caseId: string) => {
    setSelectedCaseIds((prev) =>
      prev.includes(caseId) ? prev.filter((id) => id !== caseId) : [...prev, caseId]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedCaseIds((prev) => prev.filter((id) => !visibleCaseIds.includes(id)));
    } else {
      setSelectedCaseIds((prev) => Array.from(new Set([...prev, ...visibleCaseIds])));
    }
  };

  const runBulkAction = async (action: 'assign_self' | 'start_review' | 'toggle_monitor') => {
    if (selectedCaseIds.length === 0 || isReadOnly) return;
    setBulkBusy(true);
    try {
      const res = await authFetch('/api/staff/cases-bulk-action.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedCaseIds, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', text: json.error || t.staff.loadError });
        return;
      }
      setBanner({
        kind: 'success',
        text: t.enhancements.queueFilters.bulkUpdated(json.updated_count ?? selectedCaseIds.length),
      });
      setSelectedCaseIds([]);
      await loadData();
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportStaffCsv = () => {
    if (visibleCases.length === 0) return;
    const csv = buildStaffQueueCsv(visibleCases);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `full-remove-staff-queue-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleRunWatchlistSweep = async () => {
    if (isReadOnly || sweepBusy) return;
    setSweepBusy(true);
    setBanner(null);
    try {
      const res = await authFetch('/api/staff/watchlist-sweep.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', text: json.error || t.staff.loadError });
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
      await loadData();
    } catch {
      setBanner({ kind: 'error', text: t.staff.loadError });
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
      setBanner({ kind: 'error', text: t.staff.loadError });
    }
  };

  const handleSignOut = async () => {
    await authFetch('/api/auth/signout.php', { method: 'POST' });
    clearAuthToken();
    onNavigate('/');
  };

  const runCaseAction = async (
    action: string,
    message?: string,
    extra: Record<string, unknown> = {}
  ) => {
    if (!selectedCase) return;
    const res = await authFetch(`/api/staff/case-action.php?id=${encodeURIComponent(selectedCase.id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, message, ...extra }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner({ kind: 'error', text: json.error || t.staff.loadError });
      return;
    }
    setActionNote('');
    setReplyText('');
    setInternalNote('');
    setBanner({ kind: 'success', text: json.message || t.staff.inquiriesTable.updatedToast });
    await loadData();
  };

  const handleRunLiveUrlCheck = async () => {
    if (!selectedCase) return;
    setUrlCheckBusy(true);
    setUrlCheckDiagnostic('');
    try {
      const res = await authFetch(`/api/staff/case-check-url.php?id=${encodeURIComponent(selectedCase.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checked_url: verUrl.trim() || selectedCase.source_url }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', text: json.error || t.staff.loadError });
        return;
      }
      setUrlCheckDiagnostic(json.diagnostic_note || '');
      setBanner({
        kind: 'success',
        text: `${translateStatus(json.verification.result, lang)} — ${json.diagnostic_note}`,
      });
      await loadData();
    } finally {
      setUrlCheckBusy(false);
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
        setBanner({ kind: 'error', text: t.staff.loadError });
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
      setBanner({ kind: 'error', text: t.staff.loadError });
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
        setBanner({ kind: 'error', text: t.staff.loadError });
        return;
      }
      const blob = await res.blob();
      triggerBlobDownload(blob, fallbackName || `${slot}.bin`);
    } catch {
      setBanner({ kind: 'error', text: t.staff.loadError });
    }
  };

  const handleReviewCustomerKyc = async (
    customerEmail: string,
    kycStatus: KycVerificationStatus
  ) => {
    if (isReadOnly || kycBusy) return;
    setKycBusy(true);
    setBanner(null);
    try {
      const res = await authFetch('/api/staff/kyc-review.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customerEmail,
          kyc_status: kycStatus,
          kyc_note: kycNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', text: json.error || t.staff.loadError });
        return;
      }
      setKycNote('');
      setBanner({
        kind: 'success',
        text: t.staff.caseModal.kycUpdatedToast(t.workspace.accountTab.kycStatuses[kycStatus]),
      });
      await loadData();
    } catch {
      setBanner({ kind: 'error', text: t.staff.loadError });
    } finally {
      setKycBusy(false);
    }
  };

  const handleAddSubmission = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    const res = await authFetch(`/api/staff/case-submissions.php?id=${encodeURIComponent(selectedCase.id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform: subPlatform || selectedCase.platform,
        submission_channel: subChannel,
        status: 'submitted',
        external_reference: subRef,
        response_summary: subSummary,
      }),
    });
    if (res.ok) {
      setSubRef('');
      setSubSummary('');
      setBanner({ kind: 'success', text: t.staff.caseModal.submissionSaved });
      await loadData();
    }
  };

  const handleAddVerification = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    const res = await authFetch(`/api/staff/case-verifications.php?id=${encodeURIComponent(selectedCase.id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        result: verResult,
        checked_url: verUrl || selectedCase.source_url,
        notes: verNotes,
      }),
    });
    if (res.ok) {
      setVerNotes('');
      setBanner({ kind: 'success', text: t.staff.caseModal.verifySaved });
      await loadData();
    }
  };

  const handleInquiryAction = async (
    inqId: string,
    action: 'mark_reviewed' | 'convert_to_case' | 'archive'
  ) => {
    const res = await authFetch(`/api/staff/inquiry-action.php?id=${encodeURIComponent(inqId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner({ kind: 'error', text: json.error || t.staff.loadError });
      return;
    }
    if (action === 'convert_to_case' && json.case) {
      setBanner({
        kind: 'success',
        text: t.staff.inquiriesTable.convertedToast(json.case.case_number),
      });
      setTab('cases');
      setSelectedCaseId(json.case.id);
    } else {
      setBanner({ kind: 'success', text: t.staff.inquiriesTable.updatedToast });
    }
    await loadData();
  };

  const handleInviteStaff = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/staff/invitations.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: invEmail, role: invRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner({ kind: 'error', text: json.error || t.staff.loadError });
      return;
    }
    setInvEmail('');
    setBanner({
      kind: 'success',
      text: t.staff.teamTab.invitedToast(json.invitation.invited_email),
    });
    await loadData();
  };

  const handleRoleUpdate = async (id: string, payload: { role?: string; action?: string }) => {
    await authFetch(`/api/staff/team-role.php?id=${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await loadData();
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#081121] flex">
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
              <BrandLogoMark size="sm" tone="light" label={t.staff.brandTitle} />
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
            <div className="text-[11px] font-semibold text-[#0E7490]">
              {t.staff.consoleLabel} · {translateRole(data?.current_role || 'analyst', lang)}
            </div>
            <div className="mt-1 truncate text-xs font-semibold text-[#081121]">
              {data?.user.name || t.staff.consoleLabel}
            </div>
            <div className="truncate font-mono text-[11px] text-slate-500" dir="ltr">
              {data?.user.email || ''}
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {[
              { id: 'cases' as const, label: t.staff.nav.cases, icon: Briefcase, count: data?.totals.open },
              {
                id: 'inquiries' as const,
                label: t.staff.nav.inquiries,
                icon: Inbox,
                count: data?.inquiries.filter((i) => !i.status || i.status === 'new').length,
              },
              { id: 'billing' as const, label: t.staff.nav.billing, icon: QrCode },
              { id: 'team' as const, label: t.staff.nav.team, icon: Users, count: data?.staff.length },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#081121] text-white font-semibold'
                      : 'text-slate-600 hover:bg-[#EEF2F7]/80 hover:text-[#081121]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#7DD3FC]' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-[#7DD3FC]' : 'text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200/80 p-3 space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('/platform-ops')}
            className="flex w-full items-center justify-between rounded-xl border border-[#0B4EA2]/20 bg-[#EEF2F7]/80 px-3 py-2 text-xs font-semibold text-[#0B4EA2] hover:bg-[#EEF2F7] transition cursor-pointer"
          >
            <span>{t.staff.openCentralAdmin}</span>
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/workspace')}
            className="w-full rounded-xl border border-slate-200/90 px-3 py-2 text-start text-xs font-medium text-[#081121] hover:bg-[#F7F9FC] transition cursor-pointer"
          >
            {t.staff.backToWorkspace}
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

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.workspace.openMenu}
              className="rounded-lg border border-slate-200/90 p-1.5 text-slate-600 hover:text-[#081121] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden sm:inline text-slate-400">{t.staff.breadcrumbRoot}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="truncate font-semibold text-[#081121]">
                {tab === 'cases'
                  ? t.staff.nav.cases
                  : tab === 'inquiries'
                    ? t.staff.nav.inquiries
                    : tab === 'billing'
                      ? t.staff.nav.billing
                      : t.staff.nav.team}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="staff-quick-jump-btn"
              onClick={() => setQuickJumpOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-white hover:text-[#081121] transition cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#0B4EA2]" />
              <span className="hidden md:inline">{t.enhancements.quickJump.buttonLabel}</span>
              <kbd
                dir="ltr"
                className="hidden sm:inline rounded border border-slate-200/90 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
              >
                ⌘K
              </kbd>
            </button>
            <PWAInstallButton lang={lang} compact />
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChange={onChangeLang} />}
            <button
              type="button"
              onClick={() => onNavigate('/platform-ops')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#081121] px-3 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer whitespace-nowrap"
            >
              <span>{t.staff.openCentralAdmin}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#7DD3FC] rtl:-scale-x-100" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1240px] w-full mx-auto space-y-6">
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

          {loading && !data ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-xs text-slate-500">
              {t.staff.loadingText}
            </div>
          ) : (
            data && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-200/80">
                  {[
                    { label: t.staff.kpis.total, value: data.totals.total },
                    { label: t.staff.kpis.open, value: data.totals.open },
                    { label: t.staff.kpis.waitingClient, value: data.totals.needs_information },
                    { label: t.staff.kpis.resolved, value: data.totals.resolved },
                  ].map((k) => (
                    <div
                      key={k.label}
                      className="bg-white p-5 transition-colors duration-150 hover:bg-[#F7F9FC]"
                    >
                      <div className="text-xs font-medium text-slate-500">{k.label}</div>
                      <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#081121]">
                        {k.value}
                      </div>
                    </div>
                  ))}
                </div>

                {tab === 'cases' && (
                  <div className="space-y-6">
                    <Suspense
                      fallback={
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-xs text-slate-500">
                          {t.staff.auditActivity.loading}
                        </div>
                      }
                    >
                      <AuditActivityChartSection
                        days={auditDays}
                        summary={auditSummary}
                        entries={auditEntries}
                        actorDisplayNames={auditActorDisplayNames}
                        categories={auditCategories}
                        selectedCategory={auditCategory}
                        onChangeCategory={setAuditCategory}
                        loading={auditLoading}
                        error={auditError}
                        onRefresh={() => loadAuditActivity(auditCategory)}
                        labels={t.staff.auditActivity}
                      />
                    </Suspense>

                    <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-4 text-slate-600">
                        <span>
                          {t.enhancements.analytics.slaCompliance}:{' '}
                          <strong className="font-mono tabular-nums text-emerald-700">
                            {queuePulse.slaCompliancePercent}%
                          </strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>
                          {t.enhancements.analytics.watchedLinks}:{' '}
                          <strong className="font-mono tabular-nums text-[#0B4EA2]">
                            {queuePulse.watchedCount}
                          </strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>
                          {t.enhancements.analytics.overdueCases}:{' '}
                          <strong
                            className={`font-mono tabular-nums ${
                              queuePulse.overdueCount > 0 ? 'text-rose-700' : 'text-[#081121]'
                            }`}
                          >
                            {queuePulse.overdueCount}
                          </strong>
                        </span>
                      </div>
                      {!isReadOnly && (
                        <button
                          type="button"
                          data-testid="staff-watchlist-sweep-btn"
                          disabled={sweepBusy || queuePulse.watchedCount === 0}
                          onClick={handleRunWatchlistSweep}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-45 cursor-pointer"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${sweepBusy ? 'animate-spin' : ''}`} />
                          <span>
                            {sweepBusy
                              ? t.enhancements.watchlistSweep.runningBtn
                              : `${t.enhancements.watchlistSweep.runBtn} (${queuePulse.watchedCount})`}
                          </span>
                        </button>
                      )}
                    </div>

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
                        const active = statusFilter === filterKey;
                        return (
                          <button
                            key={filterKey}
                            type="button"
                            data-testid={`staff-status-filter-${filterKey}`}
                            onClick={() => setStatusFilter(filterKey)}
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
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={t.staff.filters.searchPlaceholder}
                          className="w-full sm:w-80 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs text-[#081121] placeholder:text-slate-400 outline-none focus:border-[#0B4EA2]"
                        />
                        <button
                          type="button"
                          onClick={() => setOnlyAssignedToMe((v) => !v)}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                            onlyAssignedToMe
                              ? 'border-[#081121] bg-[#081121] text-white'
                              : 'border-slate-200/90 bg-white text-slate-600 hover:text-[#081121]'
                          }`}
                        >
                          {t.staff.filters.assignedToMe}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          data-testid="staff-sort-select"
                          value={sort}
                          onChange={(e) =>
                            setSort(
                              e.target.value as
                                | 'newest'
                                | 'oldest'
                                | 'case_az'
                                | 'status'
                                | 'sla_urgent'
                            )
                          }
                          className="rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4EA2]"
                        >
                          <option value="newest">{t.staff.filters.sortNewest}</option>
                          <option value="sla_urgent">{t.enhancements.queueFilters.sortUrgentSla}</option>
                          <option value="oldest">{t.staff.filters.sortOldest}</option>
                          <option value="case_az">{t.staff.filters.sortCaseAz}</option>
                          <option value="status">{t.staff.filters.sortStatus}</option>
                        </select>
                        <button
                          type="button"
                          data-testid="staff-export-csv-btn"
                          disabled={visibleCases.length === 0}
                          onClick={handleExportStaffCsv}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:text-[#081121] disabled:opacity-45 cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{t.enhancements.queueFilters.exportCsv}</span>
                        </button>
                      </div>
                    </div>

                    {selectedCaseIds.length > 0 && !isReadOnly && (
                      <div
                        data-testid="staff-bulk-bar"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#081121] bg-[#081121] px-4 py-3 text-white shadow-sm"
                      >
                        <span className="text-xs font-semibold text-[#7DD3FC]">
                          {t.enhancements.queueFilters.selectedCount(selectedCaseIds.length)}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={bulkBusy}
                            data-testid="staff-bulk-assign-btn"
                            onClick={() => runBulkAction('assign_self')}
                            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#081121] hover:bg-[#F7F9FC] disabled:opacity-50 transition cursor-pointer"
                          >
                            {t.enhancements.queueFilters.assignMe}
                          </button>
                          <button
                            type="button"
                            disabled={bulkBusy}
                            data-testid="staff-bulk-review-btn"
                            onClick={() => runBulkAction('start_review')}
                            className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50 transition cursor-pointer"
                          >
                            {t.enhancements.queueFilters.startReview}
                          </button>
                          <button
                            type="button"
                            disabled={bulkBusy}
                            data-testid="staff-bulk-watch-btn"
                            onClick={() => runBulkAction('toggle_monitor')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50 transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{t.enhancements.queueFilters.toggleWatch}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCaseIds([])}
                            className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                          >
                            {t.enhancements.queueFilters.clearSelection}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                            {!isReadOnly && (
                              <th className="ps-3.5 pe-2 py-3.5 w-8">
                                <input
                                  type="checkbox"
                                  aria-label={t.enhancements.queueFilters.selectAll}
                                  checked={allVisibleSelected}
                                  onChange={toggleSelectAllVisible}
                                  className="h-3.5 w-3.5 accent-[#081121] cursor-pointer"
                                />
                              </th>
                            )}
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.staff.casesTable.caseNum}</th>
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.staff.casesTable.client}</th>
                            <th className="px-3.5 py-3.5 text-start">{t.staff.casesTable.title}</th>
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.staff.casesTable.platform}</th>
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.staff.casesTable.owner}</th>
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.workflowPipeline.staffPaymentCol}</th>
                            <th className="px-3.5 py-3.5 text-start whitespace-nowrap">{t.staff.casesTable.status}</th>
                            <th className="px-3.5 py-3.5 text-end whitespace-nowrap">{t.staff.casesTable.response}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {visibleCases.map((c) => {
                            const sla = computeCaseSla(c);
                            const isChecked = selectedCaseIds.includes(c.id);
                            const wf = workflowByCaseId[c.id];
                            return (
                              <tr
                                key={c.id}
                                onClick={() => {
                                  setUrlCheckDiagnostic('');
                                  setSelectedCaseId(c.id);
                                }}
                                className={`hover:bg-[#F7F9FC] cursor-pointer transition-colors ${
                                  isChecked ? 'bg-[#EEF2F7]/75' : ''
                                }`}
                              >
                                {!isReadOnly && (
                                  <td
                                    className="ps-3.5 pe-2 py-3.5"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <input
                                      type="checkbox"
                                      aria-label={`${c.case_number}`}
                                      checked={isChecked}
                                      onChange={() => toggleSelectCase(c.id)}
                                      className="h-3.5 w-3.5 accent-[#081121] cursor-pointer"
                                    />
                                  </td>
                                )}
                                <td
                                  className="px-3.5 py-3.5 font-mono font-semibold text-[#0B4EA2] whitespace-nowrap"
                                  dir="ltr"
                                >
                                  {c.case_number}
                                </td>
                                <td className="px-3.5 py-3.5 text-slate-700 whitespace-nowrap">
                                  {c.customer_name}
                                </td>
                                <td
                                  className="px-3.5 py-3.5 font-semibold text-[#081121] max-w-[230px] truncate"
                                  dir="auto"
                                >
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
                                <td className="px-3.5 py-3.5 text-slate-600 whitespace-nowrap">
                                  {c.platform}
                                </td>
                                <td className="px-3.5 py-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap" dir="ltr">
                                  {c.assigned_to || t.common.unassigned}
                                </td>
                                <td
                                  className={`px-3.5 py-3.5 text-xs font-semibold whitespace-nowrap ${
                                    wf?.paymentCleared
                                      ? 'text-emerald-700'
                                      : wf?.paymentPendingReview
                                        ? 'text-amber-700'
                                        : 'text-blue-700'
                                  }`}
                                >
                                  {wf?.paymentCleared
                                    ? t.workflowPipeline.staffPaymentPaid
                                    : wf?.paymentPendingReview
                                      ? t.workflowPipeline.staffPaymentReview
                                      : t.workflowPipeline.staffPaymentDue}
                                </td>
                                <td
                                  className={`px-3.5 py-3.5 text-xs font-semibold whitespace-nowrap ${statusColor(c.status)}`}
                                >
                                  {translateStatus(c.status, lang)}
                                </td>
                                <td
                                  className={`px-3.5 py-3.5 text-end text-xs font-semibold tabular-nums whitespace-nowrap ${slaColor(sla.health)}`}
                                >
                                  {translateSlaLabel(sla, lang)}
                                </td>
                              </tr>
                            );
                          })}
                          {visibleCases.length === 0 && (
                            <tr>
                              <td
                                colSpan={isReadOnly ? 8 : 9}
                                className="px-5 py-8 text-center text-xs text-slate-500"
                              >
                                {t.common.noResults}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    </div>
                  </div>
                )}

                {tab === 'inquiries' && (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                    <table className="w-full text-start text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/80 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                          <th className="px-5 py-3.5 text-start">{t.staff.inquiriesTable.sender}</th>
                          <th className="px-5 py-3.5 text-start">{t.staff.inquiriesTable.topic}</th>
                          <th className="px-5 py-3.5 text-start">{t.staff.inquiriesTable.message}</th>
                          <th className="px-5 py-3.5 text-start">{t.staff.inquiriesTable.status}</th>
                          <th className="px-5 py-3.5 text-end">{t.staff.inquiriesTable.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.inquiries.map((inq) => (
                          <tr key={inq.id} className="hover:bg-[#F7F9FC]">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-[#081121]">{inq.name}</div>
                              <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                                {inq.email} · {inq.language.toUpperCase()}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-slate-700 max-w-[200px]">
                              {inq.interest}
                            </td>
                            <td className="px-5 py-3.5 text-slate-600 max-w-sm">{inq.message}</td>
                            <td
                              className={`px-5 py-3.5 text-xs font-semibold ${statusColor(inq.status || 'new')}`}
                            >
                              {translateStatus(inq.status || 'new', lang)}
                            </td>
                            <td className="px-5 py-3.5 text-end whitespace-nowrap space-x-2">
                              {inq.status !== 'converted' ? (
                                <button
                                  type="button"
                                  onClick={() => handleInquiryAction(inq.id, 'convert_to_case')}
                                  className="rounded-lg bg-[#081121] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                                >
                                  {t.staff.inquiriesTable.convertBtn}
                                </button>
                              ) : (
                                <span className="text-xs font-semibold text-emerald-700">
                                  {t.staff.inquiriesTable.caseOpened}
                                </span>
                              )}
                              {inq.status === 'new' && (
                                <button
                                  type="button"
                                  onClick={() => handleInquiryAction(inq.id, 'mark_reviewed')}
                                  className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#F7F9FC] cursor-pointer"
                                >
                                  {t.staff.inquiriesTable.markReviewed}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {tab === 'billing' && (
                  <div className="space-y-6">
                    {/* Staff Billing & QR Summary Strip */}
                    <div
                      data-testid="staff-billing-summary"
                      className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl border border-slate-200/90 bg-slate-200/80 overflow-hidden"
                    >
                      <div className="bg-white px-5 py-4">
                        <div className="text-xs font-medium text-slate-500">
                          {t.staff.billingSummary.unpaidInvoices}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1 font-mono text-xl font-bold tabular-nums text-[#081121]"
                        >
                          {staffBillingSummary.unpaidInvoices}
                        </div>
                      </div>
                      <div className="bg-white px-5 py-4">
                        <div className="text-xs font-medium text-slate-500">
                          {t.staff.billingSummary.pendingQr}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700"
                        >
                          {staffBillingSummary.pendingLinks}
                        </div>
                      </div>
                      <div className="bg-white px-5 py-4">
                        <div className="text-xs font-medium text-slate-500">
                          {t.staff.billingSummary.settledQr}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700"
                        >
                          {staffBillingSummary.paidLinks}
                        </div>
                      </div>
                      <div className="bg-white px-5 py-4">
                        <div className="text-xs font-medium text-slate-500">
                          {t.staff.billingSummary.configuredWallets}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0E7490]"
                        >
                          {[
                            staffWallets?.zaincash_wallet,
                            staffWallets?.qicard_wallet,
                            staffWallets?.fib_wallet,
                          ].filter((v) => Boolean(v && v.trim())).length}{' '}
                          / 3
                        </div>
                      </div>
                    </div>

                    <ClinicWalletSettingsCard
                      lang={lang}
                      initialWallets={staffWallets}
                      canManage={canManageClinicWallets(data.current_role)}
                      onUpdated={(next) => setStaffWallets(next)}
                      onNotify={(kind, text) => setBanner({ kind, text })}
                    />
                    <PayLinksPanel
                      mode="staff"
                      lang={lang}
                      externalWallets={staffWallets}
                      readOnly={isReadOnly}
                      onWalletsLoaded={(next) => setStaffWallets(next)}
                      onSummaryChange={setStaffBillingSummary}
                      onLinkActivity={() => void loadData()}
                      onNotify={(kind, text) => setBanner({ kind, text })}
                    />
                  </div>
                )}

                {tab === 'team' && (
                  <div className="grid gap-6 lg:grid-cols-12">
                    <form
                      onSubmit={handleInviteStaff}
                      className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4 lg:col-span-4"
                    >
                      <h2 className="font-display text-base font-bold text-[#081121]">
                        {t.staff.teamTab.inviteTitle}
                      </h2>
                      <input
                        type="email"
                        required
                        dir="ltr"
                        value={invEmail}
                        onChange={(e) => setInvEmail(e.target.value)}
                        placeholder={t.staff.teamTab.emailPlaceholder}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white text-start transition"
                      />
                      <select
                        value={invRole}
                        onChange={(e) => setInvRole(e.target.value as 'admin' | 'analyst' | 'viewer')}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white"
                      >
                        <option value="analyst">{translateRole('analyst', lang)}</option>
                        <option value="admin">{translateRole('admin', lang)}</option>
                        <option value="viewer">{translateRole('viewer', lang)}</option>
                      </select>
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-[#081121] py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                      >
                        {t.staff.teamTab.sendInviteBtn}
                      </button>
                    </form>

                    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white lg:col-span-8">
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 bg-[#F7F9FC] text-xs font-semibold text-slate-600">
                            <th className="px-5 py-3.5 text-start">{t.staff.teamTab.member}</th>
                            <th className="px-5 py-3.5 text-start">{t.staff.teamTab.role}</th>
                            <th className="px-5 py-3.5 text-start">{t.staff.teamTab.status}</th>
                            <th className="px-5 py-3.5 text-end">{t.staff.teamTab.manage}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.staff.map((m) => (
                            <tr key={m.id} className="hover:bg-[#F7F9FC]">
                              <td className="px-5 py-3.5">
                                <div className="font-semibold text-[#081121]">{m.display_name}</div>
                                <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                                  {m.email}
                                </div>
                              </td>
                              <td className="px-5 py-3.5 font-semibold text-[#0B4EA2]">
                                {translateRole(m.role, lang)}
                              </td>
                              <td className="px-5 py-3.5 text-slate-600">
                                {translateStatus(m.status, lang)}
                              </td>
                              <td className="px-5 py-3.5 text-end space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleRoleUpdate(m.id, { role: 'admin' })}
                                  className="rounded-lg border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-[#F7F9FC] cursor-pointer"
                                >
                                  {t.staff.teamTab.makeAdmin}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRoleUpdate(m.id, { action: 'suspend' })}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                                >
                                  {t.staff.teamTab.pauseAccess}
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
            )
          )}
        </main>
      </div>

      {/* Staff Case Triage & Submission Modal */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081121]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-[920px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#081121]/20 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0B4EA2]" dir="ltr">
                    {selectedCase.case_number}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-slate-700" dir="ltr">
                    {selectedCase.customer_email}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className={`font-semibold ${statusColor(selectedCase.status)}`}>
                    {translateStatus(selectedCase.status, lang)}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-[#081121]">
                  {selectedCase.title}
                </h2>
                <div className="mt-1 font-mono text-[11px] text-slate-500 break-all" dir="ltr">
                  {selectedCase.source_url}
                </div>
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setSelectedCaseId(null)}
                className="rounded-lg border border-slate-200/90 p-1.5 text-slate-500 hover:bg-[#F7F9FC] hover:text-[#081121] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedCaseWorkflow && (
              <CaseWorkflowPipeline
                summary={selectedCaseWorkflow}
                lang={lang}
                variant="detail"
              />
            )}

            {/* Workflow transitions & Analyst Assignment */}
            <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3">
              {selectedCaseWorkflow && !selectedCaseWorkflow.paymentCleared && (
                <div
                  data-testid="staff-payment-lock-notice"
                  className="rounded-lg border border-amber-200/90 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-900"
                >
                  <div className="font-semibold">
                    {t.workflowPipeline.staffGateBlockedTitle}
                  </div>
                  <p className="mt-0.5 text-amber-800">
                    {selectedCaseWorkflow.paymentPendingReview
                      ? t.workflowPipeline.staffGateBlockedPending
                      : t.workflowPipeline.staffGateBlockedUnpaid(
                          selectedCaseWorkflow.invoiceNumber || selectedCase.case_number
                        )}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
                <div className="text-xs font-semibold text-[#081121]">
                  {t.staff.caseModal.actionsTitle}
                </div>
                <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                  <label className="text-xs text-slate-500" htmlFor="staff-assignee">
                    {t.staff.caseModal.assignedTo}
                  </label>
                  <select
                    id="staff-assignee"
                    value={selectedCase.assigned_to || ''}
                    onChange={(e) => runCaseAction('assign', undefined, { assignee: e.target.value })}
                    className="w-full sm:w-auto min-w-0 max-w-full rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  >
                    <option value="">{t.staff.caseModal.unassignedPool}</option>
                    {data?.staff
                      .filter((s) => s.status === 'active')
                      .map((s) => (
                        <option key={s.id} value={s.email}>
                          {s.display_name} ({s.email})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={isReadOnly}
                    data-testid="staff-toggle-monitor-btn"
                    onClick={() => runCaseAction('toggle_monitor')}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer ${
                      selectedCase.monitoring_enabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      {selectedCase.monitoring_enabled
                        ? t.enhancements.watchlist.pauseBtn
                        : t.enhancements.watchlist.enableBtn}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="staff-certificate-pdf-btn"
                    onClick={() => handleDownloadCaseCertificate(selectedCase)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>{t.enhancements.certificate.downloadBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isReadOnly || !selectedCaseWorkflow?.paymentCleared}
                    title={
                      !selectedCaseWorkflow?.paymentCleared
                        ? t.workflowPipeline.staffGateBlockedTitle
                        : undefined
                    }
                    data-testid="staff-issue-cert-btn"
                    onClick={() => runCaseAction('issue_certificate', actionNote)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{t.enhancements.certificate.issueEmailBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoticeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4EA2]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:bg-[#EEF2F7]/75 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>{t.staff.caseModal.draftNoticeBtn}</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={t.staff.caseModal.actionNotePlaceholder}
                className="w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
              />
              <div className="flex flex-wrap gap-2">
                {getNextCaseActions(selectedCase.status).map((act) => {
                  const gate = checkStaffProcessingPaymentGate(
                    selectedCase,
                    act.action,
                    data?.invoices || [],
                    data?.payments || [],
                    'action'
                  );
                  const isFinish = act.action === 'finish_process';
                  const disabled = isReadOnly || !gate.allowed;
                  return (
                    <button
                      key={act.action}
                      type="button"
                      disabled={disabled}
                      title={!gate.allowed ? gate.error : undefined}
                      data-testid={`staff-action-${act.action}`}
                      onClick={() => runCaseAction(act.action, actionNote)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isFinish
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-[#081121] text-white hover:bg-[#0B4EA2]'
                      }`}
                    >
                      {translateActionLabel(act.action, act.label, lang)}
                    </button>
                  );
                })}
              </div>
              {selectedCaseWorkflow?.paymentCleared &&
                getNextCaseActions(selectedCase.status).some((a) => a.action === 'finish_process') && (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    {t.workflowPipeline.finishProcessHint}
                  </p>
                )}
            </div>

            {/* Two-column Workbench: Platform Submissions + Verification & Evidence */}
            <div className="grid gap-5 lg:grid-cols-2">
              <form
                onSubmit={handleAddSubmission}
                className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3"
              >
                <div className="text-xs font-semibold text-[#081121]">
                  {t.staff.caseModal.logSubmissionTitle}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={subPlatform}
                    onChange={(e) => setSubPlatform(e.target.value)}
                    placeholder={selectedCase.platform}
                    className="rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  />
                  <select
                    value={subChannel}
                    onChange={(e) => setSubChannel(e.target.value)}
                    className="rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                  >
                    <option value="platform_portal">
                      {t.staff.caseModal.channels.platform_portal}
                    </option>
                    <option value="web_form">{t.staff.caseModal.channels.web_form}</option>
                    <option value="email">{t.staff.caseModal.channels.email}</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={subRef}
                  onChange={(e) => setSubRef(e.target.value)}
                  placeholder={t.staff.caseModal.extRefPlaceholder}
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <input
                  type="text"
                  value={subSummary}
                  onChange={(e) => setSubSummary(e.target.value)}
                  placeholder={t.staff.caseModal.subSummaryPlaceholder}
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#081121] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                >
                  {t.staff.caseModal.saveSubmissionBtn}
                </button>
              </form>

              <form
                onSubmit={handleAddVerification}
                className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-emerald-700">
                    {t.staff.caseModal.verifyTitle}
                  </div>
                  <button
                    type="button"
                    disabled={urlCheckBusy}
                    onClick={handleRunLiveUrlCheck}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-white px-3 py-1 text-xs font-semibold text-[#0B4EA2] hover:bg-[#F1F5F9] disabled:opacity-60 cursor-pointer"
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>
                      {urlCheckBusy ? t.staff.caseModal.checkingUrl : t.staff.caseModal.runUrlCheck}
                    </span>
                  </button>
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
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                >
                  <option value="confirmed_removed">{translateStatus('confirmed_removed', lang)}</option>
                  <option value="still_accessible">{translateStatus('still_accessible', lang)}</option>
                  <option value="redirected">{translateStatus('redirected', lang)}</option>
                  <option value="login_required">{translateStatus('login_required', lang)}</option>
                </select>
                <input
                  type="url"
                  dir="ltr"
                  value={verUrl}
                  onChange={(e) => setVerUrl(e.target.value)}
                  placeholder={selectedCase.source_url}
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] text-start"
                />
                <input
                  type="text"
                  value={verNotes}
                  onChange={(e) => setVerNotes(e.target.value)}
                  placeholder={t.staff.caseModal.verNotesPlaceholder}
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{t.staff.caseModal.saveVerifyBtn}</span>
                </button>
              </form>
            </div>

            {/* Evidence Vault preview */}
            <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#081121]">
                {t.staff.caseModal.evidenceTitle(selectedCase.evidence?.length || 0)}
              </div>
              {(selectedCase.evidence || []).map((ev) => (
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
                            selectedCase.id,
                            ev.id,
                            ev.file_name || `${ev.id}.bin`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B4EA2] hover:bg-[#F7F9FC] cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        <span>{t.common.download}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {(!selectedCase.evidence || selectedCase.evidence.length === 0) && (
                <p className="text-xs text-slate-500">{t.staff.caseModal.noEvidence}</p>
              )}
            </div>

            {/* Client KYC Vault & Verification */}
            {(() => {
              const customerEmailKey = String(selectedCase.customer_email || '').trim().toLowerCase();
              const kyc = data?.customer_kyc?.[customerEmailKey];
              const kycStatus = normalizeKycStatus(kyc?.kyc_status);
              const kycStatusTone =
                kycStatus === 'verified'
                  ? 'text-emerald-700'
                  : kycStatus === 'rejected'
                    ? 'text-rose-700'
                    : 'text-amber-700';
              return (
                <div
                  data-testid="staff-case-kyc-section"
                  className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#081121]">
                      {t.staff.caseModal.kycSectionTitle}
                    </div>
                    <span
                      data-testid="staff-kyc-status-badge"
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${kycStatusTone}`}
                    >
                      {kycStatus === 'verified' ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      <span>{t.workspace.accountTab.kycStatuses[kycStatus]}</span>
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x rtl:divide-x-reverse divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/90 bg-white text-xs">
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500">
                          {t.staff.caseModal.kycIdDocLabel}
                        </div>
                        <div className="truncate font-mono text-xs font-medium text-[#081121]" dir="ltr">
                          {kyc?.id_document_name || t.staff.caseModal.kycNoFile}
                        </div>
                        {typeof kyc?.id_document_size_bytes === 'number' &&
                          kyc.id_document_size_bytes > 0 && (
                            <div className="font-mono text-[10px] text-slate-500" dir="ltr">
                              {formatFileSizeLabel(kyc.id_document_size_bytes)}
                            </div>
                          )}
                      </div>
                      {kyc?.has_id_document_file && (
                        <button
                          type="button"
                          data-testid="staff-kyc-id-download"
                          onClick={() =>
                            handleDownloadCustomerKyc(
                              selectedCase.customer_email,
                              'id_document',
                              kyc.id_document_name || 'kyc-id-document'
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-white cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          <span>{t.common.download}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500">
                          {t.staff.caseModal.kycFacePhotoLabel}
                        </div>
                        <div className="truncate font-mono text-xs font-medium text-[#081121]" dir="ltr">
                          {kyc?.face_photo_name || t.staff.caseModal.kycNoFile}
                        </div>
                        {typeof kyc?.face_photo_size_bytes === 'number' &&
                          kyc.face_photo_size_bytes > 0 && (
                            <div className="font-mono text-[10px] text-slate-500" dir="ltr">
                              {formatFileSizeLabel(kyc.face_photo_size_bytes)}
                            </div>
                          )}
                      </div>
                      {kyc?.has_face_photo_file && (
                        <button
                          type="button"
                          data-testid="staff-kyc-face-download"
                          onClick={() =>
                            handleDownloadCustomerKyc(
                              selectedCase.customer_email,
                              'face_photo',
                              kyc.face_photo_name || 'kyc-face-photo'
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-white cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          <span>{t.common.download}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {kyc?.kyc_note && (
                    <div className="rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-[11px] text-slate-600">
                      <span className="font-semibold text-[#081121]">
                        {t.workspace.accountTab.kycReviewedNoteLabel}:{' '}
                      </span>
                      <span>{kyc.kyc_note}</span>
                    </div>
                  )}

                  {!isReadOnly && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        data-testid="staff-kyc-note-input"
                        value={kycNote}
                        onChange={(e) => setKycNote(e.target.value)}
                        placeholder={t.staff.caseModal.kycNotePlaceholder}
                        className="flex-1 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2]"
                      />
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={kycBusy}
                          data-testid="staff-kyc-verify-btn"
                          onClick={() =>
                            handleReviewCustomerKyc(selectedCase.customer_email, 'verified')
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          {t.staff.caseModal.kycVerifyBtn}
                        </button>
                        <button
                          type="button"
                          disabled={kycBusy}
                          data-testid="staff-kyc-reject-btn"
                          onClick={() =>
                            handleReviewCustomerKyc(selectedCase.customer_email, 'rejected')
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                        >
                          {t.staff.caseModal.kycRejectBtn}
                        </button>
                        <button
                          type="button"
                          disabled={kycBusy}
                          data-testid="staff-kyc-pending-btn"
                          onClick={() =>
                            handleReviewCustomerKyc(selectedCase.customer_email, 'pending')
                          }
                          className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#F7F9FC] disabled:opacity-50 cursor-pointer"
                        >
                          {t.staff.caseModal.kycResetPendingBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Messages & Internal Notes */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#081121]">
                  {t.staff.caseModal.replyClientTitle}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">
                    {t.enhancements.quickReplies.heading}
                  </span>
                  {t.enhancements.quickReplies.items.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`staff-quick-reply-${preset.id}`}
                      onClick={() => setReplyText(preset.text)}
                      className="rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0B4EA2] hover:text-[#0B4EA2] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={t.staff.caseModal.replyClientPlaceholder}
                    className="flex-1 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => runCaseAction('reply_customer', replyText)}
                    className="rounded-lg bg-[#081121] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] transition cursor-pointer"
                  >
                    {t.common.send}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-amber-700">
                  {t.staff.caseModal.teamNoteTitle}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                    placeholder={t.staff.caseModal.teamNotePlaceholder}
                    className="flex-1 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2 text-xs text-[#081121] outline-none focus:border-amber-500 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => runCaseAction('internal_note', internalNote)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                  >
                    {t.staff.caseModal.saveNoteBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedCase && noticeModalOpen && (
        <Suspense fallback={null}>
          <TakedownNoticeModal
            lang={lang}
            caseItem={selectedCase}
            onClose={() => setNoticeModalOpen(false)}
            onRecordSubmission={async ({
              platform,
              submission_channel,
              external_reference,
              response_summary,
            }) => {
              const res = await authFetch(`/api/staff/case-submissions.php?id=${encodeURIComponent(selectedCase.id)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  platform,
                  submission_channel,
                  status: 'submitted',
                  external_reference,
                  response_summary,
                }),
              });
              if (res.ok) {
                setBanner({
                  kind: 'success',
                  text: t.staff.caseModal.noticeRecorded(selectedCase.case_number),
                });
                await loadData();
              }
            }}
          />
        </Suspense>
      )}
      <QuickJumpModal
        open={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
        lang={lang}
        sections={[
          { id: 'cases', label: t.staff.nav.cases, onSelect: () => setTab('cases') },
          { id: 'inquiries', label: t.staff.nav.inquiries, onSelect: () => setTab('inquiries') },
          { id: 'billing', label: t.staff.nav.billing, onSelect: () => setTab('billing') },
          { id: 'team', label: t.staff.nav.team, onSelect: () => setTab('team') },
          {
            id: 'central-admin',
            label: t.staff.openCentralAdmin,
            onSelect: () => onNavigate('/platform-ops'),
          },
        ]}
        cases={(data?.cases || []).map((c) => ({
          id: c.id,
          case_number: c.case_number,
          title: c.title,
          platform: c.platform,
          status: c.status,
          onSelect: () => {
            setTab('cases');
            setUrlCheckDiagnostic('');
            setSelectedCaseId(c.id);
          },
        }))}
      />
    </div>
  );
}
