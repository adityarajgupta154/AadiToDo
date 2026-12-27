// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LBBCFGSLEE
import { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { ArrowRight, Calendar, Home, Moon, Play, Star, Sun, User } from 'lucide-react';
import { EmblemA } from '@/components/layout/EmblemA';
import { InstallPwaBanner } from '@/components/notifications/InstallPwaBanner';
import { Skeleton } from '@/components/ui';
import { LandingHero } from '@/features/landing/components/LandingHero';

const PushRevealGoals = lazyWithRetry(() =>
  import('@/features/landing/components/PushRevealGoals').then((m) => ({
    default: m.PushRevealGoals,
  }))
);
const PinnedStorySection = lazyWithRetry(() =>
  import('@/features/landing/components/PinnedStorySection').then((m) => ({
    default: m.PinnedStorySection,
  }))
);
const PinnedMonthsSection = lazyWithRetry(() =>
  import('@/features/landing/components/PinnedMonthsSection').then((m) => ({
    default: m.PinnedMonthsSection,
  }))
);
const PourCareerGlassSection = lazyWithRetry(() =>
  import('@/features/landing/components/PourCareerGlassSection').then((m) => ({
    default: m.PourCareerGlassSection,
  }))
);
const ScrollDemoSection = lazyWithRetry(() =>
  import('@/features/landing/components/ScrollDemoSection').then((m) => ({
    default: m.ScrollDemoSection,
  }))
);
const LandingFeaturesSection = lazyWithRetry(() =>
  import('@/features/landing/components/LandingStatsAndFeatures').then((m) => ({
    default: m.LandingFeaturesSection,
  }))
);
const HorizontalRoadmapSection = lazyWithRetry(() =>
  import('@/features/landing/components/HorizontalRoadmapSection').then((m) => ({
    default: m.HorizontalRoadmapSection,
  }))
);
const LandingFinalCtaSection = lazyWithRetry(() =>
  import('@/features/landing/components/LandingStatsAndFeatures').then((m) => ({
    default: m.LandingFinalCtaSection,
  }))
);

function SectionFallback() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-16 sm:px-6" aria-hidden="true">
      <Skeleton variant="rect" className="h-32 rounded-2xl" />
      <Skeleton variant="rect" className="h-48 rounded-2xl" />
    </div>
  );
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeNav, setActiveNav] = useState<'home' | 'roadmap' | 'demo' | 'features'>('home');
  const [navCompact, setNavCompact] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [nearFooterCta, setNearFooterCta] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('ai-roadmap-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const scrollToHash = (id: string) => {
    if (id === 'home' || id === 'roadmap' || id === 'demo' || id === 'features') {
      setActiveNav(id);
    }
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleRootClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const hash = anchor.getAttribute('href');
    if (!hash || hash === '#') return;
    e.preventDefault();
    scrollToHash(hash.slice(1));
  };

  // Single passive scroll listener for navbar shrink, top hairline progress, active pill, and bottom bar clearance
  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      setNavCompact(y > 36);

      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.max(0, Math.min(1, y / docH)));

      const ctaEl = document.getElementById('cta');
      if (ctaEl) {
        setNearFooterCta(ctaEl.getBoundingClientRect().top < window.innerHeight + 40);
      }

      const sectionIds = ['features', 'demo', 'roadmap'] as const;
      let matched: 'home' | 'roadmap' | 'demo' | 'features' = 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 180) {
          matched = id;
          break;
        }
      }
      setActiveNav(matched);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      onClick={handleRootClick}
      className="notebook-desk-bg min-h-dvh-fallback relative text-nb-ink"
      style={{ overflowX: 'clip' }}
    >
      {/* 3px Top Ink Scroll Progress Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[3px] bg-transparent"
      >
        <div
          className="h-full origin-left bg-nb-red transition-transform duration-75"
          style={{ transform: `scaleX(${scrollPct})` }}
        />
      </div>

      {/* 1. Sticky Navbar with reserved layout height (never overlaps Hero content) */}
      <header className="sticky top-0 z-40 border-b border-nb-line bg-nb-paper transition-[padding] duration-200">
        <div
          className={`mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 transition-all duration-200 ${
            navCompact ? 'h-[58px]' : 'h-[68px]'
          }`}
        >
          <Link
            to="/"
            className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-2 focus-visible:outline-none xs:gap-2.5 md:flex-none"
          >
            <EmblemA size={32} variant="on-light" className="shrink-0 sm:h-[34px] sm:w-[34px]" />
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-extrabold leading-tight tracking-tight text-ink sm:text-base">
                AI Roadmap
              </span>
              <span className="block truncate text-[10px] font-medium leading-tight text-ink-muted md:hidden lg:block lg:text-[11px]">
                24-Week Mission Control
              </span>
            </div>
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-1 text-xs font-semibold md:flex lg:gap-1.5"
          >
            {[
              { id: 'home' as const, href: '#home', label: 'Home', Icon: Home },
              { id: 'roadmap' as const, href: '#roadmap', label: '6-Month Plan', Icon: Calendar },
              { id: 'demo' as const, href: '#demo', label: 'Live Demo', Icon: Play },
              { id: 'features' as const, href: '#features', label: 'Features', Icon: Star },
            ].map(({ id, href, label, Icon }) => {
              const isActive = activeNav === id;
              return (
                <a
                  key={id}
                  href={href}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl py-2 transition-colors md:px-2.5 lg:px-3.5 ${
                    isActive
                      ? 'toy-chip border-[#1F2430] bg-ribbon-red font-bold text-white dark:border-amber-400/75'
                      : 'text-ink-muted hover:bg-poster-pink/60 hover:text-brand-red dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="toy-pressable toy-pressable-outline flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-white text-ink hover:bg-month-1-tint dark:bg-[#1B2440] dark:text-gray-100"
            >
              {isDark ? <Sun className="h-4 w-4 text-brand-gold" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/login"
              className="toy-pressable toy-pressable-red inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-ribbon-red px-3 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 sm:px-4"
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sign In</span>
              <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 xs:inline" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Normal Document Flow: 9 Distinct Isolated Sections (zero nested PushStack or conflicting GSAP pins) */}
      <main className="relative z-10">
        {/* 2. Hero */}
        <LandingHero />

        <Suspense fallback={<SectionFallback />}>
          {/* 3. Why / Value Pillars */}
          <PushRevealGoals />

          {/* 4. Pinned Growth Words (Learn / Build / Innovate / Get Placed) */}
          <PinnedStorySection />

          {/* 5. 6-Month Plan Sticky Push-Reveal Deck */}
          <PinnedMonthsSection />

          {/* 6. Pour Scroll Career Glass */}
          <PourCareerGlassSection />

          {/* 7. Interactive Product Walkthrough */}
          <ScrollDemoSection />

          {/* 8. Metrics & Command Center Features Grid */}
          <LandingFeaturesSection />

          {/* 9. Full 24-Week Panorama */}
          <HorizontalRoadmapSection />

          {/* 10. Final CTA & Footer Banner */}
          <LandingFinalCtaSection />
        </Suspense>
      </main>

      {/* Dismissible Mobile Install App banner (hidden when near Final CTA / Footer) */}
      {!nearFooterCta && (
        <InstallPwaBanner className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-4 right-4 z-40 mx-auto max-w-md shadow-[0_12px_32px_rgba(215,38,61,0.18)]" />
      )}
    </div>
  );
}
