import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { LangCode } from '../data/translations';
import { PORTAL_TRANSLATIONS, translateStatus } from '../data/portalTranslations';
import { authFetch } from '../lib/authClient';
import { formatCurrencyUsd, type InvoiceRecord } from '../lib/caseLogic';
import {
  buildGammalCheckoutUrl,
  GAMMAL_DEFAULT_PUBLIC_KEY_URL,
  GAMMAL_DEFAULT_VERIFY_URL,
  parseGammalGatewayConfigResponse,
  summarizeGammalPublicKey,
  type GammalGatewayConfig,
} from '../lib/gammalPay';

export interface PaymentGatewayProps {
  invoices: InvoiceRecord[];
  selectedInvoiceId: string;
  onSelectInvoice: (invoiceId: string) => void;
  lang?: LangCode;
  enabled?: boolean;
  initialConfig?: Partial<GammalGatewayConfig>;
  onError?: (message: string) => void;
  onCheckoutStarted?: (details: {
    invoiceId: string;
    projectId: string;
    currency: string;
    checkoutUrl: string;
  }) => void;
}

const DEFAULT_GATEWAY_CONFIG: GammalGatewayConfig = {
  configured: false,
  projectId: '',
  currency: 'USD',
  noFees: false,
  publicKey: '',
  publicKeyUrl: GAMMAL_DEFAULT_PUBLIC_KEY_URL,
  verifyUrl: GAMMAL_DEFAULT_VERIFY_URL,
};

