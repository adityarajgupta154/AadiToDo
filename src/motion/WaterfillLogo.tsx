// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MTOO4DOQ6W
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { MonthNumber } from '@/components/ui/monthThemes';
import { useHaptics, useInView, useTilt } from './hooks';
import { useMotion } from './useMotion';

export type WaterfillShape = 'logo' | 'flame' | 'drop' | 'month';

export interface WaterfillLogoProps {
  /** Progress fill from 0 to 1 */
  progress: number;
  size?: number;
  shape?: WaterfillShape;
  /** Month 1..6 automatically tints the liquid to the month colour */
  month?: MonthNumber;
  /** Optional emoji / short glyph inside the 'month' shape */
  monthGlyph?: string;
  /** Override liquid primary colour */
  colour?: string;
  /** Override secondary back-wave colour */
  accentColour?: string;
  /** Enable pointer/device tilt liquid slosh (asks iOS permission only on direct user tap) */
  enableTilt?: boolean;
  /** Make logo clickable/tappable to toggle a milestone speech bubble */
  interactive?: boolean;
  speechText?: string;
  milestoneStepPercent?: number;
  onMilestoneSplash?: (milestonePercent: number) => void;
  onClick?: () => void;
  label?: string;
  className?: string;
}

const MONTH_WATER_PALETTE: Record<MonthNumber, { primary: string; secondary: string }> = {
  1: { primary: '#E53950', secondary: '#FB7185' },
  2: { primary: '#F5B301', secondary: '#FDE047' },
  3: { primary: '#0EA5C6', secondary: '#67E8F9' },
  4: { primary: '#8B5CF6', secondary: '#C4B5FD' },
  5: { primary: '#F97316', secondary: '#FDBA74' },
  6: { primary: '#22C55E', secondary: '#86EFAC' },
};

