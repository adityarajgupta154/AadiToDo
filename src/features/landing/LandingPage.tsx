import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Home, Moon, Play, Star, Sun, User } from 'lucide-react';
import { EmblemA } from '@/components/layout/EmblemA';
import { InstallPwaBanner } from '@/components/notifications/InstallPwaBanner';
import { Skeleton } from '@/components/ui';
import { LandingHero } from '@/features/landing/components/LandingHero';
import { isEffectiveReducedMotion } from '@/utils/motion';

const PushRevealGoals = lazy(() =>
  import('@/features/landing/components/PushRevealGoals').then((m) => ({
    default: m.PushRevealGoals,
  }))
);
const PinnedMonthsSection = lazy(() =>
  import('@/features/landing/components/PinnedMonthsSection').then((m) => ({
    default: m.PinnedMonthsSection,
  }))
);
const ScrollDemoSection = lazy(() =>
  import('@/features/landing/components/ScrollDemoSection').then((m) => ({
    default: m.ScrollDemoSection,
  }))
);
const HorizontalRoadmapSection = lazy(() =>
  import('@/features/landing/components/HorizontalRoadmapSection').then((m) => ({
    default: m.HorizontalRoadmapSection,
  }))
);
const LandingStatsAndFeatures = lazy(() =>
  import('@/features/landing/components/LandingStatsAndFeatures').then((m) => ({
    default: m.LandingStatsAndFeatures,
  }))
);

