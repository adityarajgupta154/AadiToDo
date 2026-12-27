// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DF5TNKNPS3
import { useEffect, useState } from 'react';
import { subscribeRoutePending } from '@/lib/routeProgress';

/**
 * Slim top route transition indicator (150ms delay prevents flash on cached/prefetched routes).
 */
export function RouteProgressBar() {
  const [visible, setVisible] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let showTimer = 0;
    let trickleTimer = 0;
    let hideTimer = 0;
    let shownAt = 0;

    const clearAll = () => {
      if (showTimer) window.clearTimeout(showTimer);
      if (trickleTimer) window.clearInterval(trickleTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      showTimer = 0;
      trickleTimer = 0;
      hideTimer = 0;
    };

    const unsub = subscribeRoutePending((pending) => {
      if (pending) {
        if (hideTimer) {
          window.clearTimeout(hideTimer);
          hideTimer = 0;
        }
        if (showTimer || shownAt > 0) return;
        showTimer = window.setTimeout(() => {
          showTimer = 0;
          shownAt = performance.now();
          setPercent(28);
          setVisible(true);
          trickleTimer = window.setInterval(() => {
            setPercent((p) => (p >= 86 ? p : p + Math.max(2, Math.round((88 - p) * 0.18))));
          }, 180);
        }, 150);
      } else {
        if (showTimer) {
          window.clearTimeout(showTimer);
          showTimer = 0;
        }
        if (trickleTimer) {
          window.clearInterval(trickleTimer);
          trickleTimer = 0;
        }
        if (shownAt > 0) {
          setPercent(100);
          hideTimer = window.setTimeout(() => {
            shownAt = 0;
            setVisible(false);
            setPercent(0);
          }, 220);
        }
      }
    });

    return () => {
      clearAll();
      unsub();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="route-progress-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-nb-red transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
