// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PI3X5MMDWC
import { PAGE_FLIP_CONFIG, type FlipDirection, type FlipMetricsSnapshot } from './pageFlipMeta';

export interface ActiveFlipController {
  finishNow: () => void;
  cancel: () => void;
  readonly done: Promise<FlipMetricsSnapshot | null>;
}

export interface StartFlipOptions {
  stageEl: HTMLElement;
  baseEl: HTMLElement;
  leafEl: HTMLElement;
  frontLightEl: HTMLElement | null;
  edgeShadowEl: HTMLElement | null;
  baseShadowEl: HTMLElement | null;
  spineShadowEl: HTMLElement | null;
  direction: Exclude<FlipDirection, 'none'>;
  mode: 'full' | 'lite';
  isDesktop: boolean;
  durationOverrideMs?: number;
  perspectiveOverridePx?: number;
  onCleanup: () => void;
}

/**
 * Clones only the visible viewport slice of the outgoing route element into a
 * lightweight, non-interactive static DOM node (no React tree duplication,
 * no duplicate IDs or testids, canvases flattened only if small).
 */
export function capturePageSnapshot(
  sourceEl: HTMLElement,
  scrollOffsetPx: number,
  clipHeightPx: number
): HTMLElement {
  const clip = document.createElement('div');
  clip.className = 'nb-flip-snapshot-clip';
  clip.setAttribute('aria-hidden', 'true');
  clip.setAttribute('data-flip-snapshot', 'true');
  clip.style.height = `${Math.max(240, clipHeightPx)}px`;

  const inner = document.createElement('div');
  inner.style.transform = `translate3d(0, ${-Math.max(0, Math.round(scrollOffsetPx))}px, 0)`;
  inner.style.width = `${sourceEl.getBoundingClientRect().width || sourceEl.offsetWidth}px`;

  const clone = sourceEl.cloneNode(true) as HTMLElement;

  // Remove duplicate ids, testids, live regions, and scripts so tests & a11y target live DOM only
  clone.removeAttribute('id');
  clone.removeAttribute('data-testid');
  clone.removeAttribute('data-page-content');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone.querySelectorAll('[data-testid]').forEach((el) => el.removeAttribute('data-testid'));
  clone.querySelectorAll('[aria-live]').forEach((el) => el.removeAttribute('aria-live'));
  clone.querySelectorAll('script').forEach((el) => el.remove());

  // Copy small rendered canvas visuals (e.g. icons) without large bitmap bloat
  const srcCanvases = sourceEl.querySelectorAll('canvas');
  const cloneCanvases = clone.querySelectorAll('canvas');
  srcCanvases.forEach((srcCanvas, idx) => {
    const dst = cloneCanvases[idx];
    if (!dst) return;
    if (srcCanvas.width > 0 && srcCanvas.height > 0 && srcCanvas.width <= 1200 && srcCanvas.height <= 800) {
      try {
        const img = document.createElement('img');
        img.src = srcCanvas.toDataURL('image/png');
        img.width = srcCanvas.width;
        img.height = srcCanvas.height;
        img.className = dst.className;
        img.alt = '';
        dst.replaceWith(img);
        return;
      } catch {
        // Fallback: drop tainted canvas
      }
    }
    dst.remove();
  });

  inner.appendChild(clone);
  clip.appendChild(inner);
  return clip;
}

/**
 * Lazy-loaded WAAPI notebook page-flip driver.
 * Animates ONLY `transform` and `opacity` — zero CSS filters, zero SVG filters,
 * zero box-shadow blur animation.
 */
