import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import type { LangCode } from '../data/translations';
import { PORTAL_TRANSLATIONS } from '../data/portalTranslations';
import { setAuthToken } from '../lib/authClient';
import { parseApiJsonResponse } from '../lib/caseLogic';
import { PortalLanguageSwitcher } from './PortalLanguageSwitcher';
import { BrandLogoMark } from './BrandLogoMark';

interface LoginPageProps {
  lang?: LangCode;
  onChangeLang?: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
  onAuthenticated: (role: string, targetPath?: string) => void;
}

interface AuthStartPayload {
  ok?: boolean;
  email?: string;
  delivery?: string;
  dev_code?: string;
  error?: string;
}

interface AuthSessionPayload {
  ok?: boolean;
  token?: string;
  user?: { role: string };
  error?: string;
}

async function postAuthJson<T extends object>(
  primaryUrl: string,
  fallbackUrl: string,
  body: Record<string, unknown>,
  fallbackError: string
): Promise<{
  httpOk: boolean;
  data: T | null;
  errorMessage: string;
}> {
  const send = (url: string) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });

  let res = await send(primaryUrl);
  if ((res.status === 404 || res.status === 405) && fallbackUrl !== primaryUrl) {
    res = await send(fallbackUrl);
  }
  const rawText = await res.text();
  const parsed = parseApiJsonResponse<T>(rawText, res.status, fallbackError);
  return {
    httpOk: res.ok,
    data: parsed.data,
    errorMessage: parsed.errorMessage,
  };
}

