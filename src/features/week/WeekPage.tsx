import { useEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Plus,
  Youtube,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Mascot,
  Modal,
  MONTH_THEMES,
  ProgressBar,
  ProgressRing,
  Skeleton,
  useToast,
  type MonthNumber,
} from '@/components/ui';
import { EMPTY_STATE_COPY } from '@/data/copy';
import { START_LECTURE, TOTAL_PLAYLIST_LECTURES } from '@/data/playlists/codehelpJava';
import { WeekA2zCard } from '@/features/a2z/WeekA2zCard';
import { useAuth } from '@/features/auth/useAuth';
import {
  useMarkWeekComplete,
  useReorderTasks,
  useRoadmapMetrics,
  useToggleTask,
  useUpdateTaskDetails,
  useWeeks,
} from '@/hooks/useRoadmapData';
import { playSfx } from '@/lib/soundPack';
import { triggerHaptic } from '@/utils/haptics';
import {
  addRoadmapTask,
  deleteRoadmapTask,
  updateWeekMeta,
} from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { PourScroll } from '@/motion';
import type { RoadmapTaskDoc, TaskTrack, TaskType, WeekStatus } from '@/types';
import { getDeadlineCountdown } from '@/utils/progress';
import {
  CORE_TRACK_FILTER_OPTIONS,
  resolveTaskTrack,
  TRACK_META,
} from '@/utils/taskTrack';
import { WeekDsaPanel } from './WeekDsaPanel';
import { WeekTaskRow } from './WeekTaskRow';

const STATUS_BADGE: Record<WeekStatus, 'success' | 'danger' | 'info' | 'default'> = {
  Done: 'success',
  Late: 'danger',
  'In Progress': 'info',
  Upcoming: 'default',
};

const INPUT_CLASS =
  'min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-medium text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:min-h-[38px] sm:text-sm';

function SortableTaskRow({
  task,
  month,
  onToggleDone,
  onEditMeta,
  onDelete,
}: {
  task: RoadmapTaskDoc;
  month: MonthNumber;
  onToggleDone: (taskId: string, nextDone: boolean) => void;
  onEditMeta: (task: RoadmapTaskDoc) => void;
  onDelete: (task: RoadmapTaskDoc) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <WeekTaskRow
      task={task}
      month={month}
      onToggleDone={onToggleDone}
      onEditMeta={onEditMeta}
      onDelete={onDelete}
      setContainerRef={setNodeRef}
      containerStyle={style}
      dragHandleProps={{ ...attributes, ...listeners }}
      isDragging={isDragging}
    />
  );
}

