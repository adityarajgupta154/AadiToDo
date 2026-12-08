import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Code2,
  Compass,
  FolderKanban,
  Home,
  LogIn,
  LogOut,
  Map,
  Moon,
  Search,
  Settings,
  Sparkles,
  Square,
  Sun,
  WifiOff,
} from 'lucide-react';
import { XpLevelBar } from '@/components/gamification/XpLevelBar';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { useAuth } from '@/features/auth/useAuth';
import { useAppMode } from '@/hooks/useAppMode';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useIsMobile } from '@/hooks/useResponsive';
import { updateUserSettings } from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { EmblemA } from './EmblemA';

const PRIMARY_LINKS = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/dsa', label: 'DSA', icon: Code2 },
  { to: '/practice', label: 'Practice', icon: Compass },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/log', label: 'Study Log', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/resources', label: 'Resources', icon: BookOpen },
];

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return hrs > 0
    ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TopNav() {
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const isHomeRoute = pathname === '/' || pathname === '/app' || pathname === '/dashboard';
  const isAppMode = useAppMode();
  const isMobile = useIsMobile();
  const { connected } = useNetworkStatus();
  const { user, profile, logout } = useAuth();

  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const setCommandPaletteOpen = useRoadmapStore((s) => s.setCommandPaletteOpen);
  const focusStartedAt = useRoadmapStore((s) => s.focusTimerStartedAt);
  const stopFocusTimer = useRoadmapStore((s) => s.stopFocusTimer);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!focusStartedAt) return;
    const syncElapsed = () => setElapsedMs(Date.now() - focusStartedAt);
    const immediate = window.setTimeout(syncElapsed, 0);
    const id = window.setInterval(syncElapsed, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(id);
    };
  }, [focusStartedAt]);

  const isDark = profile?.theme === 'dark';

  const handleToggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    window.localStorage.setItem('ai-roadmap-theme', next);
    if (user) {
      void updateUserSettings(user.uid, { theme: next });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b-2 pt-safe-top transition-[background-color,box-shadow,border-color] duration-200 ${
        scrolled
          ? 'border-[#1F2430]/20 bg-white/95 shadow-sm backdrop-blur-lg dark:border-red-400/25 dark:bg-[#111726]/95'
          : 'border-[#1F2430]/12 bg-white/90 backdrop-blur-md dark:border-red-400/20 dark:bg-[#111726]/90'
      }`}
    >
      {/* Mobile Top Bar (< md, compact app bar in standalone app mode, 56px -> 48px on scroll otherwise) */}
      <div
        className={`flex items-center justify-between gap-2 px-4 transition-[height] duration-200 md:hidden ${
          isAppMode || scrolled ? 'h-12' : 'h-14'
        }`}
      >
        <Link
          to="/"
          className="flex min-h-[44px] items-center gap-2 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60"
        >
          <EmblemA size={scrolled ? 26 : 28} variant="on-light" />
          <span className="font-display text-sm font-extrabold italic tracking-tight text-ink">
            <span className="text-brand-red">AI</span> Roadmap
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {!connected && (
            <span
              role="status"
              title="Offline mode active — cached data & local persistence ready"
              className="inline-flex items-center gap-1 rounded-full border border-[#F8DC88] bg-month-2-tint px-2 py-0.5 text-[10.5px] font-bold text-[#92400E]"
            >
              <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Offline</span>
            </span>
          )}
          {focusStartedAt && (
            <button
              type="button"
              onClick={stopFocusTimer}
              title="Stop focus timer"
              aria-label={`Stop focus timer (${formatElapsed(elapsedMs)})`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#B7E4BC] bg-month-5-tint px-2.5 py-1 text-xs font-bold tabular-nums text-[#153620]"
            >
              <span>{formatElapsed(elapsedMs)}</span>
              <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Search commands and pages"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-gray-100 hover:text-ink"
            >
              <Search className="h-4 w-4 text-brand-red" aria-hidden="true" />
            </button>
          )}
          {isMobile && <NotificationBell />}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-gray-100 hover:text-ink"
          >
            {isDark ? <Sun className="h-4 w-4 text-brand-gold" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Tablet (md: icons-only) & Desktop (lg+: labels + icons) Top Bar */}
      <div
        className={`mx-auto hidden max-w-[1280px] items-center justify-between gap-2 px-4 transition-[height] duration-200 md:flex md:px-6 lg:px-8 ${
          scrolled ? 'h-14' : 'h-16'
        }`}
      >
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60"
        >
          <EmblemA size={scrolled ? 28 : 32} variant="on-light" />
          <div className="leading-tight">
            <span className="font-display text-base font-extrabold italic tracking-tight text-ink">
              <span className="text-brand-red">AI</span> Roadmap
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-ink-muted lg:block">
              24-Week Tracker
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="flex min-w-0 items-center gap-0.5 xl:gap-1">
          {PRIMARY_LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              aria-label={label}
              className={({ isActive }) => {
                const active = isActive || (to === '/' && isHomeRoute);
                return `relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60 lg:min-w-0 lg:px-2 xl:px-2.5 ${
                  active
                    ? 'text-white'
                    : 'text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep'
                }`;
              }}
            >
              {({ isActive }) => {
                const active = isActive || (to === '/' && isHomeRoute);
                return (
                  <>
                    {active && (
                      <motion.span
                        layoutId="top-nav-active-pill"
                        transition={
                          reduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-xl border-2 border-[#1F2430] bg-ribbon-red shadow-[inset_0_2px_0_rgba(255,255,255,0.42),0_4px_0_#8E0D22] dark:border-amber-400/75 dark:shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_4px_0_#070b16]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
                    <span className="relative z-10 hidden lg:inline">{label}</span>
                  </>
                );
              }}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {user && <XpLevelBar variant="pill" className="hidden 2xl:inline-flex" />}
          {focusStartedAt && (
            <button
              type="button"
              onClick={stopFocusTimer}
              title="Stop focus timer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B7E4BC] bg-month-5-tint px-2.5 py-1 text-[11px] font-bold tabular-nums text-[#153620]"
            >
              <span>{formatElapsed(elapsedMs)}</span>
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            </button>
          )}

          {user && (
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              title="Command palette (Ctrl+K)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-poster-border/80 bg-poster-pink/55 px-2 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-brand-red/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60"
            >
              <Search className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
              <kbd className="hidden font-sans text-[10px] font-bold 2xl:inline">Ctrl+K</kbd>
            </button>
          )}

          {!isMobile && <NotificationBell />}

          {user && (
            <button
              type="button"
              onClick={() => setBriefingOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#F8DC88] bg-month-2-tint px-2.5 py-1.5 text-xs font-bold text-ink transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
              <span className="hidden 2xl:inline">Today&apos;s Plan</span>
              <span className="2xl:hidden">Plan</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-gray-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? 'sun' : 'moon'}
                initial={reduced ? { opacity: 0 } : { rotate: -65, scale: 0.65, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { rotate: 65, scale: 0.65, opacity: 0 }}
                transition={{ duration: reduced ? 0.08 : 0.18, ease: 'easeOut' }}
                className="inline-flex"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-brand-gold" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </motion.span>
            </AnimatePresence>
          </button>

          <NavLink
            to="/settings"
            aria-label="Settings"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60 ${
                isActive
                  ? 'bg-month-1-tint text-brand-red-deep'
                  : 'text-ink-muted hover:bg-gray-100 hover:text-ink'
              }`
            }
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </NavLink>

          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              title={`Sign out (${user.email ?? user.displayName ?? 'user'})`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-poster-border bg-month-1-tint px-2.5 py-1.5 text-xs font-semibold text-brand-red-deep transition-colors hover:bg-brand-red hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Logout</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1 rounded-xl bg-ribbon-red px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
