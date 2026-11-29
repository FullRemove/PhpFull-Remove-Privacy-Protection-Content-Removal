import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { type LangCode } from '../data/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang?: LangCode;
  compact?: boolean;
}

const PWA_COPY: Record<
  LangCode,
  {
    installApp: string;
    installIOS: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
  }
> = {
  en: {
    installApp: 'Install App',
    installIOS: 'Install App',
    iosTitle: 'Install Full Remove on iPhone or iPad',
    iosStep1: '1. Tap the Share icon in your Safari toolbar.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
  },
  ar: {
    installApp: 'تثبيت التطبيق',
    installIOS: 'تثبيت التطبيق',
    iosTitle: 'تثبيت Full Remove على iPhone أو iPad',
    iosStep1: '١. اضغط على زر المشاركة (Share) في شريط أدوات Safari.',
    iosStep2: '٢. مرّر للأسفل واختر إضافة إلى الشاشة الرئيسية (Add to Home Screen).',
    close: 'إغلاق',
  },
  ku: {
    installApp: 'دامەزراندنی ئەپ',
    installIOS: 'دامەزراندنی ئەپ',
    iosTitle: 'دامەزراندنی Full Remove لەسەر iPhone یان iPad',
    iosStep1: '١. لە شریتی ئامرازەکانی Safari دوگمەی Share داگرە.',
    iosStep2: '٢. وەرە خوارەوە و Add to Home Screen هەڵبژێرە.',
    close: 'داخستن',
  },
};

export function PWAInstallButton({ lang = 'en', compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const copy = PWA_COPY[lang] || PWA_COPY.en;

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={install}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-2.5 sm:px-3 text-xs font-semibold text-[#07142B] shadow-2xs transition hover:border-[#0B4EA2]/40 hover:bg-white cursor-pointer"
        aria-label={copy.installApp}
      >
        <Download className="h-3.5 w-3.5 text-[#0B4EA2]" />
        <span className={compact ? 'hidden md:inline' : ''}>{copy.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-ios-btn"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-2.5 sm:px-3 text-xs font-semibold text-[#07142B] shadow-2xs transition hover:border-[#0B4EA2]/40 hover:bg-white cursor-pointer"
          aria-label={copy.installIOS}
        >
          <Share className="h-3.5 w-3.5 text-[#0B4EA2]" />
          <span className={compact ? 'hidden md:inline' : ''}>{copy.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142B]/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={copy.iosTitle}
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-[#07142B]/25">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-base font-bold text-[#07142B]">
                  {copy.iosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={copy.close}
                  className="rounded-lg border border-slate-200/90 p-1 text-slate-500 hover:text-[#07142B] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                <p>{copy.iosStep1}</p>
                <p>{copy.iosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#07142B] py-2.5 text-xs font-semibold text-white hover:bg-[#0E2448] cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