export function LoginPage({
  lang = 'en',
  onChangeLang,
  onNavigate,
  onAuthenticated,
}: LoginPageProps) {
  const t = PORTAL_TRANSLATIONS[lang].login;
  const gf = PORTAL_TRANSLATIONS[lang].guidedFlow;
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const handleStart = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    setBusy(true);
    setStatus(null);
    try {
      const { httpOk, data, errorMessage } = await postAuthJson<AuthStartPayload>(
        '/api/auth/start.php',
        '/api/auth/start',
        { email: cleanEmail },
        t.codeSendFailed
      );
      if (!httpOk || !data?.ok) {
        setStatus({ kind: 'error', text: errorMessage });
      } else {
        setEmail(cleanEmail);
        setDevCode(data.dev_code || '');
        setCode(data.dev_code || '');
        setStep('code');
        setStatus({
          kind: 'info',
          text: t.codeSentToast(cleanEmail),
        });
      }
    } catch {
      setStatus({ kind: 'error', text: t.networkErrorStart });
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    setBusy(true);
    setStatus(null);
    try {
      const { httpOk, data, errorMessage } = await postAuthJson<AuthSessionPayload>(
        '/api/auth/verify.php',
        '/api/auth/verify',
        {
          email: cleanEmail,
          code: code.trim(),
          ...(authMode === 'register' && fullName.trim() ? { name: fullName.trim() } : {}),
          ...(authMode === 'register' && phone.trim() ? { phone: phone.trim() } : {}),
        },
        t.codeInvalid
      );
      if (!httpOk || !data?.ok || !data.user) {
        setStatus({ kind: 'error', text: errorMessage });
      } else {
        if (data.token) setAuthToken(data.token);
        onAuthenticated(data.user.role);
      }
    } catch {
      setStatus({ kind: 'error', text: t.networkErrorVerify });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir={lang === 'ar' || lang === 'ku' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F7F9FC] text-[#081121] flex flex-col"
    >
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-[#081121] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.backHome}</span>
            </button>
            <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hidden sm:inline-flex cursor-pointer shrink-0"
            >
              <BrandLogoMark size="sm" tone="light" />
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline font-mono text-xs font-semibold text-[#0E7490] tabular-nums">
              {gf.stageBadge(1, 5)}
            </span>
            {onChangeLang && <PortalLanguageSwitcher lang={lang} onChangeLang={onChangeLang} />}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1080px] flex-1 items-center px-5 py-10 sm:px-8">
        <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-28px_rgba(8,17,33,0.16)] lg:grid-cols-12">
          {/* Calm Swiss Obsidian Guided Roadmap Panel */}
          <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#081121] p-9 text-white">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#7DD3FC]">
                <ShieldCheck className="h-4 w-4" />
                <span>{t.portalTag}</span>
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold leading-snug tracking-tight text-white">
                {authMode === 'register' ? t.registerTitle : t.title}
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                {authMode === 'register' ? t.registerSubtitle : t.subtitle}
              </p>

              <ol className="mt-8 space-y-3 border-t border-white/10 pt-6">
                {gf.steps.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 text-xs">
                    <span
                      className={`font-mono font-semibold tabular-nums mt-0.5 ${
                        item.step === 1 ? 'text-[#7DD3FC]' : 'text-slate-400'
                      }`}
                    >
                      0{item.step}
                    </span>
                    <div>
                      <div
                        className={`font-semibold ${
                          item.step === 1 ? 'text-white' : 'text-slate-200'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-start gap-2.5 border-t border-white/10 pt-5 text-xs text-slate-300 leading-relaxed">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
              <span>{t.securityNote}</span>
            </div>
          </aside>

          {/* Sign-In / Registration Form */}
          <section className="lg:col-span-7 p-7 sm:p-10 lg:p-11 flex flex-col justify-center">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#0E7490]">{t.eyebrow}</div>
              {step === 'email' && (
                <div
                  role="group"
                  className="inline-flex rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-1"
                >
                  <button
                    type="button"
                    data-testid="login-mode-signin"
                    onClick={() => setAuthMode('signin')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      authMode === 'signin'
                        ? 'bg-[#081121] text-white'
                        : 'text-slate-600 hover:text-[#081121]'
                    }`}
                  >
                    {t.signInMode}
                  </button>
                  <button
                    type="button"
                    data-testid="login-mode-register"
                    onClick={() => setAuthMode('register')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-[#081121] text-white'
                        : 'text-slate-600 hover:text-[#081121]'
                    }`}
                  >
                    {t.registerMode}
                  </button>
                </div>
              )}
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.025em] text-[#081121] sm:text-3xl">
              {authMode === 'register' ? t.registerTitle : t.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {authMode === 'register' ? t.registerSubtitle : t.subtitle}
            </p>

            {step === 'email' ? (
              <form onSubmit={handleStart} className="mt-7 space-y-4">
                {authMode === 'register' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
                        {t.fullNameLabel}
                      </label>
                      <input
                        id="auth-name"
                        data-testid="register-name-input"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.fullNamePlaceholder}
                        className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-4 py-3 text-sm text-[#081121] placeholder-slate-400 outline-none transition focus:border-[#0B4EA2] focus:bg-white focus:ring-2 focus:ring-[#0B4EA2]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-phone" className="block text-xs font-semibold text-slate-700">
                        {t.phoneLabel}
                      </label>
                      <input
                        id="auth-phone"
                        data-testid="register-phone-input"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
                        className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-4 py-3 text-sm text-[#081121] placeholder-slate-400 outline-none transition focus:border-[#0B4EA2] focus:bg-white focus:ring-2 focus:ring-[#0B4EA2]/15 text-start"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
                    {t.emailLabel}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    dir="ltr"
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-4 py-3 text-sm text-[#081121] placeholder-slate-400 outline-none transition focus:border-[#0B4EA2] focus:bg-white focus:ring-2 focus:ring-[#0B4EA2]/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  data-testid="auth-send-code-btn"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#081121] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B4EA2] disabled:opacity-60 cursor-pointer"
                >
                  {authMode === 'register' ? (
                    <UserPlus className="h-4 w-4 text-[#7DD3FC]" />
                  ) : (
                    <KeyRound className="h-4 w-4 text-[#7DD3FC]" />
                  )}
                  <span>{busy ? t.sendingCode : t.sendCode}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify} className="mt-7 space-y-5">
                {devCode && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#0B4EA2]/25 bg-[#EFF6FF] px-4 py-3 text-xs text-[#081121]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B4EA2]" />
                    <span>
                      {t.devCodePrefix}{' '}
                      <strong className="font-mono tracking-widest text-[#0B4EA2]" dir="ltr">
                        {devCode}
                      </strong>
                    </span>
                  </div>
                )}
                <div>
                  <label htmlFor="auth-code" className="block text-xs font-semibold text-slate-700">
                    {t.codeLabel}
                  </label>
                  <input
                    id="auth-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="000000"
                    dir="ltr"
                    className="mt-2 w-full rounded-xl border border-slate-200/90 bg-[#F7F9FC] px-4 py-3 font-mono text-base tracking-[0.28em] text-[#081121] outline-none transition focus:border-[#0B4EA2] focus:bg-white focus:ring-2 focus:ring-[#0B4EA2]/15"
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    data-testid="auth-verify-code-btn"
                    className="flex-1 rounded-xl bg-[#081121] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B4EA2] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? t.signingInBtn : t.signInBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('email')}
                    className="rounded-xl border border-slate-200/90 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                  >
                    {t.changeEmail}
                  </button>
                </div>
              </form>
            )}

            {status && (
              <div
                className={`mt-5 rounded-xl border px-4 py-3 text-xs font-medium ${
                  status.kind === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {status.text}
              </div>
            )}

            <div className="mt-6 flex items-start gap-2.5 border-t border-slate-100 pt-5 text-xs text-slate-500 lg:hidden">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E7490]" />
              <p>{t.securityNote}</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
