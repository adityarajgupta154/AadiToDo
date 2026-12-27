// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-F3PZKH56FJ
import { useEffect, useState } from 'react';

export interface NetworkState {
  connected: boolean;
}

/**
 * Tracks browser online/offline connectivity via navigator.onLine and window events.
 */
export function useNetworkStatus(): NetworkState {
  const [connected, setConnected] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setConnected(true);
    const onOffline = () => setConnected(false);
    window.addEventListener('online', onOnline, { passive: true });
    window.addEventListener('offline', onOffline, { passive: true });
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return { connected };
}
