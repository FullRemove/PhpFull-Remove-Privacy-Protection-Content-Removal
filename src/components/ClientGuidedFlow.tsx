import { lazy, Suspense, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileCheck2,
  Lock,
  LogOut,
  Mail,
  Paperclip,
  Printer,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS, translateStatus } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import {
  CASE_SCENARIO_TEMPLATES,
  computeGuidedPaymentAllocation,
  formatCurrencyUsd,
  formatFileSizeLabel,
  resolveServicePackageForCase,
  SERVICE_PACKAGES,
  type ClientPortalStageResolution,
  type ComplaintType,
  type GuidedPaymentMethod,
  type GuidedPaymentPlan,
  type InvoiceRecord,
  type PaymentSubmission,
  type ProtectionCase,
  type TriageIssueCategory,
  evaluateCaseReadiness,
  validateCaseAuthorizationInput,
  validateEvidenceUploadFile,
  validateGuidedReceiptFile,
} from '../lib/caseLogic';
import {
  computeInvoiceBalanceSummary,
  DEFAULT_CLINIC_WALLETS,
  DEFAULT_SYSTEM_CONTROLS,
  filterVisibleCustomerPaymentMethods,
  isPaymentMethodEnabledForCustomers,
  normalizeSystemControls,
  type ClinicWalletConfig,
  type PaymentLinkRecord,
  type SystemControlsConfig,
} from '../lib/paymentLinks';
import {
  buildGammalCheckoutUrl,
  parseGammalGatewayConfigResponse,
  type GammalGatewayConfig,
} from '../lib/gammalPay';
import { BrandLogoMark } from './BrandLogoMark';
import { ClientStageTimeline } from './ClientStageTimeline';
import type { StagedEvidencePreviewFile } from './FilePreviewModal';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';
import { QrCodeImage } from './QrCodeImage';

const FilePreviewModal = lazy(() =>
  import('./FilePreviewModal').then((m) => ({ default: m.FilePreviewModal }))
);

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const idx = raw.indexOf(',');
      resolve(idx >= 0 ? raw.slice(idx + 1) : raw);
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

interface ClientGuidedFlowProps {
  lang: LangCode;
  onChangeLang?: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  user: {
    email: string;
    name: string;
    phone: string;
    role: string;
    id_document_name?: string;
  };
  cases: ProtectionCase[];
  invoices: InvoiceRecord[];
  payments?: PaymentSubmission[];
  systemControls?: SystemControlsConfig;
  resolution: ClientPortalStageResolution;
  banner: { kind: 'success' | 'error'; text: string } | null;
  onDismissBanner: () => void;
  onRefreshWorkspace: (silent?: boolean) => Promise<ClientPortalStageResolution | null>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onOpenStatement: (invoice: InvoiceRecord) => void;
}

type PaymentMethodChoice = GuidedPaymentMethod | 'gammal_tech';

