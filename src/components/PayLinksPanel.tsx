import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { authFetch } from '../lib/authClient';
import { formatCurrencyUsd, type InvoiceRecord } from '../lib/caseLogic';
import {
  buildPayLinkUrl,
  buildWhatsAppBillReminderUrl,
  calculatePaymentLinkAmount,
  DEFAULT_SYSTEM_CONTROLS,
  getProviderDisplayName,
  isPaymentMethodEnabledForCustomers,
  normalizeSystemControls,
  type ClinicWalletConfig,
  type InvoiceBalanceSummary,
  type PaymentLinkRecord,
  type PaymentLinkType,
  type SystemControlsConfig,
  type WalletProvider,
} from '../lib/paymentLinks';
import { QrCodeImage } from './QrCodeImage';

type EnrichedInvoice = InvoiceRecord & {
  customer_name?: string;
  customer_phone?: string;
  balance?: InvoiceBalanceSummary;
};

interface PayLinksPanelProps {
  mode: 'customer' | 'staff';
  lang?: LangCode;
  externalWallets?: ClinicWalletConfig | null;
  externalSystemControls?: SystemControlsConfig | null;
  selectedInvoiceId?: string;
  readOnly?: boolean;
  onLinkActivity?: () => void;
  onWalletsLoaded?: (wallets: ClinicWalletConfig) => void;
  onSummaryChange?: (stats: {
    unpaidInvoices: number;
    pendingLinks: number;
    paidLinks: number;
  }) => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

export function PayLinksPanel({
  mode,
  lang = 'en',
  externalWallets,
  externalSystemControls,
  selectedInvoiceId,
  readOnly = false,
  onLinkActivity,
  onWalletsLoaded,
  onSummaryChange,
  onNotify,
}: PayLinksPanelProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const copy = t.paymentsModule.payLinks;

  const [wallets, setWallets] = useState<ClinicWalletConfig | null>(externalWallets || null);
  const [systemControls, setSystemControls] = useState<SystemControlsConfig>(() =>
    normalizeSystemControls(externalSystemControls || DEFAULT_SYSTEM_CONTROLS)
  );
  const [links, setLinks] = useState<PaymentLinkRecord[]>([]);
  const [invoices, setInvoices] = useState<EnrichedInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [invoiceId, setInvoiceId] = useState(selectedInvoiceId || '');
  const [provider, setProvider] = useState<WalletProvider>('zaincash');
  const [payType, setPayType] = useState<PaymentLinkType>('deposit');
  const [depositPct, setDepositPct] = useState(30);
  const [instNumber, setInstNumber] = useState(1);
  const [instTotal, setInstTotal] = useState(3);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [note, setNote] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [canCreateLinks, setCanCreateLinks] = useState<boolean>(mode === 'staff' && !readOnly);
  const [clientRefs, setClientRefs] = useState<Record<string, string>>({});
  const [clientPayerNames, setClientPayerNames] = useState<Record<string, string>>({});
  const [submittingLinkId, setSubmittingLinkId] = useState<string | null>(null);

  useEffect(() => {
    if (externalWallets) {
      setWallets(externalWallets);
    }
  }, [externalWallets]);

  useEffect(() => {
    if (externalSystemControls) {
      setSystemControls(normalizeSystemControls(externalSystemControls));
    }
  }, [externalSystemControls]);

  useEffect(() => {
    if (selectedInvoiceId) {
      setInvoiceId(selectedInvoiceId);
    }
  }, [selectedInvoiceId]);

  const loadPayLinks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/billing-pay-links.php');
      if (!res.ok) return;
      const json = await res.json();
      if (json.wallets) {
        setWallets(json.wallets);
        onWalletsLoaded?.(json.wallets);
      }
      if (json.system_controls) {
        setSystemControls(normalizeSystemControls(json.system_controls));
      }
      if (typeof json.can_create_links === 'boolean') {
        setCanCreateLinks(mode === 'staff' && !readOnly && json.can_create_links);
      } else {
        setCanCreateLinks(mode === 'staff' && !readOnly);
      }
      const nextLinks: PaymentLinkRecord[] = Array.isArray(json.links) ? json.links : [];
      setLinks(nextLinks);
      const invs: EnrichedInvoice[] = Array.isArray(json.invoices) ? json.invoices : [];
      setInvoices(invs);
      const unpaidInvoicesCount = invs.filter((inv) => {
        const rem = inv.balance ? inv.balance.remainingUsd : inv.status === 'paid' ? 0 : inv.amount_usd;
        return rem > 0;
      }).length;
      const pendingLinksCount = nextLinks.filter((l) => l.status === 'pending').length;
      const paidLinksCount = nextLinks.filter((l) => l.status === 'paid').length;
      onSummaryChange?.({
        unpaidInvoices: unpaidInvoicesCount,
        pendingLinks: pendingLinksCount,
        paidLinks: paidLinksCount,
      });
      setInvoiceId((curr) => {
        if (curr && invs.some((i) => i.id === curr)) return curr;
        const firstUnpaid = invs.find((i) => (i.balance?.remainingUsd ?? i.amount_usd) > 0);
        return firstUnpaid?.id || invs[0]?.id || '';
      });
    } finally {
      setLoading(false);
    }
  }, [mode, readOnly, onSummaryChange, onWalletsLoaded]);

  useEffect(() => {
    void loadPayLinks();
  }, [loadPayLinks]);

  const payableInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const rem = inv.balance ? inv.balance.remainingUsd : inv.status === 'paid' ? 0 : inv.amount_usd;
        return rem > 0;
      }),
    [invoices]
  );

  const activeInvoice = useMemo(
    () => payableInvoices.find((i) => i.id === invoiceId) || payableInvoices[0] || null,
    [payableInvoices, invoiceId]
  );

  const enabledWalletProviders = useMemo(
    () =>
      (['zaincash', 'qicard', 'fib'] as const).filter((p) =>
        isPaymentMethodEnabledForCustomers(systemControls, p)
      ),
    [systemControls]
  );

  useEffect(() => {
    if (
      enabledWalletProviders.length > 0 &&
      !enabledWalletProviders.includes(provider)
    ) {
      setProvider(enabledWalletProviders[0]);
    }
  }, [enabledWalletProviders, provider]);

  useEffect(() => {
    if (activeInvoice?.customer_phone && !whatsappPhone) {
      setWhatsappPhone(activeInvoice.customer_phone);
    }
  }, [activeInvoice, whatsappPhone]);

  const remainingUsd = activeInvoice
    ? activeInvoice.balance?.remainingUsd ?? activeInvoice.amount_usd
    : 0;

  const computedPreview = useMemo(() => {
    if (!activeInvoice) return 0;
    const calc = calculatePaymentLinkAmount({
      remainingUsd,
      paymentType: payType,
      customAmountUsd: customAmount.trim() !== '' ? Number(customAmount) : undefined,
      depositPercent: depositPct,
      installmentTotal: instTotal,
    });
    return calc.ok ? calc.amountUsd : remainingUsd;
  }, [activeInvoice, remainingUsd, payType, customAmount, depositPct, instTotal]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeInvoice || submitting || readOnly) return;
    setSubmitting(true);
    try {
      const res = await authFetch('/api/billing-pay-links.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          invoice_id: activeInvoice.id,
          provider,
          payment_type: payType,
          deposit_percent: depositPct,
          installment_number: instNumber,
          installment_total: instTotal,
          amount_usd: customAmount.trim() !== '' ? Number(customAmount) : undefined,
          whatsapp_phone: whatsappPhone.trim(),
          note: note.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify?.('error', json.error || t.common.noResults);
        return;
      }
      setCustomAmount('');
      setNote('');
      onNotify?.('success', copy.generatedSuccess(activeInvoice.invoice_number));
      onLinkActivity?.();
      await loadPayLinks();
    } catch {
      onNotify?.('error', t.common.noResults);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReminded = async (link: PaymentLinkRecord) => {
    try {
      const res = await authFetch('/api/billing-pay-links.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_reminded',
          id: link.id,
          whatsapp_phone: whatsappPhone.trim() || link.whatsapp_phone || link.customer_phone,
        }),
      });
      if (res.ok) {
        onLinkActivity?.();
        await loadPayLinks();
      }
    } catch {
      // ignore non-blocking telemetry
    }
  };

  const handleCancelLink = async (id: string) => {
    try {
      const res = await authFetch('/api/billing-pay-links.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify?.('error', json.error || t.common.noResults);
        return;
      }
      onNotify?.('success', copy.cancelledToast);
      onLinkActivity?.();
      await loadPayLinks();
    } catch {
      onNotify?.('error', t.common.noResults);
    }
  };

  const handleClientConfirmQrPayment = async (e: FormEvent, link: PaymentLinkRecord) => {
    e.preventDefault();
    if (submittingLinkId) return;
    const rawRef = (clientRefs[link.id] || '').trim();
    const rawPayer = (clientPayerNames[link.id] || '').trim();
    if (!rawRef) return;

    setSubmittingLinkId(link.id);
    try {
      const res = await fetch('/api/public-pay-link.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: link.token,
          transaction_ref: rawRef,
          payer_name: rawPayer,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify?.('error', json.error || t.common.noResults);
        return;
      }
      setClientRefs((prev) => ({ ...prev, [link.id]: '' }));
      setClientPayerNames((prev) => ({ ...prev, [link.id]: '' }));
      onNotify?.('success', copy.settledSuccess(link.invoice_number));
      onLinkActivity?.();
      await loadPayLinks();
    } catch {
      onNotify?.('error', t.common.noResults);
    } finally {
      setSubmittingLinkId(null);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const typeLabelMap: Record<PaymentLinkType, string> = {
    full: copy.typeFull,
    deposit: copy.typeDeposit,
    installment: copy.typeInstallment,
  };

  return (
    <section
      data-testid="pay-links-panel"
      className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 p-5 sm:p-6">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#0E7490]" />
            <h2 className="font-display text-base font-bold text-[#081121]">
              {mode === 'staff' ? copy.titleStaff : copy.titleCustomer}
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            {mode === 'staff' ? copy.subtitleStaff : copy.subtitleCustomer}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadPayLinks()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white hover:text-[#081121] cursor-pointer transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.common.refresh}</span>
        </button>
      </div>

      {/* Active clinic settlement wallets: ZainCash · QiCard · FIB */}
      {wallets && (() => {
        const walletCards = [
          {
            key: 'zaincash' as const,
            title: copy.zaincashTitle,
            label: wallets.zaincash_label,
            address: wallets.zaincash_wallet,
            tone: 'text-emerald-700',
            testId: 'active-zaincash-wallet',
          },
          {
            key: 'qicard' as const,
            title: copy.qicardTitle,
            label: wallets.qicard_label,
            address: wallets.qicard_wallet,
            tone: 'text-[#0B4EA2]',
            testId: 'active-qicard-wallet',
          },
          {
            key: 'fib' as const,
            title: copy.fibTitle,
            label: wallets.fib_label,
            address: wallets.fib_wallet,
            tone: 'text-[#0E7490]',
            testId: 'active-fib-wallet',
          },
        ].filter((w) =>
          mode === 'staff'
            ? true
            : isPaymentMethodEnabledForCustomers(systemControls, w.key)
        );
        if (walletCards.length === 0) return null;
        const gridColsClass =
          walletCards.length === 1
            ? 'md:grid-cols-1'
            : walletCards.length === 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-3';
        return (
        <div className={`grid gap-px border-b border-slate-200/80 bg-slate-200/80 ${gridColsClass}`}>
          {walletCards.map((w) => {
            const isMethodEnabled = isPaymentMethodEnabledForCustomers(systemControls, w.key);
            return (
            <div key={w.key} className="flex min-w-0 flex-col justify-between gap-2 bg-[#F7F9FC] px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-xs font-bold ${w.tone}`}>{w.title}</span>
                  {mode === 'staff' && !isMethodEnabled && (
                    <span className="text-[10px] font-semibold text-rose-700">
                      ({t.paymentsModule.systemControls.methodPausedBadge})
                    </span>
                  )}
                </div>
                {w.address && (
                  <button
                    type="button"
                    onClick={() => void copyText(`wallet-${w.key}`, w.address)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-[#081121] hover:border-slate-300 cursor-pointer transition"
                  >
                    {copiedKey === `wallet-${w.key}` ? (
                      <Check className="h-3 w-3 text-emerald-700" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedKey === `wallet-${w.key}` ? copy.copiedBtn : copy.copyWalletBtn}</span>
                  </button>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-600 leading-snug">
                  {w.label}
                </div>
                <div
                  data-testid={w.testId}
                  dir="ltr"
                  className="mt-1 font-mono text-sm font-bold text-[#081121] break-all rtl:text-right"
                >
                  {w.address || copy.missingWalletHint}
                </div>
              </div>
            </div>
            );
          })}
        </div>
        );
      })()}

      {/* Generator form: ONLY Central Admin and Staff Console operators */}
      {mode === 'customer' ? (
        <div
          data-testid="client-qr-readonly-notice"
          className="flex items-start gap-2.5 border-b border-slate-200/80 bg-[#F7F9FC]/70 px-5 py-3.5 text-xs text-slate-600 sm:px-6"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0E7490] mt-0.5" />
          <span>{copy.customerNotice}</span>
        </div>
      ) : (
        canCreateLinks &&
        !readOnly && (
          <form onSubmit={handleGenerate} className="border-b border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="text-xs font-bold text-[#081121]">{copy.createTitle}</div>
          {payableInvoices.length === 0 ? (
            <div className="rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-4 py-3 text-xs text-slate-600">
              {copy.noUnpaidInvoices}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-6">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.invoiceLabel}
                </label>
                <select
                  data-testid="paylink-invoice-select"
                  value={activeInvoice?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setInvoiceId(nextId);
                    const nextInv = payableInvoices.find((i) => i.id === nextId);
                    if (nextInv?.customer_phone) setWhatsappPhone(nextInv.customer_phone);
                  }}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                >
                  {payableInvoices.map((inv) => {
                    const rem = inv.balance?.remainingUsd ?? inv.amount_usd;
                    return (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoice_number} ·{' '}
                        {mode === 'staff' ? `${inv.customer_name || inv.customer_email} · ` : ''}
                        {copy.remainingLabel(formatCurrencyUsd(rem))}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.providerLabel}
                </label>
                <select
                  data-testid="paylink-provider-select"
                  value={provider}
                  disabled={enabledWalletProviders.length === 0}
                  onChange={(e) => setProvider(e.target.value as WalletProvider)}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                >
                  {(['zaincash', 'qicard', 'fib'] as const).map((provKey) => {
                    const active = isPaymentMethodEnabledForCustomers(systemControls, provKey);
                    const provTitle =
                      provKey === 'zaincash'
                        ? copy.zaincashTitle
                        : provKey === 'qicard'
                          ? copy.qicardTitle
                          : copy.fibTitle;
                    return (
                      <option key={provKey} value={provKey} disabled={!active}>
                        {provTitle}
                        {!active ? ` (${t.paymentsModule.systemControls.methodPausedBadge})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.typeLabel}
                </label>
                <select
                  data-testid="paylink-type-select"
                  value={payType}
                  onChange={(e) => {
                    setPayType(e.target.value as PaymentLinkType);
                    setCustomAmount('');
                  }}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                >
                  <option value="deposit">{copy.typeDeposit}</option>
                  <option value="installment">{copy.typeInstallment}</option>
                  <option value="full">{copy.typeFull}</option>
                </select>
              </div>

              {payType === 'deposit' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {copy.depositPercentLabel}
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={95}
                    dir="ltr"
                    value={depositPct}
                    onChange={(e) => {
                      setDepositPct(Number(e.target.value) || 30);
                      setCustomAmount('');
                    }}
                    className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                  />
                </div>
              )}

              {payType === 'installment' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {copy.installmentNumberLabel} / {copy.installmentTotalLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={instTotal}
                      dir="ltr"
                      aria-label={copy.installmentNumberLabel}
                      value={instNumber}
                      onChange={(e) => setInstNumber(Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                    />
                    <input
                      type="number"
                      min={2}
                      max={12}
                      dir="ltr"
                      aria-label={copy.installmentTotalLabel}
                      value={instTotal}
                      onChange={(e) => {
                        setInstTotal(Number(e.target.value) || 3);
                        setCustomAmount('');
                      }}
                      className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-2.5 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              <div className={payType === 'full' ? 'md:col-span-2' : ''}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.amountLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={1}
                  max={remainingUsd || 99999}
                  dir="ltr"
                  data-testid="paylink-amount-input"
                  value={customAmount !== '' ? customAmount : String(computedPreview)}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 font-mono font-bold text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.whatsappPhoneLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  data-testid="paylink-whatsapp-phone"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder={copy.whatsappPhonePlaceholder}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition text-start"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {copy.noteLabel}
                </label>
                <input
                  type="text"
                  data-testid="paylink-note-input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={copy.notePlaceholder}
                  className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3 py-2 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="generate-paylink-btn"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#081121] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  <span>{submitting ? copy.generatingBtn : copy.generateBtn}</span>
                </button>
              </div>
            </div>
          )}
        </form>
        )
      )}

      {/* Active links & scannable QR bills */}
      <div className="p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-600">
            {copy.activeLinksTitle}
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500">{links.length}</span>
        </div>

        {links.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-[#F7F9FC] px-4 py-5 text-center text-xs text-slate-500">
            {copy.emptyLinks}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {links.map((link) => {
              const payUrl = buildPayLinkUrl(origin, link.token);
              const waUrl = buildWhatsAppBillReminderUrl({
                phone: whatsappPhone || link.whatsapp_phone || link.customer_phone,
                recipientName: link.customer_name || link.customer_email,
                invoiceNumber: link.invoice_number,
                paymentType: link.payment_type,
                installmentNumber: link.installment_number,
                installmentTotal: link.installment_total,
                amountUsd: link.amount_usd,
                provider: link.provider,
                walletAddress: link.wallet_address,
                payLinkUrl: payUrl,
                isReminder: link.whatsapp_sent_count > 0,
                lang,
              });
              const statusTone =
                link.status === 'paid'
                  ? 'text-emerald-700'
                  : link.status === 'cancelled' || link.status === 'expired'
                    ? 'text-rose-700'
                    : 'text-amber-700';

              return (
                <div
                  key={link.id}
                  data-testid={`paylink-card-${link.id}`}
                  className="flex min-w-0 flex-col sm:flex-row gap-4 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4"
                >
                  <div className="shrink-0 flex flex-col items-center justify-center">
                    <QrCodeImage
                      value={payUrl}
                      size={124}
                      alt={`${link.invoice_number} QR`}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#081121]" dir="ltr">
                          {link.invoice_number}
                        </span>
                        <span className={`text-[11px] font-semibold ${statusTone}`}>
                          {copy.statusLabels[link.status] || link.status}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            link.provider === 'zaincash'
                              ? 'text-emerald-700'
                              : link.provider === 'fib'
                                ? 'text-[#0E7490]'
                                : 'text-[#0B4EA2]'
                          }`}
                        >
                          {link.provider === 'zaincash'
                            ? copy.zaincashTitle
                            : link.provider === 'fib'
                              ? copy.fibTitle
                              : copy.qicardTitle || getProviderDisplayName(link.provider)}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-700">
                          {typeLabelMap[link.payment_type]}
                          {link.payment_type === 'installment' &&
                          link.installment_number &&
                          link.installment_total
                            ? ` (${link.installment_number}/${link.installment_total})`
                            : ''}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          dir="ltr"
                          className="font-mono font-bold tabular-nums text-[#081121]"
                        >
                          {formatCurrencyUsd(link.amount_usd)}
                        </span>
                      </div>
                      {mode === 'staff' && (
                        <div className="mt-1 text-[11px] text-slate-600 truncate">
                          {link.customer_name || link.customer_email}
                        </div>
                      )}
                      <div className="mt-1 font-mono text-[11px] text-slate-500 truncate rtl:text-right" dir="ltr">
                        {link.wallet_address}
                      </div>
                      {link.note && (
                        <p className="mt-1 text-[11px] text-slate-600">{link.note}</p>
                      )}
                      {link.transaction_ref && (
                        <div className="mt-1 font-mono text-[11px] text-emerald-700" dir="ltr">
                          {copy.settledRefLabel}: {link.transaction_ref}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyText(`link-${link.id}`, payUrl)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-[#081121] cursor-pointer"
                      >
                        {copiedKey === `link-${link.id}` ? (
                          <Check className="h-3 w-3 text-emerald-700" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>
                          {copiedKey === `link-${link.id}` ? copy.copiedBtn : copy.copyPayLinkBtn}
                        </span>
                      </button>

                      <a
                        href={`/pay?token=${encodeURIComponent(link.token)}`}
                        data-testid={`open-paylink-${link.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0B4EA2]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B4EA2] hover:bg-[#0B4EA2]/5"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>{copy.openPayPageBtn}</span>
                      </a>

                      {mode === 'staff' && link.status === 'pending' && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`whatsapp-paylink-${link.id}`}
                          onClick={() => void handleMarkReminded(link)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3 w-3" />
                          <span>
                            {link.whatsapp_sent_count > 0
                              ? `${copy.sendReminderBtn} (${copy.remindedCount(link.whatsapp_sent_count)})`
                              : copy.sendWhatsAppBtn}
                          </span>
                        </a>
                      )}

                      {mode === 'staff' && !readOnly && link.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelLink(link.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <XCircle className="h-3 w-3" />
                          <span>{copy.cancelLinkBtn}</span>
                        </button>
                      )}
                    </div>

                    {mode === 'customer' && link.status === 'pending' && (
                      <form
                        data-testid={`client-qr-submit-form-${link.id}`}
                        onSubmit={(e) => void handleClientConfirmQrPayment(e, link)}
                        className="mt-1 border-t border-slate-200/80 pt-3 space-y-2"
                      >
                        <div className="text-[11px] font-semibold text-[#081121]">
                          {copy.submitTransferTitle}
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            required
                            dir="ltr"
                            data-testid={`client-qr-ref-input-${link.id}`}
                            value={clientRefs[link.id] || ''}
                            onChange={(e) =>
                              setClientRefs((prev) => ({ ...prev, [link.id]: e.target.value }))
                            }
                            placeholder={copy.txRefPlaceholder}
                            className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 font-mono text-[11px] text-[#081121] outline-none focus:border-[#0B4EA2] text-start"
                          />
                          <input
                            type="text"
                            data-testid={`client-qr-payer-input-${link.id}`}
                            value={clientPayerNames[link.id] || ''}
                            onChange={(e) =>
                              setClientPayerNames((prev) => ({
                                ...prev,
                                [link.id]: e.target.value,
                              }))
                            }
                            placeholder={copy.payerNamePlaceholder}
                            className="w-full rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-[11px] text-[#081121] outline-none focus:border-[#0B4EA2]"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={submittingLinkId === link.id}
                          data-testid={`client-qr-submit-btn-${link.id}`}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#081121] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
                        >
                          <Send className="h-3 w-3 text-[#7DD3FC]" />
                          <span>
                            {submittingLinkId === link.id
                              ? copy.submittingTransferBtn
                              : copy.submitTransferBtn}
                          </span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
