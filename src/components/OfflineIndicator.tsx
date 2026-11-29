import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { type LangCode } from '../data/translations';

const OFFLINE_COPY: Record<LangCode, string> = {
  en: 'Offline mode — Cached workspace shell active.',
  ar: 'وضع عدم الاتصال — يتم استخدام النسخة المخزنة مؤقتًا.',
  ku: 'دۆخی بێ ئینتەرنێت — وەشانی هەڵگیراو بەکاردێت.',
};

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator({ lang = 'en' }: { lang?: LangCode }) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      data-testid="pwa-offline-indicator"
      className="fixed bottom-20 start-4 end-4 sm:bottom-4 sm:end-auto z-50 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-[#07142B] px-3.5 py-2 text-xs font-medium text-white shadow-lg sm:max-w-sm"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>{OFFLINE_COPY[lang] || OFFLINE_COPY.en}</span>
    </div>
  );
}