export function ClientGuidedFlow({
  lang,
  onChangeLang,
  onNavigate,
  onSignOut,
  user,
  cases,
  invoices,
  payments = [],
  systemControls,
  resolution,
  banner,
  onDismissBanner,
  onRefreshWorkspace,
  onNotify,
  onOpenStatement,
}: ClientGuidedFlowProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const gf = t.guidedFlow;

  // Stage 2: New Request state
  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState('Instagram');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<ComplaintType>('impersonation');
  const [newServiceCode, setNewServiceCode] = useState(() =>
    resolveServicePackageForCase(undefined, 'impersonation').code
  );
  const [newDesc, setNewDesc] = useState('');
  const [initialProofFile, setInitialProofFile] = useState<StagedEvidencePreviewFile | null>(null);
  const [initialProofError, setInitialProofError] = useState('');
  const [authAccepted, setAuthAccepted] = useState(false);
  const [authSignerName, setAuthSignerName] = useState(() => user.name || '');
  const [authError, setAuthError] = useState('');
  const [submittingCase, setSubmittingCase] = useState(false);

  // Stage 3: Payment selection & proof state
  const payableInvoices = useMemo(
    () => invoices.filter((inv) => inv.status !== 'paid'),
    [invoices]
  );
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(
    () => resolution.activeInvoice?.id || payableInvoices[0]?.id || invoices[0]?.id || ''
  );
  useEffect(() => {
    const candidate = resolution.activeInvoice?.id || payableInvoices[0]?.id || invoices[0]?.id || '';
    if (candidate && (!selectedInvoiceId || !invoices.some((i) => i.id === selectedInvoiceId))) {
      setSelectedInvoiceId(candidate);
    }
  }, [invoices, payableInvoices, resolution.activeInvoice?.id, selectedInvoiceId]);

  const activeInvoice = useMemo(
    () =>
      invoices.find((inv) => inv.id === selectedInvoiceId) ||
      resolution.activeInvoice ||
      payableInvoices[0] ||
      null,
    [invoices, payableInvoices, resolution.activeInvoice, selectedInvoiceId]
  );

  const activeCase = useMemo(
    () =>
      (activeInvoice
        ? cases.find((c) => c.id === activeInvoice.case_id) || null
        : null) || resolution.activeCase,
    [activeInvoice, cases, resolution.activeCase]
  );

  const [paymentPlan, setPaymentPlan] = useState<GuidedPaymentPlan>('full');
  const [paymentLinks, setPaymentLinks] = useState<PaymentLinkRecord[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodChoice>('zaincash');
  const [txRef, setTxRef] = useState('');
  const [payerName, setPayerName] = useState(user.name || '');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<StagedEvidencePreviewFile | null>(null);
  const [receiptError, setReceiptError] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [checkingApproval, setCheckingApproval] = useState(false);

  // Preview Modal state (Stage 2 local proof, Stage 3 local receipt, or Stage 4 decrypted server receipt)
  const [previewFile, setPreviewFile] = useState<StagedEvidencePreviewFile | null>(null);
  const [previewOwnsUrl, setPreviewOwnsUrl] = useState(false);
  const [loadingRemoteReceipt, setLoadingRemoteReceipt] = useState(false);

  const [wallets, setWallets] = useState<ClinicWalletConfig>(DEFAULT_CLINIC_WALLETS);
  const [gammalConfig, setGammalConfig] = useState<GammalGatewayConfig | null>(null);
  const [gammalRemoteEnabled, setGammalRemoteEnabled] = useState(true);
  const [remoteControls, setRemoteControls] = useState<SystemControlsConfig | null>(
    systemControls ? normalizeSystemControls(systemControls) : null
  );

  useEffect(() => {
    if (systemControls) {
      setRemoteControls(normalizeSystemControls(systemControls));
    }
  }, [systemControls]);

  const resolvedControls = useMemo(
    () => normalizeSystemControls(remoteControls || systemControls || DEFAULT_SYSTEM_CONTROLS),
    [remoteControls, systemControls]
  );
  const caseSubmissionsPaused = resolvedControls.case_submissions_paused;

  useEffect(() => {
    return () => {
      if (initialProofFile?.objectUrl) URL.revokeObjectURL(initialProofFile.objectUrl);
    };
  }, [initialProofFile]);

  useEffect(() => {
    return () => {
      if (receiptFile?.objectUrl) URL.revokeObjectURL(receiptFile.objectUrl);
    };
  }, [receiptFile]);

  useEffect(() => {
    if (resolution.stage !== 'new_request' && resolution.stage !== 'payment') return;
    let active = true;
    authFetch('/api/billing-wallets.php')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        if (json.wallets) {
          setWallets(json.wallets as ClinicWalletConfig);
        }
        if (json.system_controls) {
          setRemoteControls(normalizeSystemControls(json.system_controls));
        }
      })
      .catch(() => {});

    if (resolution.stage === 'payment') {
      if (activeInvoice?.id) {
        authFetch(`/api/billing-pay-links.php?invoice_id=${encodeURIComponent(activeInvoice.id)}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (!active || !json) return;
            if (Array.isArray(json.links)) {
              setPaymentLinks(json.links as PaymentLinkRecord[]);
            }
            if (json.system_controls) {
              setRemoteControls(normalizeSystemControls(json.system_controls));
            }
          })
          .catch(() => {});
      }

      fetch('/api/billing-gammal-config.php')
        .then((res) => (res.ok ? res.json() : null))
        .then((raw) => {
          if (!active || !raw) return;
          if (typeof raw.enabled === 'boolean') {
            setGammalRemoteEnabled(raw.enabled);
          }
          const parsed = parseGammalGatewayConfigResponse(raw);
          setGammalConfig(parsed);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [resolution.stage, activeInvoice?.id]);

  // Automatic status polling while waiting on Stage 4 approval lock
  useEffect(() => {
    if (resolution.stage !== 'payment_approval') return;
    const timer = setInterval(() => {
      void onRefreshWorkspace(true);
    }, 8000);
    return () => clearInterval(timer);
  }, [onRefreshWorkspace, resolution.stage]);

  const submitReadiness = useMemo(() => {
    const catMap: Record<ComplaintType, TriageIssueCategory> = {
      impersonation: 'impostor_account',
      deepfake: 'deepfake_video',
      extortion: 'video_extortion',
      copyright: 'copyright_protection',
      privacy: 'fake_website',
      harassment: 'impostor_account',
      other: 'impostor_account',
    };
    return evaluateCaseReadiness({
      issueCategory: catMap[newType] || 'impostor_account',
      platform: newPlatform || 'Instagram',
      hasDirectUrl: /^https?:\/\/.+/i.test(newUrl.trim()),
      hasOwnershipOrId: Boolean(
        user.id_document_name || initialProofFile || newDesc.trim().length >= 20
      ),
      activeExtortionThreat: newType === 'extortion',
    });
  }, [initialProofFile, newDesc, newPlatform, newType, newUrl, user.id_document_name]);

  const selectedPlan = useMemo(
    () => resolveServicePackageForCase(newServiceCode, newType),
    [newServiceCode, newType]
  );

  const activePendingPayLink = useMemo(
    () =>
      activeInvoice
        ? paymentLinks.find((l) => l.invoice_id === activeInvoice.id && l.status === 'pending') || null
        : null,
    [paymentLinks, activeInvoice]
  );

  const invoiceBalance = useMemo(
    () => (activeInvoice ? computeInvoiceBalanceSummary(activeInvoice, payments) : null),
    [activeInvoice, payments]
  );

  const remainingBeforeUsd = useMemo(() => {
    if (!activeInvoice) return 0;
    if (invoiceBalance && invoiceBalance.remainingUsd > 0) {
      return invoiceBalance.remainingUsd;
    }
    return activeInvoice.amount_usd;
  }, [activeInvoice, invoiceBalance]);

  const paymentAllocation = useMemo(
    () =>
      computeGuidedPaymentAllocation({
        remainingUsd: remainingBeforeUsd,
        plan: paymentPlan,
        activePayLink: activePendingPayLink
          ? {
              id: activePendingPayLink.id,
              amount_usd: activePendingPayLink.amount_usd,
              payment_type: activePendingPayLink.payment_type,
              installment_number: activePendingPayLink.installment_number,
              installment_total: activePendingPayLink.installment_total,
            }
          : null,
      }),
    [remainingBeforeUsd, paymentPlan, activePendingPayLink]
  );

  const handleClosePreview = () => {
    if (previewOwnsUrl && previewFile?.objectUrl) {
      URL.revokeObjectURL(previewFile.objectUrl);
    }
    setPreviewFile(null);
    setPreviewOwnsUrl(false);
  };

  const handleStageInitialProofFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setInitialProofError('');
    const check = validateEvidenceUploadFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!check.ok) {
      setInitialProofError(
        check.reason === 'file_too_large'
          ? gf.requestStage.proofErrorSize
          : gf.requestStage.proofErrorUnsupported
      );
      return;
    }
    try {
      const base64Content = await readFileAsBase64(file);
      const objectUrl = URL.createObjectURL(file);
      setInitialProofFile({
        fileName: file.name,
        mimeType: check.normalizedMime,
        fileSizeBytes: file.size,
        objectUrl,
        base64Content,
        title: newTitle.trim() || file.name,
        category: 'screenshot',
      });
    } catch {
      setInitialProofError(gf.requestStage.proofErrorUnsupported);
    }
  };

  const handleStageReceiptFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReceiptError('');
    const check = validateGuidedReceiptFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!check.ok) {
      setReceiptError(
        check.reason === 'file_too_large'
          ? gf.paymentStage.receiptErrorSize
          : gf.paymentStage.receiptErrorType
      );
      return;
    }
    try {
      const base64Content = await readFileAsBase64(file);
      const objectUrl = URL.createObjectURL(file);
      setReceiptFile({
        fileName: file.name,
        mimeType: check.normalizedMime,
        fileSizeBytes: file.size,
        objectUrl,
        base64Content,
        title: file.name,
      });
    } catch {
      setReceiptError(gf.paymentStage.receiptErrorType);
    }
  };

  const handleOpenStage4EncryptedReceipt = async (payment: PaymentSubmission) => {
    if (loadingRemoteReceipt) return;
    setLoadingRemoteReceipt(true);
    try {
      const res = await authFetch(
        `/api/billing-receipt-download.php?payment_id=${encodeURIComponent(payment.id)}`
      );
      if (!res.ok) {
        onNotify('error', t.workspace.loadError);
        return;
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setPreviewOwnsUrl(true);
      setPreviewFile({
        fileName: payment.receipt_file_name || `${payment.reference}.png`,
        mimeType: payment.receipt_mime_type || blob.type || 'image/png',
        fileSizeBytes: payment.receipt_size_bytes || blob.size,
        objectUrl,
        title: `${payment.invoice_number} · ${payment.reference}`,
      });
    } catch {
      onNotify('error', t.workspace.loadError);
    } finally {
      setLoadingRemoteReceipt(false);
    }
  };

  const handleSubmitNewCase = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingCase) return;
    if (caseSubmissionsPaused) {
      onNotify(
        'error',
        resolvedControls.case_pause_message || t.paymentsModule.systemControls.clientPausedDefaultBody
      );
      return;
    }
    setAuthError('');
    const authCheck = validateCaseAuthorizationInput({
      accepted: authAccepted,
      signerName: authSignerName,
    });
    if (!authCheck.ok) {
      setAuthError(gf.requestStage.authRequiredError);
      onNotify('error', gf.requestStage.authRequiredError);
      return;
    }

    setSubmittingCase(true);
    onDismissBanner();
    try {
      const res = await authFetch('/api/cases.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          platform: newPlatform,
          source_url: newUrl,
          complaint_type: newType,
          service_code: selectedPlan.code,
          description: newDesc,
          require_authorization: true,
          authorization_accepted: authAccepted,
          authorization_signer_name: authCheck.signerName || user.name || user.email,
          ...(initialProofFile?.base64Content
            ? {
                initial_proof_base64: initialProofFile.base64Content,
                initial_proof_file_name: initialProofFile.fileName,
                initial_proof_mime_type: initialProofFile.mimeType,
                initial_proof_title: initialProofFile.title || newTitle,
                initial_proof_category: 'screenshot',
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify('error', json.error || t.workspace.submitForm.createFailed);
        return;
      }
      setNewTitle('');
      setNewUrl('');
      setNewDesc('');
      setInitialProofFile(null);
      setAuthAccepted(false);
      if (json.invoice?.id) {
        setSelectedInvoiceId(String(json.invoice.id));
        onNotify(
          'success',
          t.workflowPipeline.createdPayRedirect(
            json.case.case_number,
            json.invoice.invoice_number,
            formatCurrencyUsd(Number(json.invoice.amount_usd || selectedPlan.priceUsd))
          )
        );
      } else {
        onNotify('success', t.workspace.submitForm.createdBanner(json.case.case_number));
      }
      await onRefreshWorkspace(true);
    } catch {
      onNotify('error', t.workspace.submitForm.createFailed);
    } finally {
      setSubmittingCase(false);
    }
  };

  const activeWalletDestination = useMemo(() => {
    if (paymentMethod === 'zaincash') {
      return {
        label: wallets.zaincash_label || 'ZainCash',
        account: wallets.zaincash_wallet,
      };
    }
    if (paymentMethod === 'qicard') {
      return {
        label: wallets.qicard_label || 'QiCard',
        account: wallets.qicard_wallet,
      };
    }
    if (paymentMethod === 'fib') {
      return {
        label: wallets.fib_label || 'FIB (First Iraqi Bank)',
        account: wallets.fib_wallet,
      };
    }
    return null;
  }, [paymentMethod, wallets]);

  const handleCopyWallet = async (value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSubmitPaymentProof = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeInvoice || submittingPayment) return;
    setSubmittingPayment(true);
    onDismissBanner();
    try {
      if (paymentMethod === 'gammal_tech' && gammalConfig?.configured && gammalConfig.projectId) {
        const res = await authFetch('/api/billing-gammal-checkout.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invoice_id: activeInvoice.id,
            project_id: gammalConfig.projectId,
            currency: gammalConfig.currency || 'USD',
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          onNotify('error', String(json.error || t.workspace.loadError));
          return;
        }
        const callbackUrl = `${window.location.origin}/payment-success?invoice_id=${encodeURIComponent(activeInvoice.id)}`;
        const checkoutUrl = String(
          json.checkout_url ||
            buildGammalCheckoutUrl({
              projectId: gammalConfig.projectId,
              amount: paymentAllocation.amountUsd || activeInvoice.amount_usd,
              description: `Full Remove Invoice ${activeInvoice.invoice_number}`,
              currency: gammalConfig.currency || 'USD',
              noFees: gammalConfig.noFees,
              callbackUrl,
            })
        );
        window.location.assign(checkoutUrl);
        return;
      }

      const res = await authFetch('/api/billing-payments.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoice_id: activeInvoice.id,
          method: paymentMethod,
          payment_plan: paymentAllocation.plan,
          ...(paymentAllocation.paymentLinkId ? { payment_link_id: paymentAllocation.paymentLinkId } : {}),
          reference: txRef.trim(),
          payer_name: payerName.trim(),
          notes: paymentNotes.trim(),
          ...(receiptFile?.base64Content
            ? {
                receipt_content_base64: receiptFile.base64Content,
                receipt_file_name: receiptFile.fileName,
                receipt_mime_type: receiptFile.mimeType,
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify('error', json.error || t.workspace.loadError);
        return;
      }
      setTxRef('');
      setPaymentNotes('');
      setReceiptFile(null);
      onNotify('success', gf.paymentStage.submittedSuccess(json.payment.reference));
      await onRefreshWorkspace(true);
    } catch {
      onNotify('error', t.workspace.loadError);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleManualApprovalCheck = async () => {
    if (checkingApproval) return;
    setCheckingApproval(true);
    try {
      const next = await onRefreshWorkspace(true);
      const nextStage = next?.stage || resolution.stage;
      if (nextStage === 'payment_approval') {
        onNotify('success', gf.approvalStage.stillPendingToast);
      } else if (nextStage === 'workspace_unlocked') {
        onDismissBanner();
      }
    } finally {
      setCheckingApproval(false);
    }
  };

  const methodOptions = useMemo(() => {
    const base: Array<{
      id: PaymentMethodChoice;
      label: string;
      sub: string;
      icon: typeof Smartphone;
    }> = [
      {
        id: 'zaincash',
        label: gf.paymentStage.methods.zaincash.label,
        sub: gf.paymentStage.methods.zaincash.sub,
        icon: Smartphone,
      },
      {
        id: 'qicard',
        label: gf.paymentStage.methods.qicard.label,
        sub: gf.paymentStage.methods.qicard.sub,
        icon: Wallet,
      },
      {
        id: 'fib',
        label: gf.paymentStage.methods.fib.label,
        sub: gf.paymentStage.methods.fib.sub,
        icon: Building2,
      },
      {
        id: 'bank_transfer',
        label: gf.paymentStage.methods.bank_transfer.label,
        sub: gf.paymentStage.methods.bank_transfer.sub,
        icon: Building2,
      },
      {
        id: 'card_transfer',
        label: gf.paymentStage.methods.card_transfer.label,
        sub: gf.paymentStage.methods.card_transfer.sub,
        icon: CreditCard,
      },
      {
        id: 'cash',
        label: gf.paymentStage.methods.cash.label,
        sub: gf.paymentStage.methods.cash.sub,
        icon: Banknote,
      },
      {
        id: 'gammal_tech',
        label: gf.paymentStage.methods.gammal_tech.label,
        sub: gf.paymentStage.methods.gammal_tech.sub,
        icon: ExternalLink,
      },
    ];
    return filterVisibleCustomerPaymentMethods(base, resolvedControls, {
      gammalConfigured: Boolean(gammalConfig?.configured && gammalConfig.projectId) && gammalRemoteEnabled,
    });
  }, [gammalConfig, gammalRemoteEnabled, gf.paymentStage.methods, resolvedControls]);

  useEffect(() => {
    if (methodOptions.length > 0 && !methodOptions.some((opt) => opt.id === paymentMethod)) {
      setPaymentMethod(methodOptions[0].id);
    }
  }, [methodOptions, paymentMethod]);

  const methodDisplayLabel = (method?: string | null) => {
    const clean = String(method || '').trim().toLowerCase();
    return t.paymentsModule.paymentHistory.methodLabels[clean] || clean || 'Transfer';
  };

  return (
    <div
      dir={lang === 'ar' || lang === 'ku' ? 'rtl' : 'ltr'}
      data-testid={`client-guided-stage-${resolution.stage}`}
      className="min-h-screen bg-[#F7F9FC] text-[#081121] flex flex-col"
    >
      {/* Focused Guided Top Bar — zero sidebar or workspace clutter */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center cursor-pointer shrink-0"
            >
              <BrandLogoMark size="sm" tone="light" label={t.common.brand} />
            </button>
            <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-semibold text-[#0E7490]">
              {t.workspace.roleLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChangeLang={onChangeLang} />}
            <div className="hidden md:flex flex-col text-end leading-tight">
              <span className="text-xs font-semibold text-[#081121] truncate max-w-[160px]">
                {user.name || user.email}
              </span>
              <span className="font-mono text-[11px] text-slate-500 truncate max-w-[180px]" dir="ltr">
                {user.email}
              </span>
            </div>
            <button
              type="button"
              data-testid="guided-signout-btn"
              onClick={onSignOut}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-[#F7F9FC] hover:text-[#081121] transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.common.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-5 px-5 py-5 sm:px-8 sm:py-7">
        {/* Visual 5-Stage Guided Progress Timeline */}
        <ClientStageTimeline currentStep={resolution.timelineStep} lang={lang} />

        {banner && (
          <div
            data-testid="guided-flow-banner"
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
              onClick={onDismissBanner}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* STAGE 2: ISOLATED NEW REQUEST STAGE */}
        {resolution.stage === 'new_request' && (
          <div data-testid="guided-new-request-stage" className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handleSubmitNewCase}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 space-y-6 lg:col-span-7 shadow-[0_18px_46px_-28px_rgba(8,17,33,0.14)]"
            >
              <div className="border-b border-slate-100 pb-4">
                <div className="text-xs font-semibold text-[#0E7490]">
                  {gf.requestStage.eyebrow}
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#081121]">
                  {gf.requestStage.title}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {gf.requestStage.subtitle}
                </p>
              </div>

              {caseSubmissionsPaused && (
                <div
                  data-testid="guided-intake-paused-banner"
                  role="alert"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1.5 text-amber-950"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                    <span className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                      {t.paymentsModule.systemControls.clientPausedBadge}
                    </span>
                  </div>
                  <div className="text-xs font-bold">{t.paymentsModule.systemControls.clientPausedTitle}</div>
                  <p className="text-xs leading-relaxed text-amber-900">
                    {resolvedControls.case_pause_message ||
                      t.paymentsModule.systemControls.clientPausedDefaultBody}
                  </p>
                </div>
              )}

              <fieldset disabled={caseSubmissionsPaused} className="space-y-6 disabled:opacity-55">
              {/* Scenario quick-fill strip */}
              <div className="rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#081121]">
                    {t.enhancements.templates.heading}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {t.enhancements.templates.subtitle}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CASE_SCENARIO_TEMPLATES.map((tpl) => {
                    const tplCopy = t.enhancements.templates.items[tpl.id];
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`guided-template-${tpl.id}`}
                        onClick={() => {
                          setNewType(tpl.complaintType);
                          setNewServiceCode(
                            resolveServicePackageForCase(undefined, tpl.complaintType).code
                          );
                          setNewPlatform(tpl.defaultPlatform);
                          setNewTitle(tplCopy.sampleTitle);
                          setNewDesc(tplCopy.sampleDesc);
                        }}
                        className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0B4EA2] hover:text-[#0B4EA2] transition cursor-pointer"
                      >
                        {tplCopy.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guided-case-title"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.workspace.submitForm.caseTitleLabel}
                  </label>
                  <input
                    id="guided-case-title"
                    data-testid="guided-case-title-input"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={t.workspace.submitForm.caseTitlePlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guided-case-platform"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.workspace.submitForm.platformLabel}
                  </label>
                  <input
                    id="guided-case-platform"
                    data-testid="guided-case-platform-input"
                    type="text"
                    required
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value)}
                    placeholder={t.workspace.submitForm.platformPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guided-case-url"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.workspace.submitForm.urlLabel}
                  </label>
                  <input
                    id="guided-case-url"
                    data-testid="guided-case-url-input"
                    type="url"
                    required
                    dir="ltr"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white text-start transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guided-case-type"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.workspace.submitForm.categoryLabel}
                  </label>
                  <select
                    id="guided-case-type"
                    data-testid="guided-case-type-select"
                    value={newType}
                    onChange={(e) => {
                      const nextType = e.target.value as ComplaintType;
                      setNewType(nextType);
                      setNewServiceCode(
                        resolveServicePackageForCase(undefined, nextType).code
                      );
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  >
                    {Object.entries(t.workspace.submitForm.categories).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service Package Selection Cards */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.workflowPipeline.packageFieldLabel}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t.workspace.packagesTab.firstReview(selectedPlan.slaHours)}
                  </span>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {SERVICE_PACKAGES.map((pkg) => {
                    const isSelected = selectedPlan.code === pkg.code;
                    return (
                      <button
                        key={pkg.code}
                        type="button"
                        data-testid={`guided-plan-${pkg.code}`}
                        onClick={() => setNewServiceCode(pkg.code)}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors duration-75 cursor-pointer ${
                          isSelected
                            ? 'border-[#081121] bg-[#081121] text-white'
                            : 'border-slate-200/90 bg-[#F7F9FC] text-[#081121] hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0 text-xs font-bold leading-snug">{pkg.name}</div>
                        <div className="shrink-0 text-end">
                          <div
                            dir="ltr"
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isSelected ? 'text-[#7DD3FC]' : 'text-[#0B4EA2]'
                            }`}
                          >
                            {formatCurrencyUsd(pkg.priceUsd)}
                          </div>
                          <div
                            className={`text-[10px] ${
                              isSelected ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {pkg.unitLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="guided-case-desc"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {t.workspace.submitForm.detailsLabel}
                </label>
                <textarea
                  id="guided-case-desc"
                  data-testid="guided-case-desc-input"
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={t.workspace.submitForm.detailsPlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                />
              </div>

              {/* Optional Initial Proof Upload (AES-256-GCM Encrypted into Vault) */}
              <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#081121]">
                      {gf.requestStage.proofUploadLabel}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {gf.requestStage.proofUploadHint}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:border-[#0B4EA2] cursor-pointer transition shrink-0">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>{gf.requestStage.proofAttachBtn}</span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.pdf,.mp4,.webm,.mov"
                      data-testid="guided-initial-proof-input"
                      onChange={(e) => void handleStageInitialProofFile(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {initialProofError && (
                  <p className="text-[11px] font-medium text-rose-700">{initialProofError}</p>
                )}

                {initialProofFile && (
                  <div
                    data-testid="guided-initial-proof-card"
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#081121]" dir="ltr">
                        {initialProofFile.fileName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                        {formatFileSizeLabel(initialProofFile.fileSizeBytes)} · {initialProofFile.mimeType}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid="guided-initial-proof-preview-btn"
                        onClick={() => {
                          setPreviewOwnsUrl(false);
                          setPreviewFile(initialProofFile);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#081121] hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#0B4EA2]" />
                        <span>{gf.requestStage.proofPreviewBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="guided-initial-proof-clear-btn"
                        onClick={() => setInitialProofFile(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{gf.requestStage.proofClearBtn}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Timestamped Authority to Act & Takedown Authorization */}
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  authError ? 'border-rose-300 bg-rose-50/70' : 'border-slate-200/90 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#081121]">
                  <ShieldCheck className="h-4 w-4 text-[#0B4EA2] shrink-0" />
                  <span>{gf.requestStage.authTitle}</span>
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="guided-auth-checkbox"
                    data-testid="guided-auth-checkbox"
                    checked={authAccepted}
                    onChange={(e) => {
                      setAuthAccepted(e.target.checked);
                      if (e.target.checked) setAuthError('');
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0B4EA2] focus:ring-[#0B4EA2] shrink-0"
                  />
                  <span className="text-[11px] leading-relaxed text-slate-700">
                    {gf.requestStage.authCheckboxLabel}
                  </span>
                </label>
                <div>
                  <label
                    htmlFor="guided-auth-signer"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    {gf.requestStage.authSignerLabel}
                  </label>
                  <input
                    id="guided-auth-signer"
                    data-testid="guided-auth-signer-input"
                    type="text"
                    value={authSignerName}
                    onChange={(e) => setAuthSignerName(e.target.value)}
                    placeholder={gf.requestStage.authSignerPlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  />
                </div>
                {authError && (
                  <p data-testid="guided-auth-error" className="text-xs font-semibold text-rose-700">
                    {authError}
                  </p>
                )}
              </div>

              </fieldset>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={submittingCase || caseSubmissionsPaused}
                  data-testid="guided-submit-case-btn"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#081121] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-55 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span>
                    {submittingCase ? gf.requestStage.submittingCta : gf.requestStage.submitCta}
                  </span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </button>
                <span className="text-[11px] text-slate-500 leading-relaxed max-w-xs">
                  {gf.requestStage.isolatedNotice}
                </span>
              </div>
            </form>

            {/* Right Obsidian Readiness & Plan Summary */}
            <aside className="rounded-2xl border border-[#081121] bg-[#081121] p-6 sm:p-7 space-y-5 lg:col-span-5 text-white">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs font-semibold text-[#7DD3FC]">
                    {t.workspace.submitForm.readinessEyebrow}
                  </div>
                  <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
                    {submitReadiness.readinessScore}%
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-xs text-slate-300">{t.workspace.submitForm.targetSla}</div>
                  <div className="mt-0.5 text-xs font-semibold text-emerald-300" dir="ltr">
                    {submitReadiness.turnaroundLabel}
                  </div>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#38BDF8] transition-all duration-300"
                  style={{ width: `${submitReadiness.readinessScore}%` }}
                />
              </div>

              <div className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-2.5 text-xs">
                <div className="font-semibold text-white">
                  {t.enhancements.templates.checklistTitle}
                </div>
                <div
                  className={
                    /^https?:\/\/\S+/i.test(newUrl.trim())
                      ? 'font-medium text-emerald-300'
                      : 'text-slate-300'
                  }
                >
                  {/^https?:\/\/\S+/i.test(newUrl.trim()) ? '✓ ' : '○ '}
                  {/^https?:\/\/\S+/i.test(newUrl.trim())
                    ? t.enhancements.templates.checkUrlOk
                    : t.enhancements.templates.checkUrlTodo}
                </div>
                <div
                  className={
                    newDesc.trim().length >= 15
                      ? 'font-medium text-emerald-300'
                      : 'text-slate-300'
                  }
                >
                  {newDesc.trim().length >= 15 ? '✓ ' : '○ '}
                  {newDesc.trim().length >= 15
                    ? t.enhancements.templates.checkDescOk
                    : t.enhancements.templates.checkDescTodo}
                </div>
                <div className={authAccepted ? 'font-medium text-emerald-300' : 'text-slate-300'}>
                  {authAccepted ? '✓ ' : '○ '}
                  {gf.requestStage.authBadgeDone}
                </div>
                {initialProofFile ? (
                  <div className="font-medium text-emerald-300 truncate" dir="ltr">
                    ✓ {initialProofFile.fileName}
                  </div>
                ) : (
                  <p className="pt-1 text-[11px] leading-relaxed text-slate-300">
                    {t.enhancements.templates.checkProofTip}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
                <div>
                  <div className="text-slate-400">{t.workspace.submitForm.whereWeReport}</div>
                  <div className="mt-1 font-semibold text-white">
                    {submitReadiness.escalationChannel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{gf.paymentStage.totalDueLabel}</div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base font-bold text-[#7DD3FC] tabular-nums"
                  >
                    {formatCurrencyUsd(selectedPlan.priceUsd)}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                {submitReadiness.checklist.map((item) => (
                  <div key={item} className="flex items-start gap-2 text-xs text-slate-200">
                    <FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {/* STAGE 3: ISOLATED PAYMENT STAGE */}
        {resolution.stage === 'payment' && activeInvoice && (
          <div data-testid="guided-payment-stage" className="space-y-5">
            {resolution.rejectedPayment && (
              <div
                data-testid="guided-payment-rejected-alert"
                className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <div>
                  <div className="font-bold">{gf.paymentStage.rejectedTitle}</div>
                  <p className="mt-1 text-rose-800">
                    {resolution.rejectedPayment.admin_note || gf.paymentStage.rejectedFallback}
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Obsidian Invoice Receipt Card */}
              <aside className="rounded-2xl border border-[#081121] bg-[#081121] p-6 sm:p-7 text-white space-y-5 lg:col-span-4">
                <div>
                  <div className="text-xs font-semibold text-[#7DD3FC]">
                    {gf.paymentStage.invoiceSummaryLabel}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-xl font-bold text-white tabular-nums"
                  >
                    {activeInvoice.invoice_number}
                  </div>
                </div>

                {payableInvoices.length > 1 && (
                  <div>
                    <select
                      aria-label={t.workspace.billingTab.selectInvoice}
                      value={activeInvoice.id}
                      onChange={(e) => setSelectedInvoiceId(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white outline-none"
                    >
                      {payableInvoices.map((inv) => (
                        <option key={inv.id} value={inv.id} className="text-[#081121]">
                          {inv.invoice_number} · {formatCurrencyUsd(inv.amount_usd)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="divide-y divide-white/10 border-t border-b border-white/10 text-xs">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-slate-400">{gf.paymentStage.caseRefLabel}</span>
                    <span className="font-mono font-semibold text-white" dir="ltr">
                      {activeInvoice.case_number}
                    </span>
                  </div>
                  {activeCase && (
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="text-slate-400">{t.workspace.casesTable.platform}</span>
                      <span className="font-semibold text-slate-100">{activeCase.platform}</span>
                    </div>
                  )}
                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-slate-400">{gf.paymentStage.servicePlanLabel}</span>
                    <span className="font-semibold text-slate-100 text-end">
                      {activeInvoice.service_name}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-slate-400">{gf.paymentStage.totalDueLabel}</span>
                    <span dir="ltr" className="font-mono font-semibold text-slate-200 tabular-nums">
                      {formatCurrencyUsd(activeInvoice.amount_usd)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 border-t border-white/10 pt-2.5">
                    <span className="text-xs font-semibold text-white">
                      {gf.paymentStage.payingNowLabel}
                    </span>
                    <span
                      dir="ltr"
                      data-testid="guided-payment-due-now"
                      className="font-display text-3xl font-extrabold text-[#7DD3FC] tabular-nums"
                    >
                      {formatCurrencyUsd(paymentAllocation.amountUsd)}
                    </span>
                  </div>
                  {paymentAllocation.remainingAfterUsd > 0 && (
                    <div className="flex items-baseline justify-between gap-2 text-[11px] border-t border-white/10 pt-2">
                      <span className="text-slate-300">{gf.paymentStage.remainingAfterLabel}</span>
                      <span
                        dir="ltr"
                        data-testid="guided-payment-remaining-later"
                        className="font-mono font-semibold text-amber-300 tabular-nums"
                      >
                        {formatCurrencyUsd(paymentAllocation.remainingAfterUsd)}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStatement(activeInvoice)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  <span>{gf.paymentStage.viewStatementBtn}</span>
                </button>
              </aside>

              {/* Right White Payment Plan + Method Selector + Receipt Upload Form */}
              <form
                onSubmit={handleSubmitPaymentProof}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 space-y-4 lg:col-span-8 shadow-[0_18px_46px_-28px_rgba(8,17,33,0.14)]"
              >
                <div className="border-b border-slate-100 pb-3">
                  <div className="text-xs font-semibold text-[#0E7490]">
                    {gf.paymentStage.eyebrow}
                  </div>
                  <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-bold tracking-tight text-[#081121]">
                    {gf.paymentStage.title}
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {gf.paymentStage.subtitle}
                  </p>
                </div>

                {/* 1. Settlement Plan Selector (Full / Deposit / Installment / Staff Pay Link) */}
                <div>
                  <div className="text-xs font-bold text-[#081121]">
                    {gf.paymentStage.planTitle}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {gf.paymentStage.planHint}
                  </p>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        {
                          id: 'full' as GuidedPaymentPlan,
                          label: gf.paymentStage.planFull,
                          sub: gf.paymentStage.planFullSub,
                          alloc: computeGuidedPaymentAllocation({
                            remainingUsd: remainingBeforeUsd,
                            plan: 'full',
                          }),
                        },
                        {
                          id: 'deposit_50' as GuidedPaymentPlan,
                          label: gf.paymentStage.planDeposit50,
                          sub: gf.paymentStage.planDeposit50Sub,
                          alloc: computeGuidedPaymentAllocation({
                            remainingUsd: remainingBeforeUsd,
                            plan: 'deposit_50',
                          }),
                        },
                        {
                          id: 'deposit_30' as GuidedPaymentPlan,
                          label: gf.paymentStage.planDeposit30,
                          sub: gf.paymentStage.planDeposit30Sub,
                          alloc: computeGuidedPaymentAllocation({
                            remainingUsd: remainingBeforeUsd,
                            plan: 'deposit_30',
                          }),
                        },
                        {
                          id: 'installment_3' as GuidedPaymentPlan,
                          label: gf.paymentStage.planInstallment3,
                          sub: gf.paymentStage.planInstallment3Sub,
                          alloc: computeGuidedPaymentAllocation({
                            remainingUsd: remainingBeforeUsd,
                            plan: 'installment_3',
                          }),
                        },
                      ] as const
                    ).map((planOpt) => {
                      const active = paymentPlan === planOpt.id;
                      return (
                        <button
                          key={planOpt.id}
                          type="button"
                          data-testid={`guided-plan-option-${planOpt.id}`}
                          onClick={() => setPaymentPlan(planOpt.id)}
                          className={`rounded-xl border p-3 text-start transition-colors duration-75 cursor-pointer ${
                            active
                              ? 'border-[#081121] bg-[#081121] text-white'
                              : 'border-slate-200/90 bg-[#F7F9FC] text-[#081121] hover:border-slate-300 hover:bg-white'
                          }`}
                        >
                          <div className="text-xs font-bold leading-snug">{planOpt.label}</div>
                          <div
                            dir="ltr"
                            className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                              active ? 'text-[#7DD3FC]' : 'text-[#0B4EA2]'
                            }`}
                          >
                            {formatCurrencyUsd(planOpt.alloc.amountUsd)}
                          </div>
                          <div
                            className={`mt-0.5 text-[10px] leading-snug ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {planOpt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activePendingPayLink && (
                    <button
                      type="button"
                      data-testid="guided-plan-option-pay_link"
                      onClick={() => {
                        setPaymentPlan('pay_link');
                        if (
                          (activePendingPayLink.provider === 'zaincash' ||
                            activePendingPayLink.provider === 'qicard' ||
                            activePendingPayLink.provider === 'fib') &&
                          isPaymentMethodEnabledForCustomers(
                            resolvedControls,
                            activePendingPayLink.provider
                          )
                        ) {
                          setPaymentMethod(activePendingPayLink.provider);
                        }
                      }}
                      className={`mt-2 flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start text-xs transition cursor-pointer ${
                        paymentPlan === 'pay_link'
                          ? 'border-[#081121] bg-[#081121] text-white'
                          : 'border-[#0B4EA2]/30 bg-[#0B4EA2]/5 text-[#081121] hover:border-[#0B4EA2]'
                      }`}
                    >
                      <span className="font-semibold">
                        {gf.paymentStage.planPayLinkLabel} ·{' '}
                        {activePendingPayLink.note || activePendingPayLink.invoice_number}
                      </span>
                      <span
                        dir="ltr"
                        className={`font-mono font-bold tabular-nums ${
                          paymentPlan === 'pay_link' ? 'text-[#7DD3FC]' : 'text-[#0B4EA2]'
                        }`}
                      >
                        {formatCurrencyUsd(activePendingPayLink.amount_usd)}
                      </span>
                    </button>
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-[#081121]">
                    {gf.paymentStage.selectMethodTitle}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {gf.paymentStage.selectMethodHint}
                  </p>
                  {methodOptions.length === 0 ? (
                    <div
                      data-testid="guided-no-methods-banner"
                      role="alert"
                      className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1 text-amber-950"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                        <span>{t.paymentsModule.systemControls.clientNoMethodsTitle}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-amber-900">
                        {t.paymentsModule.systemControls.clientNoMethodsBody}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                      {methodOptions.map((opt) => {
                        const Icon = opt.icon;
                        const selected = paymentMethod === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`guided-pay-method-${opt.id}`}
                            onClick={() => setPaymentMethod(opt.id)}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-start transition-colors duration-75 cursor-pointer ${
                              selected
                                ? 'border-[#081121] bg-[#081121] text-white'
                                : 'border-slate-200/90 bg-[#F7F9FC] text-[#081121] hover:border-slate-300 hover:bg-white'
                            }`}
                          >
                            <Icon
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                selected ? 'text-[#7DD3FC]' : 'text-[#0B4EA2]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold leading-snug">{opt.label}</div>
                              <div
                                className={`mt-0.5 text-[11px] leading-snug ${
                                  selected ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {opt.sub}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected Wallet / Transfer Destination Details */}
                {methodOptions.length > 0 &&
                  activeWalletDestination &&
                  activeWalletDestination.account && (
                  <div className="flex flex-col sm:flex-row items-center gap-3.5 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-3.5">
                    <QrCodeImage
                      value={activeWalletDestination.account}
                      size={84}
                      alt={`${activeWalletDestination.label} settlement QR`}
                    />
                    <div className="flex-1 min-w-0 space-y-1.5 text-center sm:text-start">
                      <div className="text-[11px] font-semibold text-[#0E7490]">
                        {gf.paymentStage.walletDestinationLabel} · {activeWalletDestination.label}
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                        <div
                          dir="ltr"
                          data-testid="guided-wallet-address"
                          className="font-mono text-sm sm:text-base font-bold text-[#081121] break-all"
                        >
                          {activeWalletDestination.account}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyWallet(activeWalletDestination.account)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-[#081121] cursor-pointer transition"
                        >
                          {copiedWallet ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedWallet
                              ? gf.paymentStage.copiedWalletBtn
                              : gf.paymentStage.copyWalletBtn}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {methodOptions.length > 0 &&
                  (paymentMethod === 'gammal_tech' && gammalConfig?.configured ? (
                    <div className="rounded-2xl border border-[#0B4EA2]/20 bg-[#F7F9FC] p-5 space-y-4">
                      <p className="text-xs leading-relaxed text-slate-600">
                        {t.workspace.billingTab.gammalDesc}
                      </p>
                      <button
                        type="submit"
                        disabled={submittingPayment}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#081121] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
                      >
                        <ExternalLink className="h-4 w-4 text-[#7DD3FC]" />
                        <span>
                          {submittingPayment
                            ? t.workspace.billingTab.gammalRedirecting
                            : t.workspace.billingTab.gammalPayBtn}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="guided-pay-ref"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            {gf.paymentStage.txRefLabel}
                          </label>
                          <input
                            id="guided-pay-ref"
                            data-testid="guided-payment-ref-input"
                            type="text"
                            required
                            dir="ltr"
                            value={txRef}
                            onChange={(e) => setTxRef(e.target.value)}
                            placeholder={
                              paymentMethod === 'card_transfer'
                                ? gf.paymentStage.cardAuthPlaceholder
                                : gf.paymentStage.txRefPlaceholder
                            }
                            className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white text-start transition"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="guided-pay-payer"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            {gf.paymentStage.payerNameLabel}
                          </label>
                          <input
                            id="guided-pay-payer"
                            data-testid="guided-payment-payer-input"
                            type="text"
                            value={payerName}
                            onChange={(e) => setPayerName(e.target.value)}
                            placeholder={gf.paymentStage.payerNamePlaceholder}
                            className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                          />
                        </div>
                      </div>

                      {/* Encrypted Payment Receipt Screenshot / PDF Uploader */}
                      <div className="rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#081121]">
                              {gf.paymentStage.receiptUploadLabel}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {gf.paymentStage.receiptUploadHint}
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:border-[#0B4EA2] cursor-pointer transition shrink-0">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{gf.paymentStage.receiptSelectBtn}</span>
                            <input
                              type="file"
                              accept=".png,.jpg,.jpeg,.webp,.pdf"
                              data-testid="guided-receipt-file-input"
                              onChange={(e) => void handleStageReceiptFile(e)}
                              className="sr-only"
                            />
                          </label>
                        </div>

                        {receiptError && (
                          <p className="text-[11px] font-medium text-rose-700">{receiptError}</p>
                        )}

                        {receiptFile && (
                          <div
                            data-testid="guided-receipt-file-card"
                            className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#081121]" dir="ltr">
                                {receiptFile.fileName}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500" dir="ltr">
                                {formatFileSizeLabel(receiptFile.fileSizeBytes)} · {receiptFile.mimeType}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                data-testid="guided-receipt-preview-btn"
                                onClick={() => {
                                  setPreviewOwnsUrl(false);
                                  setPreviewFile(receiptFile);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#081121] hover:bg-slate-100 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#0B4EA2]" />
                                <span>{gf.paymentStage.receiptPreviewBtn}</span>
                              </button>
                              <button
                                type="button"
                                data-testid="guided-receipt-clear-btn"
                                onClick={() => setReceiptFile(null)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{gf.paymentStage.receiptClearBtn}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="guided-pay-notes"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          {gf.paymentStage.notesLabel}
                        </label>
                        <textarea
                          id="guided-pay-notes"
                          data-testid="guided-payment-notes-input"
                          rows={2}
                          value={paymentNotes}
                          onChange={(e) => setPaymentNotes(e.target.value)}
                          placeholder={gf.paymentStage.notesPlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingPayment}
                        data-testid="guided-payment-submit-btn"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#081121] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
                      >
                        <span>
                          {submittingPayment
                            ? gf.paymentStage.submittingProofBtn
                            : `${gf.paymentStage.submitProofBtn} (${formatCurrencyUsd(paymentAllocation.amountUsd)})`}
                        </span>
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                      </button>
                    </div>
                  ))}
              </form>
            </div>
          </div>
        )}

        {/* STAGE 4: WORKSPACE LOCKED — AWAITING PAYMENT APPROVAL */}
        {resolution.stage === 'payment_approval' && (
          <section
            data-testid="workspace-approval-lock-screen"
            className="mx-auto w-full max-w-[920px] rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_24px_60px_-28px_rgba(8,17,33,0.18)]"
          >
            {/* Obsidian Vault Banner */}
            <div className="bg-[#081121] p-6 sm:p-8 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                    <Lock className="h-5 w-5 text-[#7DD3FC]" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#7DD3FC]">
                      {gf.approvalStage.eyebrow}
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                      {gf.approvalStage.lockTitle}
                    </h1>
                    <p className="mt-2 max-w-[60ch] text-xs leading-relaxed text-slate-300">
                      {gf.approvalStage.lockSubtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-300" />
                  <span className="text-slate-300">{gf.approvalStage.statusLabel}:</span>
                  <span className="font-semibold text-amber-300">
                    {gf.approvalStage.statusPending}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {gf.approvalStage.autoCheckingNote}
                </span>
              </div>
            </div>

            {/* Submitted Payment Dossier */}
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-sm font-bold text-[#081121]">
                  {gf.approvalStage.receiptSummaryTitle}
                </h2>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200/90 bg-slate-200/80">
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.invoiceCol}
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-[#081121]" dir="ltr">
                      {resolution.pendingPayment?.invoice_number ||
                        activeInvoice?.invoice_number ||
                        '—'}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.caseCol}
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-[#0B4EA2]" dir="ltr">
                      {activeCase?.case_number || activeInvoice?.case_number || '—'}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.amountCol}
                    </div>
                    <div
                      className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs font-bold text-[#081121] tabular-nums"
                      dir="ltr"
                    >
                      <span data-testid="approval-lock-payment-amount">
                        {formatCurrencyUsd(
                          resolution.pendingPayment?.amount_usd ?? activeInvoice?.amount_usd ?? 0
                        )}
                      </span>
                      {resolution.pendingPayment?.payment_type &&
                        resolution.pendingPayment.payment_type !== 'full' && (
                          <span className="rounded bg-[#0B4EA2]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B4EA2]">
                            {translateStatus(resolution.pendingPayment.payment_type, lang)}
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.methodCol}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#081121]">
                      {methodDisplayLabel(resolution.pendingPayment?.method)}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.refCol}
                    </div>
                    <div
                      dir="ltr"
                      data-testid="approval-lock-payment-ref"
                      className="mt-1 font-mono text-xs font-bold text-[#081121] break-all"
                    >
                      {resolution.pendingPayment?.reference || translateStatus('pending_review', lang)}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] font-medium text-slate-500">
                      {gf.approvalStage.submittedAtCol}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums" dir="ltr">
                      {(resolution.pendingPayment?.submitted_at || activeInvoice?.created_at || '')
                        .slice(0, 16)
                        .replace('T', ' ') || '—'}
                    </div>
                  </div>
                  {resolution.pendingPayment?.has_encrypted_receipt && (
                    <div className="bg-white p-4 col-span-2 sm:col-span-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500">
                          {gf.approvalStage.receiptFileCol}
                        </div>
                        <div
                          className="mt-0.5 truncate font-mono text-xs font-semibold text-[#081121]"
                          dir="ltr"
                        >
                          {resolution.pendingPayment.receipt_file_name || 'receipt.png'}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="approval-preview-receipt-btn"
                        disabled={loadingRemoteReceipt}
                        onClick={() =>
                          resolution.pendingPayment &&
                          void handleOpenStage4EncryptedReceipt(resolution.pendingPayment)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#0B4EA2] hover:border-[#0B4EA2] hover:bg-white disabled:opacity-60 transition cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{gf.approvalStage.previewReceiptBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview of Locked Modules */}
              <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-4">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B4EA2] mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-[#081121]">
                    {gf.approvalStage.lockedModulesTitle}
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600">
                    {gf.approvalStage.lockedModulesDesc}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="approval-check-status-btn"
                    onClick={() => void handleManualApprovalCheck()}
                    disabled={checkingApproval}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#081121] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingApproval ? 'animate-spin' : ''}`} />
                    <span>
                      {checkingApproval
                        ? gf.approvalStage.checkingBtn
                        : gf.approvalStage.checkNowBtn}
                    </span>
                  </button>
                  {activeInvoice && (
                    <button
                      type="button"
                      onClick={() => onOpenStatement(activeInvoice)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs font-semibold text-[#081121] hover:bg-[#F7F9FC] transition cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5 text-[#0B4EA2]" />
                      <span>{gf.approvalStage.viewStatementBtn}</span>
                    </button>
                  )}
                </div>

                <a
                  href="mailto:support@fremove.com?subject=Payment%20Verification%20Inquiry"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4EA2] hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{gf.approvalStage.contactSupportBtn}</span>
                </a>
              </div>
            </div>
          </section>
        )}
      </main>

      {previewFile && (
        <Suspense fallback={null}>
          <FilePreviewModal
            isOpen={Boolean(previewFile)}
            file={previewFile}
            onClose={handleClosePreview}
            lang={lang}
          />
        </Suspense>
      )}
    </div>
  );
}
