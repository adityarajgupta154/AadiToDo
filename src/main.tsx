import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { initPwaInstallListeners } from '@/lib/pwaInstallStore';
import App from './App';
import '@/styles/depth.css';
import '@/styles/index.css';

initPwaInstallListeners();

if (import.meta.env.PROD) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.dispatchEvent(
        new CustomEvent('pwa-update-available', {
          detail: { apply: () => void updateSW(true) },
        })
      );
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
