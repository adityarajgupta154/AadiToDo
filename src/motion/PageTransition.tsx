// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CW46OEVU6X
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { SIDEBAR_NAV_ITEMS } from '@/components/layout/navItems';
import { playSfx } from '@/lib/soundPack';
import { NOTEBOOK_DURATIONS, NOTEBOOK_EASINGS, readPageFlipSoundEnabled } from './tokens';
import { useHaptics } from './hooks';
import { useMotionLevel } from './useMotion';

export type PageTransitionKind = 'forward' | 'backward' | 'deeper' | 'shallower' | 'none';

interface NavMeta {
  pathname: string;
  navIndex: number;
  depth: number;
  scrollByPath: Map<string, number>;
}

const navHistoryMeta: NavMeta = {
  pathname: typeof window !== 'undefined' ? window.location.pathname : '/app',
  navIndex: 0,
  depth: 0,
  scrollByPath: new Map(),
};

function resolveNavIndex(pathname: string): number {
  const idx = SIDEBAR_NAV_ITEMS.findIndex((item) => item.match(pathname));
  return idx >= 0 ? idx : 0;
}

function resolveRouteDepth(pathname: string): number {
  if (pathname === '/' || pathname === '/app' || pathname === '/dashboard') return 0;
  if (pathname.startsWith('/week/')) return 3;
  if (pathname.startsWith('/month/')) return 2;
  if (pathname.startsWith('/roadmap/a2z')) return 2;
  if (pathname.startsWith('/roadmap')) return 1;
  return 1;
}

function resolveRouteTitle(pathname: string): string {
  if (pathname.startsWith('/week/')) {
    const n = pathname.split('/')[2] ?? '';
    return `Week ${n} — AI Roadmap`;
  }
  if (pathname.startsWith('/month/')) {
    const n = pathname.split('/')[2] ?? '';
    return `Month ${n} — AI Roadmap`;
  }
  if (pathname.startsWith('/roadmap/a2z')) return "Striver's A2Z Sheet — AI Roadmap";
  const match = SIDEBAR_NAV_ITEMS.find((item) => item.match(pathname));
  return match ? `${match.label} — AI Roadmap` : 'AI Roadmap';
}

function computeTransitionKind(
  prevPath: string,
  nextPath: string,
  navType: string
): PageTransitionKind {
  if (prevPath === nextPath) return 'none';

  const prevIdx = resolveNavIndex(prevPath);
  const nextIdx = resolveNavIndex(nextPath);
  const prevDepth = resolveRouteDepth(prevPath);
  const nextDepth = resolveRouteDepth(nextPath);

  if (prevIdx === nextIdx && prevDepth !== nextDepth) {
    return nextDepth > prevDepth ? 'deeper' : 'shallower';
  }
  if (navType === 'POP' && nextIdx < prevIdx) return 'backward';
  if (nextIdx !== prevIdx) {
    return nextIdx > prevIdx ? 'forward' : 'backward';
  }
  return navType === 'POP' ? 'shallower' : 'forward';
}

export interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * Notebook / Sketchbook Page-Switch Transition (Task N1).
 *
 * Mount ONLY inside the main content sheet (`<main>`). Never wrap sidebar,
 * header, bottom nav, FABs, toasts, or sheets, so `position: fixed` descendants
 * remain anchored to the viewport.
 */
