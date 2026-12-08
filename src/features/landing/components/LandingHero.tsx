import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Code2,
  GraduationCap,
  Play,
  Rocket,
  Trophy,
} from 'lucide-react';
import { useIsMobile } from '@/hooks/useResponsive';
import { OrbitText, WaterfillLogo, useScrollProgress } from '@/motion';
import { HeroLogo3D } from '@/three';

const HERO_PILLS = [
  {
    Icon: GraduationCap,
    iconBg: 'bg-[#FDE8EC] dark:bg-brand-red/20',
    iconColor: 'text-[#D7263D]',
    title: '6 Months',
    subtitle: 'Structured Plan',
  },
  {
    Icon: BarChart3,
    iconBg: 'bg-[#FDE8EC] dark:bg-brand-red/20',
    iconColor: 'text-[#D7263D]',
    title: '100% Focus',
    subtitle: 'On Your Goals',
  },
  {
    Icon: Code2,
    iconBg: 'bg-[#FDE8EC] dark:bg-brand-red/20',
    iconColor: 'text-[#D7263D]',
    title: 'Skill Up',
    subtitle: 'With AI & DSA',
  },
  {
    Icon: Trophy,
    iconBg: 'bg-[#FEF3C7] dark:bg-amber-500/20',
    iconColor: 'text-[#D97706]',
    title: 'Achieve More',
    subtitle: 'In Your Career',
  },
];

