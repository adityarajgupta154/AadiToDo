// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-H4WSICAWSX
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useAppMode } from '@/hooks/useAppMode';
import {
  clearInstallDismissals,
  consumeDeferredInstallPrompt,
  dismissInstallForever,
  dismissInstallTemporarily,
  getPwaInstallSnapshot,
  subscribePwaInstallStore,
} from '@/lib/pwaInstallStore';

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isIOS: false, isAndroid: false, isMobile: false };
  }
  const ua = navigator.userAgent;
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile =
    isIOS ||
    isAndroid ||
    /Mobi|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (typeof window !== 'undefined' &&
      (window.matchMedia('(max-width: 767px)').matches || navigator.maxTouchPoints > 1));

  return { isIOS, isAndroid, isMobile };
}

/**
 * Exposes live PWA installability state, native prompt trigger, and reversible dismissal controls.
 * Installed state is derived strictly from the active runtime context so uninstalling immediately restores browser eligibility.
 */
export function useInstallPrompt() {
  const isAppMode = useAppMode();
  const [installing, setInstalling] = useState(false);
  const [platform] = useState(() => detectPlatform());
  const snapshot = useSyncExternalStore(subscribePwaInstallStore, getPwaInstallSnapshot);

  const isInstalled = isAppMode || snapshot.sessionInstalled;
  const canInstall = snapshot.deferredPrompt !== null && !isInstalled;

  const promptInstall = useCallback(async () => {
    if (!snapshot.deferredPrompt) return false;
    setInstalling(true);
    try {
      const outcome = await consumeDeferredInstallPrompt();
      return outcome === 'accepted';
    } finally {
      setInstalling(false);
    }
  }, [snapshot.deferredPrompt]);

  const dismiss = useCallback((days = 3) => {
    dismissInstallTemporarily(days);
  }, []);

  const dismissForever = useCallback(() => {
    dismissInstallForever();
  }, []);

  const resetInstallPrompt = useCallback(() => {
    clearInstallDismissals();
  }, []);

  const showMobileBanner =
    platform.isMobile &&
    !isInstalled &&
    !snapshot.isSuppressed &&
    (canInstall || platform.isIOS);

  return {
    canInstall,
    canPromptInstall: canInstall,
    isInstalled,
    isAppMode,
    isIOS: platform.isIOS,
    isIos: platform.isIOS,
    isAndroid: platform.isAndroid,
    isMobile: platform.isMobile,
    installing,
    neverShow: snapshot.neverShow,
    dismissedUntil: snapshot.dismissedUntil,
    isSuppressed: snapshot.isSuppressed,
    showMobileBanner,
    promptInstall,
    dismiss,
    dismissBanner: dismiss,
    dismissForever,
    resetInstallPrompt,
  };
}

export const usePwaInstall = useInstallPrompt;
