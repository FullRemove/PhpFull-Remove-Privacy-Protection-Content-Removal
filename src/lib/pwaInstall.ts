export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  platforms?: string[];
}

export const PWA_DISMISS_STORAGE_KEY = 'fullremove-pwa-prompt-dismissed-at';
export const PWA_DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export interface PwaInstallStateSnapshot {
  isInstallable: boolean;
  shouldShowCustomPrompt: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInstalling: boolean;
  isDismissed: boolean;
  lastOutcome: 'accepted' | 'dismissed' | null;
}

export function isDismissedWithinCooldown(
  dismissedAtRaw: string | null | undefined,
  nowMs: number = Date.now(),
  cooldownMs: number = PWA_DISMISS_COOLDOWN_MS
): boolean {
  if (!dismissedAtRaw) return false;
  const ts = Number(dismissedAtRaw);
  if (!Number.isFinite(ts) || ts <= 0) return false;
  const elapsed = nowMs - ts;
  return elapsed >= 0 && elapsed < cooldownMs;
}

export function shouldDisplayCustomInstallPrompt(input: {
  hasDeferredPrompt: boolean;
  isInstalled: boolean;
  isDismissed: boolean;
  lastOutcome: 'accepted' | 'dismissed' | null;
}): boolean {
  if (!input.hasDeferredPrompt) return false;
  if (input.isInstalled) return false;
  if (input.isDismissed) return false;
  if (input.lastOutcome === 'accepted') return false;
  return true;
}

export function detectStandaloneDisplayMode(win: {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
}): boolean {
  try {
    const mediaMatch = win.matchMedia?.('(display-mode: standalone)')?.matches === true;
    const iosStandalone = win.navigator?.standalone === true;
    return mediaMatch || iosStandalone;
  } catch {
    return false;
  }
}

export function detectIOSUserAgent(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export function createPwaInstallController(options?: {
  storage?: StorageLike | null;
  initialInstalled?: boolean;
  initialIOS?: boolean;
  now?: () => number;
}) {
  const storage = options?.storage ?? null;
  const now = options?.now ?? (() => Date.now());

  const readDismissed = (): boolean => {
    try {
      return isDismissedWithinCooldown(
        storage?.getItem(PWA_DISMISS_STORAGE_KEY) ?? null,
        now()
      );
    } catch {
      return false;
    }
  };

  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let isInstalled = Boolean(options?.initialInstalled);
  let isIOS = Boolean(options?.initialIOS);
  let isInstalling = false;
  let isDismissed = readDismissed();
  let lastOutcome: 'accepted' | 'dismissed' | null = null;
  const listeners = new Set<() => void>();

  const buildSnapshot = (): PwaInstallStateSnapshot => ({
    isInstallable: Boolean(deferredPrompt) && !isInstalled,
    shouldShowCustomPrompt: shouldDisplayCustomInstallPrompt({
      hasDeferredPrompt: Boolean(deferredPrompt),
      isInstalled,
      isDismissed,
      lastOutcome,
    }),
    isInstalled,
    isIOS,
    isInstalling,
    isDismissed,
    lastOutcome,
  });

  let snapshot = buildSnapshot();

  const emit = () => {
    snapshot = buildSnapshot();
    for (const listener of listeners) {
      listener();
    }
  };

  const persistDismiss = () => {
    isDismissed = true;
    try {
      storage?.setItem(PWA_DISMISS_STORAGE_KEY, String(now()));
    } catch {
      // ignore storage quota or privacy-mode errors
    }
  };

  return {
    getSnapshot(): PwaInstallStateSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    syncEnvironment(env: { isInstalled: boolean; isIOS: boolean }) {
      const changed = env.isInstalled !== isInstalled || env.isIOS !== isIOS;
      isInstalled = env.isInstalled;
      isIOS = env.isIOS;
      if (isInstalled) {
        deferredPrompt = null;
      }
      if (changed) emit();
    },
    handleBeforeInstallPrompt(event: BeforeInstallPromptEvent) {
      event.preventDefault();
      deferredPrompt = event;
      isDismissed = readDismissed();
      if (lastOutcome === 'dismissed') {
        lastOutcome = null;
      }
      emit();
    },
    handleAppInstalled() {
      isInstalled = true;
      isInstalling = false;
      deferredPrompt = null;
      lastOutcome = 'accepted';
      emit();
    },
    dismissCustomPrompt() {
      persistDismiss();
      emit();
    },
    async triggerInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
      const promptEvent = deferredPrompt;
      if (!promptEvent || isInstalling) {
        return 'unavailable';
      }
      isInstalling = true;
      emit();
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        lastOutcome = choice.outcome;
        // BeforeInstallPromptEvent is single-use once prompt() runs in Chromium
        deferredPrompt = null;
        if (choice.outcome === 'accepted') {
          isInstalled = true;
        } else {
          persistDismiss();
        }
        return choice.outcome;
      } catch {
        return 'dismissed';
      } finally {
        isInstalling = false;
        emit();
      }
    },
  };
}

let singletonAttached = false;

const getSafeStorage = (): StorageLike | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

export const pwaInstallController = createPwaInstallController({
  storage: getSafeStorage(),
  initialInstalled:
    typeof window !== 'undefined'
      ? detectStandaloneDisplayMode(window as unknown as {
          matchMedia?: (q: string) => { matches: boolean };
          navigator?: { standalone?: boolean };
        })
      : false,
  initialIOS:
    typeof navigator !== 'undefined' ? detectIOSUserAgent(navigator.userAgent) : false,
});

export function ensurePwaInstallListenersAttached() {
  if (typeof window === 'undefined' || singletonAttached) return;
  singletonAttached = true;

  pwaInstallController.syncEnvironment({
    isInstalled: detectStandaloneDisplayMode(window as unknown as {
      matchMedia?: (q: string) => { matches: boolean };
      navigator?: { standalone?: boolean };
    }),
    isIOS: detectIOSUserAgent(window.navigator.userAgent),
  });

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    pwaInstallController.handleBeforeInstallPrompt(e as BeforeInstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => {
    pwaInstallController.handleAppInstalled();
  });

  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)');
  const onDisplayModeChange = (ev: MediaQueryListEvent) => {
    if (ev.matches) {
      pwaInstallController.handleAppInstalled();
    }
  };
  standaloneMedia?.addEventListener?.('change', onDisplayModeChange);
}

// Attach early on browser module evaluation so an early `beforeinstallprompt` event is never missed
if (typeof window !== 'undefined') {
  ensurePwaInstallListenersAttached();
}