function SectionsMountedNotifier({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

function BelowFoldFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6" aria-hidden="true">
      <Skeleton variant="rect" className="h-36 rounded-2xl" />
      <Skeleton variant="rect" className="h-56 rounded-2xl" />
    </div>
  );
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<import('lenis').default | null>(null);

  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [demoStep, setDemoStep] = useState(0);
  const [activeNav, setActiveNav] = useState<'home' | 'roadmap' | 'demo' | 'features'>('home');
  const [belowFoldReady, setBelowFoldReady] = useState(false);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const handleSectionsReady = useCallback(() => setBelowFoldReady(true), []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('ai-roadmap-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const scrollToHash = (id: string) => {
    if (id === 'home' || id === 'roadmap' || id === 'demo' || id === 'features') {
      setActiveNav(id);
    }
    if (id === 'home') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0);
        return;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -80 });
      return;
    }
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

  // Observe hero CTA visibility to reveal mobile sticky "Get Started" bar only after the hero
  useEffect(() => {
    const root = rootRef.current;
    const ctaEl = root?.querySelector<HTMLElement>('[data-hero-cta]');
    if (!ctaEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setShowStickyCta(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(ctaEl);
    return () => observer.disconnect();
  }, []);

  // Load GSAP/ScrollTrigger/Lenis asynchronously after first paint (skipping completely for reduced-motion)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const populateCountersStatically = () => {
      const counters = root.querySelectorAll<HTMLElement>('[data-count-target]');
      counters.forEach((el) => {
        const target = el.dataset.countTarget || '0';
        const suffix = el.dataset.countSuffix || '';
        el.textContent = `${target}${suffix}`;
      });
    };

    if (isEffectiveReducedMotion()) {
      populateCountersStatically();
      return;
    }

    let cancelled = false;
    let revertMm: (() => void) | undefined;
    let cleanupRefresh: (() => void) | undefined;

    void (async () => {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });

      const refreshSafe = () => {
        if (!cancelled) ScrollTrigger.refresh();
      };
      void document.fonts?.ready?.then(refreshSafe).catch(() => {});
      const pendingImages = Array.from(root.querySelectorAll('img')).filter((img) => !img.complete);
      pendingImages.forEach((img) => img.addEventListener('load', refreshSafe, { once: true }));
      cleanupRefresh = () => {
        pendingImages.forEach((img) => img.removeEventListener('load', refreshSafe));
      };

      const mm = gsap.matchMedia();
      revertMm = () => mm.revert();

      const animateWithTempWillChange = (
        targets: HTMLElement | HTMLElement[],
        vars: Parameters<typeof gsap.from>[1]
      ) => {
      const nodes = Array.isArray(targets) ? targets : [targets];
      if (nodes.length === 0) return;
      gsap.from(nodes, {
        ...vars,
        onStart: () => {
          nodes.forEach((el) => {
            el.style.willChange = 'transform, opacity';
          });
        },
        onComplete: () => {
          nodes.forEach((el) => {
            el.style.willChange = 'auto';
          });
        },
        clearProps: 'transform,willChange',
      });
    };

    const setupCounters = () => {
      const statsSection = root.querySelector<HTMLElement>('[data-stats-section]');
      const counters = gsap.utils.toArray<HTMLElement>('[data-count-target]', root);
      if (!statsSection || counters.length === 0) return;

      counters.forEach((el) => {
        const target = Number(el.dataset.countTarget || '0');
        const suffix = el.dataset.countSuffix || '';
        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: target,
          duration: 1.2,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: statsSection,
            start: 'top 86%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(proxy.val)}${suffix}`;
          },
        });
      });
    };

    const setupProgressBar = () => {
      if (!progressBarRef.current) return;
      gsap.fromTo(
        progressBarRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      );
    };

    const setupHeroParallax = (bgOffset: number, artOffset: number) => {
      const heroSection = root.querySelector<HTMLElement>('[data-push-section="hero"]');
      const bgLayer = root.querySelector<HTMLElement>('[data-hero-bg-layer]');
      const artLayer = root.querySelector<HTMLElement>('[data-hero-art-layer]');
      if (!heroSection) return;

      if (bgLayer) {
        gsap.to(bgLayer, {
          y: bgOffset,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });
      }
      if (artLayer) {
        gsap.to(artLayer, {
          y: artOffset,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });
      }
    };

    const setupPushGoals = (scaleFrom: number, duration: number) => {
      const pushCards = gsap.utils.toArray<HTMLElement>('[data-push-card]', root);
      if (pushCards.length === 0) return;
      pushCards.forEach((card, idx) => {
        animateWithTempWillChange(card, {
          scale: scaleFrom,
          y: 14,
          opacity: 0,
          duration,
          delay: idx * 0.05,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 90%',
            once: true,
          },
        });
      });
    };

    const setupMonthCardsReveal = (yOffset: number, duration: number) => {
      gsap.utils.toArray<HTMLElement>('[data-month-card]', root).forEach((card) => {
        animateWithTempWillChange(card, {
          y: yOffset,
          opacity: 0,
          duration,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            once: true,
          },
        });
      });
    };

    const setupDesktopShared = (enableColumnPin: boolean) => {
      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      setupProgressBar();

      const heroWords = gsap.utils.toArray<HTMLElement>('[data-hero-word]', root);
      if (heroWords.length > 0) {
        animateWithTempWillChange(heroWords, {
          y: 30,
          opacity: 0,
          duration: 0.7,
          stagger: 0.09,
          ease: 'power3.out',
        });
      }

      const heroQuote = root.querySelector<HTMLElement>('[data-hero-quote]');
      if (heroQuote) {
        animateWithTempWillChange(heroQuote, {
          x: -18,
          opacity: 0,
          duration: 0.75,
          delay: 0.3,
          ease: 'power3.out',
        });
      }

      setupHeroParallax(36, -28);
      setupPushGoals(0.96, 0.5);

      const heroSection = root.querySelector<HTMLElement>('[data-push-section="hero"]');
      let removeMouseListeners: (() => void) | undefined;
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const glowEl = cursorGlowRef.current;
        const glowX = glowEl ? gsap.quickTo(glowEl, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
        const glowY = glowEl ? gsap.quickTo(glowEl, 'y', { duration: 0.35, ease: 'power3.out' }) : null;

        const mouseNodes = gsap.utils.toArray<HTMLElement>('[data-mouse-depth]', root).map((el) => ({
          depth: Number(el.dataset.mouseDepth || '12'),
          xTo: gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power2.out' }),
          yTo: gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power2.out' }),
        }));

        const handlePointerMove = (e: MouseEvent) => {
          if (glowEl && glowX && glowY) {
            glowEl.style.opacity = '1';
            glowX(e.clientX - 180);
            glowY(e.clientY - 180);
          }

          if (heroSection && window.scrollY < heroSection.offsetHeight + 120) {
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            for (const item of mouseNodes) {
              item.xTo(nx * item.depth);
              item.yTo(ny * item.depth);
            }
          }
        };

        const handlePointerLeave = () => {
          if (glowEl) glowEl.style.opacity = '0';
          for (const item of mouseNodes) {
            item.xTo(0);
            item.yTo(0);
          }
        };

        window.addEventListener('mousemove', handlePointerMove, { passive: true });
        document.addEventListener('mouseleave', handlePointerLeave);
        removeMouseListeners = () => {
          window.removeEventListener('mousemove', handlePointerMove);
          document.removeEventListener('mouseleave', handlePointerLeave);
        };
      }

      const cardsWrap = root.querySelector<HTMLElement>('[data-month-cards]');
      const pinnedHeading = root.querySelector<HTMLElement>('[data-pinned-heading]');
      if (cardsWrap) {
        ScrollTrigger.create({
          trigger: cardsWrap,
          start: 'top 96px',
          end: () =>
            pinnedHeading
              ? `+=${Math.max(120, cardsWrap.offsetHeight - pinnedHeading.offsetHeight)}`
              : 'bottom center',
          pin: enableColumnPin && pinnedHeading ? pinnedHeading : false,
          pinSpacing: false,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(3, Math.floor(self.progress * 3.99));
            setActivePillarIdx((prev) => (prev === idx ? prev : idx));
          },
        });
      }

      setupMonthCardsReveal(24, 0.5);

      const demoPin = root.querySelector<HTMLElement>('[data-demo-pin]');
      if (demoPin) {
        ScrollTrigger.create({
          trigger: demoPin,
          start: 'top 72px',
          end: '+=780',
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const step = Math.min(3, Math.floor(self.progress * 3.99));
            setDemoStep((prev) => (prev === step ? prev : step));
          },
        });
      }

      const horizPin = root.querySelector<HTMLElement>('[data-horizontal-pin]');
      const horizTrack = root.querySelector<HTMLElement>('[data-horizontal-track]');
      const horizLine = root.querySelector<HTMLElement>('[data-horizontal-line]');
      if (horizPin && horizTrack) {
        const getScrollWidth = () =>
          Math.max(0, horizTrack.scrollWidth - horizPin.clientWidth + 48);

        gsap.to(horizTrack, {
          x: () => -getScrollWidth(),
          ease: 'none',
          scrollTrigger: {
            trigger: horizPin,
            start: 'top 72px',
            end: () => `+=${Math.max(520, getScrollWidth())}`,
            pin: true,
            scrub: 0.45,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        if (horizLine) {
          gsap.fromTo(
            horizLine,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: horizPin,
                start: 'top 72px',
                end: () => `+=${Math.max(520, getScrollWidth())}`,
                scrub: 0.45,
                invalidateOnRefresh: true,
              },
            }
          );
        }
      }

      setupCounters();
      ScrollTrigger.refresh();

      return () => {
        removeMouseListeners?.();
        gsap.ticker.remove(onTick);
        lenis.destroy();
        lenisRef.current = null;
      };
    };

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () =>
      setupDesktopShared(true)
    );

    mm.add('(min-width: 768px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)', () =>
      setupDesktopShared(false)
    );

    // Lighter mobile animations below 768px (2-layer scroll parallax, no pin scroll-traps, no Lenis)
    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      setupProgressBar();

      const heroWords = gsap.utils.toArray<HTMLElement>('[data-hero-word]', root);
      if (heroWords.length > 0) {
        animateWithTempWillChange(heroWords, {
          y: 14,
          opacity: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power2.out',
        });
      }

      setupHeroParallax(24, -18);
      setupPushGoals(0.96, 0.42);

      const cardsWrap = root.querySelector<HTMLElement>('[data-month-cards]');
      if (cardsWrap) {
        ScrollTrigger.create({
          trigger: cardsWrap,
          start: 'top 55%',
          end: 'bottom 45%',
          onUpdate: (self) => {
            const idx = Math.min(3, Math.floor(self.progress * 3.99));
            setActivePillarIdx((prev) => (prev === idx ? prev : idx));
          },
        });
      }

      setupMonthCardsReveal(16, 0.4);

      const demoPin = root.querySelector<HTMLElement>('[data-demo-pin]');
      if (demoPin) {
        ScrollTrigger.create({
          trigger: demoPin,
          start: 'top 62%',
          end: 'bottom 42%',
          onUpdate: (self) => {
            const step = Math.min(3, Math.floor(self.progress * 3.99));
            setDemoStep((prev) => (prev === step ? prev : step));
          },
        });
      }

      setupCounters();
      ScrollTrigger.refresh();
    });

    // Reduced motion: static readable layout, immediate final counter values
    mm.add('(prefers-reduced-motion: reduce)', () => {
      populateCountersStatically();
    });
    })();

    return () => {
      cancelled = true;
      cleanupRefresh?.();
      revertMm?.();
    };
  }, [belowFoldReady]);

  return (
    <div
      ref={rootRef}
      onClick={handleRootClick}
      className="min-h-dvh-fallback relative bg-gradient-to-b from-[#FDF5F7] via-[#FFFFFF] to-[#FFF6F8] text-ink dark:from-[#120F17] dark:via-[#0E1118] dark:to-[#120F17]"
      style={{ overflowX: 'clip' }}
    >
      {/* Top scroll progress indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-1 bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-gradient-to-r from-brand-red via-brand-gold to-month-4"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Desktop subtle warm cursor aura */}
      <div
        ref={cursorGlowRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-10 hidden h-[360px] w-[360px] rounded-full opacity-0 transition-opacity duration-300 md:block"
        style={{
          background:
            'radial-gradient(circle, rgba(215, 38, 61, 0.08) 0%, rgba(245, 179, 1, 0.04) 45%, transparent 72%)',
        }}
      />

      {/* Floating Pill Navbar */}
      <header className="sticky top-2 z-40 mx-auto max-w-6xl px-3 pt-safe-top xs:px-4 sm:top-3 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-2 rounded-2xl border border-poster-border/70 bg-white px-3 shadow-[0_10px_30px_rgba(215,38,61,0.07)] dark:border-white/10 dark:bg-[#151a26] sm:h-16 sm:gap-3 sm:px-5 md:bg-white/95 md:backdrop-blur-md dark:md:bg-[#151a26]/95">
          <Link to="/" className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-2 focus-visible:outline-none xs:gap-2.5 md:flex-none">
            <EmblemA size={32} variant="on-light" className="shrink-0 sm:h-[34px] sm:w-[34px]" />
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-extrabold leading-tight tracking-tight text-ink sm:text-base">
                AI Roadmap
              </span>
              <span className="block truncate text-[10px] font-medium leading-tight text-ink-muted sm:text-[11px]">
                24-Week Mission Control
              </span>
            </div>
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-1.5 text-xs font-semibold md:flex"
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition-colors ${
                    isActive
                      ? 'bg-[#FFF0F3] font-bold text-[#D7263D] dark:bg-brand-red/20 dark:text-[#FF8FA3]'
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
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-poster-border/80 bg-white text-ink shadow-sm transition-colors hover:bg-month-1-tint dark:border-white/15 dark:bg-[#19202e] dark:text-gray-100"
            >
              {isDark ? <Sun className="h-4 w-4 text-brand-gold" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/login"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#D7263D] to-[#EB2144] px-3 text-xs font-bold text-white shadow-[0_6px_16px_rgba(215,38,61,0.3)] transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 sm:px-4"
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sign In</span>
              <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 xs:inline" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-20">
        <LandingHero />
        <Suspense fallback={<BelowFoldFallback />}>
          <PushRevealGoals />
          <PinnedMonthsSection activePillarIdx={activePillarIdx} />
          <ScrollDemoSection demoStep={demoStep} onSelectStep={setDemoStep} />
          <HorizontalRoadmapSection />
          <LandingStatsAndFeatures />
          <SectionsMountedNotifier onReady={handleSectionsReady} />
        </Suspense>
      </main>

      {/* Mobile dismissible Install App banner (hidden when sticky hero CTA is active or desktop/installed) */}
      {!showStickyCta && (
        <InstallPwaBanner className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-4 right-4 z-40 mx-auto max-w-md shadow-[0_12px_32px_rgba(215,38,61,0.18)]" />
      )}

      {/* Mobile sticky bottom CTA bar appearing only after hero scrolls past */}
      {showStickyCta && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-poster-border/80 bg-white/95 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.1)] dark:border-white/10 dark:bg-[#151a26]/95 md:hidden">
          <Link
            to="/login"
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#D7263D] to-[#EF2346] px-5 text-base font-bold text-white shadow-[0_8px_20px_rgba(215,38,61,0.3)] active:scale-[0.99]"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
