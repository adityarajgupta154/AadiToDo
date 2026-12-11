import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { Clock, Code2, ListPlus, Play, Plus, X } from 'lucide-react';
import { Button, Modal, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapMetrics, useTasks } from '@/hooks/useRoadmapData';
import { addRoadmapTask } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useMotion } from '@/motion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { TaskType } from '@/types';
import { triggerHaptic } from '@/utils/haptics';

export function QuickAddFab() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  const { currentWeekIndex } = useRoadmapMetrics();
  const { tasks } = useTasks();
  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);

  const [menuOpen, setMenuOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [weekNum, setWeekNum] = useState(currentWeekIndex);
  const [type, setType] = useState<TaskType>('study');
  const [estMinutes, setEstMinutes] = useState('45');
  const [saving, setSaving] = useState(false);

  const handleToggleMenu = () => {
    playSfx('pop');
    triggerHaptic('tap');
    setMenuOpen((v) => !v);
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
      <div className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-3 z-30 flex flex-col items-end gap-2 sm:right-4 md:bottom-6 md:right-6">
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={isOff ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={isOff ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.92 }}
              transition={{ duration: isOff ? 0.05 : 0.18 }}
              data-testid="quick-add-menu"
              className="flex flex-col items-end gap-2"
            >
              {actions.map((act) => {
                const Icon = act.Icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={act.onClick}
                    data-testid={`quick-add-${act.id}`}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 border-[#1F2430] bg-white px-3.5 py-1.5 text-xs font-extrabold text-ink shadow-[0_3px_0_#1F2430] transition hover:-translate-y-0.5 dark:border-amber-300/70 dark:bg-[#141B30] dark:text-white"
                  >
                    <span>{act.label}</span>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border border-[#1F2430] ${act.color}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={handleToggleMenu}
          aria-expanded={menuOpen}
          aria-label="Quick add menu"
          data-testid="quick-add-fab"
          className="flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-[#1F2430] bg-ribbon-red text-white shadow-[0_4px_0_#1F2430] transition active:translate-y-0.5 dark:border-amber-300"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Plus className="h-6 w-6" />}
        </button>
      </div>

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
              className="w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-sm text-ink dark:border-navy-border dark:bg-navy-card"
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
