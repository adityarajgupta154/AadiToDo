// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-SO3DBKQZBC
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const DISMISS_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
export const DISMISSED_UNTIL_KEY = 'ai-roadmap-pwa-dismissed-until';
export const NEVER_SHOW_KEY = 'ai-roadmap-pwa-never-show';

export const LEGACY_INSTALL_KEYS = [
  'ai-roadmap-pwa-dismissed-v1',
  'ai-roadmap-pwa-banner-dismissed',
  'ai-roadmap-visit-count',
  'ai-roadmap-visit-counted',
  'installed',
  'installPromptSeen',
  'pwa-dismissed',
] as const;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface InstallEnvironmentLike {
  matchMediaStandalone: boolean;
  matchMediaFullscreen: boolean;
  navigatorStandalone: boolean;
  referrer: string;
}

/**
 * Pure check for whether the app is currently running inside an installed PWA window.
 * Never persists or relies on stored flags: a normal browser tab always resolves to false.
 */
export function detectInstalledFromEnv(env: InstallEnvironmentLike): boolean {
  return (
    env.matchMediaStandalone ||
    env.matchMediaFullscreen ||
    env.navigatorStandalone ||
    env.referrer.startsWith('android-app://')
  );
}

export function detectCurrentInstalledState(): boolean {
  if (typeof window === 'undefined') return false;
  return detectInstalledFromEnv({
    matchMediaStandalone: Boolean(window.matchMedia?.('(display-mode: standalone)').matches),
    matchMediaFullscreen: Boolean(window.matchMedia?.('(display-mode: fullscreen)').matches),
    navigatorStandalone: (window.navigator as { standalone?: boolean }).standalone === true,
    referrer: typeof document !== 'undefined' ? document.referrer : '',
  });
}

/**
 * One-time cleanup removing legacy boolean/visit-count flags that could hide the install prompt permanently.
 */
export function migrateLegacyInstallStorage(storage: StorageLike | null | undefined): void {
  if (!storage) return;
  try {
    for (const key of LEGACY_INSTALL_KEYS) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function readDismissState(
  storage: StorageLike | null | undefined,
  now: number = Date.now()
): { dismissedUntil: number | null; neverShow: boolean; isSuppressed: boolean } {
  if (!storage) {
    return { dismissedUntil: null, neverShow: false, isSuppressed: false };
  }
  try {
    const neverShow = storage.getItem(NEVER_SHOW_KEY) === 'true';
    const rawUntil = storage.getItem(DISMISSED_UNTIL_KEY);
    const parsedUntil = rawUntil ? Number(rawUntil) : NaN;
    let dismissedUntil: number | null =
      Number.isFinite(parsedUntil) && parsedUntil > 0 ? parsedUntil : null;

    if (dismissedUntil !== null && now >= dismissedUntil) {
      storage.removeItem(DISMISSED_UNTIL_KEY);
      dismissedUntil = null;
    }

    return {
      dismissedUntil,
      neverShow,
      isSuppressed: neverShow || (dismissedUntil !== null && now < dismissedUntil),
    };
  } catch {
    return { dismissedUntil: null, neverShow: false, isSuppressed: false };
  }
}

export interface StoreSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  sessionInstalled: boolean;
  dismissedUntil: number | null;
  neverShow: boolean;
  isSuppressed: boolean;
}

function readBrowserDismissState() {
  if (typeof window === 'undefined') {
    return { dismissedUntil: null, neverShow: false, isSuppressed: false };
  }
  try {
    return readDismissState(window.localStorage);
  } catch {
    return { dismissedUntil: null, neverShow: false, isSuppressed: false };
  }
}

let snapshot: StoreSnapshot = {
  deferredPrompt: null,
  sessionInstalled: false,
  ...readBrowserDismissState(),
};

const listeners = new Set<() => void>();
let initialized = false;

function updateSnapshot(partial: Partial<StoreSnapshot>) {
  snapshot = { ...snapshot, ...partial };
  for (const listener of listeners) {
    listener();
  }
}

export function initPwaInstallListeners(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  try {
    migrateLegacyInstallStorage(window.localStorage);
    migrateLegacyInstallStorage(window.sessionStorage);
  } catch {
    // Ignore storage errors
  }

  snapshot = {
    ...snapshot,
    ...readBrowserDismissState(),
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    updateSnapshot({
      deferredPrompt: e as BeforeInstallPromptEvent,
      sessionInstalled: false,
    });
  });

  window.addEventListener('appinstalled', () => {
    updateSnapshot({
      deferredPrompt: null,
      sessionInstalled: true,
    });
  });
}

// Register immediately on module evaluation as well
initPwaInstallListeners();

export function subscribePwaInstallStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getPwaInstallSnapshot(): StoreSnapshot {
  return snapshot;
}

export function setDeferredInstallPromptForTest(prompt: BeforeInstallPromptEvent | null): void {
  updateSnapshot({
    deferredPrompt: prompt,
    sessionInstalled: prompt ? false : snapshot.sessionInstalled,
  });
}

export async function consumeDeferredInstallPrompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const prompt = snapshot.deferredPrompt;
  if (!prompt) return 'unavailable';

  // Clear immediately after invoking because a BeforeInstallPromptEvent can only be used once
  updateSnapshot({ deferredPrompt: null });

  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') {
      updateSnapshot({ sessionInstalled: true });
      return 'accepted';
    }
    return 'dismissed';
  } catch {
    return 'dismissed';
  }
}

export function dismissInstallTemporarily(days = 3): number {
  const until = Date.now() + Math.max(1, days) * 24 * 60 * 60 * 1000;
  try {
    window.localStorage.setItem(DISMISSED_UNTIL_KEY, String(until));
  } catch {
    // Ignore storage errors
  }
  updateSnapshot(readBrowserDismissState());
  return until;
}

export function dismissInstallForever(): void {
  try {
    window.localStorage.setItem(NEVER_SHOW_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
  updateSnapshot(readBrowserDismissState());
}

export function clearInstallDismissals(): void {
  try {
    migrateLegacyInstallStorage(window.localStorage);
    window.localStorage.removeItem(DISMISSED_UNTIL_KEY);
    window.localStorage.removeItem(NEVER_SHOW_KEY);
  } catch {
    // Ignore storage errors
  }
  updateSnapshot({
    sessionInstalled: false,
    ...readBrowserDismissState(),
  });
}
