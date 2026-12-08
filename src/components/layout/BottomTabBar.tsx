import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  FolderKanban,
  Home,
  LogOut,
  Map,
  Moon,
  MoreHorizontal,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { useInstallPrompt } from '@/hooks/usePwaInstall';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { updateUserSettings } from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';

const MAIN_TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/dsa', label: 'DSA', icon: Code2 },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
];

const MORE_LINKS = [
  { to: '/practice', label: 'Practice Finder', icon: Compass },
  { to: '/log', label: 'Study Log', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/resources', label: 'Resources', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function isTextInputElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select' || el.isContentEditable) return true;
  if (tag === 'input') {
    const type = (el as HTMLInputElement).type;
    return type !== 'checkbox' && type !== 'radio' && type !== 'range' && type !== 'button' && type !== 'submit';
  }
  return false;
}

export function BottomTabBar() {
  const reduced = usePrefersReducedMotion();
  const [moreOpen, setMoreOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [hiddenPath, setHiddenPath] = useState<string | null>(null);
  const lastScrollY = useRef(0);
  const blurTimer = useRef<number | null>(null);

  const { pathname } = useLocation();
  const scrollHidden = hiddenPath === pathname;
  const { user, profile, logout } = useAuth();
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const setCommandPaletteOpen = useRoadmapStore((s) => s.setCommandPaletteOpen);

  const isHomeRoute = pathname === '/' || pathname === '/app' || pathname === '/dashboard';
  const isMoreActive = MORE_LINKS.some((l) => pathname.startsWith(l.to));
  const isDark = profile?.theme === 'dark';

  const handleToggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      window.localStorage.setItem('ai-roadmap-theme', next);
    } catch {
      // Ignore storage errors
    }
    if (user) {
      void updateUserSettings(user.uid, { theme: next });
    }
  };

  // Hide bar when mobile on-screen keyboard opens (input focus / visualViewport shrink)
  useEffect(() => {
    const baselineHeightRef = { value: window.innerHeight };

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 768) return;
      if (isTextInputElement(e.target)) {
        if (blurTimer.current) {
          window.clearTimeout(blurTimer.current);
          blurTimer.current = null;
        }
        setKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      if (blurTimer.current) window.clearTimeout(blurTimer.current);
      blurTimer.current = window.setTimeout(() => {
        if (!isTextInputElement(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 90);
    };

    const onViewportResize = () => {
      if (window.innerWidth >= 768) {
        setKeyboardOpen(false);
        return;
      }
      const vvHeight = window.visualViewport?.height ?? window.innerHeight;
      if (vvHeight > baselineHeightRef.value) {
        baselineHeightRef.value = vvHeight;
      }
      const shrunkForKeyboard = baselineHeightRef.value - vvHeight > 140;
      if (shrunkForKeyboard) {
        setKeyboardOpen(true);
      } else if (!isTextInputElement(document.activeElement)) {
        setKeyboardOpen(false);
      }
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.visualViewport?.addEventListener('resize', onViewportResize);

    return () => {
      if (blurTimer.current) window.clearTimeout(blurTimer.current);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.visualViewport?.removeEventListener('resize', onViewportResize);
    };
  }, []);

  // Optional hide on scroll down / show on scroll up
  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      if (y < 60) {
        setHiddenPath(null);
      } else if (delta > 12) {
        setHiddenPath(pathname);
      } else if (delta < -8) {
        setHiddenPath(null);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const hideBar = !moreOpen && (keyboardOpen || scrollHidden);

  return (
    <>
      <BottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More & Quick Tools"
        description="Jump to analytics, resources, study tools, or theme."
      >
        <div className="space-y-1.5">
          {user && (
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setBriefingOpen(true);
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-[#F8DC88] bg-month-2-tint/85 px-3.5 py-2.5 text-sm font-bold text-ink transition-colors hover:brightness-95"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>Today&apos;s Plan (Daily Briefing)</span>
            </button>
          )}

          {user && (
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setCommandPaletteOpen(true);
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-poster-border/70 bg-poster-pink/60 px-3.5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-month-1-tint"
            >
              <Search className="h-4 w-4 shrink-0 text-brand-red" aria-hidden="true" />
              <span>Quick Jump Search</span>
            </button>
          )}

          <div className="my-2 border-t border-black/5 pt-2 dark:border-white/10">
            {MORE_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-month-1-tint text-brand-red-deep'
                      : 'text-ink hover:bg-gray-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-black/5 pt-2 dark:border-white/10">
            <MoreInstallAction onClose={() => setMoreOpen(false)} />

            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-gray-100"
            >
              <span className="inline-flex items-center gap-3">
                {isDark ? (
                  <Sun className="h-4 w-4 text-brand-gold" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                )}
                <span>Theme: {isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </span>
              <span className="rounded-full border border-poster-border px-2.5 py-0.5 text-xs font-bold text-brand-red-deep">
                Switch
              </span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void logout();
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-brand-red-deep hover:bg-month-1-tint"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </BottomSheet>

      <nav
        aria-label="Mobile navigation"
        aria-hidden={hideBar || undefined}
        className={`fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#1F2430]/20 bg-white/95 pb-safe-bottom backdrop-blur-md transition-transform duration-200 dark:border-red-400/25 dark:bg-[#111726]/95 md:hidden ${
          hideBar ? 'pointer-events-none translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="grid h-16 grid-cols-5 items-center px-1 landscape:h-12 sm:h-16">
          {MAIN_TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) => {
                const active = isActive || (to === '/' && isHomeRoute);
                return `relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition-[color,transform,opacity] active:scale-[0.95] active:opacity-85 ${
                  active ? '-translate-y-0.5 text-white' : 'text-ink-muted hover:text-ink'
                }`;
              }}
            >
              {({ isActive }) => {
                const active = isActive || (to === '/' && isHomeRoute);
                return (
                  <>
                    {active && !moreOpen && (
                      <motion.span
                        layoutId="bottom-tab-pill"
                        transition={
                          reduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-x-1 inset-y-1 rounded-xl border-2 border-[#1F2430] bg-ribbon-red shadow-[inset_0_1.5px_0_rgba(255,255,255,0.42),0_3px_0_#8E0D22] dark:border-amber-400/75 dark:shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_3px_0_#070b16]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 h-5 w-5" aria-hidden="true" />
                    <span className="relative z-10 landscape:hidden sm:inline">{label}</span>
                  </>
                );
              }}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition-[color,transform,opacity] active:scale-[0.95] active:opacity-85 ${
              moreOpen || isMoreActive ? '-translate-y-0.5 text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {(moreOpen || isMoreActive) && (
              <motion.span
                layoutId="bottom-tab-pill"
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-x-1 inset-y-1 rounded-xl border-2 border-[#1F2430] bg-ribbon-red shadow-[inset_0_1.5px_0_rgba(255,255,255,0.42),0_3px_0_#8E0D22] dark:border-amber-400/75 dark:shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_3px_0_#070b16]"
                aria-hidden="true"
              />
            )}
            <MoreHorizontal className="relative z-10 h-5 w-5" aria-hidden="true" />
            <span className="relative z-10 landscape:hidden sm:inline">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

function MoreInstallAction({ onClose }: { onClose: () => void }) {
  const { canInstall, isInstalled, isIOS, installing, promptInstall } = useInstallPrompt();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
        <span className="inline-flex min-w-0 items-center gap-3">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">App Installed</span>
        </span>
        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold">
          Active
        </span>
      </div>
    );
  }

  if (canInstall) {
    return (
      <button
        type="button"
        disabled={installing}
        onClick={() => {
          void promptInstall();
          onClose();
        }}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl bg-month-1-tint/70 px-3.5 py-2.5 text-sm font-semibold text-brand-red-deep hover:bg-month-1-tint disabled:opacity-60"
      >
        <span className="inline-flex min-w-0 items-center gap-3">
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </span>
        <span className="shrink-0 rounded-full border border-brand-red/30 px-2.5 py-0.5 text-xs font-bold">
          {installing ? 'Opening…' : 'Install'}
        </span>
      </button>
    );
  }

  return (
    <div className="rounded-xl">
      <button
        type="button"
        aria-expanded={showGuide}
        onClick={() => setShowGuide((prev) => !prev)}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-gray-100 dark:hover:bg-white/10"
      >
        <span className="inline-flex min-w-0 items-center gap-3">
          <Smartphone className="h-4 w-4 shrink-0 text-brand-red" aria-hidden="true" />
          <span>Install App</span>
        </span>
        <span className="shrink-0 rounded-full border border-poster-border px-2.5 py-0.5 text-xs font-bold text-ink-muted">
          {showGuide ? 'Hide' : 'Guide'}
        </span>
      </button>
      {showGuide && (
        <div className="mx-3.5 mb-2 rounded-lg border border-poster-border/70 bg-surface-soft/80 p-2.5 text-xs leading-relaxed text-ink-muted dark:border-white/10 dark:bg-white/[0.04]">
          {isIOS ? (
            <p>
              Tap Safari&apos;s <strong className="text-ink">Share → Add to Home Screen</strong>.
            </p>
          ) : (
            <p>
              Tap Chrome menu <strong className="text-ink">(⋮) → Install app / Add to Home screen</strong>.
            </p>
          )}
          <NavLink
            to="/settings"
            onClick={onClose}
            className="mt-1.5 inline-block font-semibold text-brand-red hover:underline"
          >
            Open Settings → Install App
          </NavLink>
        </div>
      )}
    </div>
  );
}
