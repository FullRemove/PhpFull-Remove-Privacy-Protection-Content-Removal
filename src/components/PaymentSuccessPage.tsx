import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import type { LangCode } from '../data/translations';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import { authFetch } from '../lib/authClient';
import { parseGammalCallbackParams } from '../lib/gammalPay';
import { formatCurrencyUsd, type InvoiceRecord, type PaymentSubmission } from '../lib/caseLogic';
import { BrandLogoMark } from './BrandLogoMark';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';

interface PaymentSuccessPageProps {
  lang?: LangCode;
  onChangeLang?: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
}

type VerifyState =
  | { status: 'verifying' }
  | {
      status: 'verified';
      alreadyProcessed: boolean;
      payment: PaymentSubmission;
      invoice: InvoiceRecord;
    }
  | { status: 'auth_required'; message: string }
  | { status: 'error'; message: string; missingToken?: boolean };

export function PaymentSuccessPage({
  lang = 'en',
  onChangeLang,
  onNavigate,
}: PaymentSuccessPageProps) {
  const t = PORTAL_TRANSLATIONS[lang].workspace.paymentSuccessPage;
  const dir = lang === 'ar' || lang === 'ku' ? 'rtl' : 'ltr';
  const [callbackParams] = useState(() => parseGammalCallbackParams(window.location.search));
  const [state, setState] = useState<VerifyState>({ status: 'verifying' });

  const runVerification = useCallback(async () => {
    if (!callbackParams.paymentToken) {
      setState({
        status: 'error',
        missingToken: true,
        message: callbackParams.error || t.missingTokenNote,
      });
      return;
    }

    setState({ status: 'verifying' });
    try {
      const res = await authFetch('/api/billing-gammal-verify.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_token: callbackParams.paymentToken,
          invoice_id: callbackParams.invoiceId,
        }),
      });

      if (res.status === 401) {
        const json = await res.json().catch(() => ({}));
        // Differentiate between missing user session vs rejected token
        const errText = String(json.error || '');
        if (errText.toLowerCase().includes('authentication required')) {
          setState({ status: 'auth_required', message: t.authRequiredBody });
          return;
        }
        setState({
          status: 'error',
          message: errText || t.failedTitle,
        });
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok || !json.invoice || !json.payment) {
        setState({
          status: 'error',
          message: String(json.error || t.failedTitle),
        });
        return;
      }

      setState({
        status: 'verified',
        alreadyProcessed: Boolean(json.already_processed),
        payment: json.payment as PaymentSubmission,
        invoice: json.invoice as InvoiceRecord,
      });
    } catch {
      setState({
        status: 'error',
        message: PORTAL_TRANSLATIONS[lang].workspace.loadError,
      });
    }
  }, [callbackParams.error, callbackParams.invoiceId, callbackParams.paymentToken, lang, t.authRequiredBody, t.failedTitle, t.missingTokenNote]);

  useEffect(() => {
    void runVerification();
  }, [runVerification]);

  const handleSignInAndResume = () => {
    try {
      window.sessionStorage.setItem(
        'fullremove-post-login-redirect',
        `${window.location.pathname}${window.location.search}`
      );
    } catch {
      // ignore storage errors
    }
    onNavigate('/login');
  };

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC] text-[#07142B]">
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5">
          <button
            type="button"
            onClick={() => onNavigate('/workspace')}
            className="flex items-center gap-2.5 text-start cursor-pointer"
          >
            <BrandLogoMark size="sm" />
            <span className="font-display text-sm font-extrabold tracking-tight text-[#07142B]">
              Full Remove
            </span>
          </button>
          <div className="flex items-center gap-3">
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChange={onChangeLang} />}
            <button
              type="button"
              onClick={() => onNavigate('/workspace')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.returnWorkspaceBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-5 py-12">
        <div
          data-testid="payment-success-card"
          className="rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-8 shadow-sm space-y-6"
        >
          {state.status === 'verifying' && (
            <div className="flex flex-col items-center text-center space-y-4 py-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#0B4EA2]/20 bg-[#0B4EA2]/10 text-[#0B4EA2]">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl font-extrabold text-[#07142B]">
                  {t.verifyingTitle}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">{t.verifyingSubtitle}</p>
              </div>
            </div>
          )}

          {state.status === 'verified' && (
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h1 className="font-display text-xl font-extrabold text-[#07142B]">
                    {t.verifiedTitle}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">{t.verifiedSubtitle}</p>
                  {state.alreadyProcessed && (
                    <p className="text-[11px] font-medium text-emerald-700">
                      {t.alreadyProcessedNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4 sm:grid-cols-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t.invoiceLabel}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#07142B]" dir="ltr">
                    {state.invoice.invoice_number}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t.txnLabel}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#0B4EA2]" dir="ltr">
                    {state.payment.reference}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t.amountLabel}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#07142B]" dir="ltr">
                    {formatCurrencyUsd(state.payment.amount_usd)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t.statusLabel}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Gammal Tech · Paid</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/workspace')}
                className="w-full rounded-xl bg-[#0B4EA2] px-4 py-3 text-xs font-semibold text-white hover:bg-[#083B7C] transition cursor-pointer"
              >
                {t.returnWorkspaceBtn}
              </button>
            </div>
          )}

          {state.status === 'auth_required' && (
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#0B4EA2]/20 bg-[#0B4EA2]/10 text-[#0B4EA2]">
                  <Lock className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-lg font-extrabold text-[#07142B]">
                    {t.authRequiredTitle}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">{state.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignInAndResume}
                className="w-full rounded-xl bg-[#07142B] px-4 py-3 text-xs font-semibold text-white hover:bg-[#0E2448] transition cursor-pointer"
              >
                {t.signInBtn}
              </button>
            </div>
          )}

          {state.status === 'error' && (
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-lg font-extrabold text-[#07142B]">
                    {t.failedTitle}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">{state.message}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {!state.missingToken && (
                  <button
                    type="button"
                    onClick={() => void runVerification()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4EA2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#083B7C] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t.retryVerifyBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('/workspace')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>{t.returnWorkspaceBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