export function startNotebookPageFlip(opts: StartFlipOptions): ActiveFlipController {
  const {
    stageEl,
    baseEl,
    leafEl,
    frontLightEl,
    edgeShadowEl,
    baseShadowEl,
    spineShadowEl,
    direction,
    mode,
    isDesktop,
    durationOverrideMs,
    perspectiveOverridePx,
    onCleanup,
  } = opts;

  const isFade = direction === 'fade';
  const isForward = direction === 'forward';
  const isLite = mode === 'lite';

  const durationMs =
    durationOverrideMs ??
    (isFade
      ? PAGE_FLIP_CONFIG.fadeDurationMs
      : isLite
        ? PAGE_FLIP_CONFIG.liteDurationMs
        : isDesktop
          ? PAGE_FLIP_CONFIG.desktopDurationMs
          : PAGE_FLIP_CONFIG.mobileDurationMs);

  const perspectivePx =
    perspectiveOverridePx ??
    (isDesktop ? PAGE_FLIP_CONFIG.desktopPerspectivePx : PAGE_FLIP_CONFIG.mobilePerspectivePx);

  const liftZ = isLite ? 0 : isDesktop ? PAGE_FLIP_CONFIG.maxLiftZPx : PAGE_FLIP_CONFIG.mobileMaxLiftZPx;
  const eyeY = Math.round(Math.min(window.innerHeight, 900) * 0.45);

  // Promote layers strictly for the duration of the flip
  stageEl.classList.add('nb-flip-stage--active');
  if (!isFade) {
    stageEl.style.perspective = `${perspectivePx}px`;
    // Anchor vertical horizon at viewport eye-line (not bottom of a tall scrolled page)
    stageEl.style.perspectiveOrigin = `0px ${eyeY}px`;
    leafEl.style.transformOrigin = `0px ${eyeY}px`;
  }
  leafEl.style.willChange = isLite || isFade ? 'transform, opacity' : 'transform';
  leafEl.style.pointerEvents = 'none';
  baseEl.style.pointerEvents = 'none';

  const animations: Animation[] = [];
  let finished = false;
  let rafId = 0;
  let safetyTimer = 0;
  let frames = 0;
  let worstFrameMs = 0;
  let startTs = 0;
  let lastTs = 0;

  let resolveDone!: (metrics: FlipMetricsSnapshot | null) => void;
  const done = new Promise<FlipMetricsSnapshot | null>((res) => {
    resolveDone = res;
  });

  const sampleRaf = (now: number) => {
    if (finished) return;
    if (!startTs) {
      startTs = now;
      lastTs = now;
    } else {
      const dt = now - lastTs;
      lastTs = now;
      if (dt > 0 && dt < 500) {
        frames += 1;
        if (dt > worstFrameMs) worstFrameMs = dt;
      }
    }
    rafId = window.requestAnimationFrame(sampleRaf);
  };

  const cleanup = (reportMetrics: boolean) => {
    if (finished) return;
    finished = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = 0;
    }
    animations.forEach((a) => {
      try {
        a.cancel();
      } catch {
        // Ignore already-canceled animation
      }
    });

    // Clear every residual transform/perspective/will-change immediately
    stageEl.classList.remove('nb-flip-stage--active');
    stageEl.style.perspective = '';
    stageEl.style.perspectiveOrigin = '';
    leafEl.style.willChange = '';
    leafEl.style.transform = '';
    leafEl.style.transformOrigin = '';
    leafEl.style.pointerEvents = '';
    baseEl.style.pointerEvents = '';

    if (frontLightEl) frontLightEl.style.opacity = '';
    if (edgeShadowEl) edgeShadowEl.style.opacity = '';
    if (baseShadowEl) {
      baseShadowEl.style.opacity = '';
      baseShadowEl.style.transform = '';
    }
    if (spineShadowEl) spineShadowEl.style.opacity = '';

    onCleanup();

    if (reportMetrics && startTs > 0 && frames > 0) {
      const totalElapsed = Math.max(1, lastTs - startTs);
      const avgFps = Math.round((frames * 1000) / totalElapsed);
      resolveDone({
        direction,
        durationMs,
        avgFps,
        worstFrameMs: Math.round(worstFrameMs * 10) / 10,
        frames,
      });
    } else {
      resolveDone(null);
    }
  };

  const timing: KeyframeAnimationOptions = {
    duration: durationMs,
    easing: PAGE_FLIP_CONFIG.easing,
    fill: 'forwards',
  };

  if (isFade) {
    const anim = leafEl.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    animations.push(anim);
    anim.onfinish = () => cleanup(false);
  } else if (isLite) {
    // LITE: shorter rotateY 0 -> -60deg with fade and no back face
    const kf: Keyframe[] = isForward
      ? [
          { transform: 'rotateY(0deg)', opacity: 1 },
          { transform: 'rotateY(-60deg)', opacity: 0 },
        ]
      : [
          { transform: 'rotateY(-60deg)', opacity: 0 },
          { transform: 'rotateY(0deg)', opacity: 1 },
        ];
    const anim = leafEl.animate(kf, timing);
    animations.push(anim);
    anim.onfinish = () => cleanup(true);
  } else {
    // FULL: True 3D notebook page turn around left spiral spine (0 <-> -180deg)
    // Pure rotateY + subtle translateZ (no diagonal skewY smear)
    const leafKf: Keyframe[] = isForward
      ? [
          { transform: 'rotateY(0deg) translateZ(0px)', offset: 0 },
          {
            transform: `rotateY(-45deg) translateZ(${Math.round(liftZ * 0.7)}px)`,
            offset: 0.25,
          },
          {
            transform: `rotateY(-90deg) translateZ(${liftZ}px)`,
            offset: 0.5,
          },
          {
            transform: `rotateY(-135deg) translateZ(${Math.round(liftZ * 0.6)}px)`,
            offset: 0.75,
          },
          { transform: 'rotateY(-180deg) translateZ(0px)', offset: 1 },
        ]
      : [
          { transform: 'rotateY(-180deg) translateZ(0px)', offset: 0 },
          {
            transform: `rotateY(-135deg) translateZ(${Math.round(liftZ * 0.6)}px)`,
            offset: 0.25,
          },
          {
            transform: `rotateY(-90deg) translateZ(${liftZ}px)`,
            offset: 0.5,
          },
          {
            transform: `rotateY(-45deg) translateZ(${Math.round(liftZ * 0.7)}px)`,
            offset: 0.75,
          },
          { transform: 'rotateY(0deg) translateZ(0px)', offset: 1 },
        ];

    const leafAnim = leafEl.animate(leafKf, timing);
    animations.push(leafAnim);

    if (frontLightEl) {
      animations.push(
        frontLightEl.animate(
          isForward
            ? [{ opacity: 0 }, { opacity: 0.9, offset: 0.45 }, { opacity: 0.35 }]
            : [{ opacity: 0.35 }, { opacity: 0.9, offset: 0.55 }, { opacity: 0 }],
          timing
        )
      );
    }

    if (edgeShadowEl) {
      animations.push(
        edgeShadowEl.animate(
          [{ opacity: 0 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0.55, offset: 0.7 }, { opacity: 0 }],
          timing
        )
      );
    }

    if (baseShadowEl) {
      // Anchor at left spine and scale width smoothly so no hard edge ever crosses the page
      animations.push(
        baseShadowEl.animate(
          isForward
            ? [
                { opacity: 0.9, transform: 'scaleX(1)' },
                { opacity: 0.5, transform: 'scaleX(0.55)', offset: 0.45 },
                { opacity: 0, transform: 'scaleX(0.18)' },
              ]
            : [
                { opacity: 0, transform: 'scaleX(0.18)' },
                { opacity: 0.5, transform: 'scaleX(0.55)', offset: 0.55 },
                { opacity: 0.85, transform: 'scaleX(1)' },
              ],
          timing
        )
      );
    }

    if (spineShadowEl) {
      animations.push(
        spineShadowEl.animate(
          [{ opacity: 0.2 }, { opacity: 1, offset: 0.5 }, { opacity: 0.2 }],
          timing
        )
      );
    }

    leafAnim.onfinish = () => cleanup(true);
  }

  rafId = window.requestAnimationFrame(sampleRaf);
  // Guarantee cleanup even if WAAPI onfinish is dropped during rapid tab/route switches
  safetyTimer = window.setTimeout(() => cleanup(false), durationMs + 100);

  return {
    finishNow: () => cleanup(false),
    cancel: () => cleanup(false),
    done,
  };
}
