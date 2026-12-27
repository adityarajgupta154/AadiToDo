// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6LY6BT2QNA
import { useEffect, useId, useRef, type ReactNode, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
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
 * Mobile-first swipeable bottom sheet (<768px) that adapts into a centered dialog on md+,
 * using lightweight native touch tracking (zero `domMax` projection runtime overhead).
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
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const currentOffsetYRef = useRef(0);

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

  const canDrag = isMobile && !reduced;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!canDrag) return;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    currentOffsetYRef.current = 0;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!canDrag || touchStartYRef.current === null || !sheetRef.current) return;
    const dy = (e.touches[0]?.clientY ?? touchStartYRef.current) - touchStartYRef.current;
    if (dy <= 0) {
      currentOffsetYRef.current = 0;
      sheetRef.current.style.transform = '';
      return;
    }
    currentOffsetYRef.current = dy * 0.65;
    sheetRef.current.style.transform = `translate3d(0, ${currentOffsetYRef.current.toFixed(1)}px, 0)`;
  };

  const handleTouchEnd = () => {
    if (!canDrag || !sheetRef.current) return;
    const dy = currentOffsetYRef.current;
    touchStartYRef.current = null;
    currentOffsetYRef.current = 0;
    sheetRef.current.style.transform = '';
    if (dy > 85) {
      onClose();
    }
  };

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
            className="fixed inset-0 overscroll-contain bg-nb-ink/35"
            aria-hidden="true"
          />

          <motion.div
            ref={sheetRef}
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
            className={`max-h-dvh-sheet relative z-10 flex w-full flex-col overflow-hidden rounded-t-[16px] border-[1.25px] border-nb-ink/85 bg-nb-paper notebook-shadow md:rounded-[14px] ${SIZE_CLASSES[desktopSize]}`}
          >
            {/* Mobile Drag Handle */}
            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="flex touch-none justify-center pt-2.5 md:hidden"
              aria-hidden="true"
            >
              <span className="h-1.5 w-10 rounded-full bg-nb-ink/20" />
            </div>

            {/* Header */}
            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="flex items-start justify-between gap-3 border-b border-nb-line bg-nb-paper-2 px-5 py-3.5 sm:px-6"
            >
              <div className="min-w-0">
                <h2 id={headingId} className="font-heading text-base font-bold text-nb-ink sm:text-lg">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-xs text-nb-ink-2">{description}</p>}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] text-nb-ink-2 transition-colors hover:bg-nb-paper hover:text-nb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overscroll-sheet min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              {children}
            </div>

            {footer && (
              <div className="border-t border-nb-line bg-nb-paper-2 px-5 py-3 pb-safe-bottom sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
