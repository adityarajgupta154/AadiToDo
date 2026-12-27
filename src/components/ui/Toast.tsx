// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-26NMKXJ74L
import { useMemo } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, type?: ToastType, durationMs?: number) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, type = 'info', durationMs = 3500) => {
    if (type === 'error') {
      void import('@/lib/soundPack').then((s) => s.playSfx('error')).catch(() => {});
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    if (durationMs > 0) {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, durationMs);
    }
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  return useMemo(() => {
    const push = (msg: string, type: ToastType) => useToastStore.getState().push(msg, type);
    return {
      success: (msg: string) => push(msg, 'success'),
      error: (msg: string) => push(msg, 'error'),
      info: (msg: string) => push(msg, 'info'),
      warning: (msg: string) => push(msg, 'warning'),
    };
  }, []);
}

const STYLE_MAP: Record<ToastType, { wrap: string; Icon: typeof Info }> = {
  success: {
    wrap: 'border-nb-sage bg-[var(--tint-sage)] text-[#1D4E2B] dark:text-[#BBF7D0]',
    Icon: CheckCircle2,
  },
  error: {
    wrap: 'border-nb-rose bg-[var(--tint-rose)] text-[#8A2222] dark:text-[#FCA5A5]',
    Icon: AlertCircle,
  },
  warning: {
    wrap: 'border-nb-yellow bg-[var(--tint-yellow)] text-[#6B4A00] dark:text-[#FDE68A]',
    Icon: AlertCircle,
  },
  info: {
    wrap: 'border-nb-sky bg-[var(--tint-sky)] text-[#1B426E] dark:text-[#BFDBFE]',
    Icon: Info,
  },
};

export function ToastContainer({ hasBottomBar = false }: { hasBottomBar?: boolean }) {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed left-1/2 z-50 flex w-[calc(100%-32px)] max-w-sm -translate-x-1/2 flex-col gap-2 md:bottom-auto md:left-auto md:right-4 md:top-20 md:translate-x-0 ${
        hasBottomBar
          ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
      }`}
    >
      {toasts.map((t) => {
        const { wrap, Icon } = STYLE_MAP[t.type];
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-[12px] border-[1.25px] py-2 pl-3.5 pr-1.5 text-sm font-semibold notebook-shadow transition-transform duration-150 ${wrap}`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 [overflow-wrap:break-word]">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
