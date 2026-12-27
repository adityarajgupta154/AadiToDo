// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WMDOBIW6TJ
import { useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { AnimatePresence, m as motion } from 'framer-motion';
import {
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  GripVertical,
  Link2,
  Pencil,
  Play,
  Save,
  Trash2,
  Youtube,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  BottomSheet,
  Button,
  Checkbox,
  MONTH_THEMES,
  TaskTypeIllustration,
  TouchTarget,
  useToast,
  type MonthNumber,
} from '@/components/ui';
import { useIsMobile, usePrefersReducedMotion } from '@/hooks/useResponsive';
import { useUpdateTaskDetails } from '@/hooks/useRoadmapData';
import { playSfx } from '@/lib/soundPack';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { RoadmapTaskDoc, TaskType } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { resolveTaskTrack, TRACK_META } from '@/utils/taskTrack';

interface WeekTaskRowProps {
  task: RoadmapTaskDoc;
  month: MonthNumber;
  onToggleDone: (taskId: string, nextDone: boolean) => void;
  onEditMeta: (task: RoadmapTaskDoc) => void;
  onDelete: (task: RoadmapTaskDoc) => void;
  dragHandleProps?: HTMLAttributes<HTMLButtonElement>;
  isDragging?: boolean;
  setContainerRef?: (node: HTMLLIElement | null) => void;
  containerStyle?: CSSProperties;
}

const TYPE_BADGE: Record<TaskType, 'info' | 'warning' | 'gold' | 'success'> = {
  study: 'info',
  practice: 'warning',
  build: 'gold',
  revise: 'success',
};

const INPUT_CLASS =
  'min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:min-h-0 sm:py-1.5 sm:text-xs';

export function WeekTaskRow({
  task,
  month,
  onToggleDone,
  onEditMeta,
  onDelete,
  dragHandleProps,
  isDragging = false,
  setContainerRef,
  containerStyle,
}: WeekTaskRowProps) {
  const updateDetails = useUpdateTaskDetails();
  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);
  const toast = useToast();
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const mt = MONTH_THEMES[month];

  const [swipeDx, setSwipeDx] = useState(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notes, setNotes] = useState(task.notes);
  const [timeSpentMin, setTimeSpentMin] = useState(String(task.timeSpentMin || 0));
  const [resourceLink, setResourceLink] = useState(task.resourceLink);
  const [saving, setSaving] = useState(false);

  const taskSyncKey = `${task.id}|${task.notes}|${task.timeSpentMin}|${task.resourceLink}`;
  const [prevTaskSyncKey, setPrevTaskSyncKey] = useState(taskSyncKey);
  if (taskSyncKey !== prevTaskSyncKey) {
    setPrevTaskSyncKey(taskSyncKey);
    setNotes(task.notes);
    setTimeSpentMin(String(task.timeSpentMin || 0));
    setResourceLink(task.resourceLink);
  }

  const hasSavedDetails =
    Boolean(task.notes.trim()) || task.timeSpentMin > 0 || Boolean(task.resourceLink.trim());

  const isDirty =
    notes !== task.notes ||
    Number(timeSpentMin || 0) !== (task.timeSpentMin || 0) ||
    resourceLink !== task.resourceLink;

  const handleSaveDetails = async () => {
    const cleanLink = resourceLink.trim();
    if (cleanLink) {
      try {
        const parsed = new URL(cleanLink);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          toast.error('Resource link must start with http:// or https://');
          return;
        }
      } catch {
        toast.error('Enter a valid URL starting with http:// or https://');
        return;
      }
    }

    const parsedMins = Math.max(0, Number(timeSpentMin) || 0);
    setSaving(true);
    try {
      await updateDetails(task.id, {
        notes: notes.trim(),
        timeSpentMin: parsedMins,
        resourceLink: cleanLink,
      });
      toast.success('Task notes & time saved.');
      if (isMobile) setDrawerOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const detailsFormContent = (
    <div className="space-y-3.5">
      <div>
        <label
          htmlFor={`notes-${task.id}`}
          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
        >
          What I Studied (Notes)
        </label>
        <textarea
          id={`notes-${task.id}`}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Summarize key concepts, pitfalls, or code insights..."
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label
            htmlFor={`time-${task.id}`}
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
          >
            Time Spent (min)
          </label>
          <input
            id={`time-${task.id}`}
            type="number"
            min={0}
            value={timeSpentMin}
            onChange={(e) => setTimeSpentMin(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-8">
          <label
            htmlFor={`link-${task.id}`}
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
          >
            Resource Link
          </label>
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Link2
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id={`link-${task.id}`}
                type="url"
                value={resourceLink}
                onChange={(e) => setResourceLink(e.target.value)}
                placeholder="https://..."
                className={`${INPUT_CLASS} pl-8`}
              />
            </div>
            {task.resourceLink && (
              <a
                href={task.resourceLink}
                target="_blank"
                rel="noreferrer"
                aria-label="Open saved resource link"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-poster-border bg-poster-pink/60 px-2.5 text-brand-red-deep hover:bg-month-1-tint sm:min-h-0 sm:min-w-0"
              >
                <ExternalLink className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-xs text-ink-muted">
          {isDirty ? 'Unsaved changes' : 'Synced to cloud'}
        </span>
        <Button
          size="md"
          variant={isDirty ? 'primary' : 'outline'}
          loading={saving}
          leftIcon={<Save className="h-3.5 w-3.5" />}
          onClick={() => void handleSaveDetails()}
          className="min-h-[44px] w-full sm:min-h-[34px] sm:w-auto"
        >
          Save Details
        </Button>
      </div>
    </div>
  );

  return (
    <li
      ref={setContainerRef}
      data-testid={`week-task-row-${task.id}`}
      onTouchStart={(e) => {
        if (isDragging) return;
        const touch = e.touches[0];
        if (!touch) return;
        swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchMove={(e) => {
        if (!swipeStartRef.current || isDragging) return;
        const touch = e.touches[0];
        if (!touch) return;
        const dx = touch.clientX - swipeStartRef.current.x;
        const dy = touch.clientY - swipeStartRef.current.y;
        if (Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 12) {
          setSwipeDx(Math.max(-90, Math.min(90, dx)));
        }
      }}
      onTouchEnd={() => {
        if (swipeDx >= 64) {
          triggerHaptic('complete');
          onToggleDone(task.id, !task.done);
        } else if (swipeDx <= -64) {
          playSfx('pop');
          triggerHaptic('tap');
          onEditMeta(task);
        }
        swipeStartRef.current = null;
        setSwipeDx(0);
      }}
      style={
        swipeDx !== 0
          ? { ...containerStyle, transform: `translateX(${swipeDx}px)` }
          : containerStyle
      }
      className={`overflow-hidden rounded-poster-sm border transition-[opacity,background-color,border-color,transform] duration-200 ${
        isDragging ? 'ring-2 ring-brand-red shadow-lg' : ''
      } ${
        task.done
          ? 'border-black/5 bg-gray-50/85 opacity-80'
          : `${mt.tintClass} ${mt.borderClass}`
      }`}
    >
      {/* Row 1: Drag handle + 28px checkbox + full-width wrapping title; Row 2: Type badge, Time, Focus, Notes & Actions */}
      <div className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {dragHandleProps && (
            <button
              type="button"
              aria-label={`Reorder ${task.title}`}
              className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-ink-muted hover:text-ink active:cursor-grabbing touch-none"
              {...dragHandleProps}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <Checkbox
            size="lg"
            month={month}
            checked={task.done}
            onChange={(checked) => onToggleDone(task.id, checked)}
            label={task.title}
            className="w-full min-w-0 flex-1 [overflow-wrap:break-word] text-sm font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pl-10 sm:shrink-0 sm:justify-end sm:pl-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <TaskTypeIllustration type={task.type} size={22} />
            {(() => {
              const track = resolveTaskTrack(task);
              const meta = TRACK_META[track];
              return <Badge variant={meta.badgeVariant}>{meta.label}</Badge>;
            })()}
            <Badge variant={TYPE_BADGE[task.type]}>{task.type}</Badge>
            <Badge variant="default">{task.estMinutes}m</Badge>
            {task.legacy && <Badge variant="default">Legacy</Badge>}
            {task.preCompleted && <Badge variant="default">Pre-done</Badge>}

            {task.timeSpentMin > 0 && (
              <Badge variant="info">
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>{task.timeSpentMin}m spent</span>
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {typeof task.lectureNo === 'number' && task.resourceLink && (
              <button
                type="button"
                title="Watch on YouTube"
                aria-label={`Watch on YouTube: Lecture ${task.lectureNo}`}
                data-testid={`task-watch-btn-${task.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(task.resourceLink, '_blank', 'noopener,noreferrer');
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-red-500/35 bg-red-50 px-2.5 text-xs font-extrabold text-red-700 transition-colors hover:bg-red-600 hover:text-white dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-600 dark:hover:text-white sm:min-h-[34px] sm:min-w-[34px] sm:text-[11px]"
              >
                <Youtube className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span>Watch</span>
              </button>
            )}
            {task.a2zSection && (
              <Link
                to={`/roadmap/a2z#${task.a2zSection}`}
                title="Open A2Z section"
                aria-label={`Open A2Z section ${task.a2zSection}`}
                data-testid={`task-a2z-link-${task.id}`}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-50 px-2.5 text-xs font-extrabold text-indigo-700 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/35 dark:text-indigo-300 sm:min-h-[34px] sm:text-[11px]"
              >
                <span>A2Z</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}
            {!task.done && (
              <button
                type="button"
                aria-label={`Start focus for ${task.title}`}
                data-testid={`task-focus-btn-${task.id}`}
                onClick={() => {
                  playSfx('pop');
                  openFocusWithTask({ id: task.id, title: task.title });
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-brand-red/30 bg-brand-red/10 px-2.5 py-1 text-xs font-extrabold text-brand-red-deep transition-colors hover:bg-brand-red hover:text-white sm:min-h-[34px] sm:text-[11px]"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Focus</span>
              </button>
            )}
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-label={`Toggle notes and details for ${task.title}`}
              onClick={() => setDrawerOpen((v) => !v)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition-colors sm:min-h-[34px] sm:px-2.5 sm:text-[11px] ${
                drawerOpen || hasSavedDetails
                  ? 'border-poster-border bg-white text-brand-red-deep'
                  : 'border-black/10 bg-white/80 text-ink-muted hover:text-ink'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notes</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform ${drawerOpen && !isMobile ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            <TouchTarget
              aria-label={`Edit ${task.title}`}
              onClick={() => onEditMeta(task)}
              className="text-ink-muted hover:bg-white hover:text-ink sm:min-h-[34px] sm:min-w-[34px]"
            >
              <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </TouchTarget>
            <TouchTarget
              aria-label={`Delete ${task.title}`}
              onClick={() => onDelete(task)}
              className="text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-[34px] sm:min-w-[34px]"
            >
              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </TouchTarget>
          </div>
        </div>
      </div>

      {/* Desktop expandable drawer */}
      {!isMobile && (
        <AnimatePresence initial={false}>
          {drawerOpen && (
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reduced ? 0.08 : 0.2, ease: 'easeOut' }}
              className="overflow-hidden border-t border-black/5 bg-white/95"
            >
              <div className="px-4 py-3.5">{detailsFormContent}</div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Mobile BottomSheet drawer */}
      {isMobile && (
        <BottomSheet
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title="Task Notes & Details"
          description={task.title}
        >
          {detailsFormContent}
        </BottomSheet>
      )}
    </li>
  );
}
