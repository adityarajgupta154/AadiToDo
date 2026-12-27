// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-N34DNRCT7X
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type TouchEvent,
} from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { playSfx } from '@/lib/soundPack';
import { triggerHaptic } from '@/utils/haptics';
import { readPageFlipSoundEnabled } from './tokens';
import { useMotion, useMotionLevel } from './useMotion';
import {
  PAGE_FLIP_CONFIG,
  computeFlipDirection,
  resolveRouteDepth,
  resolveRouteTitle,
  type FlipDirection,
} from './pageFlipMeta';
import type { ActiveFlipController } from './pageFlipEngine';

type EngineModule = typeof import('./pageFlipEngine');

let cachedEngine: EngineModule | null = null;
let enginePromise: Promise<EngineModule> | null = null;

function loadFlipEngine(): Promise<EngineModule> {
  if (cachedEngine) return Promise.resolve(cachedEngine);
  if (!enginePromise) {
    enginePromise = import('./pageFlipEngine').then((mod) => {
      cachedEngine = mod;
      return mod;
    });
  }
  return enginePromise;
}

interface SnapshotRecord {
  pathname: string;
  scrollY: number;
  node: HTMLElement | null;
}

/**
 * Uses React's `getSnapshotBeforeUpdate` which is GUARANTEED to run synchronously
 * BEFORE React mutates/removes a single DOM node of the outgoing route — works for
 * links, `navigate()`, browser back/forward, Command Palette, and programmatic pushes.
 */
class PageSnapshotSlot extends Component<{
  pathname: string;
  onCapture: (record: SnapshotRecord) => void;
  children: ReactNode;
}> {
  private el: HTMLDivElement | null = null;

  getSnapshotBeforeUpdate(prevProps: { pathname: string }) {
    if (prevProps.pathname !== this.props.pathname && this.el && cachedEngine) {
      const scrollY = window.scrollY;
      const header = document.querySelector('header');
      const headerH = header ? header.getBoundingClientRect().height : 58;
      const clipH = Math.max(480, window.innerHeight - headerH + 40);
      try {
        const node = cachedEngine.capturePageSnapshot(this.el, scrollY, clipH);
        this.props.onCapture({ pathname: prevProps.pathname, scrollY, node });
      } catch {
        this.props.onCapture({ pathname: prevProps.pathname, scrollY, node: null });
      }
    }
    return null;
  }

  componentDidUpdate() {
    // Required companion to getSnapshotBeforeUpdate
  }

  render() {
    return (
      <div
        ref={(node) => {
          this.el = node;
        }}
        data-page-content="true"
        className="flex flex-1 flex-col"
      >
        {this.props.children}
      </div>
    );
  }
}

export interface PageFlipProps {
  children: ReactNode;
  className?: string;
}

/**
 * True 3D Notebook Page-Flip (Task N1b).
 *
 * Mount ONLY inside the persistent shell's `<main>` content area — NEVER wrapping
 * sidebar, header, bottom nav, spiral strip, FABs, toasts, modals, or sheets.
 */