const SHAPE_PATHS: Record<WaterfillShape, string> = {
  // Bold comic "A" silhouette inspired by EmblemA
  logo: 'M50 8 L86 88 H68 L61 70 H39 L32 88 H14 L50 8 Z M43 56 H57 L50 36 Z',
  // Toy comic flame silhouette for streak & daily hours
  flame:
    'M52 7 C57 22 72 29 75 49 C78 68 67 89 50 91 C32 91 22 74 25 53 C27 38 38 30 41 19 C43 27 48 31 50 34 C49 23 48 15 52 7 Z',
  // Smooth water droplet
  drop: 'M50 8 C64 29 79 47 79 65 C79 81 66 92 50 92 C34 92 21 81 21 65 C21 47 36 29 50 8 Z',
  // Chunky rounded shield/badge for Month icons
  month:
    'M50 8 L84 20 V49 C84 71 69 85 50 92 C31 85 16 71 16 49 V20 L50 8 Z',
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function WaterfillLogo({
  progress,
  size = 76,
  shape = 'logo',
  month = 1,
  monthGlyph,
  colour,
  accentColour,
  enableTilt = true,
  interactive = false,
  speechText,
  milestoneStepPercent = 10,
  onMilestoneSplash,
  onClick,
  label,
  className = '',
}: WaterfillLogoProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const uid = useId().replace(/:/g, '');
  const { level, reduced, isTabHidden } = useMotion();
  const { vibrate: trigger } = useHaptics();
  const { isInView } = useInView(rootRef, { rootMargin: '80px 0px' });

  const normalized = clamp01(progress);
  const pct = Math.round(normalized * 100);
  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';
  const shouldAnimate = !isOff && isInView && !isTabHidden;

  const tiltTargetRef = useRef<HTMLDivElement | null>(null);
  const { tilt, permissionState, requestOrientationPermission } = useTilt(tiltTargetRef, {
    maxTilt: enableTilt && level === 'full' ? 10 : 0,
    enableDeviceOrientation: enableTilt && level === 'full',
  });

  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [splashing, setSplashing] = useState(false);

  // Track 10% milestone crossings safely inside an effect (never mutate ref during render)
  const milestoneBucket = Math.floor(pct / Math.max(1, milestoneStepPercent));
  const prevMilestoneRef = useRef(milestoneBucket);
  useEffect(() => {
    if (milestoneBucket > prevMilestoneRef.current && milestoneBucket > 0) {
      prevMilestoneRef.current = milestoneBucket;
      if (!isOff) {
        const startId = window.setTimeout(() => setSplashing(true), 0);
        const endId = window.setTimeout(() => setSplashing(false), 760);
        trigger('milestone');
        onMilestoneSplash?.(milestoneBucket * milestoneStepPercent);
        return () => {
          window.clearTimeout(startId);
          window.clearTimeout(endId);
        };
      }
      onMilestoneSplash?.(milestoneBucket * milestoneStepPercent);
    } else if (milestoneBucket < prevMilestoneRef.current) {
      prevMilestoneRef.current = milestoneBucket;
    }
  }, [isOff, milestoneBucket, milestoneStepPercent, onMilestoneSplash, trigger]);

  const palette = useMemo(() => {
    const base = MONTH_WATER_PALETTE[month] ?? MONTH_WATER_PALETTE[1];
    return {
      primary: colour ?? base.primary,
      secondary: accentColour ?? base.secondary,
    };
  }, [accentColour, colour, month]);

  const shapePath = SHAPE_PATHS[shape];
  const fillTopY = 92 - normalized * 84;
  const sloshDeg =
    enableTilt && level === 'full'
      ? Math.max(-9, Math.min(9, -tilt.rotateY * 0.7))
      : 0;

  const handleTap = () => {
    if (interactive) {
      setBubbleOpen((v) => !v);
    }
    if (enableTilt && permissionState === 'prompt') {
      void requestOrientationPermission();
    }
    trigger('tap');
    onClick?.();
  };

  const clipId = `wf-clip-${uid}`;
  const gradId = `wf-grad-${uid}`;

  const svgMarkup = (
    <div
      ref={tiltTargetRef}
      className="relative flex items-center justify-center"
      style={{
        width: size,
        height: size,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className="block h-full w-full overflow-hidden drop-shadow-[0_4px_0_rgba(31,36,48,0.22)]"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={shapePath} fillRule={shape === 'logo' ? 'evenodd' : 'nonzero'} />
          </clipPath>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.secondary} />
            <stop offset="100%" stopColor={palette.primary} />
          </linearGradient>
        </defs>

        {/* Glass/cavity backdrop */}
        <path
          d={shapePath}
          fillRule={shape === 'logo' ? 'evenodd' : 'nonzero'}
          className="fill-white/85 dark:fill-[#151c2e]"
        />

        {/* Clipped animated liquid + bubbles */}
        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: `rotate(${sloshDeg}deg)`,
              transformOrigin: '50px 58px',
              transition: isOff ? 'none' : 'transform 220ms ease-out',
            }}
          >
            {isOff ? (
              <rect x="-10" y={fillTopY} width="120" height="110" fill={`url(#${gradId})`} />
            ) : (
              <g
                style={{
                  transform: `translate3d(0, ${fillTopY}px, 0)`,
                  transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Back wave (Full mode only) */}
                {!isLite && (
                  <g
                    className="u3-water-wave"
                    style={{
                      animation: 'waterWaveDriftReverse 2.2s linear infinite',
                      animationPlayState: shouldAnimate ? 'running' : 'paused',
                      willChange: shouldAnimate ? 'transform' : 'auto',
                    }}
                  >
                    <path
                      d="M0 4 Q8 -2 16 4 T32 4 T48 4 T64 4 T80 4 T96 4 T112 4 T128 4 V110 H0 Z"
                      fill={palette.secondary}
                      fillOpacity={0.62}
                    />
                  </g>
                )}

                {/* Front wave (Full + Lite) */}
                <g
                  className="u3-water-wave"
                  style={{
                    animation: `waterWaveDrift ${isLite ? '2.6s' : '1.7s'} linear infinite`,
                    animationPlayState: shouldAnimate ? 'running' : 'paused',
                    willChange: shouldAnimate ? 'transform' : 'auto',
                  }}
                >
                  <path
                    d="M0 5 Q8 10 16 5 T32 5 T48 5 T64 5 T80 5 T96 5 T112 5 T128 5 V110 H0 Z"
                    fill={`url(#${gradId})`}
                  />
                </g>
              </g>
            )}
          </g>

          {/* Rising bubbles in Full mode when liquid > 8% */}
          {level === 'full' && !isOff && normalized > 0.08 && (
            <g>
              {[
                { cx: 40, cy: 76, r: 2.3, delay: '0s', dur: '2.2s' },
                { cx: 56, cy: 82, r: 1.8, delay: '0.6s', dur: '1.9s' },
                { cx: 63, cy: 72, r: 2.6, delay: '1.1s', dur: '2.5s' },
              ].map((b, idx) => (
                <circle
                  key={idx}
                  cx={b.cx}
                  cy={b.cy}
                  r={b.r}
                  fill="#FFFFFF"
                  fillOpacity={0.78}
                  className="u3-water-bubble"
                  style={{
                    animation: `waterBubbleRise ${b.dur} ease-in ${b.delay} infinite`,
                    animationPlayState: shouldAnimate ? 'running' : 'paused',
                    willChange: shouldAnimate ? 'transform, opacity' : 'auto',
                  }}
                />
              ))}
            </g>
          )}
        </g>

        {/* Glossy top-left glass reflection */}
        <path
          d={
            shape === 'logo'
              ? 'M47 16 L31 54'
              : shape === 'flame'
                ? 'M37 46 C35 55 34 65 39 74'
                : 'M30 28 C27 42 28 56 34 68'
          }
          stroke="rgba(255,255,255,0.68)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Crisp comic outer stroke */}
        <path
          d={shapePath}
          fillRule={shape === 'logo' ? 'evenodd' : 'nonzero'}
          stroke="#1F2430"
          strokeWidth="4.2"
          strokeLinejoin="round"
          className="dark:stroke-amber-300"
        />

        {/* Optional Month emoji badge inside shield */}
        {shape === 'month' && monthGlyph && (
          <text
            x="50"
            y="58"
            textAnchor="middle"
            fontSize="24"
            className="select-none"
          >
            {monthGlyph}
          </text>
        )}

        {/* Milestone splash droplets */}
        {splashing && !isOff && (
          <g aria-hidden="true">
            {[
              { cx: 24, cy: 18 },
              { cx: 50, cy: 6 },
              { cx: 76, cy: 18 },
            ].map((d, idx) => (
              <circle
                key={idx}
                cx={d.cx}
                cy={d.cy}
                r="3.2"
                fill={palette.secondary}
                stroke="#1F2430"
                strokeWidth="1.4"
                className="animate-ping"
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );

  const ariaSummary = label ?? `${shape} fill at ${pct}%`;

  return (
    <div
      ref={rootRef}
      className={`relative inline-flex shrink-0 flex-col items-center ${className}`}
    >
      {interactive || onClick ? (
        <button
          type="button"
          onClick={handleTap}
          aria-label={ariaSummary}
          aria-expanded={interactive ? bubbleOpen : undefined}
          className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
        >
          {svgMarkup}
        </button>
      ) : (
        <div role="img" aria-label={ariaSummary}>
          {svgMarkup}
        </div>
      )}

      {interactive && bubbleOpen && (
        <div
          role="status"
          className="toy-speech-bubble absolute -top-14 left-1/2 z-30 w-max max-w-[210px] -translate-x-1/2 rounded-xl bg-white px-3 py-1.5 text-center text-[11px] font-extrabold text-ink dark:bg-[#19202e] dark:text-amber-100"
        >
          {speechText ?? `${pct}% complete`}
        </div>
      )}
    </div>
  );
}
