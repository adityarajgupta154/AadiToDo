// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-O4WA6PI6YS
type Listener = (pending: boolean) => void;

let activeSuspenseCount = 0;
const listeners = new Set<Listener>();

function emit() {
  const pending = activeSuspenseCount > 0;
  for (const fn of Array.from(listeners)) {
    try {
      fn(pending);
    } catch {
      // Ignore subscriber error
    }
  }
}

export function notifyRouteSuspensePending(mounted: boolean): void {
  activeSuspenseCount = Math.max(0, activeSuspenseCount + (mounted ? 1 : -1));
  emit();
}

export function subscribeRoutePending(cb: Listener): () => void {
  listeners.add(cb);
  cb(activeSuspenseCount > 0);
  return () => {
    listeners.delete(cb);
  };
}
