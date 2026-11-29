import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SITE_TRANSLATIONS, type LangCode } from '../data/translations';
import { BrandLogoMark } from './BrandLogoMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingHeaderProps {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
  subpage?: boolean;
}

export function LandingHeader({
  lang,
  onChangeLang,
  onNavigate,
  subpage = false,
}: LandingHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const copy = SITE_TRANSLATIONS[lang];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleAnchor = (hash: string) => {
    setMobileOpen(false);
    if (subpage) {
      onNavigate('/');
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    const el = document.querySelector(hash);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_10px_30px_-20px_rgba(7,20,43,0.22)]' : ''
      }`}
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-5 py-2.5 sm:px-8">
        {/* Zone 1: Official Full Remove Brand Lockup */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex shrink-0 items-center whitespace-nowrap no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B4EA2]"
        >
          <BrandLogoMark size="md" tone="light" />
        </a>

        {/* Zone 2: Clean Single-Line Typography Nav Links */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          {[
            { href: '#services', label: copy.nav.services },
            { href: '#process', label: copy.nav.process },
            { href: '#pricing', label: copy.nav.pricing },
            { href: '#faq', label: copy.nav.faq },
          ].map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => handleAnchor(item.href)}
              className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-600 underline-offset-8 decoration-[#0B7285] transition-colors duration-150 hover:text-[#07142B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B4EA2] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('/verify')}
            className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-600 underline-offset-8 decoration-[#0B7285] transition-colors duration-150 hover:text-[#07142B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B4EA2] cursor-pointer"
          >
            {copy.footer.verifyLink}
          </button>
        </nav>

        {/* Zone 3: Language Links + Primary CTA */}
        <div className="flex shrink-0 items-center gap-3.5">
          <div
            className="hidden sm:inline-flex h-9 items-center gap-0.5 rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5"
            role="group"
            aria-label="Language switcher"
          >
            {(['en', 'ar', 'ku'] as LangCode[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`header-lang-${code}`}
                onClick={() => onChangeLang(code)}
                className={`inline-flex h-full items-center justify-center px-2.5 text-[11px] font-semibold uppercase tracking-wide transition-colors rounded-md cursor-pointer ${
                  lang === code
                    ? 'bg-[#07142B] text-white shadow-xs'
                    : 'text-slate-500 hover:text-[#07142B]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <PWAInstallButton lang={lang} compact />

          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="hidden sm:inline-flex h-9 shrink-0 whitespace-nowrap items-center justify-center rounded-lg bg-[#07142B] px-4 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#0E2448] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4EA2] cursor-pointer"
          >
            {copy.nav.getStarted}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/90 text-[#07142B] hover:bg-slate-100 lg:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200/80 bg-white px-5 py-4 lg:hidden animate-[frFadeUp_160ms_cubic-bezier(0.16,1,0.3,1)]">
          <div className="flex flex-col gap-1">
            {[
              { href: '#services', label: copy.nav.services },
              { href: '#process', label: copy.nav.process },
              { href: '#pricing', label: copy.nav.pricing },
              { href: '#faq', label: copy.nav.faq },
            ].map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleAnchor(item.href)}
                className="rounded-lg px-3 py-2.5 text-start text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#07142B] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/verify');
              }}
              className="rounded-lg px-3 py-2.5 text-start text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#07142B] cursor-pointer"
            >
              {copy.footer.verifyLink}
            </button>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <div className="inline-flex items-center gap-1">
                {(['en', 'ar', 'ku'] as LangCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLang(code)}
                    className={`px-2.5 py-1 text-xs font-semibold uppercase rounded-md cursor-pointer ${
                      lang === code ? 'bg-[#07142B] text-white' : 'text-slate-500'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <PWAInstallButton lang={lang} />
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/login');
                  }}
                  className="rounded-lg bg-[#07142B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E2448] cursor-pointer"
                >
                  {copy.nav.getStarted}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
