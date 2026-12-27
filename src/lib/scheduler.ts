// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-L6AIZQKOAM
type TickCallback = () => void;

const oneHzSubscribers = new Set<TickCallback>();
const minuteSubscribers = new Set<TickCallback>();

let intervalId: number | null = null;
let secondCounter = 0;
let visibilityBound = false;

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function dispatchMinuteSubscribers() {
  for (const cb of Array.from(minuteSubscribers)) {
    try {
      cb();
    } catch {
      // Ignore individual subscriber errors so scheduler keeps running cleanly
    }
  }
}

function tick() {
  if (isHidden()) return;
  for (const cb of Array.from(oneHzSubscribers)) {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  }
  secondCounter += 1;
  if (secondCounter >= 60) {
    secondCounter = 0;
    dispatchMinuteSubscribers();
  }
}

function syncSchedulerLifecycle() {
  if (typeof window === 'undefined') return;

  const totalSubscribers = oneHzSubscribers.size + minuteSubscribers.size;
  if (totalSubscribers === 0 || isHidden()) {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    return;
  }

  if (intervalId === null) {
    intervalId = window.setInterval(tick, 1000);
  }
}

function ensureVisibilityHook() {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    syncSchedulerLifecycle();
    if (!isHidden() && minuteSubscribers.size > 0) {
      dispatchMinuteSubscribers();
    }
  });
}

/**
 * Shared 1 Hz ticker for elapsed timers; pauses automatically while the tab is hidden
 * and releases its single `setInterval` as soon as the last subscriber unsubscribes.
 */
export function subscribe1Hz(cb: TickCallback): () => void {
  ensureVisibilityHook();
  oneHzSubscribers.add(cb);
  syncSchedulerLifecycle();
  return () => {
    oneHzSubscribers.delete(cb);
    syncSchedulerLifecycle();
  };
}

/**
 * Shared ~60s cadence subscriber running on top of the single 1 Hz scheduler.
 */
export function subscribe60s(cb: TickCallback): () => void {
  ensureVisibilityHook();
  minuteSubscribers.add(cb);
  syncSchedulerLifecycle();
  return () => {
    minuteSubscribers.delete(cb);
    syncSchedulerLifecycle();
  };
}

export function getSchedulerTelemetry(): {
  activeIntervals: number;
  subscribers: number;
} {
  return {
    activeIntervals: intervalId !== null ? 1 : 0,
    subscribers: oneHzSubscribers.size + minuteSubscribers.size,
  };
}