export function PageFlip({ children, className = '' }: PageFlipProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const level = useMotionLevel();
  const { preference, downgradeToSmoothMode } = useMotion();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const liveLayerRef = useRef<HTMLDivElement | null>(null);
  const overlayLayerRef = useRef<HTMLDivElement | null>(null);
  const baseShadowRef = useRef<HTMLDivElement | null>(null);
  const spineShadowRef = useRef<HTMLDivElement | null>(null);
  const liveAnnouncerRef = useRef<HTMLDivElement | null>(null);

  const prevPathRef = useRef<string | null>(null);
  const lastSnapshotRef = useRef<SnapshotRecord | null>(null);
  const scrollByPathRef = useRef<Map<string, number>>(new Map());
  const activeFlipRef = useRef<ActiveFlipController | null>(null);
  const consecutiveSlowFlipsRef = useRef(0);
  const flipCountRef = useRef(0);
  const swipeEdgeRef = useRef<{ startX: number; startY: number } | null>(null);
  const swipePillRef = useRef<HTMLDivElement | null>(null);

  // Preload the lazy WAAPI flip engine on idle so the initial critical bundle stays lean (< 6 KB)
  // while the user's first nav click flips instantaneously with zero async delay.
  useEffect(() => {
    if (level === 'off') return;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => void loadFlipEngine(), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(() => void loadFlipEngine(), 250);
    return () => window.clearTimeout(t);
  }, [level]);

  // Continuously save scroll position so browser POP (back/forward) restores cleanly
  useEffect(() => {
    const save = () => {
      scrollByPathRef.current.set(pathname, window.scrollY);
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => {
      save();
      window.removeEventListener('scroll', save);
    };
  }, [pathname]);

  // Finish any active flip cleanly if the browser tab becomes hidden
  useEffect(() => {
    const overlayNode = overlayLayerRef.current;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        activeFlipRef.current?.finishNow();
        if (overlayNode) overlayNode.innerHTML = '';
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      activeFlipRef.current?.cancel();
      if (overlayNode) overlayNode.innerHTML = '';
    };
  }, []);

  const handleCapture = useCallback((record: SnapshotRecord) => {
    lastSnapshotRef.current = record;
    scrollByPathRef.current.set(record.pathname, record.scrollY);
  }, []);

  const finalizeAccessibilityAndScroll = useCallback(
    (targetPath: string, targetNavType: string, isInitial: boolean) => {
      const pageTitle = resolveRouteTitle(targetPath);
      document.title = pageTitle;

      if (isInitial) return;

      const restoreY =
        targetNavType === 'POP' ? (scrollByPathRef.current.get(targetPath) ?? 0) : 0;
      window.scrollTo({ top: restoreY, behavior: 'auto' });

      if (liveAnnouncerRef.current) {
        liveAnnouncerRef.current.textContent = `Navigated to ${pageTitle.replace(' — AI Roadmap', '')}`;
      }

      window.requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>('#main-content h1');
        if (heading) {
          if (!heading.hasAttribute('tabindex')) {
            heading.setAttribute('tabindex', '-1');
          }
          heading.focus({ preventScroll: true });
        }
      });
    },
    []
  );

  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    const liveEl = liveLayerRef.current;
    const overlayEl = overlayLayerRef.current;
    const prevPath = prevPathRef.current;
    prevPathRef.current = pathname;

    // Initial page load or refresh — no animation
    if (prevPath === null) {
      finalizeAccessibilityAndScroll(pathname, navType, true);
      if (stageEl) {
        stageEl.dataset.flipState = 'idle';
        stageEl.dataset.flipDirection = 'none';
      }
      return;
    }

    // Hash, query, or in-page tab change on same pathname — no flip
    if (prevPath === pathname) return;

    // Cancel/finish any in-flight flip immediately so rapid clicks never stack duplicates
    if (activeFlipRef.current) {
      activeFlipRef.current.finishNow();
      activeFlipRef.current = null;
    }
    if (overlayEl) {
      overlayEl.innerHTML = '';
    }

    const direction: FlipDirection = computeFlipDirection(prevPath, pathname, navType);

    // Off / reduced-motion / none -> instant swap
    if (level === 'off' || direction === 'none' || !stageEl || !liveEl || !overlayEl) {
      lastSnapshotRef.current = null;
      finalizeAccessibilityAndScroll(pathname, navType, false);
      if (stageEl) {
        stageEl.dataset.flipState = 'idle';
        stageEl.dataset.flipDirection = 'none';
      }
      return;
    }

    const snap = lastSnapshotRef.current;
    lastSnapshotRef.current = null;

    // Ensure lazy engine is loaded (already warm after idle preload)
    if (!cachedEngine) {
      void loadFlipEngine();
      finalizeAccessibilityAndScroll(pathname, navType, false);
      return;
    }

    // Scroll target page right away for forward, or restore on POP
    const targetScrollY = navType === 'POP' ? (scrollByPathRef.current.get(pathname) ?? 0) : 0;
    window.scrollTo({ top: targetScrollY, behavior: 'auto' });

    const isDesktop = window.innerWidth >= 1024;
    const isLite = level === 'lite';
    const isForward = direction === 'forward';
    const isFade = direction === 'fade';
    const flipMode: 'full' | 'lite' = isLite ? 'lite' : 'full';

    // Optional sound (default OFF; respects global SFX + autoplay) and gentle mobile haptic
    if (readPageFlipSoundEnabled()) {
      playSfx('pageFlip');
    }
    if (!isDesktop && !isFade) {
      triggerHaptic('tap');
    }

    flipCountRef.current += 1;
    stageEl.dataset.flipState = 'flipping';
    stageEl.dataset.flipDirection = direction;
    stageEl.dataset.flipCount = String(flipCountRef.current);

    let leafEl: HTMLElement;
    let baseEl: HTMLElement;
    let frontLightEl: HTMLElement | null = null;
    let edgeShadowEl: HTMLElement | null = null;
    const createdNodes: HTMLElement[] = [];

    if (isFade) {
      // Fade only (login / landing / 404 / unknown order)
      leafEl = liveEl;
      baseEl = overlayEl;
    } else if (isForward && snap?.node) {
      // FORWARD: Outgoing snapshot is the 3D LEAF turning from 0 -> -180deg;
      // Incoming real page (`liveEl`) stays stationary as the BASE underneath!
      baseEl = liveEl;
      const leaf = document.createElement('div');
      leaf.className = 'nb-flip-leaf';
      leaf.style.height = `${snap.node.style.height || `${window.innerHeight}px`}`;
      leaf.setAttribute('data-flip-leaf', 'forward');
      leaf.setAttribute('aria-hidden', 'true');

      const front = document.createElement('div');
      front.className = `nb-flip-face nb-flip-front${isDesktop && !isLite ? ' nb-flip-front--thick' : ''}`;
      snap.node.style.position = 'relative';
      front.appendChild(snap.node);

      if (!isLite) {
        frontLightEl = document.createElement('div');
        frontLightEl.className = 'nb-flip-front-light';
        front.appendChild(frontLightEl);

        edgeShadowEl = document.createElement('div');
        edgeShadowEl.className = 'nb-flip-edge-shadow';
        front.appendChild(edgeShadowEl);
      }
      leaf.appendChild(front);

      if (!isLite) {
        const back = document.createElement('div');
        back.className = 'nb-flip-face nb-flip-back';
        const tint = document.createElement('div');
        tint.className = 'nb-flip-back-tint';
        back.appendChild(tint);
        leaf.appendChild(back);
      }

      overlayEl.appendChild(leaf);
      createdNodes.push(leaf);
      leafEl = leaf;
    } else if (!isForward && snap?.node) {
      // BACKWARD: Outgoing snapshot stays STILL underneath as BASE;
      // Incoming real page (`liveEl`) is the LEAF turning from -180deg -> 0deg!
      snap.node.style.zIndex = '5';
      overlayEl.appendChild(snap.node);
      createdNodes.push(snap.node);
      baseEl = snap.node;

      liveEl.style.position = 'relative';
      liveEl.style.zIndex = '25';
      liveEl.style.transformOrigin = 'left center';
      liveEl.style.transformStyle = isLite ? '' : 'preserve-3d';
      leafEl = liveEl;

      if (!isLite) {
        frontLightEl = document.createElement('div');
        frontLightEl.className = 'nb-flip-front-light';
        liveEl.appendChild(frontLightEl);
        createdNodes.push(frontLightEl);

        edgeShadowEl = document.createElement('div');
        edgeShadowEl.className = 'nb-flip-edge-shadow';
        liveEl.appendChild(edgeShadowEl);
        createdNodes.push(edgeShadowEl);

        const backFaceEl = document.createElement('div');
        backFaceEl.className = 'nb-flip-face nb-flip-back';
        const tint = document.createElement('div');
        tint.className = 'nb-flip-back-tint';
        backFaceEl.appendChild(tint);
        liveEl.appendChild(backFaceEl);
        createdNodes.push(backFaceEl);
      }
    } else {
      // No snapshot available (e.g. cold fallback): clean fade
      leafEl = liveEl;
      baseEl = overlayEl;
    }

    const effectiveDirection: Exclude<FlipDirection, 'none'> =
      snap?.node && !isFade ? direction : 'fade';

    const controller = cachedEngine.startNotebookPageFlip({
      stageEl,
      baseEl,
      leafEl,
      frontLightEl,
      edgeShadowEl,
      baseShadowEl: isLite || isFade ? null : baseShadowRef.current,
      spineShadowEl: isLite || isFade ? null : spineShadowRef.current,
      direction: effectiveDirection,
      mode: flipMode,
      isDesktop,
      onCleanup: () => {
        createdNodes.forEach((n) => n.remove());
        if (overlayEl) overlayEl.innerHTML = '';
        stageEl.querySelectorAll('[data-flip-snapshot="true"]').forEach((n) => n.remove());
        liveEl.style.position = '';
        liveEl.style.zIndex = '';
        liveEl.style.transformOrigin = '';
        liveEl.style.transformStyle = '';
        liveEl.style.transform = '';
        liveEl.style.willChange = '';
        if (stageRef.current) {
          stageRef.current.dataset.flipState = 'idle';
        }
      },
    });

    activeFlipRef.current = controller;

    // Update title, focus, and aria-live immediately once base is settled
    finalizeAccessibilityAndScroll(pathname, navType, false);

    void controller.done.then((metrics) => {
      if (activeFlipRef.current === controller) {
        activeFlipRef.current = null;
      }
      if (!metrics || preference !== 'auto' || flipMode !== 'full') return;

      if (metrics.avgFps < PAGE_FLIP_CONFIG.fpsDowngradeThreshold) {
        consecutiveSlowFlipsRef.current += 1;
        if (
          consecutiveSlowFlipsRef.current >=
          PAGE_FLIP_CONFIG.consecutiveSlowFlipsToDowngrade
        ) {
          consecutiveSlowFlipsRef.current = 0;
          downgradeToSmoothMode('Smooth mode on');
        }
      } else {
        consecutiveSlowFlipsRef.current = 0;
      }
    });
  }, [downgradeToSmoothMode, finalizeAccessibilityAndScroll, level, navType, pathname, preference]);

  // Existing safe left-edge swipe-back gesture on mobile (no right-edge conflict with OS gestures)
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (level === 'off' || window.innerWidth >= 1024) return;
    const t = e.touches[0];
    if (!t || t.clientX > 28) return;
    swipeEdgeRef.current = { startX: t.clientX, startY: t.clientY };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const st = swipeEdgeRef.current;
    if (!st) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - st.startX;
    const dy = Math.abs(t.clientY - st.startY);
    if (dy > dx * 1.15 && dx < 18) {
      swipeEdgeRef.current = null;
      if (swipePillRef.current) swipePillRef.current.style.opacity = '0';
      return;
    }
    if (dx > 10 && swipePillRef.current) {
      swipePillRef.current.style.opacity = String(Math.min(1, dx / 70));
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const st = swipeEdgeRef.current;
    swipeEdgeRef.current = null;
    if (swipePillRef.current) swipePillRef.current.style.opacity = '0';
    if (!st) return;
    const dx = (e.changedTouches[0]?.clientX ?? st.startX) - st.startX;
    const threshold = Math.min(84, window.innerWidth * 0.24);
    if (dx >= threshold && resolveRouteDepth(pathname) > 0) {
      triggerHaptic('tap');
      navigate(-1);
    }
  };

  return (
    <div
      ref={stageRef}
      data-testid="page-transition-sheet"
      data-flip-state="idle"
      data-flip-direction="none"
      data-motion-level={level}
      className={`nb-flip-stage ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        ref={liveAnnouncerRef}
        aria-live="polite"
        className="sr-only"
        data-testid="route-announcer"
      />

      {/* Left-edge swipe-back pill */}
      <div
        ref={swipePillRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed left-2 top-1/2 z-50 flex -translate-y-1/2 items-center gap-1 rounded-full border border-nb-ink/80 bg-nb-paper px-2.5 py-1.5 text-xs font-semibold text-nb-red notebook-shadow transition-opacity"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </div>

      {/* Spine crease shadow (sits above turning leaf on the left edge) */}
      <div ref={spineShadowRef} aria-hidden="true" className="nb-flip-spine-shadow" />

      {/* Moving cast shadow sweeping over the stationary BASE page */}
      <div ref={baseShadowRef} aria-hidden="true" className="nb-flip-base-shadow" />

      {/* Snapshot overlay host (mounts ONLY during a flip, immediately emptied after; no stacking context trap) */}
      <div ref={overlayLayerRef} aria-hidden="true" className="pointer-events-none" />

      {/* Live active route content */}
      <div ref={liveLayerRef} className="relative z-10 flex flex-1 flex-col bg-nb-paper">
        <PageSnapshotSlot pathname={pathname} onCapture={handleCapture}>
          {children}
        </PageSnapshotSlot>
      </div>
    </div>
  );
}
