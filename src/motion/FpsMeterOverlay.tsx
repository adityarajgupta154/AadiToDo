// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OEJR7ZBI22
import { useEffect, useRef, useState } from 'react';
import { Activity, X } from 'lucide-react';
import { getRoadmapMetricsComputeCount } from '@/contexts/RoadmapMetricsContext';
import { getActiveA2zListenerCount } from '@/features/a2z/a2zProgressStore';
import { getActiveRoadmapListenerCount } from '@/hooks/useRoadmapData';
import { getSchedulerTelemetry } from '@/lib/scheduler';
import { getLoadedScrollTrigger } from './gsapLoader';
import { getObserverTelemetry, getRafLoopCount } from './hooks';
import { FPS_OVERLAY_TOGGLE_EVENT } from './tokens';
import { useMotion } from './useMotion';

/**
 * DEV-only floating FPS + Fun Level + Listener/Metrics diagnostic overlay.
 * Toggle anywhere via keyboard `Shift+F` or programmatically via `toggleFpsMeterOverlay()`.
 */
export function FpsMeterOverlay({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { level, preference, isTabHidden } = useMotion();
  const [open, setOpen] = useState(defaultOpen);
  const [fps, setFps] = useState<number>(60);
  const [diag, setDiag] = useState<{
    listeners: number;
    timers: number;
    raf: number;
    observers: number;
    scrollTriggers: number;
    metricsRuns: number;
  }>({
    listeners: 0,
    timers: 0,
    raf: 0,
    observers: 0,
    scrollTriggers: 0,
    metricsRuns: 0,
  });
  const framesRef = useRef(0);
  const lastTimeRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      setOpen((v) => !v);
    };

    const onCustomToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ force?: boolean }>).detail;
      setOpen((prev) => (typeof detail?.force === 'boolean' ? detail.force : !prev));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(FPS_OVERLAY_TOGGLE_EVENT, onCustomToggle);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(FPS_OVERLAY_TOGGLE_EVENT, onCustomToggle);
    };
  }, []);

  useEffect(() => {
    if (!open || isTabHidden) return;
    framesRef.current = 0;
    lastTimeRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      framesRef.current += 1;
      const dt = now - lastTimeRef.current;
      if (dt >= 450) {
        const currentFps = Math.round((framesRef.current * 1000) / dt);
        setFps(currentFps);
        const st = getLoadedScrollTrigger();
        setDiag({
          listeners: getActiveRoadmapListenerCount() + getActiveA2zListenerCount(),
          timers: getSchedulerTelemetry().activeIntervals,
          raf: getRafLoopCount(),
          observers: getObserverTelemetry().poolBuckets,
          scrollTriggers: st ? st.getAll().length : 0,
          metricsRuns: getRoadmapMetricsComputeCount(),
        });
        framesRef.current = 0;
        lastTimeRef.current = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isTabHidden, open]);

  if (!open) return null;

  return (
    <aside
      aria-label="Motion FPS diagnostic overlay"
      className="fixed bottom-4 right-4 z-[90] flex items-center gap-2.5 rounded-2xl border-2 border-[#1F2430] bg-[#141B30]/95 px-3 py-2 text-xs font-bold text-white shadow-sticker"
    >
      <Activity className="h-4 w-4 text-brand-gold" aria-hidden="true" />
      <div className="tabular-nums leading-tight">
        <div className="flex items-center gap-2">
          <span className={fps < 40 ? 'text-red-400' : 'text-emerald-400'}>{fps} FPS</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-200">
            {level} ({preference})
          </span>
        </div>
        <div className="text-[10px] font-medium text-slate-300">
          {diag.listeners} listeners · {diag.timers} timers · {diag.raf} rAF · {diag.observers} obs ·{' '}
          {diag.scrollTriggers} ST · {diag.metricsRuns} metrics · Shift+F
        </div>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close FPS overlay"
        className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </aside>
  );
}
