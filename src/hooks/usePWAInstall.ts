import { useEffect, useSyncExternalStore } from 'react';
import {
  ensurePwaInstallListenersAttached,
  pwaInstallController,
} from '../lib/pwaInstall';

export function usePWAInstall() {
  useEffect(() => {
    ensurePwaInstallListenersAttached();
  }, []);

  const snapshot = useSyncExternalStore(
    pwaInstallController.subscribe,
    pwaInstallController.getSnapshot,
    pwaInstallController.getSnapshot
  );

  const install = async (): Promise<boolean> => {
    const outcome = await pwaInstallController.triggerInstall();
    return outcome === 'accepted';
  };

  const dismissCustomPrompt = () => {
    pwaInstallController.dismissCustomPrompt();
  };

  return {
    isInstallable: snapshot.isInstallable,
    shouldShowCustomPrompt: snapshot.shouldShowCustomPrompt,
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    isInstalling: snapshot.isInstalling,
    lastOutcome: snapshot.lastOutcome,
    install,
    dismissCustomPrompt,
  };
}
