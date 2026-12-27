// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-YXAWFKD7SO
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { initPwaInstallListeners } from '@/lib/pwaInstallStore';
import { triggerOneTimeChunkReload } from '@/utils/lazyWithRetry';
import App from './App';
import '@fontsource/caveat/600.css';
import '@fontsource/caveat/700.css';
import '@fontsource/nunito-sans/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/500.css';
import '@/styles/depth.css';
import '@/styles/notebook.css';
import '@/styles/index.css';

interface PwaWindow extends Window {
  __pendingPwaUpdate?: () => void;
}

initPwaInstallListeners();

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    if (navigator.onLine !== false) {
      void triggerOneTimeChunkReload();
    }
  });
}

if (import.meta.env.PROD && typeof window !== 'undefined') {
  const swContainer = navigator.serviceWorker;
  const hadController = Boolean(swContainer?.controller);
  let reloadedForUpdate = false;

  swContainer?.addEventListener('controllerchange', () => {
    if (!hadController || reloadedForUpdate) return;
    reloadedForUpdate = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
      window.setInterval(checkForUpdate, 15 * 60 * 1000);
    },
    onNeedRefresh() {
      const apply = () => void updateSW(true);
      (window as PwaWindow).__pendingPwaUpdate = apply;
      window.dispatchEvent(
        new CustomEvent('pwa-update-available', {
          detail: { apply },
        })
      );
      apply();
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
