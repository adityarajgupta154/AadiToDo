// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WHISMNECWE
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import {
  ArrowUp,
  BookMarked,
  Clock,
  Code2,
  ListPlus,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { Button, Modal, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapMetrics, useTasks } from '@/hooks/useRoadmapData';
import { addRoadmapTask } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useMotion } from '@/motion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { TaskType } from '@/types';
import { triggerHaptic } from '@/utils/haptics';

function isTextInputActive(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select' || el.isContentEditable) return true;
  if (tag === 'input') {
    const type = (el as HTMLInputElement).type;
    return (
      type !== 'checkbox' &&
      type !== 'radio' &&
      type !== 'range' &&
      type !== 'button' &&
      type !== 'submit'
    );
  }
  return false;
}

/**
 * Unified Floating Actions container (Task S5):
 * Guarantees BackToTop and QuickAdd speed-dial NEVER overlap:
 * - Single stacked flex column (`gap-3` >= 12px gap when closed)
 * - BackToTop hides automatically while the FAB menu is open
 * - Backdrop (`z-40`) dims/dismisses open menu on outside tap
 * - Context-aware `"Add A2Z problem"` action when on `/roadmap/a2z`
 */
export function FloatingActions() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  const { currentWeekIndex } = useRoadmapMetrics();
  const { tasks } = useTasks();
  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);
  const openA2zAddModal = useRoadmapStore((s) => s.openA2zAddModal);

  const briefingOpen = useRoadmapStore((s) => s.briefingOpen);
  const practiceOpen = useRoadmapStore((s) => s.practiceModalOpen);
  const paletteOpen = useRoadmapStore((s) => s.commandPaletteOpen);
  const shortcutsOpen = useRoadmapStore((s) => s.shortcutsModalOpen);
  const notifOpen = useRoadmapStore((s) => s.notificationPanelOpen);
  const a2zAddModalOpen = useRoadmapStore((s) => s.a2zAddModalOpen);

  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [weekNum, setWeekNum] = useState(currentWeekIndex);
  const [type, setType] = useState<TaskType>('study');
  const [estMinutes, setEstMinutes] = useState('45');
  const [saving, setSaving] = useState(false);

  const isOnA2zRoute = location.pathname.startsWith('/roadmap/a2z');

  useEffect(() => {
    const onScroll = () => setScrolledPast(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const checkDialogs = () => setDialogOpen(Boolean(document.querySelector('[role="dialog"]')));
    checkDialogs();
    const observer = new MutationObserver(checkDialogs);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateKeyboard = () => {
      if (window.innerWidth >= 768) {
        setKeyboardOpen(false);
        return;
      }
      const vv = window.visualViewport;
      const shrunk = vv ? window.innerHeight - vv.height > 120 : false;
      setKeyboardOpen(shrunk || isTextInputActive());
    };
    window.addEventListener('focusin', updateKeyboard);
    window.addEventListener('focusout', updateKeyboard);
    window.visualViewport?.addEventListener('resize', updateKeyboard);
    return () => {
      window.removeEventListener('focusin', updateKeyboard);
      window.removeEventListener('focusout', updateKeyboard);
      window.visualViewport?.removeEventListener('resize', updateKeyboard);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const overlayActive =
    dialogOpen ||
    keyboardOpen ||
    briefingOpen ||
    practiceOpen ||
    paletteOpen ||
    shortcutsOpen ||
    notifOpen ||
    a2zAddModalOpen;

  const showBackToTop = scrolledPast && !menuOpen && !overlayActive;

  const handleToggleMenu = () => {
    playSfx('pop');
    triggerHaptic('tap');
    setMenuOpen((v) => !v);
  };

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  const handleSubmitQuickTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || saving) return;
    setSaving(true);
    const targetWeekId = `w${weekNum}`;
    const weekTasks = tasks.filter((t) => t.weekId === targetWeekId);
    const nextOrder = weekTasks.length > 0 ? Math.max(...weekTasks.map((t) => t.order)) + 1 : 1;
    try {
      await addRoadmapTask(user.uid, {
        weekId: targetWeekId,
        title: title.trim(),
        type,
        estMinutes: Math.max(5, Math.min(480, Number(estMinutes) || 45)),
        order: nextOrder,
      });
      playSfx('tick', true);
      triggerHaptic('complete');
      setTitle('');
      setTaskModalOpen(false);
      toast.success(`Added task to W${weekNum}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add quick task.');
    } finally {
      setSaving(false);
    }
  };

  const actions = [
    ...(isOnA2zRoute
      ? [
          {
            id: 'a2z-add',
            label: 'Add A2Z problem',
            Icon: BookMarked,
            color: 'bg-purple-600 text-white',
            onClick: () => {
              setMenuOpen(false);
              playSfx('pop');
              openA2zAddModal({ mode: 'single' });
            },
          },
        ]
      : []),
    {
      id: 'focus',
      label: 'Start Focus',
      Icon: Play,
      color: 'bg-brand-red text-white',
      onClick: () => {
        setMenuOpen(false);
        playSfx('pop');
        openFocusWithTask();
      },
    },
    {
      id: 'task',
      label: 'Add Task',
      Icon: ListPlus,
      color: 'bg-month-2 text-ink',
      onClick: () => {
        setMenuOpen(false);
        setWeekNum(currentWeekIndex);
        setTaskModalOpen(true);
      },
    },
    {
      id: 'dsa',
      label: 'Log DSA',
      Icon: Code2,
      color: 'bg-sky-500 text-white',
      onClick: () => {
        setMenuOpen(false);
        playSfx('pop');
        navigate('/dsa?new=1');
      },
    },
    {
      id: 'hours',
      label: 'Log Hours',
      Icon: Clock,
      color: 'bg-emerald-500 text-white',
      onClick: () => {
        setMenuOpen(false);
        playSfx('pop');
        navigate('/log');
      },
    },
  ];

  return (
    <>
      {/* Backdrop when FAB speed-dial menu is open (z-40) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isOff ? 0.05 : 0.14 }}
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
            data-testid="floating-actions-backdrop"
            className="fixed inset-0 z-40 bg-[#090D1A]/30"
          />
        )}
      </AnimatePresence>

      {/* Unified FloatingActions Stack (z-50 when open, z-30 when closed) */}
      {!overlayActive && (
        <div
          data-testid="floating-actions-container"
          className={`pointer-events-none fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-3 flex flex-col items-end gap-3 sm:right-4 lg:bottom-6 lg:right-6 ${
            menuOpen ? 'z-50' : 'z-30'
          }`}
        >
          {/* Back To Top — strictly hidden while FAB menu is open; >= 12px gap above FAB */}
          <AnimatePresence>
            {showBackToTop && (
              <motion.button
                type="button"
                onClick={handleBackToTop}
                aria-label="Back to top"
                title="Back to top"
                data-testid="back-to-top-btn"
                initial={isOff ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={isOff ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 8 }}
                transition={{ duration: isOff ? 0.05 : 0.16, ease: 'easeOut' }}
                className="pointer-events-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.25px] border-nb-ink/80 bg-nb-paper text-nb-ink notebook-shadow transition-colors hover:bg-nb-paper-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Speed-dial menu items stacked strictly above FAB */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={isOff ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={isOff ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
                transition={{ duration: isOff ? 0.05 : 0.16 }}
                data-testid="quick-add-menu"
                className="pointer-events-auto flex max-h-[calc(100dvh-11rem)] flex-col items-end gap-2 overflow-y-auto p-0.5"
              >
                {actions.map((act) => {
                  const Icon = act.Icon;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={act.onClick}
                      data-testid={`quick-add-${act.id}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border-[1.25px] border-nb-ink/80 bg-nb-paper px-3.5 py-1.5 text-xs font-semibold text-nb-ink notebook-shadow transition-transform hover:-translate-y-0.5"
                    >
                      <span className="whitespace-nowrap">{act.label}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-nb-ink/70 ${act.color}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Primary FAB */}
          <button
            type="button"
            onClick={handleToggleMenu}
            aria-expanded={menuOpen}
            aria-label="Quick add menu"
            data-testid="quick-add-fab"
            className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-nb-ink bg-nb-red text-white notebook-shadow transition-transform active:translate-y-0.5"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Plus className="h-6 w-6" />}
          </button>
        </div>
      )}

      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="Quick Add Study Task"
        description="Drop a task straight into any week."
        size="sm"
      >
        <form onSubmit={(e) => void handleSubmitQuickTask(e)} className="space-y-3">
          <div>
            <label htmlFor="quick-task-title" className="mb-1 block text-xs font-bold text-ink">
              Task Title
            </label>
            <input
              id="quick-task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solve 3 Binary Tree mediums"
              className="w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink sm:text-sm dark:border-navy-border dark:bg-navy-card"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="quick-task-week" className="mb-1 block text-[11px] font-bold text-ink-muted">
                Week
              </label>
              <select
                id="quick-task-week"
                value={weekNum}
                onChange={(e) => setWeekNum(Number(e.target.value))}
                className="w-full rounded-xl border border-poster-border bg-white px-2 py-2 text-xs font-bold text-ink dark:border-navy-border dark:bg-navy-card"
              >
                {Array.from({ length: 24 }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    W{n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="quick-task-type" className="mb-1 block text-[11px] font-bold text-ink-muted">
                Type
              </label>
              <select
                id="quick-task-type"
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
                className="w-full rounded-xl border border-poster-border bg-white px-2 py-2 text-xs font-bold text-ink dark:border-navy-border dark:bg-navy-card"
              >
                <option value="study">study</option>
                <option value="practice">practice</option>
                <option value="build">build</option>
                <option value="revise">revise</option>
              </select>
            </div>
            <div>
              <label htmlFor="quick-task-min" className="mb-1 block text-[11px] font-bold text-ink-muted">
                Minutes
              </label>
              <input
                id="quick-task-min"
                type="number"
                min={5}
                max={480}
                value={estMinutes}
                onChange={(e) => setEstMinutes(e.target.value)}
                className="w-full rounded-xl border border-poster-border bg-white px-2 py-2 text-xs font-bold text-ink dark:border-navy-border dark:bg-navy-card"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving || !title.trim()}>
              {saving ? 'Adding...' : 'Save Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
