import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import type { LangCode } from '../data/translations';
import { formatCurrencyUsd } from '../lib/caseLogic';
import { getProviderDisplayName, type WalletProvider } from '../lib/paymentLinks';
import { BrandLogoMark } from './BrandLogoMark';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';
import { QrCodeImage } from './QrCodeImage';

interface PayLinkPageProps {
  lang?: LangCode;
  onChangeLang?: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
}

interface PublicPayLinkPayload {
  link: {
    id: string;
    token: string;
    invoice_number: string;
    customer_name: string;
    provider: WalletProvider;
    wallet_address: string;
    wallet_label: string;
    payment_type: 'full' | 'deposit' | 'installment';
    installment_number?: number | null;
    installment_total?: number | null;
    amount_usd: number;
    currency: string;
    status: 'pending' | 'paid' | 'cancelled' | 'expired';
    note?: string;
    expires_at?: string;
    paid_at?: string;
    payment_id?: string;
    transaction_ref?: string;
    instructions?: string;
    provider_enabled?: boolean;
  };
  invoice_summary: {
    invoice_number: string;
    case_number: string;
    service_name: string;
    status: string;
    totalUsd: number;
    approvedPaidUsd: number;
    pendingUsd: number;
    remainingUsd: number;
  };
}

export function PayLinkPage({
  lang = 'en',
  onChangeLang,
  onNavigate,
}: PayLinkPageProps) {
  const t = PORTAL_TRANSLATIONS[lang];
  const copy = t.paymentsModule.publicPayPage;
  const plCopy = t.paymentsModule.payLinks;

  const token =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('token')?.trim() || ''
      : '';

  const [payload, setPayload] = useState<PublicPayLinkPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [txRef, setTxRef] = useState('');
  const [payerName, setPayerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [settledReceipt, setSettledReceipt] = useState<{
    id: string;
    reference: string;
    amount_usd: number;
    alreadyProcessed: boolean;
  } | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const loadLink = useCallback(async () => {
    if (!token) {
      setLoadError(copy.notFoundSubtitle);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`/api/public-pay-link.php?token=${encodeURIComponent(token)}`);
      const json = await res.json();
      if (!res.ok) {
        setLoadError(json.error || copy.notFoundSubtitle);
        return;
      }
      setPayload(json);
      if (json.link?.status === 'paid' && json.link.payment_id) {
        setSettledReceipt({
          id: json.link.payment_id,
          reference: json.link.transaction_ref || '',
          amount_usd: Number(json.link.amount_usd || 0),
          alreadyProcessed: true,
        });
      }
    } catch {
      setLoadError(copy.notFoundSubtitle);
    } finally {
      setLoading(false);
    }
  }, [token, copy.notFoundSubtitle]);

  useEffect(() => {
    void loadLink();
  }, [loadLink]);

  const handleCopyWallet = async (wallet: string) => {
    try {
      await navigator.clipboard.writeText(wallet);
      setCopiedWallet(true);
      window.setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleConfirmSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/public-pay-link.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          transaction_ref: txRef.trim(),
          payer_name: payerName.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || t.common.noResults);
        return;
      }
      if (json.invoice_summary && payload) {
        setPayload({
          ...payload,
          link: json.link ? { ...payload.link, ...json.link } : payload.link,
          invoice_summary: json.invoice_summary,
        });
      }
      setSettledReceipt({
        id: json.payment?.id || json.link?.payment_id || 'receipt',
        reference: json.payment?.reference || txRef.trim(),
        amount_usd: Number(json.payment?.amount_usd || payload?.link.amount_usd || 0),
        alreadyProcessed: Boolean(json.already_processed),
      });
    } catch {
      setSubmitError(t.common.noResults);
    } finally {
      setSubmitting(false);
    }
  };

  const payUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#081121] flex flex-col">
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center cursor-pointer"
          >
            <BrandLogoMark size="sm" tone="light" label={t.common.brand} />
          </button>
          <div className="flex items-center gap-2.5">
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChangeLang={onChangeLang} />}
            <button
              type="button"
              onClick={() => onNavigate('/workspace')}
              className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#081121] hover:bg-slate-50 cursor-pointer"
            >
              {copy.portalBtn}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex-1 w-full max-w-4xl px-4 py-8 sm:px-6">
        {loading ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            {copy.loadingText}
          </div>
        ) : loadError || !payload ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs space-y-4">
            <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" />
            <div className="space-y-1">
              <h1 className="font-display text-lg font-bold text-[#081121]">{copy.notFoundTitle}</h1>
              <p className="text-xs text-slate-600 max-w-md mx-auto">{loadError || copy.notFoundSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-xl bg-[#081121] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] cursor-pointer"
            >
              {copy.backHomeBtn}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0E7490]">
                {copy.eyebrow}
              </div>
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#081121]">
                {(payload.link.provider === 'zaincash'
                  ? plCopy.zaincashTitle
                  : payload.link.provider === 'fib'
                    ? plCopy.fibTitle
                    : plCopy.qicardTitle) || getProviderDisplayName(payload.link.provider)}{' '}
                ·{' '}
                <span dir="ltr" className="font-mono">
                  {formatCurrencyUsd(payload.link.amount_usd)}
                </span>
              </h1>
            </div>

            {payload.link.status === 'cancelled' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                {copy.cancelledBanner}
              </div>
            )}

            {payload.link.status === 'expired' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
                {copy.expiredBanner}
              </div>
            )}

            {payload.link.provider_enabled === false && (
              <div
                data-testid="public-pay-method-disabled-banner"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
              >
                {t.paymentsModule.systemControls.clientNoMethodsBody}
              </div>
            )}

            {/* Invoice balance summary */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5 text-xs font-semibold text-[#081121]">
                {copy.billSummaryTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200/75">
                <div className="bg-white p-4">
                  <div className="text-xs text-slate-500">{copy.invoiceLabel}</div>
                  <div className="mt-1 font-mono text-xs font-bold text-[#081121]" dir="ltr">
                    {payload.invoice_summary.invoice_number}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                    {payload.invoice_summary.service_name}
                  </div>
                </div>
                <div className="bg-white p-4">
                  <div className="text-xs text-slate-500">{copy.totalBillLabel}</div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#081121]" dir="ltr">
                    {formatCurrencyUsd(payload.invoice_summary.totalUsd)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {copy.alreadyPaidLabel}:{' '}
                    <span dir="ltr" className="font-mono">
                      {formatCurrencyUsd(payload.invoice_summary.approvedPaidUsd)}
                    </span>
                  </div>
                </div>
                <div className="bg-white p-4">
                  <div className="text-xs text-slate-500">{copy.remainingLabel}</div>
                  <div className="mt-1 font-mono text-sm font-bold tabular-nums text-amber-700" dir="ltr">
                    {formatCurrencyUsd(payload.invoice_summary.remainingUsd)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {copy.caseLabel}: <span dir="ltr" className="font-mono">{payload.invoice_summary.case_number}</span>
                  </div>
                </div>
                <div className="bg-[#081121] p-4 text-white">
                  <div className="text-xs text-[#7DD3FC]">{copy.amountDueNowLabel}</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums" dir="ltr">
                    {formatCurrencyUsd(payload.link.amount_usd)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {payload.link.payment_type === 'deposit'
                      ? plCopy.typeDeposit
                      : payload.link.payment_type === 'installment'
                        ? `${plCopy.typeInstallment}${
                            payload.link.installment_number && payload.link.installment_total
                              ? ` ${payload.link.installment_number}/${payload.link.installment_total}`
                              : ''
                          }`
                        : plCopy.typeFull}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-12">
              {/* Wallet + QR Card */}
              <div className="md:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col items-center text-center space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#081121]">
                  <Wallet className="h-4 w-4 text-[#0E7490]" />
                  <span>{copy.destinationTitle}</span>
                </div>
                <QrCodeImage value={payUrl} size={184} alt={payload.link.invoice_number} />
                <div className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-3.5 space-y-2">
                  <div className="text-[11px] font-medium text-slate-500">
                    {payload.link.wallet_label}
                  </div>
                  <div
                    data-testid="public-pay-wallet-address"
                    dir="ltr"
                    className="font-mono text-sm font-bold text-[#081121] break-all"
                  >
                    {payload.link.wallet_address}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyWallet(payload.link.wallet_address)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#081121] cursor-pointer"
                  >
                    {copiedWallet ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedWallet ? plCopy.copiedBtn : copy.copyWalletBtn}</span>
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {payload.link.instructions || copy.scanQrHint}
                </p>
              </div>

              {/* Settlement confirmation or auto-receipt */}
              <div className="md:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
                {settledReceipt ? (
                  <div data-testid="public-pay-settled-receipt" className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700 mt-0.5" />
                      <div>
                        <h2 className="font-display text-base font-bold text-[#081121]">
                          {copy.settledTitle}
                        </h2>
                        <p className="mt-1 text-xs text-slate-600">
                          {settledReceipt.alreadyProcessed
                            ? copy.alreadySettledNote
                            : copy.settledSubtitle}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 grid gap-3 sm:grid-cols-2 text-xs">
                      <div>
                        <div className="text-emerald-800/80 text-[11px]">{copy.receiptIdLabel}</div>
                        <div className="mt-0.5 font-mono font-bold text-[#081121]" dir="ltr">
                          {settledReceipt.id}
                        </div>
                      </div>
                      <div>
                        <div className="text-emerald-800/80 text-[11px]">{copy.txRefLabel}</div>
                        <div className="mt-0.5 font-mono font-bold text-[#081121]" dir="ltr">
                          {settledReceipt.reference}
                        </div>
                      </div>
                      <div>
                        <div className="text-emerald-800/80 text-[11px]">{copy.amountDueNowLabel}</div>
                        <div className="mt-0.5 font-mono font-bold text-emerald-800" dir="ltr">
                          {formatCurrencyUsd(settledReceipt.amount_usd)}
                        </div>
                      </div>
                      <div>
                        <div className="text-emerald-800/80 text-[11px]">{copy.postedStatusLabel}</div>
                        <div className="mt-0.5 inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{copy.autoApprovedTag}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('/workspace')}
                      className="rounded-xl bg-[#081121] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] cursor-pointer"
                    >
                      {copy.portalBtn}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmSubmit} className="space-y-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#081121]">
                        {copy.confirmTitle}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {copy.confirmSubtitle}
                      </p>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                      >
                        {submitError}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#081121] mb-1.5">
                        {copy.txRefLabel}
                      </label>
                      <input
                        type="text"
                        required
                        dir="ltr"
                        data-testid="public-pay-tx-ref-input"
                        disabled={payload.link.status !== 'pending'}
                        value={txRef}
                        onChange={(e) => setTxRef(e.target.value)}
                        placeholder={copy.txRefPlaceholder}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 font-mono text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white text-start disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#081121] mb-1.5">
                        {copy.payerNameLabel}
                      </label>
                      <input
                        type="text"
                        disabled={payload.link.status !== 'pending'}
                        value={payerName}
                        onChange={(e) => setPayerName(e.target.value)}
                        placeholder={copy.payerNamePlaceholder}
                        className="w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white disabled:opacity-50"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={
                        submitting ||
                        payload.link.status !== 'pending' ||
                        payload.link.provider_enabled === false
                      }
                      data-testid="public-pay-confirm-btn"
                      className="w-full rounded-xl bg-emerald-700 px-5 py-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-55 transition cursor-pointer"
                    >
                      {submitting ? copy.submittingBtn : copy.submitBtn}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
