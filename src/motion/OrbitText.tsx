// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-P2XXX2H4AN
import { useId, useRef, type ReactNode } from 'react';
import { useInView } from './hooks';
import { useMotion } from './useMotion';

export interface OrbitTextRingConfig {
  text: string;
  radius?: number;
  /** Seconds per full revolution (lower = faster). Default: 24 */
  speed?: number;
  direction?: 'cw' | 'ccw';
  fontSize?: number;
  colour?: string;
  startAngle?: number;
  opacity?: number;
  letterSpacing?: string;
}

export interface OrbitTextProps {
  text: string;
  radius?: number;
  /** Seconds per full revolution (lower = faster). Default: 18 */
  speed?: number;
  direction?: 'cw' | 'ccw';
  fontSize?: number;
  colour?: string;
  startAngle?: number;
  letterSpacing?: string;
  opacity?: number;
  /** Optional second concentric counter-orbiting or multi-speed ring (hidden in Lite mode) */
  secondaryRing?: OrbitTextRingConfig;
  /** Plain-text accessible label on the wrapper; decorative SVG stays aria-hidden */
  ariaLabel?: string;
  children?: ReactNode;
  className?: string;
}

function buildCirclePath(cx: number, cy: number, r: number): string {
  return [
    `M ${cx} ${cy - r}`,
    `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
    `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

function formatRingText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.endsWith('•') ? `${trimmed} ` : `${trimmed} • `;
}

export function OrbitText({
  text,
  radius = 64,
  speed = 18,
  direction = 'cw',
  fontSize = 10,
  colour = '#D7263D',
  startAngle = 0,
  letterSpacing = '0.16em',
  opacity = 0.92,
  secondaryRing,
  ariaLabel,
  children,
  className = '',
}: OrbitTextProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const uid = useId().replace(/:/g, '');
  const { level, reduced, isTabHidden } = useMotion();
  const { isInView } = useInView(containerRef, { rootMargin: '80px 0px' });

  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';
  const shouldAnimate = !isOff && isInView && !isTabHidden;

  const secondaryRadius = secondaryRing?.radius ?? Math.max(24, radius - fontSize * 1.9);
  const outerRadius = Math.max(radius, isLite || !secondaryRing ? radius : secondaryRadius);
  const pad = Math.ceil(Math.max(fontSize, secondaryRing?.fontSize ?? fontSize) * 1.45);
  const size = Math.ceil((outerRadius + pad) * 2);
  const cx = size / 2;
  const cy = size / 2;

  const primaryDuration = Math.max(3, (isLite ? speed * 1.65 : speed) || 18);
  const primaryStartPct = (((startAngle % 360) + 360) % 360) / 3.6;

  const showSecondary = Boolean(secondaryRing && !isLite && level === 'full');
  const secSpeed = Math.max(3, secondaryRing?.speed ?? speed * 1.35);
  const secDir = secondaryRing?.direction ?? (direction === 'cw' ? 'ccw' : 'cw');
  const secFontSize = secondaryRing?.fontSize ?? Math.max(8, fontSize - 1.5);
  const secColour = secondaryRing?.colour ?? '#F5B301';
  const secStartPct = ((((secondaryRing?.startAngle ?? startAngle + 45) % 360) + 360) % 360) / 3.6;

  const pathIdPrimary = `orbit-p-${uid}`;
  const pathIdSecondary = `orbit-s-${uid}`;

  return (
    <div
      ref={containerRef}
      aria-label={ariaLabel ?? text}
      className={`relative inline-flex max-w-full items-center justify-center overflow-hidden select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${size} ${size}`}
        className="pointer-events-none absolute inset-0 h-full w-full max-w-full"
      >
        <defs>
          <path id={pathIdPrimary} d={buildCirclePath(cx, cy, radius)} />
          {showSecondary && (
            <path id={pathIdSecondary} d={buildCirclePath(cx, cy, secondaryRadius)} />
          )}
        </defs>

        {/* Primary rotating ring */}
        <g
          className="u3-orbit-ring"
          style={{
            transformOrigin: `${cx}px ${cy}px`,
            animation: isOff
              ? 'none'
              : `${direction === 'cw' ? 'orbitSpinCw' : 'orbitSpinCcw'} ${primaryDuration}s linear infinite`,
            animationPlayState: shouldAnimate ? 'running' : 'paused',
            willChange: shouldAnimate ? 'transform' : 'auto',
          }}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={colour}
            strokeOpacity={0.14}
            strokeWidth={1}
            strokeDasharray="3 5"
          />
          <text
            fill={colour}
            fillOpacity={opacity}
            fontSize={fontSize}
            fontWeight={800}
            fontFamily="Fredoka, 'Baloo 2', Inter, sans-serif"
            letterSpacing={letterSpacing}
          >
            <textPath
              href={`#${pathIdPrimary}`}
              startOffset={`${primaryStartPct}%`}
            >
              {formatRingText(text)}
            </textPath>
          </text>
        </g>

        {/* Optional reverse / multi-speed secondary ring (Full mode only) */}
        {showSecondary && secondaryRing && (
          <g
            className="u3-orbit-ring"
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              animation: `${secDir === 'cw' ? 'orbitSpinCw' : 'orbitSpinCcw'} ${secSpeed}s linear infinite`,
              animationPlayState: shouldAnimate ? 'running' : 'paused',
              willChange: shouldAnimate ? 'transform' : 'auto',
            }}
          >
            <text
              fill={secColour}
              fillOpacity={secondaryRing.opacity ?? 0.85}
              fontSize={secFontSize}
              fontWeight={800}
              fontFamily="Fredoka, 'Baloo 2', Inter, sans-serif"
              letterSpacing={secondaryRing.letterSpacing ?? '0.14em'}
            >
              <textPath
                href={`#${pathIdSecondary}`}
                startOffset={`${secStartPct}%`}
              >
                {formatRingText(secondaryRing.text)}
              </textPath>
            </text>
          </g>
        )}
      </svg>

      {children && (
        <div className="relative z-10 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