export function PageTransition({ children, className = '' }: PageTransitionProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const level = useMotionLevel();
  const { vibrate } = useHaptics();

  const isDesktop =
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

  // Compute direction strictly once per pathname change (ignores hash / query changes)
  const [transitionInfo, setTransitionInfo] = useState<{
    pathname: string;
    kind: PageTransitionKind;
    title: string;
  }>(() => ({
    pathname,
    kind: computeTransitionKind(navHistoryMeta.pathname, pathname, navType),
    title: resolveRouteTitle(pathname),
  }));

  if (transitionInfo.pathname !== pathname) {
    const kind = computeTransitionKind(navHistoryMeta.pathname, pathname, navType);
    const title = resolveRouteTitle(pathname);
    setTransitionInfo({ pathname, kind, title });
  }

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef<HTMLDivElement | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const swipeEdgeRef = useRef<{ active: boolean; startX: number; startY: number } | null>(null);

  // Track previous scroll position continuously so POP (back/forward) restores cleanly
  useEffect(() => {
    const saveScroll = () => {
      navHistoryMeta.scrollByPath.set(pathname, window.scrollY);
    };
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      saveScroll();
      window.removeEventListener('scroll', saveScroll);
    };
  }, [pathname]);

  // Update metadata, scroll position, document.title, focus, aria-live, and optional paper-flip sound
  useEffect(() => {
    const changed = navHistoryMeta.pathname !== pathname;
    const prevPath = navHistoryMeta.pathname;
    navHistoryMeta.pathname = pathname;
    navHistoryMeta.navIndex = resolveNavIndex(pathname);
    navHistoryMeta.depth = resolveRouteDepth(pathname);

    const pageTitle = resolveRouteTitle(pathname);
    document.title = pageTitle;

    if (changed) {
      if (navType === 'POP') {
        const saved = navHistoryMeta.scrollByPath.get(pathname) ?? 0;
        window.scrollTo({ top: saved, behavior: 'auto' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }

      // Announce route title politely for screen readers
      if (liveRef.current) {
        liveRef.current.textContent = `Navigated to ${pageTitle.replace(' — AI Roadmap', '')}`;
      }

      // Move keyboard focus to main page heading without jumping scroll
      window.requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>('#main-content h1');
        if (heading) {
          if (!heading.hasAttribute('tabindex')) {
            heading.setAttribute('tabindex', '-1');
          }
          heading.focus({ preventScroll: true });
        }
      });

      // Optional tiny paper-flip SFX (default OFF; respects global SFX + autoplay gating)
      if (prevPath !== pathname && readPageFlipSoundEnabled()) {
        playSfx('pageFlip');
      }
    }

    // Safety net: clear residual transform & will-change after max transition duration
    const clearTimer = window.setTimeout(() => {
      const el = sheetRef.current;
      if (el) {
        el.style.transform = '';
        el.style.willChange = 'auto';
      }
    }, 390);

    return () => window.clearTimeout(clearTimer);
  }, [navType, pathname]);

  // Mobile left-edge swipe-back gesture
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (level === 'off' || window.innerWidth >= 1024) return;
    const t = e.touches[0];
    if (!t || t.clientX > 28) return;
    swipeEdgeRef.current = { active: true, startX: t.clientX, startY: t.clientY };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const state = swipeEdgeRef.current;
    if (!state?.active) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - state.startX;
    const dy = Math.abs(t.clientY - state.startY);
    if (dy > dx * 1.15 && dx < 18) {
      swipeEdgeRef.current = null;
      setSwipeOffset(0);
      return;
    }
    if (dx > 0) setSwipeOffset(Math.min(130, dx * 0.72));
  };

  const handleTouchEnd = () => {
    const state = swipeEdgeRef.current;
    swipeEdgeRef.current = null;
    if (!state) return;
    const threshold = Math.min(84, window.innerWidth * 0.24);
    if (swipeOffset >= threshold) {
      vibrate('tap');
      setSwipeOffset(0);
      if (resolveRouteDepth(pathname) > 0) navigate(-1);
      return;
    }
    setSwipeOffset(0);
  };

  const kind = transitionInfo.kind;
  const isForward = kind === 'forward' || kind === 'deeper';
  const isStack = kind === 'deeper' || kind === 'shallower';

  const getInitial = () => {
    if (level === 'off' || kind === 'none') {
      return { opacity: 1, x: 0, y: 0, rotateY: 0, scale: 1 };
    }
    if (level === 'lite') {
      return { opacity: 0.35, x: 0, y: 8, rotateY: 0, scale: 1 };
    }
    // FULL mobile: lighter slide + fade (no 3D rotation)
    if (!isDesktop) {
      return {
        opacity: 0.35,
        x: isForward ? 20 : -20,
        y: 0,
        rotateY: 0,
        scale: isStack ? 0.99 : 1,
      };
    }
    // FULL desktop: notebook page-turn from spiral left edge (perspective 1400px)
    if (isStack) {
      return {
        opacity: 0.4,
        x: kind === 'deeper' ? 28 : -18,
        y: 0,
        rotateY: 0,
        scale: kind === 'deeper' ? 0.985 : 1.01,
      };
    }
    return {
      opacity: 0.25,
      x: isForward ? 18 : -18,
      y: 0,
      rotateY: isForward ? -10 : 10,
      scale: 0.992,
    };
  };

  const duration =
    level === 'off' || kind === 'none'
      ? NOTEBOOK_DURATIONS.instant
      : level === 'lite'
        ? NOTEBOOK_DURATIONS.lite
        : isDesktop
          ? NOTEBOOK_DURATIONS.desktopPage
          : NOTEBOOK_DURATIONS.mobilePage;

  const transformOrigin =
    level === 'full' && isDesktop && !isStack ? 'left center' : 'center center';

  return (
    <div
      className={`relative min-w-0 flex-1 ${className}`}
      style={level === 'full' && isDesktop && !isStack ? { perspective: '1400px' } : undefined}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div ref={liveRef} aria-live="polite" className="sr-only" data-testid="route-announcer" />

      {swipeOffset > 10 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-2 top-1/2 z-50 flex -translate-y-1/2 items-center gap-1 rounded-full border border-nb-ink/80 bg-nb-paper px-2.5 py-1.5 text-xs font-semibold text-nb-red notebook-shadow"
          style={{ opacity: Math.min(1, swipeOffset / 60) }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </div>
      )}

      <motion.div
        ref={sheetRef}
        key={pathname}
        data-testid="page-transition-sheet"
        data-transition-kind={kind}
        data-motion-level={level}
        initial={getInitial()}
        animate={{
          opacity: 1,
          x: swipeOffset,
          y: 0,
          rotateY: 0,
          scale: swipeOffset > 0 ? Math.max(0.96, 1 - swipeOffset * 0.0003) : 1,
        }}
        transition={
          duration === 0
            ? { duration: 0 }
            : { duration, ease: NOTEBOOK_EASINGS.paperSettle }
        }
        onAnimationComplete={() => {
          const el = sheetRef.current;
          if (el && swipeOffset === 0) {
            el.style.transform = '';
            el.style.willChange = 'auto';
          }
        }}
        style={{
          transformOrigin,
          willChange: duration > 0 ? 'transform, opacity' : 'auto',
        }}
        className="flex-1"
      >
        {children}
      </motion.div>
    </div>
  );
}
