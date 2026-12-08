import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { useIsMobile, usePrefersReducedMotion } from '@/hooks/useResponsive';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  desktopSize?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'md:max-w-md',
  md: 'md:max-w-lg',
  lg: 'md:max-w-2xl',
};

/**
 * Mobile-first draggable bottom sheet (<768px) that adapts into a centered dialog on md+,
 * complete with safe-area bottom padding, ESC handling, and reduced-motion support.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  desktopSize = 'md',
}: BottomSheetProps) {
  const headingId = useId();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [onClose, open]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      onClose();
    }
  };

  const canDrag = isMobile && !reduced;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={headingId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 overscroll-contain bg-ink/45 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            drag={canDrag ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={canDrag ? handleDragEnd : undefined}
            initial={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { opacity: 0, y: 48 }
                  : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { opacity: 0, y: 48 }
                  : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ duration: reduced ? 0.08 : 0.22, ease: 'easeOut' }}
            style={{ maxHeight: 'min(92dvh, calc(var(--vv-height, 100dvh) - 0.75rem))' }}
            className={`max-h-dvh-sheet relative z-10 flex w-full flex-col overflow-hidden rounded-t-poster-lg border-2 border-[#1F2430] bg-white shadow-sticker dark:border-amber-400/45 dark:bg-[#151a26] md:rounded-poster ${SIZE_CLASSES[desktopSize]}`}
          >
            {/* Mobile Drag Indicator */}
            <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-gray-300 dark:bg-white/25" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-black/5 bg-poster-pink/70 px-5 py-3.5 dark:border-white/10 dark:bg-white/5 sm:px-6">
              <div className="min-w-0">
                <h2 id={headingId} className="font-display text-base font-bold text-ink sm:text-lg">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overscroll-sheet min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              {children}
            </div>

            {/* Safe-area aware Footer */}
            {footer && (
              <div
                className="flex flex-wrap items-center justify-end gap-2 border-t border-black/5 bg-gray-50/80 px-5 py-3 dark:border-white/10 dark:bg-white/5 sm:px-6"
                style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
              >
                {footer}
              </div>
            )}
            {!footer && (
              <div
                className="md:hidden"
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
