import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

// Track stacked open modals so Escape only closes the top-most modal and body scroll stays locked cleanly
const openModalStack: string[] = [];

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
}: ModalProps) {
  const modalId = useId();
  const titleId = `${modalId}-title`;
  const reduced = useReducedMotion();
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    openModalStack.push(modalId);

    const prevOverflow = document.body.style.overflow;
    if (openModalStack.length === 1) {
      document.body.style.overflow = 'hidden';
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModalStack[openModalStack.length - 1] === modalId) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) openModalStack.splice(idx, 1);
      if (openModalStack.length === 0) {
        document.body.style.overflow = prevOverflow;
      }
      window.removeEventListener('keydown', handleKey);
      previousFocusRef.current?.focus?.();
    };
  }, [modalId, open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.15 }}
            onClick={onClose}
            className="fixed inset-0 overscroll-contain bg-ink/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 24 }}
            transition={{ duration: reduced ? 0.08 : 0.2, ease: 'easeOut' }}
            style={{ maxHeight: 'min(90dvh, calc(var(--vv-height, 100dvh) - 1rem))' }}
            className={`relative z-10 flex max-h-[90vh] w-full ${SIZE_CLASSES[size]} flex-col overflow-hidden rounded-t-poster-lg border-2 border-[#1F2430] bg-white shadow-sticker dark:border-amber-400/45 dark:bg-[#151a26] md:rounded-poster`}
          >
            {/* Mobile bottom-sheet handle */}
            <div className="flex shrink-0 justify-center pt-2 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-gray-300 dark:bg-white/25" />
            </div>

            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-black/5 bg-poster-pink/70 px-5 py-3.5 dark:border-white/10 dark:bg-white/5 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-base font-bold text-ink sm:text-lg">
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overscroll-sheet min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">{children}</div>
            {footer ? (
              <div
                className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/5 bg-gray-50/70 px-5 py-3 dark:border-white/10 dark:bg-white/5 sm:px-6"
                style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
              >
                {footer}
              </div>
            ) : (
              <div
                className="shrink-0 md:hidden"
                style={{ height: 'env(safe-area-inset-bottom)' }}
                aria-hidden="true"
              />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
