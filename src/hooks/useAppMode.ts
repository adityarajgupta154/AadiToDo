import { useEffect, useState } from 'react';

/**
 * Pure check for whether the app is running inside an installed PWA standalone window.
 */
export function detectAppMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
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
