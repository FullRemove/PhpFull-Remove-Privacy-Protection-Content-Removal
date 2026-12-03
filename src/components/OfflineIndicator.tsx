import { useCallback, useEffect, useRef, useState } from 'react';
import { LogIn, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { type LangCode } from '../data/translations';
import { AUTH_TOKEN_CHANGED_EVENT, authFetch, clearAuthToken, getAuthToken } from '../lib/authClient';
import {
  evaluateHealthPollResult,
  isProtectedPortalPath,
  type NetworkHealthState,
  type SessionHealthState,
} from '../lib/caseLogic';

const DEFAULT_HEALTH_POLL_INTERVAL_MS = 30_000;
const HEALTH_REQUEST_TIMEOUT_MS = 6_000;

interface HealthBannerCopy {
  offline: string;
  serverUnreachable: string;
  sessionExpired: string;
  sessionSuspended: string;
  retryBtn: string;
  signInBtn: string;
}

const HEALTH_COPY: Record<LangCode, HealthBannerCopy> = {
  en: {
    offline: 'Offline mode — No internet connection detected.',
    serverUnreachable: 'Connection lost — Unable to reach Full Remove servers.',
    sessionExpired: 'Session ended or expired — Please sign in again to continue.',
    sessionSuspended: 'Account access suspended — Please sign in again or contact support.',
    retryBtn: 'Retry',
    signInBtn: 'Sign in',
  },
  ar: {
    offline: 'وضع عدم الاتصال — لا يوجد اتصال بالإنترنت.',
    serverUnreachable: 'انقطع الاتصال — تعذر الوصول إلى خوادم Full Remove.',
    sessionExpired: 'انتهت الجلسة أو تم تسجيل الخروج — يرجى تسجيل الدخول مجدداً للمتابعة.',
    sessionSuspended: 'تم تعليق صلاحية الحساب — يرجى تسجيل الدخول مجدداً أو التواصل مع الدعم.',
    retryBtn: 'إعادة المحاولة',
    signInBtn: 'تسجيل الدخول',
  },
  ku: {
    offline: 'دۆخی بێ ئینتەرنێت — هیچ پەیوەندییەکی ئینتەرنێت نییە.',
    serverUnreachable: 'پەیوەندی پچڕا — گەیشتن بە سێرڤەرەکانی Full Remove سەرکەوتوو نەبوو.',
    sessionExpired: 'دانیشتنەکە کۆتایی هات یان بەسەرچوو — تکایە دووبارە بچۆ ژوورەوە.',
    sessionSuspended: 'دەستگەیشتنی هەژمار ڕاگیرا — تکایە دووبارە بچۆ ژوورەوە یان پەیوەندی بە هاوکاری بکە.',
    retryBtn: 'دووبارە هەوڵبدە',
    signInBtn: 'چوونەژوورەوە',
  },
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

export interface SystemHealthStatus {
  networkState: NetworkHealthState;
  sessionState: SessionHealthState;
  sessionLost: boolean;
  serverTime: string | null;
  checking: boolean;
  recheckNow: () => Promise<void>;
  dismissSessionAlert: () => void;
}

export function useSystemHealthMonitor(
  currentRoute: string = '/',
  intervalMs: number = DEFAULT_HEALTH_POLL_INTERVAL_MS
): SystemHealthStatus {
  const isProtected = isProtectedPortalPath(currentRoute);
  const [networkState, setNetworkState] = useState<NetworkHealthState>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );
  const [sessionState, setSessionState] = useState<SessionHealthState>('unknown');
  const [sessionLost, setSessionLost] = useState(false);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const hadActiveSessionRef = useRef(false);
  const inFlightRef = useRef(false);
  const isProtectedRef = useRef(isProtected);
  isProtectedRef.current = isProtected;

  const runHealthCheck = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setChecking(true);

    const navigatorOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!navigatorOnline) {
      const outcome = evaluateHealthPollResult({
        fetchSucceeded: false,
        navigatorOnline: false,
        hasLocalToken: Boolean(getAuthToken()),
        hadActiveSession: hadActiveSessionRef.current,
        isProtectedRoute: isProtectedRef.current,
      });
      setNetworkState(outcome.networkState);
      inFlightRef.current = false;
      setChecking(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), HEALTH_REQUEST_TIMEOUT_MS);

    try {
      const res = await authFetch('/api/system/health.php', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      let payload: Record<string, unknown> | null = null;
      try {
        payload = (await res.json()) as Record<string, unknown>;
      } catch {
        payload = null;
      }

      const outcome = evaluateHealthPollResult({
        fetchSucceeded: true,
        httpStatus: res.status,
        payload: payload as {
          ok?: boolean;
          status?: string;
          server_time?: string;
          session_valid?: boolean;
          session_status?: string;
        } | null,
        navigatorOnline: true,
        hasLocalToken: Boolean(getAuthToken()),
        hadActiveSession: hadActiveSessionRef.current,
        isProtectedRoute: isProtectedRef.current,
      });

      setNetworkState(outcome.networkState);
      if (outcome.sessionState !== 'unknown') {
        setSessionState(outcome.sessionState);
      }
      if (outcome.serverTime) {
        setServerTime(outcome.serverTime);
      }
      hadActiveSessionRef.current = outcome.nextHadActiveSession;
      if (outcome.shouldClearToken && getAuthToken()) {
        clearAuthToken();
      }
      setSessionLost(outcome.sessionLost);
    } catch {
      const stillOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const outcome = evaluateHealthPollResult({
        fetchSucceeded: false,
        navigatorOnline: stillOnline,
        hasLocalToken: Boolean(getAuthToken()),
        hadActiveSession: hadActiveSessionRef.current,
        isProtectedRoute: isProtectedRef.current,
      });
      setNetworkState(outcome.networkState);
    } finally {
      window.clearTimeout(timeoutId);
      inFlightRef.current = false;
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (currentRoute === '/login' || !isProtected) {
      setSessionLost(false);
      if (!getAuthToken()) {
        hadActiveSessionRef.current = false;
      }
    }
    void runHealthCheck();
  }, [currentRoute, isProtected, runHealthCheck]);

  useEffect(() => {
    const handleOnline = () => {
      void runHealthCheck();
    };
    const handleOffline = () => {
      setNetworkState('offline');
    };
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void runHealthCheck();
      }
    };
    const handleAuthTokenChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ hasToken?: boolean }>).detail;
      if (detail?.hasToken) {
        hadActiveSessionRef.current = true;
        setSessionLost(false);
      } else {
        hadActiveSessionRef.current = false;
        if (!isProtectedRef.current) {
          setSessionLost(false);
        }
      }
      void runHealthCheck();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener(AUTH_TOKEN_CHANGED_EVENT, handleAuthTokenChanged);

    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void runHealthCheck();
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener(AUTH_TOKEN_CHANGED_EVENT, handleAuthTokenChanged);
    };
  }, [intervalMs, runHealthCheck]);

  return {
    networkState,
    sessionState,
    sessionLost,
    serverTime,
    checking,
    recheckNow: runHealthCheck,
    dismissSessionAlert: () => setSessionLost(false),
  };
}

