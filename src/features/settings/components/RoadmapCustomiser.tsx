// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5DSTAMWCYF
import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Modal, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { useTasks, useWeeks } from '@/hooks/useRoadmapData';
import {
  addRoadmapTask,
  deleteRoadmapTask,
  reorderWeekTasks,
  updateRoadmapTask,
  updateWeekMeta,
} from '@/lib/firestoreService';
import type { RoadmapTaskDoc, TaskType } from '@/types';

const INPUT_CLASS =
  'min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-medium text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:min-h-[38px] sm:text-xs';

export function RoadmapCustomiser() {
  const { user } = useAuth();
  const { weeks } = useWeeks();
  const { tasks } = useTasks();
  const toast = useToast();

  const [selectedWeekId, setSelectedWeekId] = useState('w1');
  const selectedWeek = weeks.find((w) => w.id === selectedWeekId);

  const [weekTitle, setWeekTitle] = useState(selectedWeek?.title ?? '');
  const [weekTheme, setWeekTheme] = useState(selectedWeek?.theme ?? '');
  const weekSyncKey = selectedWeek
    ? `${selectedWeek.id}|${selectedWeek.title}|${selectedWeek.theme}`
    : '';
  const [prevWeekSyncKey, setPrevWeekSyncKey] = useState(weekSyncKey);
  if (weekSyncKey !== prevWeekSyncKey) {
    setPrevWeekSyncKey(weekSyncKey);
    if (selectedWeek) {
      setWeekTitle(selectedWeek.title);
      setWeekTheme(selectedWeek.theme);
    }
  }
  const [savingWeek, setSavingWeek] = useState(false);

  // Add Task form
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<TaskType>('study');
  const [newMinutes, setNewMinutes] = useState('60');
  const [addingTask, setAddingTask] = useState(false);

  // Edit / Delete Task modal
  const [editingTask, setEditingTask] = useState<RoadmapTaskDoc | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState<TaskType>('study');
  const [editMinutes, setEditMinutes] = useState('60');
  const [editLink, setEditLink] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoadmapTaskDoc | null>(null);

  const weekTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.weekId === selectedWeekId)
        .sort((a, b) => a.order - b.order),
    [tasks, selectedWeekId]
  );

  const handleSaveWeek = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedWeek || !weekTitle.trim()) return;
    setSavingWeek(true);
    try {
      await updateWeekMeta(user.uid, selectedWeek.id, {
        title: weekTitle.trim(),
        theme: weekTheme.trim(),
      });
      toast.success(`Updated ${selectedWeek.id.toUpperCase()} details.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update week.');
    } finally {
      setSavingWeek(false);
    }
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim()) return;
    const mins = Math.max(10, Number(newMinutes) || 60);
    const nextOrder = weekTasks.length > 0 ? Math.max(...weekTasks.map((t) => t.order)) + 1 : 1;

    setAddingTask(true);
    try {
      await addRoadmapTask(user.uid, {
        weekId: selectedWeekId,
        title: newTitle.trim(),
        type: newType,
        estMinutes: mins,
        order: nextOrder,
      });
      setNewTitle('');
      toast.success('Task added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add task.');
    } finally {
      setAddingTask(false);
    }
  };

  const handleMoveTask = async (index: number, delta: -1 | 1) => {
    if (!user) return;
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= weekTasks.length) return;
    const reordered = [...weekTasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    try {
      await reorderWeekTasks(
        user.uid,
        reordered.map((t) => t.id)
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reorder failed.');
    }
  };

  const openEditTask = (t: RoadmapTaskDoc) => {
    setEditingTask(t);
    setEditTitle(t.title);
    setEditType(t.type);
    setEditMinutes(String(t.estMinutes));
    setEditLink(t.resourceLink);
  };

  const handleSaveTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !editingTask || !editTitle.trim()) return;
    setSavingTask(true);
    try {
      await updateRoadmapTask(user.uid, editingTask.id, {
        title: editTitle.trim(),
        type: editType,
        estMinutes: Math.max(5, Number(editMinutes) || 60),
        resourceLink: editLink.trim(),
      });
      toast.success('Task updated.');
      setEditingTask(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update task.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!user || !deleteTarget) return;
    try {
      await deleteRoadmapTask(user.uid, deleteTarget.id);
      toast.info('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete task.');
    }
  };

  return (
    <Card accent="red" radius="md" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 pb-3">
        <div>
          <h2 className="font-display text-base font-extrabold text-ink">
            Customize Weeks &amp; Tasks
          </h2>
          <p className="text-xs text-ink-muted">
            Rename weeks, add custom tasks, edit durations, or reorder tasks with arrows.
          </p>
        </div>

        <select
          aria-label="Select week to customize"
          value={selectedWeekId}
          onChange={(e) => setSelectedWeekId(e.target.value)}
          className="min-h-[44px] w-full max-w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-bold text-ink focus:border-brand-red focus:outline-none sm:min-h-[38px] sm:w-auto sm:py-1.5 sm:text-xs"
        >
          {weeks.map((w) => (
            <option key={w.id} value={w.id}>
              W{w.index} — {w.title.replace(/^Week \d+:\s*/, '')}
            </option>
          ))}
        </select>
      </div>

      {/* Edit Week Metadata */}
      {selectedWeek && (
        <form onSubmit={handleSaveWeek} className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-poster-pink/45 p-3.5 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="cw-title" className="mb-1 block text-[11px] font-bold text-ink">
              Week Title
            </label>
            <input
              id="cw-title"
              type="text"
              value={weekTitle}
              onChange={(e) => setWeekTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="cw-theme" className="mb-1 block text-[11px] font-bold text-ink">
              Week Theme
            </label>
            <input
              id="cw-theme"
              type="text"
              value={weekTheme}
              onChange={(e) => setWeekTheme(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button type="submit" size="sm" variant="outline" loading={savingWeek} className="w-full">
              Save Week
            </Button>
          </div>
        </form>
      )}

      {/* Week Tasks List with Reorder */}
      <ul className="mt-4 space-y-2">
        {weekTasks.map((t, idx) => (
          <li
            key={t.id}
            className="flex flex-col gap-2 overflow-hidden rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-1 sm:space-y-0">
              <div className="min-w-0 [overflow-wrap:break-word]">
                <span className="mr-1.5 font-mono text-[10px] text-ink-muted">#{idx + 1}</span>
                <span className="font-semibold text-ink">{t.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1 sm:ml-2 sm:inline-flex">
                <Badge variant="default">{t.type}</Badge>
                <Badge variant="info">{t.estMinutes}m</Badge>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-1">
              <button
                type="button"
                aria-label="Move up"
                disabled={idx === 0}
                onClick={() => void handleMoveTask(idx, -1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-ink-muted hover:bg-gray-100 hover:text-ink disabled:opacity-30 sm:min-h-[30px] sm:min-w-[30px] sm:rounded sm:p-1"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={idx === weekTasks.length - 1}
                onClick={() => void handleMoveTask(idx, 1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-ink-muted hover:bg-gray-100 hover:text-ink disabled:opacity-30 sm:min-h-[30px] sm:min-w-[30px] sm:rounded sm:p-1"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Edit ${t.title}`}
                onClick={() => openEditTask(t)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-ink-muted hover:bg-gray-100 hover:text-ink sm:min-h-[30px] sm:min-w-[30px] sm:rounded sm:p-1"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${t.title}`}
                onClick={() => setDeleteTarget(t)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-[30px] sm:min-w-[30px] sm:rounded sm:p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Add Task Form */}
      <form onSubmit={handleAddTask} className="mt-4 flex flex-wrap gap-2 border-t border-black/5 pt-4">
        <input
          type="text"
          aria-label="New task title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={`Add new task to ${selectedWeekId.toUpperCase()}...`}
          className="min-h-[44px] w-full min-w-0 rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-[38px] sm:w-auto sm:min-w-[200px] sm:flex-1 sm:py-1.5 sm:text-xs"
        />
        <select
          aria-label="New task type"
          value={newType}
          onChange={(e) => setNewType(e.target.value as TaskType)}
          className="min-h-[44px] rounded-xl border border-poster-border bg-white px-2.5 py-2 text-base font-semibold text-ink sm:min-h-[38px] sm:py-1.5 sm:text-xs"
        >
          <option value="study">study</option>
          <option value="practice">practice</option>
          <option value="build">build</option>
          <option value="revise">revise</option>
        </select>
        <input
          type="number"
          min={5}
          aria-label="Estimated minutes"
          value={newMinutes}
          onChange={(e) => setNewMinutes(e.target.value)}
          className="min-h-[44px] w-24 rounded-xl border border-poster-border bg-white px-2.5 py-2 text-base font-semibold tabular-nums text-ink sm:min-h-[38px] sm:w-20 sm:py-1.5 sm:text-xs"
        />
        <Button
          type="submit"
          size="sm"
          variant="primary"
          loading={addingTask}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          Add Task
        </Button>
      </form>

      {/* Edit Task Modal */}
      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        size="sm"
        title="Edit Roadmap Task"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingTask(null)} disabled={savingTask}>
              Cancel
            </Button>
            <Button type="submit" form="edit-task-form" variant="primary" loading={savingTask}>
              Save Task
            </Button>
          </>
        }
      >
        <form id="edit-task-form" onSubmit={handleSaveTask} className="space-y-3">
          <div>
            <label htmlFor="et-title" className="mb-1 block text-xs font-bold text-ink">
              Task Title *
            </label>
            <input
              id="et-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="et-type" className="mb-1 block text-xs font-bold text-ink">
                Type
              </label>
              <select
                id="et-type"
                value={editType}
                onChange={(e) => setEditType(e.target.value as TaskType)}
                className={INPUT_CLASS}
              >
                <option value="study">study</option>
                <option value="practice">practice</option>
                <option value="build">build</option>
                <option value="revise">revise</option>
              </select>
            </div>
            <div>
              <label htmlFor="et-min" className="mb-1 block text-xs font-bold text-ink">
                Est. Minutes
              </label>
              <input
                id="et-min"
                type="number"
                min={5}
                value={editMinutes}
                onChange={(e) => setEditMinutes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label htmlFor="et-link" className="mb-1 block text-xs font-bold text-ink">
              Resource Link (optional)
            </label>
            <input
              id="et-link"
              type="url"
              value={editLink}
              onChange={(e) => setEditLink(e.target.value)}
              placeholder="https://..."
              className={INPUT_CLASS}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Task Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Delete Task?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleDeleteTask}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Delete <strong className="text-ink">{deleteTarget?.title}</strong>?
        </p>
      </Modal>
    </Card>
  );
}
