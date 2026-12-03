import { Suspense, lazy, useEffect, useState } from 'react';
import { SITE_TRANSLATIONS, type LangCode } from './data/translations';
import { BrandLogoMark } from './components/BrandLogoMark';
import { LandingPage } from './components/LandingPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { resolvePostLoginRoute } from './lib/caseLogic';

const LoginPage = lazy(() =>
  import('./components/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const WorkspacePage = lazy(() =>
  import('./components/WorkspacePage').then((m) => ({ default: m.WorkspacePage }))
);
const StaffPage = lazy(() =>
  import('./components/StaffPage').then((m) => ({ default: m.StaffPage }))
);
const PlatformOpsPage = lazy(() =>
  import('./components/PlatformOpsPage').then((m) => ({ default: m.PlatformOpsPage }))
);
const PublicVerifyPage = lazy(() =>
  import('./components/PublicVerifyPage').then((m) => ({ default: m.PublicVerifyPage }))
);
const LegalPage = lazy(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const PaymentSuccessPage = lazy(() =>
  import('./components/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage }))
);
const PayLinkPage = lazy(() =>
  import('./components/PayLinkPage').then((m) => ({ default: m.PayLinkPage }))
);

const ROUTE_TITLES: Record<
  LangCode,
  {
    login: string;
    workspace: string;
    staff: string;
    platformOps: string;
    verify: string;
    paymentSuccess: string;
    payLink: string;
    loading: string;
  }
> = {
  en: {
    login: 'Sign in · Full Remove',
    workspace: 'My Workspace · Full Remove',
    staff: 'Staff Console · Full Remove',
    platformOps: 'Central Admin · Full Remove',
    verify: 'Verify Removal · Full Remove',
    paymentSuccess: 'Payment Verification · Full Remove',
    payLink: 'Online Payment · Full Remove',
    loading: 'Loading portal…',
  },
  ar: {
    login: 'تسجيل الدخول · Full Remove',
    workspace: 'مساحتي · Full Remove',
    staff: 'لوحة الفريق · Full Remove',
    platformOps: 'الإدارة المركزية · Full Remove',
    verify: 'التحقق من الشهادة · Full Remove',
    paymentSuccess: 'توثيق الدفع · Full Remove',
    payLink: 'الدفع الإلكتروني · Full Remove',
    loading: 'جارٍ تحميل البوابة…',
  },
  ku: {
    login: 'چوونەژوورەوە · Full Remove',
    workspace: 'شوێنکاری من · Full Remove',
    staff: 'پانێڵی تیم · Full Remove',
    platformOps: 'بەڕێوەبردنی ناوەندی · Full Remove',
    verify: 'پشتڕاستکردنەوەی بڕوانامە · Full Remove',
    paymentSuccess: 'پشتڕاستکردنەوەی پارەدان · Full Remove',
    payLink: 'پارەدانی ئۆنلاین · Full Remove',
    loading: 'پۆرتاڵ دەکرێتەوە…',
  },
};

function RouteLoadingFallback({ lang }: { lang: LangCode }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8FAFC] px-4 text-[#07142B]"
    >
      <BrandLogoMark size="md" />
      <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#0B4EA2]" />
        <span>{ROUTE_TITLES[lang].loading}</span>
      </div>
    </div>
  );
}

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\.html$/, '');
  if (clean === '' || clean === '/index') return '/';
  return clean;
}

export default function App() {
  const [route, setRoute] = useState<string>(() => normalizePath(window.location.pathname));
  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem('fullremove-language');
      if (saved === 'ar' || saved === 'ku') return saved;
    } catch {
      // ignore storage access errors
    }
    return 'en';
  });

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const copy = SITE_TRANSLATIONS[lang];
    const titles = ROUTE_TITLES[lang];
    document.documentElement.lang = copy.htmlLang;
    document.documentElement.dir = copy.dir;

    if (route === '/') {
      document.title = copy.metaTitle;
    } else if (route === '/login' || route === '/auth/callback') {
      document.title = titles.login;
    } else if (route === '/workspace') {
      document.title = titles.workspace;
    } else if (route === '/staff') {
      document.title = titles.staff;
    } else if (route === '/platform-ops') {
      document.title = titles.platformOps;
    } else if (route === '/verify') {
      document.title = titles.verify;
    } else if (route === '/payment-success') {
      document.title = titles.paymentSuccess;
    } else if (route === '/pay') {
      document.title = titles.payLink;
    } else if (route === '/privacy') {
      document.title = `${copy.footer.privacyLink} — Full Remove`;
    } else {
      document.title = `${copy.footer.termsLink} — Full Remove`;
    }
  }, [lang, route]);

  const navigate = (path: string) => {
    const [rawPath, rawSearch] = path.split('?');
    const normalized = normalizePath(rawPath || '/');
    const nextUrl = rawSearch ? `${normalized}?${rawSearch}` : normalized;
    if (normalized !== route || window.location.search !== (rawSearch ? `?${rawSearch}` : '')) {
      window.history.pushState({}, '', nextUrl);
      setRoute(normalized);
      window.scrollTo({ top: 0 });
    }
  };

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    try {
      localStorage.setItem('fullremove-language', nextLang);
    } catch {
      // ignore
    }
  };

  let content = (
    <LandingPage
      lang={lang}
      onChangeLang={handleLanguageChange}
      onNavigate={navigate}
    />
  );

  if (route === '/login' || route === '/auth/callback') {
    content = (
      <LoginPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
        onAuthenticated={(role, targetPath) => {
          let pendingRedirect = '';
          try {
            pendingRedirect = window.sessionStorage.getItem('fullremove-post-login-redirect') || '';
            if (pendingRedirect) {
              window.sessionStorage.removeItem('fullremove-post-login-redirect');
            }
          } catch {
            // ignore
          }
          if (pendingRedirect.startsWith('/payment-success')) {
            navigate(pendingRedirect);
          } else {
            navigate(resolvePostLoginRoute(role, targetPath));
          }
        }}
      />
    );
  } else if (route === '/payment-success') {
    content = (
      <PaymentSuccessPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/pay') {
    content = (
      <PayLinkPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/workspace') {
    content = (
      <WorkspacePage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/staff') {
    content = (
      <StaffPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/platform-ops') {
    content = (
      <PlatformOpsPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/verify') {
    content = (
      <PublicVerifyPage
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/privacy') {
    content = (
      <LegalPage
        mode="privacy"
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  } else if (route === '/terms') {
    content = (
      <LegalPage
        mode="terms"
        lang={lang}
        onChangeLang={handleLanguageChange}
        onNavigate={navigate}
      />
    );
  }

  return (
    <>
      <PWAInstallPrompt lang={lang} />
      <Suspense fallback={<RouteLoadingFallback lang={lang} />}>{content}</Suspense>
      <OfflineIndicator lang={lang} currentRoute={route} onNavigate={navigate} />
    </>
  );
}
