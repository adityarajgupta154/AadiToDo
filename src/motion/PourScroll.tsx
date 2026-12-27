// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-COR4EWYUJA
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Droplets, Sparkles } from 'lucide-react';
import { useInView } from './hooks';
import { loadGsapMotion } from './gsapLoader';
import { useMotion } from './useMotion';

export type PourScrollVariant = 'career-glass' | 'roadmap-tube' | 'mini-glass' | 'section-wipe';

export interface PourMarker {
  id: string | number;
  label: string;
  sublabel?: string;
  colour: string;
  completed?: boolean;
  active?: boolean;
}

export interface PourScrollProps {
  variant: PourScrollVariant;
  /** Controlled 0..1 liquid level (used by mini-glass / section-wipe; optional scroll scrub otherwise) */
  progress?: number;
  /** Liquid primary colour hex */
  colour?: string;
  /** Next theme colour hex for wavy section-wipe or gradient blend */
  nextColour?: string;
  /** Month/Week markers rendered inside/beside career-glass or roadmap-tube */
  markers?: PourMarker[];
  /** Incrementing key triggers a falling droplet pour animation into the mini-glass */
  pourPulseKey?: number;
  title?: string;
  subtitle?: string;
  /** Optional scroll callback with scrubbed progress (0..1) and active marker index */
  onProgressChange?: (progress: number, activeIndex: number) => void;
  className?: string;
  children?: ReactNode;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function CareerGlassPour({
  progress: controlledProgress,
  colour = '#E53950',
  markers = [],
  title = 'Fill Your Career Glass',
  subtitle = 'Every week pours closer to full-stack AI mastery — scroll to watch Months 1–6 fill up.',
  onProgressChange,
  className = '',
}: PourScrollProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const uid = useId().replace(/:/g, '');
  const { level, reduced, isTabHidden } = useMotion();
  const { isInView } = useInView(sectionRef, { rootMargin: '100px 0px' });

  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';
  const [scrubProgress, setScrubProgress] = useState(
    controlledProgress ?? (isOff || isLite ? 0.85 : 0.16)
  );

  useEffect(() => {
    if (controlledProgress !== undefined || isOff || isLite) return;
    const root = sectionRef.current;
    if (!root) return;

    let cancelled = false;
    let revertFn: (() => void) | undefined;

    void (async () => {
      const { gsap, ScrollTrigger } = await loadGsapMotion({ withLenis: false });
      if (cancelled) return;

      const isDesktop = window.innerWidth >= 1024;
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: root,
          start: isDesktop ? 'top top+=76' : 'top bottom-=120',
          end: isDesktop ? '+=1100' : 'bottom center',
          pin: isDesktop,
          pinSpacing: true,
          scrub: 0.55,
          anticipatePin: isDesktop ? 1 : 0,
          onUpdate: (self) => {
            const p = clamp01(self.progress);
            setScrubProgress(p);
            const markerIdx =
              markers.length > 0
                ? Math.min(markers.length - 1, Math.floor(p * markers.length))
                : 0;
            onProgressChange?.(p, markerIdx);
          },
        });
      }, root);

      revertFn = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      revertFn?.();
    };
  }, [controlledProgress, isLite, isOff, markers.length, onProgressChange]);

  const effectiveProgress = clamp01(
    controlledProgress ?? (isOff || isLite ? 0.85 : scrubProgress)
  );
  const pct = Math.round(effectiveProgress * 100);
  const activeIdx =
    markers.length > 0
      ? Math.min(markers.length - 1, Math.max(0, Math.floor(effectiveProgress * markers.length)))
      : 0;
  const activeMarker = markers[activeIdx];
  const liquidColour = activeMarker?.colour ?? colour;
  const fillTopY = 232 - effectiveProgress * 194; // glass interior y=38..232
  const shouldAnimate = !isOff && isInView && !isTabHidden;

  const glassClip = `cg-clip-${uid}`;
  const glassGrad = `cg-grad-${uid}`;

  return (
    <div
      ref={sectionRef}
      className={`min-w-0 max-w-full overflow-hidden rounded-[28px] border-2 border-[#1F2430]/20 bg-white/95 p-4 shadow-[0_14px_34px_rgba(31,36,48,0.08)] dark:border-white/15 dark:bg-[#141a29]/95 sm:p-6 ${className}`}
    >
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
        {/* Left: Sculpted Glass + Falling Stream + 6 Month Markers */}
        <div className="flex flex-col items-center lg:col-span-5">
          <div className="relative flex w-full max-w-[270px] items-center justify-center">
            <svg
              viewBox="0 0 220 260"
              className="h-auto w-full max-w-[235px]"
              role="img"
              aria-label={`Career glass ${pct}% filled`}
            >
              <defs>
                <clipPath id={glassClip}>
                  <path d="M44 36 H176 L160 232 Q159 242 148 242 H72 Q61 242 60 232 Z" />
                </clipPath>
                <linearGradient id={glassGrad} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={liquidColour} stopOpacity="0.88" />
                  <stop offset="100%" stopColor={liquidColour} stopOpacity="1" />
                </linearGradient>
              </defs>

              {/* Pour nozzle + animated vertical falling stream from top */}
              <rect x="96" y="4" width="28" height="12" rx="6" fill="#1F2430" className="dark:fill-amber-300" />
              {effectiveProgress > 0.02 && effectiveProgress < 0.99 && !isOff && (
                <g aria-hidden="true">
                  <rect
                    x="106"
                    y="14"
                    width="8"
                    height={Math.max(24, fillTopY - 12)}
                    rx="4"
                    fill={liquidColour}
                    fillOpacity="0.85"
                  />
                  {!isLite && (
                    <circle
                      cx="110"
                      cy="26"
                      r="4.5"
                      fill="#FFFFFF"
                      fillOpacity="0.65"
                      className="u3-pour-drop"
                      style={{
                        animation: 'pourDropFall 0.95s ease-in infinite',
                        animationPlayState: shouldAnimate ? 'running' : 'paused',
                      }}
                    />
                  )}
                </g>
              )}

              {/* Empty glass interior */}
              <path
                d="M44 36 H176 L160 232 Q159 242 148 242 H72 Q61 242 60 232 Z"
                className="fill-poster-pink/40 dark:fill-white/[0.04]"
              />

              {/* Clipped liquid + wave + sparkles */}
              <g clipPath={`url(#${glassClip})`}>
                <g
                  style={{
                    transform: `translate3d(0, ${fillTopY}px, 0)`,
                    transition: isOff ? 'none' : 'transform 180ms ease-out',
                  }}
                >
                  {!isOff && !isLite && (
                    <g
                      className="u3-water-wave"
                      style={{
                        animation: 'waterWaveDriftReverse 2.2s linear infinite',
                        animationPlayState: shouldAnimate ? 'running' : 'paused',
                      }}
                    >
                      <path
                        d="M32 4 Q40 -2 48 4 T64 4 T80 4 T96 4 T112 4 T128 4 T144 4 T160 4 T176 4 T192 4 T208 4 V250 H32 Z"
                        fill={liquidColour}
                        fillOpacity="0.45"
                      />
                    </g>
                  )}
                  <g
                    className={isOff ? undefined : 'u3-water-wave'}
                    style={
                      isOff
                        ? undefined
                        : {
                            animation: `waterWaveDrift ${isLite ? '2.6s' : '1.7s'} linear infinite`,
                            animationPlayState: shouldAnimate ? 'running' : 'paused',
                          }
                    }
                  >
                    <path
                      d="M32 6 Q40 12 48 6 T64 6 T80 6 T96 6 T112 6 T128 6 T144 6 T160 6 T176 6 T192 6 T208 6 V250 H32 Z"
                      fill={`url(#${glassGrad})`}
                    />
                  </g>
                </g>

                {!isOff && !isLite && effectiveProgress > 0.12 && (
                  <g>
                    {[
                      { cx: 82, cy: 205, r: 3.5, dur: '2.1s', delay: '0s' },
                      { cx: 126, cy: 215, r: 2.5, dur: '2.5s', delay: '0.7s' },
                      { cx: 102, cy: 196, r: 3, dur: '1.9s', delay: '1.2s' },
                    ].map((b, idx) => (
                      <circle
                        key={idx}
                        cx={b.cx}
                        cy={b.cy}
                        r={b.r}
                        fill="#FFFFFF"
                        fillOpacity="0.7"
                        className="u3-water-bubble"
                        style={{
                          animation: `waterBubbleRise ${b.dur} ease-in ${b.delay} infinite`,
                          animationPlayState: shouldAnimate ? 'running' : 'paused',
                        }}
                      />
                    ))}
                  </g>
                )}
              </g>

              {/* 6 Month Gauge Markers (Month 1 at bottom -> Month 6 at top) */}
              {markers.map((m, idx) => {
                const ratio = (idx + 1) / Math.max(1, markers.length);
                const y = 232 - ratio * 184;
                const lit = effectiveProgress >= idx / Math.max(1, markers.length) + 0.04;
                return (
                  <g key={m.id}>
                    <line
                      x1="164"
                      x2="182"
                      y1={y}
                      y2={y}
                      stroke={lit ? m.colour : '#94A3B8'}
                      strokeWidth={lit ? 3 : 2}
                      strokeLinecap="round"
                    />
                    <text
                      x="186"
                      y={y + 4}
                      fontSize="10"
                      fontWeight="800"
                      fontFamily="Fredoka, Inter, sans-serif"
                      fill={lit ? m.colour : '#64748B'}
                    >
                      M{idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Left glass glossy streak + outer comic rim */}
              <path
                d="M58 54 L68 214"
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M44 36 H176 L160 232 Q159 242 148 242 H72 Q61 242 60 232 Z"
                fill="none"
                stroke="#1F2430"
                strokeWidth="4.2"
                strokeLinejoin="round"
                className="dark:stroke-amber-300"
              />
            </svg>
          </div>
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border-2 border-[#1F2430]/15 bg-poster-pink/60 px-3 py-1 text-xs font-extrabold tabular-nums text-ink dark:border-white/15 dark:bg-white/5">
            <Droplets className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
            <span>{pct}% Career Cup Filled</span>
          </div>
        </div>

        {/* Right: Title + Interactive / Popping Month Marker Cards */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-red/20 bg-month-1-tint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Pour Scroll Milestone Engine
            </span>
            <h2 className="fluid-h2 mt-3 font-display font-black italic text-ink">
              {title}
            </h2>
            <p className="mt-3 text-xs font-medium leading-relaxed text-ink-muted sm:text-sm">
              {subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {markers.map((m, idx) => {
              const threshold = idx / Math.max(1, markers.length);
              const lit = effectiveProgress >= threshold + 0.04;
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    const targetProg = (idx + 0.85) / Math.max(1, markers.length);
                    setScrubProgress(targetProg);
                    onProgressChange?.(targetProg, idx);
                  }}
                  className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all duration-200 ${
                    isCurrent
                      ? 'scale-[1.02] border-[#1F2430] bg-white shadow-[0_6px_0_rgba(31,36,48,0.16)] dark:border-amber-400/75 dark:bg-[#19202e]'
                      : lit
                        ? 'border-black/15 bg-white/95 dark:border-white/15 dark:bg-[#19202e]/85'
                        : 'border-black/10 bg-poster-pink/40 dark:border-white/10 dark:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1F2430]/80 text-xs font-black text-white shadow-sticker-sm"
                    style={{ backgroundColor: lit ? m.colour : '#1F2430' }}
                  >
                    {lit ? <Check className="h-4 w-4" strokeWidth={3} /> : `M${idx + 1}`}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-xs font-extrabold text-ink sm:text-sm">
                      {m.label}
                    </div>
                    {m.sublabel && (
                      <div className="truncate text-[11px] font-medium text-ink-muted">
                        {m.sublabel}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function RoadmapTubePour({
  progress: controlledProgress,
  markers = [],
  colour = '#E53950',
  className = '',
}: PourScrollProps) {
  const tubeRef = useRef<HTMLDivElement | null>(null);
  const liquidRef = useRef<HTMLDivElement | null>(null);
  const weekBadgeRef = useRef<HTMLSpanElement | null>(null);
  const { level, reduced, isTabHidden } = useMotion();
  const isOff = reduced || level === 'off';
  const initialRatio = clamp01(controlledProgress ?? 0);
  const initialIdx =
    markers.length > 0
      ? Math.min(markers.length - 1, Math.floor(initialRatio * markers.length))
      : 0;

  useEffect(() => {
    const liquidEl = liquidRef.current;
    const badgeEl = weekBadgeRef.current;
    if (!liquidEl) return;

    const paint = (ratio: number) => {
      const clampedRatio = clamp01(ratio);
      const idx =
        markers.length > 0
          ? Math.min(markers.length - 1, Math.floor(clampedRatio * markers.length))
          : 0;
      const nextColour = markers[idx]?.colour ?? colour;
      liquidEl.style.transform = `scaleY(${Math.max(0.06, clampedRatio).toFixed(4)})`;
      liquidEl.style.backgroundColor = nextColour;
      if (badgeEl) {
        badgeEl.textContent = `W${Math.min(24, Math.max(1, idx + 1))}`;
      }
      if (tubeRef.current) {
        tubeRef.current.setAttribute(
          'aria-label',
          `Roadmap scroll progress tube: ${Math.round(clampedRatio * 100)}%`
        );
      }
    };

    if (controlledProgress !== undefined || isOff) {
      paint(controlledProgress ?? 0);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      paint(window.scrollY / maxScroll);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [colour, controlledProgress, isOff, markers]);

  return (
    <aside
      ref={tubeRef}
      aria-label={`Roadmap scroll progress tube: ${Math.round(initialRatio * 100)}%`}
      className={`pointer-events-none fixed left-0.5 top-24 z-30 flex flex-col items-center gap-1 sm:left-2.5 sm:gap-1.5 ${className}`}
    >
      <div className="relative h-48 w-3.5 overflow-hidden rounded-full border-2 border-[#1F2430] bg-white/90 shadow-sticker-sm dark:border-amber-400/70 dark:bg-[#141a29]/90 sm:h-64 sm:w-5">
        {/* GPU-composited liquid column scaling from top without triggering React re-renders or layout */}
        <div
          ref={liquidRef}
          className="absolute inset-0 origin-top rounded-b-full transition-colors duration-200 will-change-transform"
          style={{
            transform: `scaleY(${Math.max(0.06, initialRatio).toFixed(4)})`,
            backgroundColor: markers[initialIdx]?.colour ?? colour,
          }}
        />
        {/* 24 week tick notches */}
        <div className="relative z-10 flex h-full flex-col justify-between py-1.5">
          {markers.slice(0, 24).map((m, idx) => (
            <span
              key={m.id ?? idx}
              className={`mx-auto block h-1 w-2.5 rounded-full transition-colors ${
                m.completed
                  ? 'bg-white'
                  : m.active && !isOff && !isTabHidden
                    ? 'animate-pulse bg-amber-200 ring-1 ring-[#1F2430]'
                    : 'bg-[#1F2430]/20 dark:bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>
      <span
        ref={weekBadgeRef}
        className="rounded-md border border-[#1F2430]/20 bg-white/95 px-1 py-0.5 text-[9px] font-black tabular-nums text-ink shadow-sm dark:border-white/15 dark:bg-[#141a29]"
      >
        W{Math.min(24, Math.max(1, initialIdx + 1))}
      </span>
    </aside>
  );
}

function MiniGlassPour({
  progress = 0,
  colour = '#E53950',
  pourPulseKey = 0,
  title = 'Week Cup',
  subtitle,
  className = '',
}: PourScrollProps) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { level, reduced, isTabHidden } = useMotion();
  const { isInView } = useInView(rootRef);

  const isOff = reduced || level === 'off';
  const isLite = level === 'lite';
  const clamped = clamp01(progress);
  const pct = Math.round(clamped * 100);
  const shouldAnimate = !isOff && isInView && !isTabHidden;

  const [pouring, setPouring] = useState(false);
  const prevPulseRef = useRef(pourPulseKey);

  useEffect(() => {
    if (pourPulseKey > prevPulseRef.current) {
      prevPulseRef.current = pourPulseKey;
      if (!isOff) {
        const start = window.setTimeout(() => setPouring(true), 0);
        const stop = window.setTimeout(() => setPouring(false), 850);
        return () => {
          window.clearTimeout(start);
          window.clearTimeout(stop);
        };
      }
    }
    prevPulseRef.current = pourPulseKey;
  }, [isOff, pourPulseKey]);

  const fillTopY = 70 - clamped * 50;
  const glassClip = `mg-clip-${uid}`;

  return (
    <div
      ref={rootRef}
      className={`inline-flex items-center gap-3 rounded-2xl border-2 border-[#1F2430]/18 bg-white/95 px-3 py-2 shadow-sticker-sm dark:border-white/15 dark:bg-[#151c2e]/95 ${className}`}
    >
      <svg
        width="44"
        height="56"
        viewBox="0 0 64 80"
        fill="none"
        className="shrink-0 overflow-hidden"
        role="img"
        aria-label={`${title}: ${pct}% filled`}
      >
        <defs>
          <clipPath id={glassClip}>
            <path d="M12 18 H52 L46 70 Q45 74 40 74 H24 Q19 74 18 70 Z" />
          </clipPath>
        </defs>

        {pouring && !isOff && (
          <circle
            cx="32"
            cy="4"
            r="3.5"
            fill={colour}
            className="u3-pour-drop"
            style={{ animation: 'pourDropFall 0.7s ease-in forwards' }}
          />
        )}

        <path
          d="M12 18 H52 L46 70 Q45 74 40 74 H24 Q19 74 18 70 Z"
          className="fill-poster-pink/40 dark:fill-white/5"
        />

        <g clipPath={`url(#${glassClip})`}>
          <g
            style={{
              transform: `translate3d(0, ${fillTopY}px, 0)`,
              transition: isOff ? 'none' : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <g
              className={isOff ? undefined : 'u3-water-wave'}
              style={
                isOff
                  ? undefined
                  : {
                      animation: `waterWaveDrift ${isLite ? '3.4s' : '2.2s'} linear infinite`,
                      animationPlayState: shouldAnimate ? 'running' : 'paused',
                    }
              }
            >
              <path
                d="M8 4 Q16 0 24 4 T40 4 T56 4 T72 4 T88 4 V90 H8 Z"
                fill={colour}
              />
            </g>
          </g>
        </g>

        <path
          d="M18 26 L21 62"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M12 18 H52 L46 70 Q45 74 40 74 H24 Q19 74 18 70 Z"
          stroke="#1F2430"
          strokeWidth="3"
          strokeLinejoin="round"
          className="dark:stroke-amber-300"
        />

        {pct >= 100 && !isOff && (
          <circle
            cx="32"
            cy="12"
            r="4"
            fill="#F5B301"
            className="animate-ping"
          />
        )}
      </svg>

      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-display text-xs font-extrabold text-ink">{title}</span>
          <span className="rounded-full bg-month-1-tint px-2 py-0.5 text-[10px] font-black tabular-nums text-brand-red-deep">
            {pct}%
          </span>
        </div>
        <p className="text-[11px] font-medium text-ink-muted">
          {pct >= 100 ? 'Cup overflowing! 100% done!' : subtitle ?? 'Tick tasks to pour'}
        </p>
      </div>
    </div>
  );
}

function SectionWipePour({
  progress = 0,
  colour = '#FDECEE',
  nextColour = '#FFF6D8',
  children,
  className = '',
}: PourScrollProps) {
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';
  const clamped = clamp01(progress);

  const styleVars = useMemo(
    () => ({
      background: isOff
        ? colour
        : `linear-gradient(180deg, ${colour} ${Math.max(10, Math.round((1 - clamped) * 75))}%, ${nextColour} 100%)`,
    }),
    [clamped, colour, isOff, nextColour]
  );

  return (
    <div className={`relative overflow-hidden transition-colors duration-300 ${className}`} style={styleVars}>
      {!isOff && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 48"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-5 w-full opacity-55"
        >
          <path
            d="M0 18 Q 180 42 360 18 T 720 18 T 1080 18 T 1200 18 V0 H0 Z"
            fill={colour}
          />
        </svg>
      )}
      {children}
    </div>
  );
}

export function PourScroll(props: PourScrollProps) {
  switch (props.variant) {
    case 'roadmap-tube':
      return <RoadmapTubePour {...props} />;
    case 'mini-glass':
      return <MiniGlassPour {...props} />;
    case 'section-wipe':
      return <SectionWipePour {...props} />;
    case 'career-glass':
    default:
      return <CareerGlassPour {...props} />;
  }
}
