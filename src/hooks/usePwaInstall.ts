import { useCallback, useEffect, useState } from 'react';
import { useAppMode } from './useAppMode';
import { useIsMobile } from './useResponsive';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VISITS_KEY = 'ai-roadmap-visit-count';
const SESSION_FLAG = 'ai-roadmap-visit-counted';
const DISMISSED_KEY = 'ai-roadmap-pwa-dismissed-v1';
const MIN_VISITS_FOR_BANNER = 2;

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();

function notifyPromptListeners() {
  for (const listener of promptListeners) {
    listener(globalDeferredPrompt);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    notifyPromptListeners();
  });
}

function getIsIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function readAndBumpVisits(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const current = Number(window.localStorage.getItem(VISITS_KEY) || '0');
    if (!window.sessionStorage.getItem(SESSION_FLAG)) {
      const next = current + 1;
      window.localStorage.setItem(VISITS_KEY, String(next));
      window.sessionStorage.setItem(SESSION_FLAG, '1');
      return next;
    }
    return current;
  } catch {
    return 1;
  }
}

export function usePwaInstall() {
  const isAppMode = useAppMode();
  const isMobile = useIsMobile();
  const isIos = getIsIosSafari();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [visitCount] = useState<number>(() => readAndBumpVisits());
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const listener = (next: BeforeInstallPromptEvent | null) => setDeferredPrompt(next);
    promptListeners.add(listener);
    setDeferredPrompt(globalDeferredPrompt);
    return () => {
      promptListeners.delete(listener);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const promptInstall = useCallback(async () => {
    if (!globalDeferredPrompt) return false;
    setInstalling(true);
    try {
      await globalDeferredPrompt.prompt();
      const choice = await globalDeferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        globalDeferredPrompt = null;
        notifyPromptListeners();
        dismissBanner();
        return true;
      }
      return false;
    } finally {
      setInstalling(false);
    }
  }, [dismissBanner]);

  const canPromptInstall = Boolean(deferredPrompt);
  const showMobileBanner =
    isMobile &&
    !isAppMode &&
    !dismissed &&
    visitCount >= MIN_VISITS_FOR_BANNER &&
    (canPromptInstall || isIos);

  const showSettingsInstallCard = isMobile && !isAppMode;

  return {
    isAppMode,
    isMobile,
    isIos,
    canPromptInstall,
    installing,
    visitCount,
    showMobileBanner,
    showSettingsInstallCard,
    promptInstall,
    dismissBanner,
  };
}