function DotMatrixDecor({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-14 hidden grid-cols-5 gap-2 opacity-35 xl:grid ${
        side === 'left' ? 'left-4' : 'right-4'
      }`}
    >
      {Array.from({ length: 30 }).map((_, idx) => (
        <span key={idx} className="h-1 w-1 rounded-full bg-brand-red/40 dark:bg-brand-red/30" />
      ))}
    </div>
  );
}

export function LandingHero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const lightMode = isMobile || Boolean(reduced);
  const heroScroll = useScrollProgress(heroRef);

  return (
    <section
      ref={heroRef}
      id="home"
      data-push-section="hero"
      className="relative overflow-hidden pb-6 pt-3 sm:pb-8 sm:pt-5"
    >
      {/* Layer 1 (Scroll parallax background): max 2 subtle glows, blur disabled on mobile for 60fps */}
      <div
        aria-hidden="true"
        data-hero-bg-layer
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -left-28 -top-20 h-64 w-64 rounded-full opacity-55 md:blur-3xl dark:opacity-20 sm:-left-32 sm:-top-24 sm:h-96 sm:w-96 sm:opacity-70"
          style={{
            background: 'radial-gradient(circle, rgba(251, 207, 232, 0.72) 0%, transparent 70%)',
          }}
        />
        <div
          className="hidden h-72 w-72 rounded-full opacity-60 md:absolute md:-right-24 md:top-0 md:block md:blur-3xl dark:opacity-20 lg:h-[420px] lg:w-[420px]"
          style={{
            background: 'radial-gradient(circle, rgba(254, 205, 211, 0.7) 0%, transparent 72%)',
          }}
        />
      </div>

      {!lightMode && (
        <>
          <DotMatrixDecor side="left" />
          <DotMatrixDecor side="right" />
        </>
      )}

      {/* Main Hero Container */}
      <div className="relative z-10 mx-auto max-w-[1280px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-4">
          {/* LEFT COLUMN: Typography + CTAs */}
          <div className="min-w-0 text-left lg:col-span-6">
            {/* Pink Pill Eyebrow */}
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-brand-red/15 bg-[#FCE7EC] px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#9F1239] shadow-sm dark:border-brand-red/30 dark:bg-brand-red/15 dark:text-[#FF8FA3] xs:gap-2 xs:text-[11px] sm:px-3.5 sm:tracking-[0.12em]">
              <Rocket className="h-3.5 w-3.5 shrink-0 text-[#D7263D]" aria-hidden="true" />
              <span className="truncate">B.TECH CSE • 6 MONTH CAREER ROADMAP</span>
            </div>

            {/* Bold Fluid Display Title (scales cleanly with clamp() from 28px at 320px to 58px desktop) */}
            <h1 className="fluid-hero-title mt-4 break-words font-display font-black leading-[1.06] tracking-[-0.03em] text-ink">
              <span data-hero-word className="inline-block italic text-[#D7263D]">
                AI
              </span>{' '}
              <span data-hero-word className="inline-block">
                Engineering &amp;
              </span>
              <span data-hero-word className="block">
                Applied AI
              </span>
            </h1>

            {/* Handwritten / Scripted Tagline with Crimson Brush Underline */}
            <p
              data-hero-quote
              className="mt-4 font-display text-lg font-extrabold italic tracking-tight text-ink sm:text-[1.45rem]"
            >
              Dream Big...{' '}
              <span className="relative inline-block px-0.5 text-[#D7263D]">
                Build Better...
                <svg
                  aria-hidden="true"
                  viewBox="0 0 180 14"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 10 Q 90 1 177 8"
                    fill="none"
                    stroke="#D7263D"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              Achieve More...
            </p>

            {/* Body Description (>=15px mobile readability) */}
            <p className="mt-5 max-w-[510px] text-[15px] font-medium leading-relaxed text-ink-muted sm:text-base">
              Turn your 6-month (24-week) AI Engineering plan into an interactive command center
              — tick weekly tasks, log LeetCode patterns, hit project milestones, and protect your
              daily study streak.
            </p>

            {/* Primary + Secondary CTAs (full-width & min-h-[52px] on mobile) */}
            <div
              data-hero-cta
              className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            >
              <Link
                to="/login"
                className="toy-pressable toy-pressable-red inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-ribbon-red px-6 py-3 text-base font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 sm:w-auto sm:text-sm"
              >
                <Rocket className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <a
                href="#demo"
                className="toy-pressable toy-pressable-outline inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-3 text-base font-bold text-ink hover:bg-month-1-tint dark:bg-[#19202e] dark:text-gray-100 sm:w-auto sm:text-sm"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-ink/25 dark:border-white/25">
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                </span>
                <span>See Interactive Demo</span>
              </a>
            </div>
          </div>

          {/* RIGHT COLUMN: Layer 2 (3D Artwork + Interactive HeroLogo3D + Waterfill Emblem) */}
          <div className="relative flex items-center justify-center pt-2 lg:col-span-6 lg:pt-0">
            <div className="absolute left-2 top-0 z-20 sm:left-4 sm:top-2">
              <HeroLogo3D
                size={isMobile ? 54 : 74}
                label="Interactive 3D AI Roadmap Emblem — tap to bounce"
              />
            </div>
            {/* Soft radial pink spotlight behind artwork (desktop/tablet full, subtle on mobile) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[240px] w-[240px] rounded-full sm:h-[380px] sm:w-[380px]"
              style={{
                background:
                  'radial-gradient(circle, rgba(244, 63, 94, 0.14) 0%, rgba(251, 146, 60, 0.06) 46%, transparent 72%)',
              }}
            />

            {/* Subtle pink orbital arc + 3 sparkles (4 floating elements total including artwork) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 540 340"
              className="pointer-events-none absolute inset-0 m-auto h-full w-full max-w-[560px] opacity-75"
              fill="none"
            >
              <ellipse
                cx="270"
                cy="185"
                rx="236"
                ry="88"
                transform="rotate(-8 270 185)"
                stroke="url(#orbitPinkGradImg)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="orbitPinkGradImg" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.1" />
                  <stop offset="35%" stopColor="#FB7185" stopOpacity="0.52" />
                  <stop offset="75%" stopColor="#F43F5E" stopOpacity="0.58" />
                  <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <path
                d="M482 40 L486 50 L496 54 L486 58 L482 68 L478 58 L468 54 L478 50 Z"
                fill="#FDA4AF"
              />
              <path
                d="M462 282 L465 289 L472 292 L465 295 L462 302 L459 295 L452 292 L459 289 Z"
                fill="#FDA4AF"
              />
            </svg>

            <motion.div
              data-hero-art-layer
              data-mouse-depth={lightMode ? undefined : '14'}
              animate={lightMode ? undefined : { y: [0, -6, 0] }}
              transition={lightMode ? undefined : { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 flex w-full justify-center"
            >
              <picture className="flex w-full justify-center">
                <source
                  srcSet="/images/hero-developer-3d-640.webp 640w, /images/hero-developer-3d.webp 960w"
                  sizes="(max-width: 640px) 360px, 580px"
                  type="image/webp"
                />
                <img
                  src="/images/hero-developer-3d.webp"
                  alt="3D illustration of a developer sitting on AI, DSA, and Full Stack Dev books with 6-Month Plan and Track Progress widgets"
                  width={960}
                  height={540}
                  {...({ fetchpriority: 'high' } as Record<string, string>)}
                  className="aspect-[16/9] h-auto w-full max-w-[320px] object-contain xs:max-w-[360px] sm:max-w-[500px] md:drop-shadow-[0_18px_36px_rgba(31,36,48,0.12)] lg:max-w-[580px]"
                  loading="eager"
                  decoding="async"
                />
              </picture>
            </motion.div>

            {/* Orbiting Motto + Scroll-driven Waterfill Logo badge */}
            <div className="absolute -bottom-2 right-2 z-20 rounded-full border-2 border-[#1F2430]/15 bg-white/92 p-1 shadow-[0_8px_20px_rgba(31,36,48,0.12)] dark:border-amber-400/40 dark:bg-[#141a29]/92 sm:bottom-1 sm:right-4">
              <OrbitText
                text="LEARN • BUILD • INNOVATE • GET PLACED"
                radius={isMobile ? 42 : 52}
                speed={16}
                fontSize={isMobile ? 7.5 : 8.5}
                colour="#D7263D"
                ariaLabel="Learn, Build, Innovate, Get Placed — hero mission progress"
                secondaryRing={{
                  text: '6 MONTHS • 24 WEEKS • AI',
                  radius: isMobile ? 31 : 38,
                  speed: 22,
                  direction: 'ccw',
                  fontSize: 6.5,
                  colour: '#D97706',
                }}
              >
                <WaterfillLogo
                  progress={Math.max(0.22, Math.min(1, heroScroll * 1.45 + 0.22))}
                  size={isMobile ? 34 : 42}
                  shape="logo"
                  month={1}
                  enableTilt={false}
                  label={`Hero scroll energy ${Math.round(Math.max(22, Math.min(100, heroScroll * 145 + 22)))}%`}
                />
              </OrbitText>
            </div>
          </div>
        </div>

        {/* Faint Pink Architectural Skyline Watermark Behind Horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto -mt-4 hidden max-w-4xl overflow-hidden opacity-[0.12] dark:opacity-[0.06] sm:-mt-6 sm:block"
        >
          <svg viewBox="0 0 900 95" className="h-14 w-full sm:h-20" fill="#E11D48">
            <path d="M0 95 V78 H36 V62 H54 V78 H78 V48 H94 V34 H116 V48 H134 V78 H168 V54 H196 V78 H222 V42 H242 V28 H258 V42 H282 V78 H312 V56 H356 V78 H382 V38 H406 V18 H420 V38 H444 V78 H482 V50 H528 V78 H566 V36 H598 V78 H632 V46 H654 V24 H670 V46 H692 V78 H736 V56 H778 V78 H816 V44 H848 V78 H900 V95 Z" />
          </svg>
        </div>

        {/* FULL-WIDTH 4-COLUMN HORIZONTAL STAT STRIP (chunky 3D comic card, lighter on mobile) */}
        <div className="toy-card-sticker toy-gloss-top relative z-20 mt-4 rounded-2xl bg-white px-2 py-3 dark:bg-[#151a26] sm:-mt-2 sm:rounded-3xl sm:px-6 sm:py-4">
          <div className="grid grid-cols-1 divide-y divide-poster-border/40 dark:divide-white/10 xs:grid-cols-2 xs:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {HERO_PILLS.map(({ Icon, iconBg, iconColor, title, subtitle }) => (
              <div
                key={title}
                className="flex items-center gap-3 px-3 py-2.5 sm:px-5"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                >
                  <Icon className={`h-5 w-5 ${iconColor}`} aria-hidden="true" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="truncate font-display text-sm font-black text-ink sm:text-base">
                    {title}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium text-ink-muted">
                    {subtitle}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
