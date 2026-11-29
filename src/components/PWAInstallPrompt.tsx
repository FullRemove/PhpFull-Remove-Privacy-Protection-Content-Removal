import { Download, ShieldCheck, X } from 'lucide-react';
import { type LangCode } from '../data/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallPromptProps {
  lang?: LangCode;
}

const PROMPT_COPY: Record<
  LangCode,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    installCta: string;
    installingCta: string;
    dismissCta: string;
    closeAria: string;
    regionAria: string;
  }
> = {
  en: {
    eyebrow: 'Desktop & Mobile App',
    title: 'Install Full Remove',
    subtitle:
      'Launch your encrypted case workspace faster from your home screen or desktop with offline-ready access.',
    installCta: 'Install App',
    installingCta: 'Installing…',
    dismissCta: 'Not now',
    closeAria: 'Dismiss install prompt',
    regionAria: 'Install Full Remove application',
  },
  ar: {
    eyebrow: 'تطبيق سطح المكتب والهاتف',
    title: 'تثبيت Full Remove',
    subtitle:
      'افتح مساحة العمل المشفرة لقضاياك بسرعة من الشاشة الرئيسية أو سطح المكتب مع جاهزية للعمل دون اتصال.',
    installCta: 'تثبيت التطبيق',
    installingCta: 'جارٍ التثبيت…',
    dismissCta: 'ليس الآن',
    closeAria: 'إغلاق إشعار التثبيت',
    regionAria: 'تثبيت تطبيق Full Remove',
  },
  ku: {
    eyebrow: 'ئەپی دێسکتۆپ و مۆبایل',
    title: 'دامەزراندنی Full Remove',
    subtitle:
      'ناوچەی کارکردنی پارێزراوی دۆسیەکانت خێراتر لە شاشەی سەرەکی یان دێسکتۆپەوە بە ئامادەیی بێ ئینتەرنێت بکەرەوە.',
    installCta: 'دامەزراندنی ئەپ',
    installingCta: 'دادەمەزرێت…',
    dismissCta: 'ئێستا نا',
    closeAria: 'داخستنی داواکاری دامەزراندن',
    regionAria: 'دامەزراندنی ئەپی Full Remove',
  },
};

export function PWAInstallPrompt({ lang = 'en' }: PWAInstallPromptProps) {
  const { shouldShowCustomPrompt, isInstalling, install, dismissCustomPrompt } =
    usePWAInstall();

  if (!shouldShowCustomPrompt) {
    return null;
  }

  const copy = PROMPT_COPY[lang] || PROMPT_COPY.en;

  return (
    <aside
      data-testid="pwa-custom-install-prompt"
      role="region"
      aria-label={copy.regionAria}
      className="relative z-50 border-b border-[#0B4EA2]/35 bg-[#07142B] text-white no-print animate-[frFadeUp_180ms_cubic-bezier(0.16,1,0.3,1)]"
    >
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#0C1F3D] shadow-xs">
            <img
              src="/pwa-192x192.png"
              alt="Full Remove"
              width={40}
              height={40}
              className="h-8 w-8 object-contain"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-display text-sm font-bold tracking-tight text-white">
                {copy.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#22D3EE]/30 bg-[#0B4EA2]/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                <ShieldCheck className="h-3 w-3" />
                <span>{copy.eyebrow}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-snug text-slate-300 sm:truncate">
              {copy.subtitle}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
          <button
            type="button"
            data-testid="pwa-custom-install-dismiss"
            onClick={dismissCustomPrompt}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {copy.dismissCta}
          </button>

          <button
            type="button"
            data-testid="pwa-custom-install-confirm"
            onClick={install}
            disabled={isInstalling}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#0B4EA2] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#22D3EE]" />
            <span>{isInstalling ? copy.installingCta : copy.installCta}</span>
          </button>

          <button
            type="button"
            data-testid="pwa-custom-install-close"
            onClick={dismissCustomPrompt}
            aria-label={copy.closeAria}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
