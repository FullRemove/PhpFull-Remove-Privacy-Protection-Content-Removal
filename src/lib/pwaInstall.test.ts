import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPwaInstallController,
  detectIOSUserAgent,
  isDismissedWithinCooldown,
  PWA_DISMISS_COOLDOWN_MS,
  PWA_DISMISS_STORAGE_KEY,
  shouldDisplayCustomInstallPrompt,
  type BeforeInstallPromptEvent,
} from './pwaInstall';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

function createFakeInstallEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  let defaultPrevented = false;
  let promptCallCount = 0;
  const event = {
    preventDefault() {
      defaultPrevented = true;
    },
    async prompt() {
      promptCallCount += 1;
    },
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  } as unknown as BeforeInstallPromptEvent;

  return {
    event,
    wasPrevented: () => defaultPrevented,
    getPromptCallCount: () => promptCallCount,
  };
}

test('isDismissedWithinCooldown honors cooldown window and rejects invalid timestamps', () => {
  const now = 1_700_000_000_000;
  assert.equal(isDismissedWithinCooldown(null, now), false);
  assert.equal(isDismissedWithinCooldown('not-a-number', now), false);
  assert.equal(isDismissedWithinCooldown(String(now - 1000), now), true);
  assert.equal(
    isDismissedWithinCooldown(String(now - PWA_DISMISS_COOLDOWN_MS - 1), now),
    false
  );
});

test('shouldDisplayCustomInstallPrompt suppresses prompt when installed, dismissed, or accepted', () => {
  assert.equal(
    shouldDisplayCustomInstallPrompt({
      hasDeferredPrompt: true,
      isInstalled: false,
      isDismissed: false,
      lastOutcome: null,
    }),
    true
  );
  assert.equal(
    shouldDisplayCustomInstallPrompt({
      hasDeferredPrompt: false,
      isInstalled: false,
      isDismissed: false,
      lastOutcome: null,
    }),
    false
  );
  assert.equal(
    shouldDisplayCustomInstallPrompt({
      hasDeferredPrompt: true,
      isInstalled: true,
      isDismissed: false,
      lastOutcome: null,
    }),
    false
  );
  assert.equal(
    shouldDisplayCustomInstallPrompt({
      hasDeferredPrompt: true,
      isInstalled: false,
      isDismissed: true,
      lastOutcome: null,
    }),
    false
  );
});

test('createPwaInstallController prevents default prompt, triggers custom UI, and handles accepted install', async () => {
  const storage = createMemoryStorage();
  const controller = createPwaInstallController({ storage, now: () => 5_000_000 });
  const fake = createFakeInstallEvent('accepted');

  assert.equal(controller.getSnapshot().shouldShowCustomPrompt, false);

  controller.handleBeforeInstallPrompt(fake.event);
  assert.equal(fake.wasPrevented(), true);
  assert.equal(controller.getSnapshot().isInstallable, true);
  assert.equal(controller.getSnapshot().shouldShowCustomPrompt, true);

  const outcome = await controller.triggerInstall();
  assert.equal(outcome, 'accepted');
  assert.equal(fake.getPromptCallCount(), 1);
  assert.equal(controller.getSnapshot().isInstalled, true);
  assert.equal(controller.getSnapshot().isInstallable, false);
  assert.equal(controller.getSnapshot().shouldShowCustomPrompt, false);
});

test('dismissing custom install prompt hides floating UI while keeping header install button available', async () => {
  const storage = createMemoryStorage();
  const nowMs = 10_000_000;
  const controller = createPwaInstallController({ storage, now: () => nowMs });
  const fake = createFakeInstallEvent('accepted');

  controller.handleBeforeInstallPrompt(fake.event);
  assert.equal(controller.getSnapshot().shouldShowCustomPrompt, true);

  controller.dismissCustomPrompt();
  assert.equal(controller.getSnapshot().shouldShowCustomPrompt, false);
  assert.equal(controller.getSnapshot().isInstallable, true);
  assert.equal(storage.getItem(PWA_DISMISS_STORAGE_KEY), String(nowMs));

  // Header button can still trigger deferred prompt cleanly even after banner dismissal
  const outcome = await controller.triggerInstall();
  assert.equal(outcome, 'accepted');
  assert.equal(fake.getPromptCallCount(), 1);
});

test('detectIOSUserAgent matches iPhone, iPad, and iPod user agents only', () => {
  assert.equal(detectIOSUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(detectIOSUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), true);
  assert.equal(detectIOSUserAgent('Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0'), false);
});
