// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-UE7TUUQOB3
import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { observeIntersectionPooled } from '@/motion/hooks';
import { useMotion } from '@/motion/useMotion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { MascotOutfit } from '@/types';

export type MascotMood =
  | 'happy'
  | 'cheering'
  | 'sleepy'
  | 'worried'
  | 'celebrating'
  | 'thinking'
  | 'focused';

export type MascotSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

const SIZE_MAP: Record<Exclude<MascotSize, number>, number> = {
  xs: 34,
  sm: 48,
  md: 68,
  lg: 92,
  xl: 120,
};

export interface MascotProps extends HTMLAttributes<HTMLDivElement> {
  mood?: MascotMood;
  size?: MascotSize;
  outfit?: MascotOutfit;
  speech?: string;
  speechPlacement?: 'top' | 'right';
  animate?: boolean;
  trackPointer?: boolean;
}

/**
 * "Byte" — original friendly AI hero robot buddy with a fluttering red cape.
 * Layered 3D SVG structure (`cape`, `arms`, `body`, `head`, `eyes`, `mouth`),
 * 7 moods including `focused`, idle blink/bob/cape flutter, and optional cursor/touch eye tracking.
 */
export function Mascot({
  mood = 'happy',
  size = 'md',
  outfit,
  speech,
  speechPlacement = 'right',
  animate = true,
  trackPointer = true,
  className = '',
  ...props
}: MascotProps) {
  const storeOutfit = useRoadmapStore((s) => s.preferences.mascotOutfit);
  const activeOutfit: MascotOutfit = outfit ?? storeOutfit ?? 'classic';

  const capeColors =
    activeOutfit === 'cyber-visor'
      ? { c0: '#38BDF8', c1: '#0284C7', c2: '#075985', accent: '#0284C7', boot: '#0284C7' }
      : activeOutfit === 'golden-cape'
        ? { c0: '#FDE047', c1: '#F59E0B', c2: '#B45309', accent: '#D97706', boot: '#D97706' }
        : activeOutfit === 'galaxy-suit'
          ? { c0: '#C084FC', c1: '#7C3AED', c2: '#4C1D95', accent: '#7C3AED', boot: '#6D28D9' }
          : { c0: '#EF3D56', c1: '#D7263D', c2: '#990E23', accent: '#D7263D', boot: '#D7263D' };

  const bodyColors =
    activeOutfit === 'galaxy-suit'
      ? { b0: '#312E81', b1: '#1E1B4B', b2: '#0F172A' }
      : activeOutfit === 'golden-cape'
        ? { b0: '#FFFBEB', b1: '#FEF3C7', b2: '#FDE68A' }
        : { b0: '#FFFFFF', b1: '#FFF7ED', b2: '#E2E8F0' };
  const uid = useId();
  const px = typeof size === 'number' ? size : SIZE_MAP[size];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { level, isTabHidden } = useMotion();
  const [gaze, setGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);

  const isAnimated = animate && level !== 'off' && mood !== 'sleepy' && inView && !isTabHidden;
  const showSparkles = level !== 'off' && (mood === 'celebrating' || mood === 'cheering');

  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    return observeIntersectionPooled(el, 0.01, '0px', (visible) => {
      setInView(visible);
    });
  }, []);

  useEffect(() => {
    if (!trackPointer || !isAnimated || level !== 'full') return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(pointer: coarse)').matches) return;

    let rafId = 0;
    const updateGaze = (clientX: number, clientY: number) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = svgRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height * 0.38;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const maxShift = 2.4;
        const strength = Math.min(1, dist / 180) * maxShift;
        setGaze({
          x: Number(((dx / dist) * strength).toFixed(2)),
          y: Number(((dy / dist) * strength * 0.75).toFixed(2)),
        });
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      updateGaze(e.clientX, e.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isAnimated, level, mood, trackPointer]);

  const effectiveGaze = isAnimated && trackPointer && level === 'full' ? gaze : { x: 0, y: 0 };

  return (
    <div
      className={`inline-flex max-w-full ${
        speechPlacement === 'top' ? 'flex-col items-center gap-2' : 'items-center gap-2.5'
      } ${className}`}
      {...props}
    >
      {speech && speechPlacement === 'top' && (
        <div className="comic-speech relative rounded-2xl bg-white px-3 py-1.5 text-center text-xs font-extrabold text-ink dark:bg-[#1a2234] dark:text-amber-100">
          {speech}
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#1F2430] bg-white dark:border-[#F5B301] dark:bg-[#1a2234]"
          />
        </div>
      )}

      <svg
        ref={svgRef}
        width={px}
        height={px}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`AI Buddy mascot (${mood})`}
        className={`shrink-0 select-none ${isAnimated ? 'mascot-bob' : ''}`}
      >
        <defs>
          <linearGradient id={`${uid}-body`} x1="30" y1="20" x2="90" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={bodyColors.b0} />
            <stop offset="62%" stopColor={bodyColors.b1} />
            <stop offset="100%" stopColor={bodyColors.b2} />
          </linearGradient>
          <linearGradient id={`${uid}-cape`} x1="20" y1="62" x2="96" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={capeColors.c0} />
            <stop offset="60%" stopColor={capeColors.c1} />
            <stop offset="100%" stopColor={capeColors.c2} />
          </linearGradient>
          <linearGradient id={`${uid}-visor`} x1="35" y1="30" x2="85" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={activeOutfit === 'cyber-visor' ? '#082F49' : '#2A3347'} />
            <stop offset="100%" stopColor={activeOutfit === 'galaxy-suit' ? '#1E1B4B' : '#141926'} />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <g data-layer="shadow">
          <ellipse cx="60" cy="111" rx="29" ry="5" fill="#1F2430" opacity="0.18" />
        </g>

        {/* Red Hero Cape behind torso (2.5D back parallax layer) */}
        <g
          data-layer="cape"
          transform={`translate(${(effectiveGaze.x * 0.45).toFixed(2)}, ${(effectiveGaze.y * 0.4).toFixed(2)})`}
          className={isAnimated ? 'mascot-cape' : ''}
        >
          <path
            d={
              mood === 'cheering' || mood === 'celebrating'
                ? 'M32 62 C16 74, 14 95, 22 104 L46 95 L74 95 L98 104 C106 95, 104 74, 88 62 Z'
                : 'M34 64 C22 76, 20 94, 28 102 L48 94 L72 94 L92 102 C100 94, 98 76, 86 64 Z'
            }
            fill={`url(#${uid}-cape)`}
            stroke="#1F2430"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M35 72 L29 94" stroke="#FF8FA3" strokeWidth="2.5" strokeLinecap="round" opacity="0.72" />
          <path d="M85 72 L91 94" stroke="#8F0D22" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
        </g>

        {/* Left & Right Arms (2.5D mid-back parallax layer) */}
        <g
          data-layer="arms"
          transform={`translate(${(effectiveGaze.x * 0.75).toFixed(2)}, ${(effectiveGaze.y * 0.65).toFixed(2)})`}
        >
          {mood === 'cheering' || mood === 'celebrating' ? (
            <>
              <path
                d="M34 72 C24 62, 22 50, 26 42"
                stroke="#1F2430"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <path
                d="M34 72 C24 62, 22 50, 26 42"
                stroke="#E2E8F0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="26" cy="40" r="6" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />

              <path
                d="M86 72 C96 62, 98 50, 94 42"
                stroke="#1F2430"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <path
                d="M86 72 C96 62, 98 50, 94 42"
                stroke="#E2E8F0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="94" cy="40" r="6" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
            </>
          ) : (
            <>
              <path
                d="M34 73 C25 77, 24 85, 29 89"
                stroke="#1F2430"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <circle cx="29" cy="89" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />

              {mood === 'thinking' ? (
                <>
                  <path
                    d="M85 73 C95 66, 92 55, 80 54"
                    stroke="#1F2430"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <circle cx="79" cy="54" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
                </>
              ) : mood === 'focused' ? (
                <>
                  <path
                    d="M86 72 C97 70, 98 60, 91 55"
                    stroke="#1F2430"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <circle cx="91" cy="54" r="5.5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
                </>
              ) : (
                <>
                  <path
                    d="M86 73 C95 77, 96 85, 91 89"
                    stroke="#1F2430"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <circle cx="91" cy="89" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
                </>
              )}
            </>
          )}
        </g>

        {/* Torso + Boots (2.5D mid parallax layer) */}
        <g
          data-layer="body"
          transform={`translate(${(effectiveGaze.x * 0.95).toFixed(2)}, ${(effectiveGaze.y * 0.8).toFixed(2)})`}
        >
          <rect x="43" y="92" width="12" height="12" rx="5" fill={capeColors.boot} stroke="#1F2430" strokeWidth="2.5" />
          <rect x="65" y="92" width="12" height="12" rx="5" fill={capeColors.boot} stroke="#1F2430" strokeWidth="2.5" />

          <rect
            x="37"
            y="65"
            width="46"
            height="30"
            rx="12"
            fill={`url(#${uid}-body)`}
            stroke="#1F2430"
            strokeWidth="3"
          />
          <path d="M43 69 H62" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />

          {/* Chest Golden Core Starburst Badge */}
          <circle cx="60" cy="80" r="9.5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.3" />
          <path
            d="M60 74 L62 78.5 L66 80 L62 81.5 L60 86 L58 81.5 L54 80 L58 78.5 Z"
            fill="#FFFFFF"
            stroke="#1F2430"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>

        {/* Head, Antenna, Ears & Visor (2.5D front-mid parallax layer) */}
        <g
          data-layer="head"
          transform={`translate(${(effectiveGaze.x * 1.45).toFixed(2)}, ${(effectiveGaze.y * 1.2).toFixed(2)})`}
        >
          <line x1="60" y1="22" x2="60" y2="11" stroke="#1F2430" strokeWidth="3" strokeLinecap="round" />
          <circle
            cx="60"
            cy="10"
            r="5"
            fill={mood === 'worried' ? '#EF4444' : mood === 'focused' ? '#38BDF8' : '#F5B301'}
            stroke="#1F2430"
            strokeWidth="2.5"
          />

          <rect x="22" y="37" width="8" height="16" rx="4" fill={capeColors.accent} stroke="#1F2430" strokeWidth="2.5" />
          <rect x="90" y="37" width="8" height="16" rx="4" fill={capeColors.accent} stroke="#1F2430" strokeWidth="2.5" />

          <rect
            x="28"
            y="21"
            width="64"
            height="46"
            rx="19"
            fill={`url(#${uid}-body)`}
            stroke="#1F2430"
            strokeWidth="3"
          />
          {/* Glossy helmet highlight (top-left light source) */}
          <path d="M35 28 C41 24.5, 48 24, 54 24" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M46 21 H74" stroke={capeColors.accent} strokeWidth="4" strokeLinecap="round" />

          <rect x="35" y="30" width="50" height="30" rx="12" fill={`url(#${uid}-visor)`} />
          {activeOutfit === 'cyber-visor' && (
            <rect
              x="36"
              y="31"
              width="48"
              height="28"
              rx="11"
              stroke="#38BDF8"
              strokeWidth="2"
              opacity="0.75"
            />
          )}
          {/* Visor glass glare */}
          <path d="M39 34.5 L49 32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.32" />

          <circle cx="40" cy="52" r="2.7" fill="#FF7A8B" opacity={mood === 'worried' ? '0.4' : '0.85'} />
          <circle cx="80" cy="52" r="2.7" fill="#FF7A8B" opacity={mood === 'worried' ? '0.4' : '0.85'} />
        </g>

        {/* Eyes Layer (2.5D frontmost parallax + tracks pointer) */}
        <g
          data-layer="eyes"
          transform={`translate(${(effectiveGaze.x * 1.95).toFixed(2)}, ${(effectiveGaze.y * 1.65).toFixed(2)})`}
          className={isAnimated && mood !== 'worried' ? 'mascot-blink' : ''}
        >
          {mood === 'happy' && (
            <>
              <circle cx="48" cy="43" r="4.6" fill="#7DD3E8" />
              <circle cx="49.5" cy="41.5" r="1.6" fill="#FFFFFF" />
              <circle cx="72" cy="43" r="4.6" fill="#7DD3E8" />
              <circle cx="73.5" cy="41.5" r="1.6" fill="#FFFFFF" />
            </>
          )}

          {(mood === 'cheering' || mood === 'celebrating') && (
            <>
              <path d="M43 44 Q48 37 53 44" stroke="#7DD3E8" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M67 44 Q72 37 77 44" stroke="#7DD3E8" strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}

          {mood === 'focused' && (
            <>
              <path d="M42 37 L53 40" stroke="#F5B301" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M78 37 L67 40" stroke="#F5B301" strokeWidth="2.8" strokeLinecap="round" />
              <rect x="44" y="41" width="9" height="4.8" rx="2.4" fill="#38BDF8" />
              <circle cx="50" cy="42.5" r="1.3" fill="#FFFFFF" />
              <rect x="67" y="41" width="9" height="4.8" rx="2.4" fill="#38BDF8" />
              <circle cx="73" cy="42.5" r="1.3" fill="#FFFFFF" />
            </>
          )}

          {mood === 'sleepy' && (
            <>
              <path d="M43 44 Q48 47 53 44" stroke="#7DD3E8" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M67 44 Q72 47 77 44" stroke="#7DD3E8" strokeWidth="2.8" strokeLinecap="round" />
            </>
          )}

          {mood === 'worried' && (
            <>
              <path d="M43 37 L53 40" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M77 37 L67 40" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="48" cy="45" r="3.6" fill="#FF8FA3" />
              <circle cx="72" cy="45" r="3.6" fill="#FF8FA3" />
            </>
          )}

          {mood === 'thinking' && (
            <>
              <circle cx="48" cy="44" r="4.2" fill="#7DD3E8" />
              <circle cx="49.5" cy="42.5" r="1.5" fill="#FFFFFF" />
              <path d="M67 43 L76 42" stroke="#7DD3E8" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Mouth Layer (2.5D front-mid parallax synced with head) */}
        <g
          data-layer="mouth"
          transform={`translate(${(effectiveGaze.x * 1.55).toFixed(2)}, ${(effectiveGaze.y * 1.3).toFixed(2)})`}
        >
          {mood === 'happy' && (
            <path d="M53 50 Q60 55 67 50" stroke="#F5B301" strokeWidth="2.6" strokeLinecap="round" />
          )}
          {(mood === 'cheering' || mood === 'celebrating') && (
            <path
              d="M52 49 Q60 56 68 49 Z"
              fill="#F5B301"
              stroke="#F5B301"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}
          {mood === 'focused' && (
            <path d="M54 51 Q60 53.5 67 50" stroke="#F5B301" strokeWidth="2.6" strokeLinecap="round" />
          )}
          {mood === 'sleepy' && <circle cx="60" cy="52" r="2.3" fill="#F5B301" />}
          {mood === 'worried' && (
            <path d="M54 53 Q60 49 66 53" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {mood === 'thinking' && (
            <path d="M55 51 H65" stroke="#F5B301" strokeWidth="2.6" strokeLinecap="round" />
          )}
        </g>

        {/* Mood accessories */}
        {mood === 'sleepy' && (
          <g fill="#7C3AED" stroke="#1F2430" strokeWidth="1.2" fontWeight="900" fontSize="11">
            <text x="90" y="25">z</text>
            <text x="98" y="16" fontSize="14">Z</text>
          </g>
        )}

        {mood === 'thinking' && (
          <g>
            <circle cx="97" cy="20" r="10" fill="#FFFFFF" stroke="#1F2430" strokeWidth="2.2" />
            <text x="97" y="24" textAnchor="middle" fill="#D7263D" fontSize="13" fontWeight="900">
              ?
            </text>
          </g>
        )}

        {mood === 'focused' && (
          <path
            d="M101 13 L95 23 H101 L99 32 L108 20 H102 Z"
            fill="#F5B301"
            stroke="#1F2430"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}

        {mood === 'worried' && (
          <path
            d="M94 25 C94 25, 99 31, 99 34 C99 36.8 96.8 39 94 39 C91.2 39 89 36.8 89 34 C89 31 94 25 94 25 Z"
            fill="#38BDF8"
            stroke="#1F2430"
            strokeWidth="2"
          />
        )}

        {showSparkles && (
          <>
            <path
              d="M14 24 L16 29 L21 31 L16 33 L14 38 L12 33 L7 31 L12 29 Z"
              fill="#F5B301"
              stroke="#1F2430"
              strokeWidth="1.5"
            />
            <path
              d="M105 20 L106.5 24 L110.5 25.5 L106.5 27 L105 31 L103.5 27 L99.5 25.5 L103.5 24 Z"
              fill="#D7263D"
              stroke="#1F2430"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>

      {speech && speechPlacement === 'right' && (
        <div className="comic-speech relative rounded-2xl bg-white px-3.5 py-2 text-left text-xs font-extrabold leading-snug text-ink dark:bg-[#1a2234] dark:text-amber-100">
          {speech}
          <span
            aria-hidden="true"
            className="absolute -left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#1F2430] bg-white dark:border-[#F5B301] dark:bg-[#1a2234]"
          />
        </div>
      )}
    </div>
  );
}
