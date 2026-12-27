// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-UGYHEMIAUY
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type TouchEvent,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { SPRINGS } from './tokens';
import { loadGsapMotion } from './gsapLoader';
import { useHaptics } from './hooks';
import { useMotion } from './useMotion';

export interface PushStackStep {
  id: string;
  label: string;
  content: ReactNode;
}

export interface PushStackScrollProps {
  mode?: 'scroll-deck';
  /** Array of elements/nodes to stack (or children) */
  children: ReactNode;
  /** Sticky top offset in pixels or CSS length for stacked cards */
  stickyTop?: number;
  /** Optional fallback UI rendered cleanly when Fun Level is Lite or Off */
  liteFallback?: ReactNode;
  /** Disable pinning/stacking in Lite mode (defaults true) */
  disableStackInLite?: boolean;
  /** Fires when the top-most visible card index changes */
  onActiveIndexChange?: (index: number, sectionProgress: number) => void;
  /** Optional header slot rendered above the sticky deck */
  header?: ReactNode;
  className?: string;
}

export interface PushStackStepProps {
  mode: 'step-deck';
  steps: PushStackStep[];
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  /** Enable horizontal/vertical swipe to advance cards */
  enableSwipe?: boolean;
  showControls?: boolean;
  completeLabel?: string;
  onComplete?: () => void;
  className?: string;
}

export type PushStackProps = PushStackScrollProps | PushStackStepProps;

