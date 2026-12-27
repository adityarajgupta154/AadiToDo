// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-GNMCOVBAW5
import { useEffect, useState } from 'react';
import { detectCurrentInstalledState } from '@/lib/pwaInstallStore';

/**
 * Pure check for whether the app is running inside an installed PWA standalone window.
 * Never reads persistent storage: normal browser tabs always return false.
 */
export function detectAppMode(): boolean {
  return detectCurrentInstalledState();
}

/**
 * Reactively detects installed PWA / standalone app mode (`display-mode: standalone` or iOS `navigator.standalone`).
 */
export function useAppMode(): boolean {
  const [isAppMode, setIsAppMode] = useState<boolean>(() => detectAppMode());

  useEffect(() => {
    const mqStandalone = window.matchMedia('(display-mode: standalone)');
    const mqFullscreen = window.matchMedia('(display-mode: fullscreen)');
    const update = () => setIsAppMode(detectAppMode());
    update();
    mqStandalone.addEventListener('change', update);
    mqFullscreen.addEventListener('change', update);
    return () => {
      mqStandalone.removeEventListener('change', update);
      mqFullscreen.removeEventListener('change', update);
    };
  }, []);

  return isAppMode;
}

/**
 * Syncs `html.app-mode` CSS class whenever running in installed PWA standalone mode.
 */
export function useAppModeClassSync(): boolean {
  const isAppMode = useAppMode();
  useEffect(() => {
    document.documentElement.classList.toggle('app-mode', isAppMode);
    return () => {
      document.documentElement.classList.remove('app-mode');
    };
  }, [isAppMode]);
  return isAppMode;
}
