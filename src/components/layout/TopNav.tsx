// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4OFXNFICZC
import { useState, useSyncExternalStore } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Download,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { Mascot } from '@/components/ui/Mascot';
import { useAuth } from '@/features/auth/useAuth';
import {
  consumeDeferredInstallPrompt,
  getPwaInstallSnapshot,
  subscribePwaInstallStore,
} from '@/lib/pwaInstallStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { EmblemA } from './EmblemA';
import { SIDEBAR_NAV_ITEMS } from './navItems';

export function TopNav() {
  const { user, profile, logout } = useAuth();
  const { xp } = useGamificationStats();
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem('ai-roadmap-theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
    setIsDark(next);
  };
  const installSnap = useSyncExternalStore(
    subscribePwaInstallStore,
    getPwaInstallSnapshot,
    getPwaInstallSnapshot
  );
  const canInstallPrompt = Boolean(installSnap.deferredPrompt && !installSnap.sessionInstalled);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const setCommandPaletteOpen = useRoadmapStore((s) => s.setCommandPaletteOpen);
  const setNotificationPanelOpen = useRoadmapStore((s) => s.setNotificationPanelOpen);
  const notificationPanelOpen = useRoadmapStore((s) => s.notificationPanelOpen);
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const displayName = profile?.displayName ?? user?.displayName ?? 'Builder';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-nb-line bg-nb-paper px-4 lg:h-[58px] lg:px-6">
        {/* Mobile: Hamburger + Brand */}
        <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-nb-border bg-nb-paper text-nb-ink hover:bg-nb-paper-2"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/app" className="flex min-w-0 items-center gap-2">
            <EmblemA size={28} />
            <div className="min-w-0">
              <div className="truncate font-heading text-sm font-bold leading-tight text-nb-ink">
                AI Roadmap
              </div>
              <div className="truncate font-mono text-[10px] text-nb-ink-2">
                My Engineering Journal
              </div>
            </div>
          </Link>
        </div>

        {/* Desktop: Search bar opening Command Palette */}
        <div className="hidden flex-1 lg:flex">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            data-testid="header-search-btn"
            className="flex h-10 w-full max-w-md items-center justify-between gap-2 rounded-[10px] border border-nb-border bg-nb-paper-2/70 px-3 text-xs text-nb-ink-2 transition-colors hover:border-nb-ink/40 hover:bg-nb-paper"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 text-nb-ink-2" aria-hidden="true" />
              <span>Search anything...</span>
            </span>
            <kbd className="rounded border border-nb-border bg-nb-paper px-1.5 py-0.5 font-mono text-[10px] text-nb-ink-2">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right utilities: Bell + Rank/XP Pill + Avatar Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Open notifications"
            aria-expanded={notificationPanelOpen}
            onClick={() => setNotificationPanelOpen(!notificationPanelOpen)}
            data-testid="header-bell-btn"
            className="group relative flex h-11 w-11 items-center justify-center rounded-[10px] border border-nb-border bg-nb-paper text-nb-ink hover:bg-nb-paper-2 lg:h-10 lg:w-10"
          >
            <Bell className="h-4 w-4 group-hover:nb-bell-ring" />
            <span
              aria-hidden="true"
              className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-nb-red"
            />
          </button>

          {/* Rank + XP Pill (real data) */}
          <Link
            to="/analytics"
            className="hidden items-center gap-1.5 rounded-full border-[1.25px] border-nb-ink/80 bg-[var(--tint-yellow)] px-3 py-1 font-mono text-xs font-medium text-nb-ink sm:inline-flex"
            title={`Level ${xp.level} ${xp.levelName} · ${xp.totalXp} XP`}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-nb-yellow text-[10px] font-bold text-nb-ink">
              {xp.level}
            </span>
            <span>{xp.levelName}</span>
            <span className="text-nb-ink-2">·</span>
            <span className="font-semibold">{xp.totalXp} XP</span>
          </Link>

          {/* Avatar + Dropdown Menu */}
          <div className="relative">
            <button
              type="button"
              aria-label="Open account menu"
              aria-expanded={avatarMenuOpen}
              onClick={() => setAvatarMenuOpen((v) => !v)}
              data-testid="header-avatar-btn"
              className="flex h-11 w-11 items-center justify-center rounded-full border-[1.25px] border-nb-ink/80 bg-[var(--tint-sky)] font-heading text-xs font-bold text-nb-ink hover:opacity-90 lg:h-10 lg:w-10"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                initials || 'A'
              )}
            </button>

            {avatarMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAvatarMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-56 rounded-[12px] border-[1.25px] border-nb-ink/85 bg-nb-paper p-2 notebook-shadow"
                >
                  <div className="mb-1.5 border-b border-nb-line px-2.5 py-2">
                    <div className="truncate text-sm font-semibold text-nb-ink">{displayName}</div>
                    <div className="truncate font-mono text-[10px] text-nb-ink-2">
                      Lvl {xp.level} {xp.levelName} · {xp.totalXp} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      setBriefingOpen(true);
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-xs font-medium text-nb-ink hover:bg-nb-paper-2"
                  >
                    <Sparkles className="h-4 w-4 text-nb-red" />
                    <span>Today&apos;s Plan</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      toggleTheme();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-xs font-medium text-nb-ink hover:bg-nb-paper-2"
                  >
                    {isDark ? (
                      <Sun className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Moon className="h-4 w-4 text-nb-ink-2" />
                    )}
                    <span>{isDark ? 'Light Notebook' : 'Night Notebook'}</span>
                  </button>
                  {canInstallPrompt && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        void consumeDeferredInstallPrompt();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-xs font-medium text-nb-ink hover:bg-nb-paper-2"
                    >
                      <Download className="h-4 w-4 text-nb-ink-2" />
                      <span>Install App</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-xs font-medium text-nb-ink hover:bg-nb-paper-2"
                  >
                    <Settings className="h-4 w-4 text-nb-ink-2" />
                    <span>Settings</span>
                  </button>
                  <div className="my-1 border-t border-nb-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      void logout();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-xs font-semibold text-nb-red hover:bg-[var(--tint-rose)]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Full Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex bg-nb-ink/40 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col border-r border-nb-ink/25 bg-nb-paper p-4 notebook-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-nb-line pb-3">
              <div className="flex items-center gap-2">
                <EmblemA size={28} />
                <div>
                  <div className="font-heading text-sm font-bold text-nb-ink">AI Roadmap</div>
                  <div className="font-mono text-[10px] text-nb-ink-2">
                    My Engineering Journal
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-nb-ink-2 hover:bg-nb-paper-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {SIDEBAR_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-[var(--tint-rose)] font-semibold text-nb-ink'
                        : 'text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-nb-red' : ''}`} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-3 flex items-center justify-between border-t border-nb-line pt-3">
              <Mascot mood="happy" size="sm" />
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  void logout();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold text-nb-red hover:bg-[var(--tint-rose)]"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