function StepDeck({
  steps,
  activeIndex,
  onChangeIndex,
  enableSwipe = true,
  showControls = true,
  completeLabel = 'Done',
  onComplete,
  className = '',
}: PushStackStepProps) {
  const { level, reduced } = useMotion();
  const { vibrate: trigger } = useHaptics();
  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';

  const safeIdx = Math.max(0, Math.min(steps.length - 1, activeIndex));
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const goTo = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
      if (clamped === safeIdx) return;
      setDirection(clamped > safeIdx ? 1 : -1);
      trigger('tap');
      onChangeIndex(clamped);
    },
    [onChangeIndex, safeIdx, steps.length, trigger]
  );

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!enableSwipe) return;
    const t = e.changedTouches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!enableSwipe || !touchStartRef.current) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0 && safeIdx < steps.length - 1) goTo(safeIdx + 1);
      else if (dx > 0 && safeIdx > 0) goTo(safeIdx - 1);
    }
  };

  const currentStep = steps[safeIdx];
  const prevStep = safeIdx > 0 ? steps[safeIdx - 1] : null;

  return (
    <div
      className={`relative min-w-0 max-w-full ${className}`}
      style={{ perspective: isOff || isLite ? undefined : '1100px' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top step pills for tap-to-jump */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Briefing steps">
        {steps.map((step, idx) => {
          const active = idx === safeIdx;
          const done = idx < safeIdx;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => goTo(idx)}
              className={`min-h-[34px] rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                active
                  ? 'border-[#1F2430] bg-ribbon-red text-white shadow-[0_2px_0_#8E0D22] dark:border-amber-400/75'
                  : done
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-poster-border bg-white/80 text-ink-muted hover:text-ink dark:border-white/10 dark:bg-[#19202e]'
              }`}
            >
              {idx + 1}. {step.label}
            </button>
          );
        })}
      </div>

      {/* Stacked card viewport: previous card scales down + dims behind active card */}
      <div className="relative">
        {!isOff && !isLite && prevStep && (
          <div
            aria-hidden="true"
            className="pointer-events-none mx-3 -mb-3 h-4 origin-bottom rounded-t-2xl border-2 border-b-0 border-[#1F2430]/20 bg-white/75 opacity-70 shadow-sm transition-transform duration-200 dark:border-white/15 dark:bg-[#141a29]/75"
            style={{ transform: 'scale(0.94) rotateX(6deg)' }}
          />
        )}

        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={currentStep.id}
            custom={direction}
            initial={
              isOff
                ? false
                : direction > 0
                  ? { opacity: 0.4, y: isLite ? 12 : 34, scale: isLite ? 1 : 0.98 }
                  : { opacity: 0.4, y: isLite ? -12 : -24, scale: isLite ? 1 : 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={
              isOff
                ? { opacity: 1 }
                : direction > 0
                  ? { opacity: 0.25, y: -12, scale: isLite ? 0.98 : 0.94, rotateX: isLite ? 0 : 4 }
                  : { opacity: 0, y: 28, scale: 0.98 }
            }
            transition={isOff ? { duration: 0 } : SPRINGS.snappy}
            className="relative z-10 overflow-hidden rounded-2xl border-2 border-[#1F2430]/18 bg-white shadow-[0_14px_30px_rgba(31,36,48,0.12)] dark:border-white/15 dark:bg-[#171d2c]"
          >
            <div className="p-3.5 sm:p-4">{currentStep.content}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {showControls && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => goTo(safeIdx - 1)}
            className="toy-pressable toy-pressable-outline inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-xs font-bold text-ink disabled:opacity-40 dark:bg-[#19202e]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="text-[11px] font-bold tabular-nums text-ink-muted">
            Step {safeIdx + 1} of {steps.length} · Swipe or tap
          </span>

          {safeIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => goTo(safeIdx + 1)}
              className="toy-pressable toy-pressable-red inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-ribbon-red px-3.5 text-xs font-bold text-white"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                trigger('complete');
                onComplete?.();
              }}
              className="toy-pressable toy-pressable-gold inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-brand-gold px-3.5 text-xs font-extrabold text-ink"
            >
              <span>{completeLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ScrollDeck({
  children,
  stickyTop = 76,
  liteFallback,
  disableStackInLite = true,
  onActiveIndexChange,
  header,
  className = '',
}: PushStackScrollProps) {
  const { level, reduced } = useMotion();
  const deckRef = useRef<HTMLDivElement | null>(null);
  const itemNodesRef = useRef<(HTMLDivElement | null)[]>([]);
  const lastReportedRef = useRef<{ idx: number; progress: number }>({ idx: -1, progress: -1 });

  const childArray = Children.toArray(children);
  const stackDisabled =
    reduced || level === 'off' || (disableStackInLite && level === 'lite');

  // Wire ScrollTrigger (lazy-loaded) + lightweight push depth transforms on Full mode
  useEffect(() => {
    if (stackDisabled || childArray.length < 2) return;
    const container = deckRef.current;
    if (!container) return;

    let cancelled = false;
    let revertFn: (() => void) | undefined;

    const applyCardProgress = (cards: HTMLElement[]) => {
      let topIdx = 0;
      const total = cards.length;
      for (let i = 0; i < total; i++) {
        const current = cards[i];
        const next = cards[i + 1];
        const curRect = current.getBoundingClientRect();

        if (curRect.top <= stickyTop + 48) {
          topIdx = i;
        }

        if (!next) {
          current.style.transform = 'scale(1) translate3d(0, 0, 0)';
          current.style.filter = 'brightness(1)';
          continue;
        }

        const nextRect = next.getBoundingClientRect();
        const coverRange = Math.max(180, current.offsetHeight || 260);
        // 0 when next is below current, 1 when next reaches the sticky top edge
        const overlap = Math.max(
          0,
          Math.min(1, 1 - (nextRect.top - stickyTop) / coverRange)
        );
        const scale = 1 - overlap * 0.06; // -> 0.94 when pushed
        const translateY = -overlap * 14;
        const rotateX = overlap * 2.5;
        const brightness = 1 - overlap * 0.14;

        current.style.transform = `perspective(1100px) translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotateX(${rotateX.toFixed(2)}deg)`;
        current.style.filter = `brightness(${brightness.toFixed(3)})`;
      }

      const overallProg = total > 1 ? topIdx / (total - 1) : 1;
      if (
        lastReportedRef.current.idx !== topIdx ||
        Math.abs(lastReportedRef.current.progress - overallProg) > 0.04
      ) {
        lastReportedRef.current = { idx: topIdx, progress: overallProg };
        onActiveIndexChange?.(topIdx, overallProg);
      }
    };

    void (async () => {
      const { gsap, ScrollTrigger } = await loadGsapMotion({ withLenis: false });
      if (cancelled) return;

      const cards = itemNodesRef.current.filter((n): n is HTMLDivElement => n !== null);
      if (cards.length < 2) return;

      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: container,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: () => applyCardProgress(cards),
        });
      }, container);

      applyCardProgress(cards);
      revertFn = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      revertFn?.();
    };
  }, [childArray.length, onActiveIndexChange, stackDisabled, stickyTop]);

  if (stackDisabled && liteFallback) {
    return <div className={className}>{liteFallback}</div>;
  }

  return (
    <div ref={deckRef} className={`relative ${className}`}>
      {header}
      <div className={stackDisabled ? 'space-y-4' : 'space-y-5 pb-6'}>
        {childArray.map((child, idx) => {
          const rendered = isValidElement(child)
            ? cloneElement(child as ReactElement<{ className?: string }>, {
                className: `${(child.props as { className?: string })?.className ?? ''}`.trim(),
              })
            : child;

          return (
            <div
              key={idx}
              ref={(el) => {
                itemNodesRef.current[idx] = el;
              }}
              data-push-stack-card={idx}
              style={
                stackDisabled
                  ? undefined
                  : {
                      position: 'sticky',
                      top: `${stickyTop + Math.min(idx, 4) * 8}px`,
                      zIndex: 10 + idx,
                      transformOrigin: 'top center',
                      willChange: 'transform',
                    }
              }
              className={
                stackDisabled
                  ? 'min-w-0 max-w-full'
                  : 'min-w-0 max-w-full overflow-x-clip rounded-t-[24px] shadow-[0_-8px_28px_rgba(31,36,48,0.12)] transition-[box-shadow] duration-200'
              }
            >
              {rendered}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PushStack(props: PushStackProps) {
  if (props.mode === 'step-deck') {
    return <StepDeck {...props} />;
  }
  return <ScrollDeck {...props} />;
}

function getRouteDepth(pathname: string): number {
  if (pathname === '/' || pathname === '/app' || pathname === '/dashboard') return 0;
  if (pathname.startsWith('/week/')) return 3;
  if (pathname.startsWith('/month/')) return 2;
  if (pathname.startsWith('/roadmap')) return 1;
  return 1;
}

export interface PushStackRouteTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * App route transition deck (Roadmap -> Month -> Week push-from-right; back reverses)
 * plus mobile left-edge swipe-back gesture.
 */
export function PushStackRouteTransition({
  children,
  className = '',
}: PushStackRouteTransitionProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { level, reduced } = useMotion();
  const { vibrate: trigger } = useHaptics();
  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';

  const depth = getRouteDepth(pathname);
  const [navDirState, setNavDirState] = useState<{ path: string; depth: number; dir: 1 | -1 }>({
    path: pathname,
    depth,
    dir: 1,
  });

  if (navDirState.path !== pathname) {
    const dir: 1 | -1 = depth >= navDirState.depth ? 1 : -1;
    setNavDirState({ path: pathname, depth, dir });
  }

  // Left-edge mobile swipe-back gesture state
  const swipeEdgeRef = useRef<{ active: boolean; startX: number; startY: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (isOff || window.innerWidth >= 768) return;
    const t = e.touches[0];
    if (!t || t.clientX > 28) return;
    swipeEdgeRef.current = { active: true, startX: t.clientX, startY: t.clientY };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const state = swipeEdgeRef.current;
    if (!state || !state.active) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - state.startX;
    const dy = Math.abs(t.clientY - state.startY);
    if (dy > dx * 1.15 && dx < 18) {
      swipeEdgeRef.current = null;
      setSwipeOffset(0);
      return;
    }
    if (dx > 0) {
      setSwipeOffset(Math.min(140, dx * 0.72));
    }
  };

  const handleTouchEnd = () => {
    const state = swipeEdgeRef.current;
    swipeEdgeRef.current = null;
    if (!state) return;
    const threshold = Math.min(84, window.innerWidth * 0.24);
    if (swipeOffset >= threshold) {
      trigger('tap');
      setSwipeOffset(0);
      if (depth > 0) {
        navigate(-1);
      }
      return;
    }
    setSwipeOffset(0);
  };

  const pushDir = navDirState.dir;
  const enterOffset = isOff ? 0 : isLite ? 18 : 36;

  return (
    <div
      className={`relative min-w-0 flex-1 ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Left-edge swipe-back preview pill */}
      {swipeOffset > 10 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-2 top-1/2 z-50 flex -translate-y-1/2 items-center gap-1 rounded-full border-2 border-[#1F2430] bg-white px-2.5 py-1.5 text-xs font-extrabold text-brand-red shadow-poster dark:border-amber-400/80 dark:bg-[#141a29]"
          style={{ opacity: Math.min(1, swipeOffset / 60) }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </div>
      )}

      <motion.div
        key={pathname}
        initial={
          isOff
            ? { opacity: 1 }
            : {
                opacity: 0.75,
                x: pushDir > 0 ? enterOffset : -enterOffset,
                scale: isLite ? 1 : pushDir > 0 ? 0.99 : 0.96,
              }
        }
        animate={{
          opacity: 1,
          x: swipeOffset,
          scale: swipeOffset > 0 ? Math.max(0.95, 1 - swipeOffset * 0.0003) : 1,
        }}
        transition={isOff ? { duration: 0 } : SPRINGS.snappy}
        className="flex-1"
      >
        {children}
      </motion.div>
    </div>
  );
}