interface OfflineIndicatorProps {
  lang?: LangCode;
  currentRoute?: string;
  onNavigate?: (path: string) => void;
}

export function OfflineIndicator({
  lang = 'en',
  currentRoute = '/',
  onNavigate,
}: OfflineIndicatorProps) {
  const health = useSystemHealthMonitor(currentRoute);
  const copy = HEALTH_COPY[lang] || HEALTH_COPY.en;

  if (health.networkState !== 'online') {
    return (
      <div
        data-testid="pwa-offline-indicator"
        className="fixed bottom-20 start-4 end-4 sm:bottom-4 sm:end-auto z-50 flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-[#081121] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg sm:max-w-md"
        role="status"
        aria-live="polite"
      >
        <div
          data-testid="system-health-connection-alert"
          className="flex items-center gap-2 min-w-0"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="truncate">
            {health.networkState === 'offline' ? copy.offline : copy.serverUnreachable}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void health.recheckNow()}
          disabled={health.checking}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${health.checking ? 'animate-spin' : ''}`} />
          <span>{copy.retryBtn}</span>
        </button>
      </div>
    );
  }

  if (health.sessionLost && currentRoute !== '/login') {
    return (
      <div
        data-testid="system-health-session-alert"
        className="fixed bottom-20 start-4 end-4 sm:bottom-4 sm:end-auto z-50 flex items-center justify-between gap-3 rounded-xl border border-rose-400/45 bg-[#081121] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg sm:max-w-md"
        role="alert"
        aria-live="assertive"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <span>
            {health.sessionState === 'suspended' ? copy.sessionSuspended : copy.sessionExpired}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            health.dismissSessionAlert();
            if (onNavigate) {
              onNavigate('/login');
            } else {
              window.location.href = '/login';
            }
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#7DD3FC] px-2.5 py-1 text-[11px] font-bold text-[#081121] hover:bg-[#38BDF8] cursor-pointer"
        >
          <LogIn className="h-3 w-3" />
          <span>{copy.signInBtn}</span>
        </button>
      </div>
    );
  }

  return null;
}
