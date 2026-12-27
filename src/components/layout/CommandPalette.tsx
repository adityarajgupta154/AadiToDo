// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RJNL7CXZAA
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  Code2,
  Compass,
  FolderKanban,
  Home,
  Keyboard,
  Map,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui';
import { SEED_MONTHS, SEED_WEEKS } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { updateUserSettings } from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  category: 'Quick Actions' | 'Pages' | 'Months & Weeks';
  keywords: string;
  shortcut?: string;
  icon: typeof Home;
  run: () => void;
}

const SHORTCUTS = [
  { keys: 'Ctrl + K / ⌘K', desc: 'Open / close Command Palette' },
  { keys: '?', desc: 'Open Keyboard Shortcuts guide' },
  { keys: '↑ / ↓ · Enter', desc: 'Navigate and execute palette command' },
  { keys: '← / →', desc: 'Previous / Next week (on Week page)' },
  { keys: 'Esc', desc: 'Close open dialog, palette, or menu' },
];

export function CommandPalette() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const { user, profile } = useAuth();
  const { currentWeekIndex } = useRoadmapMetrics();

  const open = useRoadmapStore((s) => s.commandPaletteOpen);
  const setOpen = useRoadmapStore((s) => s.setCommandPaletteOpen);
  const shortcutsOpen = useRoadmapStore((s) => s.shortcutsModalOpen);
  const setShortcutsOpen = useRoadmapStore((s) => s.setShortcutsModalOpen);
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const openPracticeFinder = useRoadmapStore((s) => s.openPracticeFinder);
  const openA2zAddModal = useRoadmapStore((s) => s.openA2zAddModal);

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const isDark = profile?.theme === 'dark';

  // Global keyboard shortcuts (Ctrl+K / Cmd+K and ?)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setOpen(!useRoadmapStore.getState().commandPaletteOpen);
        return;
      }

      if (e.key === 'Escape' && useRoadmapStore.getState().commandPaletteOpen) {
        e.preventDefault();
        setOpen(false);
        return;
      }

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          Boolean(target?.isContentEditable);
        if (!isEditable && !useRoadmapStore.getState().commandPaletteOpen) {
          e.preventDefault();
          setShortcutsOpen(!useRoadmapStore.getState().shortcutsModalOpen);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen, setShortcutsOpen]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setQuery('');
      setActiveIdx(0);
    }
  }

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  const commands = useMemo<CommandItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    const currentMonth = Math.ceil(currentWeekIndex / 4);

    const baseCommands: CommandItem[] = [
      {
        id: 'action-briefing',
        label: "Open Today's Plan",
        subtitle: 'Launch Daily Briefing & focus timer',
        category: 'Quick Actions',
        keywords: 'today plan briefing goal daily',
        icon: Sparkles,
        run: closeAnd(() => setBriefingOpen(true)),
      },
      {
        id: 'action-practice',
        label: 'Open Practice Finder',
        subtitle: 'Search 273 Easy / Medium / Hard LeetCode problems by topic',
        category: 'Quick Actions',
        keywords: 'practice finder leetcode topic array dp tree graph',
        icon: Compass,
        run: closeAnd(() => openPracticeFinder()),
      },
      {
        id: 'action-add-dsa',
        label: 'Add DSA Question',
        subtitle: 'Jump to DSA Tracker and log a new problem',
        category: 'Quick Actions',
        keywords: 'add new dsa question log leetcode problem',
        icon: Plus,
        run: closeAnd(() => navigate('/dsa?new=1')),
      },
      {
        id: 'action-add-a2z-custom',
        label: 'Add A2Z problem',
        subtitle: 'Add a solved problem from GFG, LeetCode, Codeforces, etc. into A2Z Sheet',
        category: 'Quick Actions',
        keywords: 'add a2z problem custom gfg codeforces striver mine',
        icon: Plus,
        run: closeAnd(() => openA2zAddModal({ mode: 'single' })),
      },
      {
        id: 'action-theme',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle colour theme across the app',
        category: 'Quick Actions',
        keywords: 'theme dark light mode toggle appearance',
        icon: isDark ? Sun : Moon,
        run: closeAnd(() => {
          const next = isDark ? 'light' : 'dark';
          document.documentElement.classList.toggle('dark', next === 'dark');
          window.localStorage.setItem('ai-roadmap-theme', next);
          if (user) {
            void updateUserSettings(user.uid, { theme: next });
          }
        }),
      },
      {
        id: 'action-shortcuts',
        label: 'Keyboard Shortcuts',
        subtitle: 'View navigation and shortcut keys',
        category: 'Quick Actions',
        keywords: 'shortcuts help hotkeys keyboard',
        shortcut: '?',
        icon: Keyboard,
        run: closeAnd(() => setShortcutsOpen(true)),
      },
      {
        id: 'page-dashboard',
        label: 'Dashboard',
        subtitle: 'Mission overview, 6-month poster grid & quick tasks',
        category: 'Pages',
        keywords: 'home dashboard overview',
        icon: Home,
        run: closeAnd(() => navigate('/')),
      },
      {
        id: 'page-current-week',
        label: `Current Week (W${currentWeekIndex})`,
        subtitle: 'Open active week checklist, notes & DSA log',
        category: 'Pages',
        keywords: `current week w${currentWeekIndex} tasks`,
        icon: Calendar,
        run: closeAnd(() => navigate(`/week/${currentWeekIndex}`)),
      },
      {
        id: 'page-current-month',
        label: `Current Month (Month ${currentMonth})`,
        subtitle: 'Open current month hero & week accordions',
        category: 'Pages',
        keywords: `current month m${currentMonth}`,
        icon: Calendar,
        run: closeAnd(() => navigate(`/month/${currentMonth}`)),
      },
      {
        id: 'page-roadmap',
        label: 'Roadmap Timeline (W1–W24)',
        subtitle: 'Full 6-month timeline & grid explorer',
        category: 'Pages',
        keywords: 'roadmap timeline 24 weeks',
        icon: Map,
        run: closeAnd(() => navigate('/roadmap')),
      },
      {
        id: 'page-a2z',
        label: "Striver's A2Z DSA Sheet",
        subtitle: '20-step DSA sheet tracker with LeetCode & takeUforward links',
        category: 'Pages',
        keywords: 'a2z striver dsa sheet practice problems',
        icon: Code2,
        run: closeAnd(() => navigate('/roadmap/a2z')),
      },
      {
        id: 'page-dsa',
        label: 'DSA Tracker',
        subtitle: 'Solved questions, revisit queue & topic tags',
        category: 'Pages',
        keywords: 'dsa leetcode revisit stuck questions',
        icon: Code2,
        run: closeAnd(() => navigate('/dsa')),
      },
      {
        id: 'page-practice',
        label: 'Practice Finder Page',
        subtitle: 'Dedicated topic-based problem finder route',
        category: 'Pages',
        keywords: 'practice finder page leetcode',
        icon: Compass,
        run: closeAnd(() => navigate('/practice')),
      },
      {
        id: 'page-projects',
        label: 'Projects & Milestones',
        subtitle: 'Track React, FastAPI ML, RAG & AI Agent builds',
        category: 'Pages',
        keywords: 'projects milestones github',
        icon: FolderKanban,
        run: closeAnd(() => navigate('/projects')),
      },
      {
        id: 'page-log',
        label: 'Study Log & Heatmap',
        subtitle: 'Daily hours log & 24-week activity heatmap',
        category: 'Pages',
        keywords: 'study log hours streak heatmap',
        icon: CalendarDays,
        run: closeAnd(() => navigate('/log')),
      },
      {
        id: 'page-analytics',
        label: 'Analytics Charts',
        subtitle: 'Hours vs target, DSA trajectory, difficulty split & weak tags',
        category: 'Pages',
        keywords: 'analytics charts graphs insights',
        icon: BarChart3,
        run: closeAnd(() => navigate('/analytics')),
      },
      {
        id: 'page-resources',
        label: 'Learning Resources & Rules',
        subtitle: 'Curated links & custom bookmarks',
        category: 'Pages',
        keywords: 'resources links bookmarks rules',
        icon: BookOpen,
        run: closeAnd(() => navigate('/resources')),
      },
      {
        id: 'page-settings',
        label: 'Settings, Backup & Customiser',
        subtitle: 'Start date, daily target, JSON import/export, task editor',
        category: 'Pages',
        keywords: 'settings backup export import reset customiser',
        icon: Settings,
        run: closeAnd(() => navigate('/settings')),
      },
    ];

    const monthItems: CommandItem[] = SEED_MONTHS.map((m) => ({
      id: `month-${m.month}`,
      label: `${m.title}: ${m.theme}`,
      subtitle: `${m.weeksRange} · ${m.targetText}`,
      category: 'Months & Weeks',
      keywords: `m${m.month} month ${m.month} ${m.theme} ${m.weeksRange}`,
      icon: Calendar,
      run: closeAnd(() => navigate(`/month/${m.month}`)),
    }));

    const weekItems: CommandItem[] = SEED_WEEKS.map((w) => ({
      id: `week-${w.index}`,
      label: `W${w.index}: ${w.title.replace(/^Week \d+:\s*/, '')}`,
      subtitle: `Month ${w.month} · ${w.theme}`,
      category: 'Months & Weeks',
      keywords: `w${w.index} week ${w.index} ${w.title} ${w.theme}`,
      icon: Calendar,
      run: closeAnd(() => navigate(`/week/${w.index}`)),
    }));

    return [...baseCommands, ...monthItems, ...weekItems];
  }, [currentWeekIndex, isDark, navigate, openA2zAddModal, openPracticeFinder, setBriefingOpen, setOpen, setShortcutsOpen, user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return commands.filter((c) => c.category !== 'Months & Weeks');
    }
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = document.querySelector<HTMLElement>('[data-cmd-active="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[activeIdx]?.run();
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 md:items-start md:p-4 md:pt-24">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.14 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-ink/45 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: reduced ? 0.1 : 0.16, ease: 'easeOut' }}
              className="relative z-10 flex h-full w-full flex-col overflow-hidden bg-white pt-safe-top pb-safe-bottom md:h-auto md:max-w-xl md:rounded-poster md:border md:border-poster-border md:pt-0 md:pb-0 md:shadow-poster"
            >
              {/* Search Bar */}
              <div className="flex items-center gap-2.5 border-b border-black/10 px-4 py-3">
                <Search className="h-5 w-5 shrink-0 text-brand-red md:h-4 md:w-4" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIdx(0);
                  }}
                  onKeyDown={handleListKeyDown}
                  placeholder="Jump to page, W1–W24, M1–M6, Practice Finder, Add DSA..."
                  aria-label="Search commands and pages"
                  className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base font-medium text-ink placeholder:text-ink-muted focus:outline-none md:min-h-0 md:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close command palette"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-gray-100 hover:text-ink md:min-h-0 md:min-w-0 md:rounded-lg md:p-1.5"
                >
                  <X className="h-5 w-5 md:h-4 md:w-4" />
                </button>
              </div>

              {/* Command List */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 md:max-h-[60vh] md:flex-none">
                {filtered.length === 0 ? (
                  <div className="py-10 text-center text-xs text-ink-muted">
                    No matching commands for &ldquo;{query}&rdquo;. Try typing &ldquo;W5&rdquo;,
                    &ldquo;DSA&rdquo;, or &ldquo;Practice&rdquo;.
                  </div>
                ) : (
                  <ul role="listbox" aria-label="Command options" className="space-y-1">
                    {filtered.map((item, idx) => {
                      const active = idx === activeIdx;
                      const Icon = item.icon;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            data-cmd-active={active ? 'true' : undefined}
                            onMouseEnter={() => setActiveIdx(idx)}
                            onClick={item.run}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'bg-month-1-tint text-brand-red-deep'
                                : 'text-ink hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                  active
                                    ? 'bg-ribbon-red text-white'
                                    : 'bg-gray-100 text-ink-muted'
                                }`}
                              >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold">{item.label}</div>
                                <div className="truncate text-[11px] text-ink-muted">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold text-ink-muted">
                              {item.shortcut ?? item.category}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Footer hint (desktop only) */}
              <div className="hidden flex-wrap items-center justify-between gap-2 border-t border-black/5 bg-poster-pink/40 px-4 py-2 text-[11px] font-medium text-ink-muted md:flex">
                <span>Tip: type &ldquo;w12&rdquo; or &ldquo;m4&rdquo; to jump straight to any week or month</span>
                <div className="flex items-center gap-3">
                  <span>↑↓ select</span>
                  <span>↵ open</span>
                  <span>Esc close</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Reference Modal */}
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        size="sm"
        title="Keyboard Shortcuts"
      >
        <div className="space-y-2.5">
          <p className="text-xs text-ink-muted">
            Navigate around your 24-week mission tracker quickly from your keyboard.
          </p>
          <ul className="divide-y divide-black/5 rounded-xl border border-poster-border/60 bg-poster-pink/35">
            {SHORTCUTS.map((s) => (
              <li
                key={s.keys}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <span className="font-medium text-ink">{s.desc}</span>
                <kbd className="shrink-0 rounded-lg border border-poster-border bg-white px-2 py-0.5 font-sans text-[11px] font-bold text-brand-red-deep">
                  {s.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </>
  );
}