export function WeekPage() {
  const { n } = useParams<{ n: string }>();
  const navigate = useNavigate();
  const rawNum = Number(n);
  const weekNum = Number.isInteger(rawNum) && rawNum >= 1 && rawNum <= 24 ? rawNum : 1;
  const weekId = `w${weekNum}`;
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { user } = useAuth();
  const { weeks, loading } = useWeeks();
  const { tasksByWeek, weekProgress, weekStatus, currentWeekIndex } = useRoadmapMetrics();
  const toggleTask = useToggleTask();
  const reorderTasks = useReorderTasks();
  const updateTaskDetails = useUpdateTaskDetails();
  const markComplete = useMarkWeekComplete();
  const toast = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = tasks.findIndex((t) => t.id === active.id);
    const newIdx = tasks.findIndex((t) => t.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const nextOrder = arrayMove(tasks, oldIdx, newIdx).map((t) => t.id);
    playSfx('tick');
    triggerHaptic('complete');
    void reorderTasks(weekId, nextOrder);
  };

  const week = weeks.find((w) => w.id === weekId);
  const monthNum = (week?.month ?? Math.ceil(weekNum / 4)) as MonthNumber;
  const mt = MONTH_THEMES[monthNum];
  const tasks = tasksByWeek[weekId] ?? [];
  const prog = weekProgress[weekId] ?? { done: 0, total: 0, percent: 0 };
  const [pourPulseKey, setPourPulseKey] = useState(0);
  const [trackFilter, setTrackFilter] = useState<'all' | 'java' | 'dsa' | 'python'>('all');
  const [legacyOpen, setLegacyOpen] = useState(false);
  const status = weekStatus[weekId] ?? 'Upcoming';

  const activeTasks = tasks.filter((t) => !t.legacy);
  const legacyTasks = tasks.filter((t) => Boolean(t.legacy));

  // CodeHelp Java Playlist summary (uses global tasksByWeek to count unique lectures >= START_LECTURE watched out of 129)
  const weekLectures = activeTasks.filter(
    (t) =>
      t.source === 'codehelp-java' &&
      typeof t.lectureNo === 'number' &&
      t.lectureNo >= START_LECTURE
  );
  const weekLectureNos = Array.from(
    new Set(weekLectures.map((t) => t.lectureNo as number))
  ).sort((a, b) => a - b);
  const nextUntickedLecture = weekLectures.find((t) => !t.done && t.resourceLink);
  const watchedLectureNosGlobal = new Set<number>();
  const allLectureTasksByNo = new Map<number, RoadmapTaskDoc[]>();
  for (const list of Object.values(tasksByWeek)) {
    for (const t of list) {
      if (
        !t.legacy &&
        t.source === 'codehelp-java' &&
        typeof t.lectureNo === 'number' &&
        t.lectureNo >= START_LECTURE
      ) {
        const arr = allLectureTasksByNo.get(t.lectureNo) ?? [];
        arr.push(t);
        allLectureTasksByNo.set(t.lectureNo, arr);
      }
    }
  }
  for (const [lecNo, parts] of allLectureTasksByNo.entries()) {
    if (parts.length > 0 && parts.every((p) => p.done)) {
      watchedLectureNosGlobal.add(lecNo);
    }
  }
  const totalWatchedPercent = Math.min(
    100,
    Math.round((watchedLectureNosGlobal.size / TOTAL_PLAYLIST_LECTURES) * 100)
  );

  const trackProgressSummary = (['java', 'dsa', 'python', 'react', 'ml', 'ai', 'devops', 'general'] as TaskTrack[])
    .map((tr) => {
      const list = tasks.filter((t) => resolveTaskTrack(t) === tr);
      if (list.length === 0) return null;
      return {
        track: tr,
        label: TRACK_META[tr].label,
        badgeVariant: TRACK_META[tr].badgeVariant,
        done: list.filter((t) => t.done).length,
        total: list.length,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const weekTrackFilterOptions: Array<{ id: 'all' | 'java' | 'dsa' | 'python'; label: string }> =
    trackProgressSummary.some((item) => item.track === 'python')
      ? [...CORE_TRACK_FILTER_OPTIONS, { id: 'python', label: 'Python' }]
      : CORE_TRACK_FILTER_OPTIONS;

  const filteredTasks =
    trackFilter === 'all'
      ? activeTasks
      : activeTasks.filter((t) => resolveTaskTrack(t) === trackFilter);
  const pendingTaskIds = tasks.filter((t) => !t.done).map((t) => t.id);
  const allDone = tasks.length > 0 && pendingTaskIds.length === 0;

  // Add custom task inline form / mobile BottomSheet
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<TaskType>('study');
  const [newMinutes, setNewMinutes] = useState('60');
  const [addingTask, setAddingTask] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);

  // Sticky mini progress header observer
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const [showStickyMini, setShowStickyMini] = useState(false);
  const reflectionRef = useRef<HTMLTextAreaElement | null>(null);

  // Edit / Delete Task modals
  const [editingTask, setEditingTask] = useState<RoadmapTaskDoc | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState<TaskType>('study');
  const [editMinutes, setEditMinutes] = useState('60');
  const [savingMeta, setSavingMeta] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RoadmapTaskDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Mark week complete confirmation modal
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Week Reflection auto-save
  const serverRefl = week?.reflection ?? '';
  const reflSyncKey = `${weekId}|${serverRefl}`;
  const [prevReflSyncKey, setPrevReflSyncKey] = useState(reflSyncKey);
  const [reflection, setReflection] = useState(serverRefl);
  const [reflectionState, setReflectionState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const lastSavedReflection = useRef(serverRefl);
  const debounceTimer = useRef<number | null>(null);

  if (reflSyncKey !== prevReflSyncKey) {
    setPrevReflSyncKey(reflSyncKey);
    setReflection(serverRefl);
    setReflectionState('idle');
  }

  useEffect(() => {
    lastSavedReflection.current = week?.reflection ?? '';
  }, [weekId, week?.reflection]);

  // Auto-grow reflection textarea as content changes
  useEffect(() => {
    const el = reflectionRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(88, el.scrollHeight)}px`;
  }, [reflection]);

  // Observe week header card visibility for sticky mini progress bar
  useEffect(() => {
    const target = heroCardRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setShowStickyMini(!entry.isIntersecting);
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0.05 }
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, [week?.id]);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    };
  }, []);

  // Keyboard arrow shortcuts (← / →) between weeks when not inside an input/modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (editingTask || deleteTarget || completeConfirmOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft' && weekNum > 1) {
        e.preventDefault();
        navigate(`/week/${weekNum - 1}`);
      } else if (e.key === 'ArrowRight' && weekNum < 24) {
        e.preventDefault();
        navigate(`/week/${weekNum + 1}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completeConfirmOpen, deleteTarget, editingTask, navigate, weekNum]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, a')) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.changedTouches[0];
    // Respect OS back/forward edge swipe zones
    if (touch.clientX < 28 || touch.clientX > window.innerWidth - 28) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 75 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (dx < 0 && weekNum < 24) {
      navigate(`/week/${weekNum + 1}`);
    } else if (dx > 0 && weekNum > 1) {
      navigate(`/week/${weekNum - 1}`);
    }
  };

  const persistReflection = async (value: string) => {
    if (!user || !week || value === lastSavedReflection.current) return;
    setReflectionState('saving');
    try {
      await updateWeekMeta(user.uid, week.id, { reflection: value });
      lastSavedReflection.current = value;
      useRoadmapStore.setState((s) => ({
        weeks: s.weeks.map((w) => (w.id === week.id ? { ...w, reflection: value } : w)),
      }));
      setReflectionState('saved');
    } catch (err) {
      setReflectionState('idle');
      toast.error(err instanceof Error ? err.message : 'Failed to save reflection.');
    }
  };

  const handleReflectionChange = (value: string) => {
    setReflection(value);
    setReflectionState('idle');
    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    debounceTimer.current = window.setTimeout(() => {
      void persistReflection(value);
    }, 700);
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim()) return;
    const estMinutes = Math.max(5, Number(newMinutes) || 60);
    const nextOrder = tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) + 1 : 1;

    setAddingTask(true);
    try {
      await addRoadmapTask(user.uid, {
        weekId,
        title: newTitle.trim(),
        type: newType,
        estMinutes,
        order: nextOrder,
      });
      setNewTitle('');
      setAddSheetOpen(false);
      toast.success('Custom task added!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add task.');
    } finally {
      setAddingTask(false);
    }
  };

  const openEditTask = (t: RoadmapTaskDoc) => {
    setEditingTask(t);
    setEditTitle(t.title);
    setEditType(t.type);
    setEditMinutes(String(t.estMinutes));
  };

  const handleSaveTaskMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    setSavingMeta(true);
    try {
      await updateTaskDetails(editingTask.id, {
        title: editTitle.trim(),
        type: editType,
        estMinutes: Math.max(5, Number(editMinutes) || 60),
      });
      toast.success('Task updated.');
      setEditingTask(null);
    } finally {
      setSavingMeta(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteRoadmapTask(user.uid, deleteTarget.id);
      toast.info('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkWeekCompleteClick = () => {
    if (pendingTaskIds.length > 0) {
      setCompleteConfirmOpen(true);
    } else {
      void executeMarkWeekComplete();
    }
  };

  const executeMarkWeekComplete = async () => {
    setCompleting(true);
    try {
      await markComplete(weekId, pendingTaskIds);
      setCompleteConfirmOpen(false);
    } finally {
      setCompleting(false);
    }
  };

  const countdown = week
    ? getDeadlineCountdown(week.startDate, week.endDate, allDone)
    : { label: '—', tone: 'default' as const };

  return (
    <AppShell>
      <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      {/* Breadcrumb & Prev / Next Week Nav */}
      <Breadcrumbs
        items={[
          { label: 'Roadmap', to: '/roadmap' },
          { label: `Month ${monthNum}`, to: `/month/${monthNum}` },
          { label: `Week ${weekNum}` },
        ]}
        rightSlot={
          <div className="flex items-center gap-2">
            {weekNum > 1 ? (
              <Link to={`/week/${weekNum - 1}`}>
                <Button size="sm" variant="outline" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                  W{weekNum - 1}
                </Button>
              </Link>
            ) : (
              <Button size="sm" variant="outline" disabled leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                W1
              </Button>
            )}
            {weekNum < 24 ? (
              <Link to={`/week/${weekNum + 1}`}>
                <Button size="sm" variant="outline" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  W{weekNum + 1}
                </Button>
              </Link>
            ) : (
              <Button size="sm" variant="outline" disabled rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                W24
              </Button>
            )}
          </div>
        }
      />

      <p className="mb-3 text-right text-[11px] font-medium text-ink-muted md:hidden">
        Swipe left/right to switch weeks
      </p>

      {/* Sticky Mini Progress Bar when header scrolls past */}
      {showStickyMini && week && (
        <div className="sticky top-[3.35rem] z-20 mb-3 rounded-2xl border border-poster-border/80 bg-white/95 px-3.5 py-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#151a26]/95 md:top-[4.25rem]">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-ink">
            <span className="truncate">
              W{week.index} · {week.title.replace(/^Week \d+:\s*/, '')}
            </span>
            <span className="shrink-0 tabular-nums text-brand-red-deep">
              {prog.done}/{prog.total} ({prog.percent}%)
            </span>
          </div>
          <ProgressBar value={prog.percent} variant="month" month={monthNum} size="sm" className="mt-1.5" />
        </div>
      )}

      {/* Week Header Card */}
      {loading ? (
        <Skeleton variant="card" />
      ) : !week ? (
        <EmptyState
          illustration="roadmap"
          title={`Week ${weekNum} not found`}
          description="Seed your roadmap from Settings or return to the 24-week Roadmap overview."
          actionLabel="Back to Roadmap"
          actionTo="/roadmap"
        />
      ) : (
        <div className="space-y-6">
          <div ref={heroCardRef}>
          <Card padding="none" accent={`month${monthNum}`} className="overflow-hidden">
            <div className={`${mt.gradientClass} px-4 py-4 sm:px-6 sm:py-5 ${mt.headerTextClass}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/95 p-1 shadow-sm">
                    <Mascot
                      mood={allDone ? 'celebrating' : 'focused'}
                      size={44}
                      animate={false}
                      aria-label={`Week ${week.index} progress ${prog.percent}%`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold sm:text-xs ${mt.pillBgClass}`}>
                        Month {monthNum} · W{week.index}
                      </span>
                      {week.index === currentWeekIndex && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-brand-red-deep">
                          Current Week
                        </span>
                      )}
                    </div>
                    <h1 className="mt-1.5 line-clamp-2 font-display text-lg font-black leading-snug tracking-tight sm:text-2xl">
                      {week.title}
                    </h1>
                    <p className="mt-0.5 text-xs font-semibold opacity-90">{week.theme}</p>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold opacity-90">
                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">
                        {week.startDate} → {week.endDate}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-poster-sm bg-white/95 px-3.5 py-2.5 text-ink shadow-sm sm:justify-start sm:gap-4 sm:px-4 sm:py-3">
                  <ProgressRing
                    value={prog.percent}
                    size={62}
                    strokeWidth={6}
                    month={monthNum}
                    sublabel={`${prog.done}/${prog.total}`}
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={STATUS_BADGE[status]}>{status}</Badge>
                      <Badge variant={countdown.tone}>{countdown.label}</Badge>
                    </div>
                    <Button
                      size="sm"
                      variant={allDone ? 'outline' : 'primary'}
                      disabled={allDone || completing}
                      loading={completing}
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={handleMarkWeekCompleteClick}
                      className="min-h-[40px] sm:min-h-[34px]"
                    >
                      {allDone ? 'Week Complete ✓' : 'Mark week complete'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
          </div>

          {/* Task Checklist + Sticky Mini-Glass PourScroll */}
          <Card accent="red" radius="md">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-black/5 pb-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-extrabold text-ink">
                  Tasks Checklist ({prog.done}/{prog.total})
                </h2>
                <p className="text-xs text-ink-muted">
                  Tick tasks as you complete them — each tick pours liquid into your Week Cup.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="sticky top-[4.5rem] z-10">
                  <PourScroll
                    variant="mini-glass"
                    progress={prog.total > 0 ? prog.done / prog.total : 0}
                    colour={mt.accentHex}
                    pourPulseKey={pourPulseKey}
                    title={`W${week.index} Cup`}
                    subtitle={`${prog.done}/${prog.total} ticked`}
                  />
                </div>
                <Badge month={monthNum}>{prog.percent}% done</Badge>
              </div>
            </div>

            {allDone && (
              <Card
                accent="gold"
                tinted
                variant="sticker"
                padding="sm"
                className="mb-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Mascot mood="celebrating" size="sm" />
                  <div>
                    <div className="font-display text-sm font-black text-ink">
                      Week Warrior! Poora week crush kar diya 🏆
                    </div>
                    <p className="text-xs font-medium text-ink-muted">
                      Every scheduled task for Week {week.index} is complete.
                    </p>
                  </div>
                </div>
                <Badge variant="success" sticker>
                  100% Week Complete
                </Badge>
              </Card>
            )}

            {weekLectureNos.length > 0 && (
              <div
                data-testid="codehelp-playlist-card"
                className="mb-4 rounded-2xl border-2 border-red-500/35 bg-gradient-to-r from-red-50/90 via-white to-amber-50/60 p-3.5 dark:border-red-400/30 dark:from-[#261822] dark:via-[#192033] dark:to-[#222030]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Youtube className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                      <span className="font-display text-sm font-extrabold text-ink">
                        CodeHelp Java playlist: lectures{' '}
                        {weekLectureNos[0] === weekLectureNos[weekLectureNos.length - 1]
                          ? weekLectureNos[0]
                          : `${weekLectureNos[0]}–${weekLectureNos[weekLectureNos.length - 1]}`}{' '}
                        this week
                      </span>
                      <Badge variant="red">
                        {watchedLectureNosGlobal.size}/{TOTAL_PLAYLIST_LECTURES} total watched
                      </Badge>
                    </div>
                    <p className="text-[11px] font-medium text-ink-muted">
                      Playlist by CodeHelp - by Babbar. Not affiliated.
                    </p>
                  </div>
                  {nextUntickedLecture && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      leftIcon={<Youtube className="h-3.5 w-3.5" />}
                      data-testid="playlist-watch-next-btn"
                      onClick={() =>
                        window.open(
                          nextUntickedLecture.resourceLink,
                          '_blank',
                          'noopener,noreferrer'
                        )
                      }
                    >
                      Watch next
                    </Button>
                  )}
                </div>
                <div className="mt-2.5">
                  <ProgressBar value={totalWatchedPercent} month={monthNum} size="sm" />
                </div>
              </div>
            )}

            {trackProgressSummary.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-poster-border/60 bg-poster-pink/35 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Filter week tasks by track"
                >
                  {weekTrackFilterOptions.map((opt) => {
                    const active = trackFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTrackFilter(opt.id)}
                        className={`min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold transition-colors ${
                          active
                            ? 'border-[#1F2430] bg-ribbon-red text-white shadow-sticker-sm'
                            : 'border-poster-border/70 bg-white text-ink-muted hover:text-ink dark:border-white/15 dark:bg-[#19202e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5"
                  aria-label="Per-track progress"
                >
                  {trackProgressSummary.map((item) => (
                    <Badge key={item.track} variant={item.badgeVariant}>
                      {item.label} {item.done}/{item.total}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {tasks.length === 0 ? (
              <EmptyState
                illustration="roadmap"
                title={EMPTY_STATE_COPY.weekTasks.title}
                description={EMPTY_STATE_COPY.weekTasks.description}
              />
            ) : filteredTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-poster-border bg-white/70 px-4 py-6 text-center text-xs font-semibold text-ink-muted dark:bg-white/5">
                No {trackFilter.toUpperCase()} tasks scheduled in Week {week.index}.{' '}
                <button
                  type="button"
                  onClick={() => setTrackFilter('all')}
                  className="font-extrabold text-brand-red underline"
                >
                  Show all tasks
                </button>
              </div>
            ) : trackFilter !== 'all' ? (
              <ul className="space-y-2.5">
                {filteredTasks.map((task) => (
                  <WeekTaskRow
                    key={task.id}
                    task={task}
                    month={monthNum}
                    onToggleDone={(id, next) => {
                      if (next) setPourPulseKey((k) => k + 1);
                      void toggleTask(id, next);
                    }}
                    onEditMeta={openEditTask}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </ul>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={activeTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="space-y-2.5">
                    {activeTasks.map((task) => (
                      <SortableTaskRow
                        key={task.id}
                        task={task}
                        month={monthNum}
                        onToggleDone={(id, next) => {
                          if (next) setPourPulseKey((k) => k + 1);
                          void toggleTask(id, next);
                        }}
                        onEditMeta={openEditTask}
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}

            {legacyTasks.length > 0 && (
              <div
                className="mt-4 rounded-2xl border border-dashed border-poster-border/80 bg-black/[0.02] p-3 dark:border-white/15 dark:bg-white/[0.02]"
                data-testid="legacy-tasks-section"
              >
                <button
                  type="button"
                  aria-expanded={legacyOpen}
                  onClick={() => setLegacyOpen((v) => !v)}
                  className="flex min-h-[38px] w-full items-center justify-between gap-2 text-left text-xs font-extrabold text-ink-muted hover:text-ink"
                >
                  <span>
                    Old tasks (kept) · {legacyTasks.filter((t) => t.done).length}/{legacyTasks.length}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${legacyOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {legacyOpen && (
                  <ul className="mt-2.5 space-y-2">
                    {legacyTasks.map((task) => (
                      <WeekTaskRow
                        key={task.id}
                        task={task}
                        month={monthNum}
                        onToggleDone={(id, next) => {
                          if (next) setPourPulseKey((k) => k + 1);
                          void toggleTask(id, next);
                        }}
                        onEditMeta={openEditTask}
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Mobile: BottomSheet trigger; Desktop md+: inline add custom task form */}
            <div className="mt-4 border-t border-black/5 pt-4 md:hidden">
              <Button
                type="button"
                variant="outline"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setAddSheetOpen(true)}
                className="min-h-[48px] w-full"
              >
                Add Custom Task to W{weekNum}
              </Button>
            </div>

            <form
              onSubmit={handleAddTask}
              className="mt-4 hidden flex-wrap items-center gap-2 border-t border-black/5 pt-4 md:flex"
            >
              <input
                type="text"
                aria-label="Add custom task title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={`Add custom task to W${weekNum}...`}
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:min-h-[38px] sm:w-auto sm:min-w-[190px] sm:flex-1 sm:text-xs"
              />
              <select
                aria-label="Custom task type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as TaskType)}
                className="min-h-[44px] rounded-xl border border-poster-border bg-white px-2.5 py-2 text-base font-semibold text-ink sm:min-h-[38px] sm:text-xs"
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
                className="min-h-[44px] w-24 rounded-xl border border-poster-border bg-white px-2.5 py-2 text-base font-semibold tabular-nums text-ink sm:min-h-[38px] sm:w-20 sm:text-xs"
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
          </Card>

          {/* DSA This Week + Practice Finder Slot */}
          <WeekDsaPanel weekId={weekId} />

          {/* Striver A2Z Sheet Problems for this Week */}
          <WeekA2zCard weekId={weekId} />

          {/* Week Reflection Auto-Save */}
          <Card accent="red" radius="md">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold text-ink">
                  Week {weekNum} Reflection
                </h2>
                <p className="text-xs text-ink-muted">
                  What clicked this week? Any blockers or patterns to revisit next Sunday? Auto-saves
                  as you type.
                </p>
              </div>
              <Badge
                variant={
                  reflectionState === 'saving'
                    ? 'warning'
                    : reflectionState === 'saved'
                      ? 'success'
                      : 'default'
                }
              >
                {reflectionState === 'saving'
                  ? 'Saving...'
                  : reflectionState === 'saved'
                    ? 'Saved'
                    : 'Auto-save'}
              </Badge>
            </div>
            <textarea
              ref={reflectionRef}
              aria-label={`Week ${weekNum} reflection note`}
              rows={3}
              value={reflection}
              onChange={(e) => handleReflectionChange(e.target.value)}
              onBlur={() => void persistReflection(reflection)}
              placeholder="Write your end-of-week takeaways..."
              className={`${INPUT_CLASS} resize-none overflow-hidden`}
            />
          </Card>

          {/* Mobile Previous / Next Week Action Row */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-poster-border/80 bg-white/95 px-3 py-2 shadow-poster dark:border-white/10 dark:bg-[#151a26]/95 md:hidden">
            {weekNum > 1 ? (
              <Link to={`/week/${weekNum - 1}`} className="flex-1">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  className="min-h-[44px] w-full"
                >
                  Prev W{weekNum - 1}
                </Button>
              </Link>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                className="min-h-[44px] flex-1"
              >
                Prev
              </Button>
            )}
            <span className="px-2 text-xs font-extrabold tabular-nums text-ink-muted">
              W{weekNum}/24
            </span>
            {weekNum < 24 ? (
              <Link to={`/week/${weekNum + 1}`} className="flex-1">
                <Button
                  size="sm"
                  variant="primary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="min-h-[44px] w-full"
                >
                  Next W{weekNum + 1}
                </Button>
              </Link>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="min-h-[44px] flex-1"
              >
                Next
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Add Custom Task BottomSheet */}
      <BottomSheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title={`Add Custom Task to W${weekNum}`}
        description="Task saves directly to your weekly checklist."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddSheetOpen(false)} disabled={addingTask}>
              Cancel
            </Button>
            <Button type="submit" form="mobile-add-task-form" variant="primary" loading={addingTask}>
              Add Task
            </Button>
          </>
        }
      >
        <form id="mobile-add-task-form" onSubmit={handleAddTask} className="space-y-3.5">
          <div>
            <label htmlFor="mobile-task-title" className="mb-1 block text-xs font-bold text-ink">
              Task Title *
            </label>
            <input
              id="mobile-task-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`Add custom task to W${weekNum}...`}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mobile-task-type" className="mb-1 block text-xs font-bold text-ink">
                Type
              </label>
              <select
                id="mobile-task-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as TaskType)}
                className={INPUT_CLASS}
              >
                <option value="study">study</option>
                <option value="practice">practice</option>
                <option value="build">build</option>
                <option value="revise">revise</option>
              </select>
            </div>
            <div>
              <label htmlFor="mobile-task-min" className="mb-1 block text-xs font-bold text-ink">
                Est. Minutes
              </label>
              <input
                id="mobile-task-min"
                type="number"
                min={5}
                value={newMinutes}
                onChange={(e) => setNewMinutes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </form>
      </BottomSheet>

      {/* Edit Task Modal */}
      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        size="sm"
        title="Edit Task"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingTask(null)} disabled={savingMeta}>
              Cancel
            </Button>
            <Button type="submit" form="week-edit-task-form" variant="primary" loading={savingMeta}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="week-edit-task-form" onSubmit={handleSaveTaskMeta} className="space-y-3">
          <div>
            <label htmlFor="wt-title" className="mb-1 block text-xs font-bold text-ink">
              Task Title *
            </label>
            <input
              id="wt-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wt-type" className="mb-1 block text-xs font-bold text-ink">
                Type
              </label>
              <select
                id="wt-type"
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
              <label htmlFor="wt-min" className="mb-1 block text-xs font-bold text-ink">
                Est. Minutes
              </label>
              <input
                id="wt-min"
                type="number"
                min={5}
                value={editMinutes}
                onChange={(e) => setEditMinutes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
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
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="primary" loading={deleting} onClick={handleConfirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Delete <strong className="text-ink">{deleteTarget?.title}</strong> from Week {weekNum}?
        </p>
      </Modal>

      {/* Confirm Mark Week Complete Modal */}
      <Modal
        open={completeConfirmOpen}
        onClose={() => setCompleteConfirmOpen(false)}
        size="sm"
        title={`Complete Week ${weekNum}?`}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setCompleteConfirmOpen(false)}
              disabled={completing}
            >
              Cancel
            </Button>
            <Button variant="primary" loading={completing} onClick={executeMarkWeekComplete}>
              Yes, Complete Week
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          There {pendingTaskIds.length === 1 ? 'is' : 'are'} still{' '}
          <strong className="text-ink">{pendingTaskIds.length}</strong> pending task(s) in Week{' '}
          {weekNum}. Completing the week will mark all remaining tasks as done.
        </p>
      </Modal>
      </div>
    </AppShell>
  );
}