export function PaymentGateway({
  invoices,
  selectedInvoiceId,
  onSelectInvoice,
  lang = 'en',
  enabled = true,
  initialConfig,
  onError,
  onCheckoutStarted,
}: PaymentGatewayProps) {
  const t = PORTAL_TRANSLATIONS[lang].workspace;
  const bt = t.billingTab;
  const dir = lang === 'ar' || lang === 'ku' ? 'rtl' : 'ltr';

  const [config, setConfig] = useState<GammalGatewayConfig>(() => ({
    ...DEFAULT_GATEWAY_CONFIG,
    ...initialConfig,
  }));
  const [remoteEnabled, setRemoteEnabled] = useState(true);
  const [loadingConfig, setLoadingConfig] = useState(!initialConfig?.projectId);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showPublicKey, setShowPublicKey] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/billing-gammal-config.php')
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        if (!active || !raw) return;
        if (typeof raw.enabled === 'boolean') {
          setRemoteEnabled(raw.enabled);
        }
        const parsed = parseGammalGatewayConfigResponse(raw);
        setConfig((prev) => ({
          configured: parsed.configured || Boolean(initialConfig?.configured),
          projectId: parsed.projectId || prev.projectId,
          currency: parsed.currency || prev.currency,
          noFees: parsed.noFees,
          publicKey: parsed.publicKey || prev.publicKey,
          publicKeyUrl: parsed.publicKeyUrl || prev.publicKeyUrl,
          verifyUrl: parsed.verifyUrl || prev.verifyUrl,
        }));
      })
      .catch(() => {
        // Keep fallback/initial config when offline
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });
    return () => {
      active = false;
    };
  }, [initialConfig?.configured]);

  const selectedInvoice = useMemo(
    () => invoices.find((inv) => inv.id === selectedInvoiceId) || null,
    [invoices, selectedInvoiceId]
  );

  const keySummary = useMemo(
    () => summarizeGammalPublicKey(config.publicKey, config.publicKeyUrl),
    [config.publicKey, config.publicKeyUrl]
  );

  const canPay = Boolean(config.configured && config.projectId && !loadingConfig);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!selectedInvoice) {
      const msg = bt.selectUnpaidInvoice;
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    if (!config.configured || !config.projectId) {
      const msg = bt.gammalNotConfiguredNote;
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    setBusy(true);
    try {
      const res = await authFetch('/api/billing-gammal-checkout.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoice_id: selectedInvoice.id,
          project_id: config.projectId,
          currency: config.currency,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = String(json.error || t.loadError);
        setLocalError(msg);
        onError?.(msg);
        return;
      }

      const callbackUrl = `${window.location.origin}/payment-success?invoice_id=${encodeURIComponent(selectedInvoice.id)}`;
      const checkoutUrl = String(
        json.checkout_url ||
          buildGammalCheckoutUrl({
            projectId: config.projectId,
            amount: selectedInvoice.amount_usd,
            description: `Full Remove Invoice ${selectedInvoice.invoice_number}`,
            currency: config.currency,
            noFees: config.noFees,
            callbackUrl,
          })
      );

      onCheckoutStarted?.({
        invoiceId: selectedInvoice.id,
        projectId: String(json.project_id || config.projectId),
        currency: String(json.currency || config.currency),
        checkoutUrl,
      });

      window.location.assign(checkoutUrl);
    } catch {
      const msg = t.loadError;
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setBusy(false);
    }
  };

  if (!enabled || !remoteEnabled) {
    return null;
  }

  return (
    <form
      onSubmit={handleSubmit}
      dir={dir}
      data-testid="gammal-pay-card"
      className="rounded-2xl border border-[#0B4EA2]/20 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 bg-[#F7F9FC] px-5 py-4 sm:px-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#0B4EA2]" />
            <h2 className="font-display text-base font-bold text-[#081121]">{bt.gammalTitle}</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4EA2]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0B4EA2]" />
              <span>{bt.gammalBadge}</span>
            </span>
          </div>
          <p className="text-xs text-slate-600">{bt.gammalDesc}</p>
        </div>

        {config.publicKey && (
          <button
            type="button"
            onClick={() => setShowPublicKey((prev) => !prev)}
            aria-expanded={showPublicKey}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#081121] hover:border-slate-300 transition cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#0B4EA2]" />
            <span>{showPublicKey ? bt.gammalHideKeyBtn : bt.gammalViewKeyBtn}</span>
            {showPublicKey ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Live Gateway Configuration Summary */}
      <div className="grid gap-px border-b border-slate-200/80 bg-slate-200/80 sm:grid-cols-3">
        <div className="bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {bt.gammalProjectLabel}
          </div>
          <div className="mt-1 font-mono text-xs font-bold text-[#081121]" dir="ltr">
            {loadingConfig
              ? '…'
              : config.projectId
                ? `#${config.projectId}`
                : bt.gammalNotSet}
          </div>
        </div>

        <div className="bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {bt.gammalCurrencyLabel}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-xs font-bold text-[#081121]" dir="ltr">
            <span>{config.currency}</span>
            {selectedInvoice && (
              <span className="font-sans text-xs font-medium text-slate-500">
                · {formatCurrencyUsd(selectedInvoice.amount_usd)}
              </span>
            )}
          </div>
        </div>

        <div className="bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {bt.gammalPublicKeyLabel}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#081121]">
            <ShieldCheck
              className={`h-3.5 w-3.5 shrink-0 ${
                keySummary.hasPem ? 'text-emerald-700' : 'text-[#0B4EA2]'
              }`}
            />
            <span className="truncate">
              {keySummary.hasPem ? bt.gammalKeyReady : bt.gammalKeyViaUrl}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {showPublicKey && config.publicKey && (
          <pre
            dir="ltr"
            className="max-h-36 overflow-auto rounded-xl border border-slate-200/90 bg-[#081121] p-3.5 font-mono text-[11px] leading-relaxed text-slate-100"
          >
            {config.publicKey}
          </pre>
        )}

        {/* Invoice Selection & Payment Initiation */}
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            aria-label={bt.selectUnpaidInvoice}
            value={selectedInvoiceId}
            onChange={(e) => {
              setLocalError(null);
              onSelectInvoice(e.target.value);
            }}
            className="sm:col-span-2 rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-3.5 py-2.5 text-xs text-[#081121] outline-none focus:border-[#0B4EA2] focus:bg-white transition"
          >
            <option value="">{bt.selectUnpaidInvoice}</option>
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.invoice_number} ({formatCurrencyUsd(inv.amount_usd)}) ·{' '}
                {translateStatus(inv.status, lang)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={busy || !canPay}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#081121] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B4EA2] disabled:opacity-60 transition cursor-pointer"
          >
            {busy ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
            <span>{busy ? bt.gammalRedirecting : bt.gammalPayBtn}</span>
          </button>
        </div>

        {localError && (
          <p role="alert" className="text-xs font-medium text-rose-700">
            {localError}
          </p>
        )}

        {!loadingConfig && !config.configured && (
          <p className="text-xs font-medium text-amber-800">{bt.gammalNotConfiguredNote}</p>
        )}
      </div>
    </form>
  );
}
