import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { create } from 'zustand';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { playSfx } from '@/lib/soundPack';
import { SPRING_CONFIGS } from '@/utils/motion';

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
      playSfx('error');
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
    wrap: 'border-[#B7E4BC] bg-[#E8F7E9] text-[#153620] dark:border-emerald-500/40 dark:bg-emerald-950/95 dark:text-emerald-100',
    Icon: CheckCircle2,
  },
  error: {
    wrap: 'border-poster-border bg-month-1-tint text-brand-red-deep dark:border-red-400/40 dark:text-red-200',
    Icon: AlertCircle,
  },
  warning: {
    wrap: 'border-[#F8DC88] bg-month-2-tint text-[#7A4900] dark:border-amber-500/40 dark:text-amber-100',
    Icon: AlertCircle,
  },
  info: {
    wrap: 'border-[#B3D1FF] bg-month-3-tint text-[#13294B] dark:border-blue-500/40 dark:text-blue-100',
    Icon: Info,
  },
};

export function ToastContainer({ hasBottomBar = false }: { hasBottomBar?: boolean }) {
  const { toasts, dismiss } = useToastStore();
  const reduced = usePrefersReducedMotion();

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed left-1/2 z-50 flex w-[calc(100%-32px)] max-w-sm -translate-x-1/2 flex-col gap-2 md:bottom-auto md:left-auto md:right-4 md:top-20 md:translate-x-0 ${
        hasBottomBar
          ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
      }`}
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const { wrap, Icon } = STYLE_MAP[t.type];
          return (
            <motion.div
              key={t.id}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              transition={
                reduced
                  ? { duration: 0.08 }
                  : SPRING_CONFIGS.bouncy
              }
              className={`toy-speech-bubble pointer-events-auto flex items-center gap-2.5 rounded-2xl py-2 pl-3.5 pr-1.5 text-sm font-bold ${wrap}`}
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
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
