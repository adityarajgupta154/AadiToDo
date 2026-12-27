// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-22J5IAQEEW
import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Clock, Flame, Minus, Plus, Trash2, Trophy } from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  HandDrawnUnderline,
  StatTile,
  StickyNote,
} from '@/components/notebook';
import {
  Badge,
  Button,
  Card,
  CountUp,
  EmptyState,
  ProgressBar,
  PulseFlame,
  Skeleton,
  TouchTarget,
  useToast,
} from '@/components/ui';
import { EMPTY_STATE_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';
import {
  useLogs,
  useRoadmapMetrics,
  useSaveStudyLog,
  useTasks,
  useWeeks,
} from '@/hooks/useRoadmapData';
import { deleteStudyLog } from '@/lib/firestoreService';
import { formatDateKey } from '@/utils/progress';
import {
  getCompletedTaskTitlesForDate,
  getTimetableForDate,
} from '@/utils/studyStats';
import { ActivityHeatmap } from './components/ActivityHeatmap';

const MOOD_OPTIONS = ['⚡ Energized', '🙂 Good', '😐 Okay', '😴 Tired'];
const HOUR_PRESETS = [1, 2, 3, 3.5, 4];

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:text-sm';

export function LogPage() {
  const { user } = useAuth();
  const { logs, loading } = useLogs();
  const { tasks } = useTasks();
  const { weeks } = useWeeks();
  const {
    startDate,
    dailyTargetHours,
    currentWeekIndex,
    activityMap,
    streaks,
    hoursSummary,
  } = useRoadmapMetrics();
  const saveLog = useSaveStudyLog();
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState(formatDateKey(new Date()));
  const [hoursStudied, setHoursStudied] = useState(String(dailyTargetHours));
  const [focusArea, setFocusArea] = useState(getTimetableForDate(selectedDate).focus);
  const [mood, setMood] = useState('🙂 Good');
  const [note, setNote] = useState('');
  const [customTopics, setCustomTopics] = useState<string[]>([]);
  const [topicDraft, setTopicDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const autoTopicsToday = useMemo(
    () => getCompletedTaskTitlesForDate(tasks, selectedDate),
    [tasks, selectedDate]
  );

  // Sync form fields whenever selectedDate or saved logs change
  const existingLogForSelected = logs.find((l) => l.date === selectedDate);
  const logSyncKey = existingLogForSelected
    ? `${selectedDate}|${existingLogForSelected.hoursStudied}|${existingLogForSelected.focusArea}|${existingLogForSelected.mood}|${existingLogForSelected.note}|${existingLogForSelected.topicsDone.join('\u0000')}`
    : `${selectedDate}|none|${dailyTargetHours}|${autoTopicsToday.join('\u0000')}`;
  const [prevLogSyncKey, setPrevLogSyncKey] = useState(logSyncKey);

  if (logSyncKey !== prevLogSyncKey) {
    setPrevLogSyncKey(logSyncKey);
    if (existingLogForSelected) {
      setHoursStudied(String(existingLogForSelected.hoursStudied));
      setFocusArea(existingLogForSelected.focusArea || getTimetableForDate(selectedDate).focus);
      setMood(existingLogForSelected.mood || '🙂 Good');
      setNote(existingLogForSelected.note);
      const autoSet = new Set(autoTopicsToday);
      setCustomTopics(existingLogForSelected.topicsDone.filter((t) => !autoSet.has(t)));
    } else {
      setHoursStudied(String(dailyTargetHours));
      setFocusArea(getTimetableForDate(selectedDate).focus);
      setMood('🙂 Good');
      setNote('');
      setCustomTopics([]);
    }
  }

  const combinedTopics = useMemo(
    () => Array.from(new Set([...autoTopicsToday, ...customTopics])),
    [autoTopicsToday, customTopics]
  );

  const handleAddTopic = () => {
    const trimmed = topicDraft.trim();
    if (!trimmed) return;
    if (!combinedTopics.includes(trimmed)) {
      setCustomTopics((prev) => [...prev, trimmed]);
    }
    setTopicDraft('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedHours = Number(hoursStudied);
    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 24) {
      toast.error('Enter valid study hours between 0 and 24.');
      return;
    }

    setSaving(true);
    try {
      await saveLog({
        date: selectedDate,
        hoursStudied: Math.round(parsedHours * 10) / 10,
        focusArea: focusArea.trim() || getTimetableForDate(selectedDate).focus,
        topicsDone: combinedTopics,
        mood,
        note: note.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dateKey: string) => {
    if (!user) return;
    try {
      await deleteStudyLog(user.uid, dateKey);
      toast.info(`Deleted study log for ${dateKey}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete log.');
    }
  };

  const recentWeeksSummary = hoursSummary.hoursByWeek.filter(
    (w) => w.hours > 0 || (w.index >= Math.max(1, currentWeekIndex - 3) && w.index <= currentWeekIndex)
  );

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Study Log' }]} />

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              Study Log
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-nb-ink-2">
            Your daily study diary and habit tracker.
          </p>
        </div>

        {/* Current & Longest Streak Sticky Notes */}
        <div className="flex items-center gap-3">
          <StickyNote tint="sticky" tilt={-2} className="min-w-[122px] px-3.5 py-2 text-center">
            <div className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-nb-ink-2">
              <Flame className="h-3 w-3 text-nb-red" aria-hidden="true" />
              Current Streak
            </div>
            <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
              {streaks.currentStreak}d
            </div>
          </StickyNote>

          <StickyNote tint="yellow" tilt={2} className="min-w-[122px] px-3.5 py-2 text-center">
            <div className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-nb-ink-2">
              <Trophy className="h-3 w-3 text-nb-ink" aria-hidden="true" />
              Longest Streak
            </div>
            <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
              {streaks.longestStreak}d
            </div>
          </StickyNote>
        </div>
      </div>

      {/* Top KPI Tiles */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile tint="rose" value={`${streaks.currentStreak}d`} label="Current Streak" />
        <StatTile tint="yellow" value={`${streaks.longestStreak}d`} label="Longest Streak" />
        <StatTile tint="sky" value={`${hoursSummary.totalHours.toFixed(1)}h`} label="Total Hours" />
        <StatTile tint="sage" value={logs.length} label="Days Logged" />
      </div>

      {/* Hidden unused ref sentinel keeping existing imports clean */}
      <div className="hidden" aria-hidden="true">
        <PulseFlame active={false}>
          <span />
        </PulseFlame>
        <CountUp value={0} />
      </div>

      {/* Keep legacy header structure replaced */}
      <div className="hidden">
        <Card accent="month1" tinted radius="md" padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted">Current Streak</span>
            <PulseFlame active={streaks.currentStreak > 0}>
              <Flame className="h-5 w-5 text-brand-red" aria-hidden="true" />
            </PulseFlame>
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            <CountUp value={streaks.currentStreak} /> day{streaks.currentStreak === 1 ? '' : 's'}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Task, DSA question, or study hours keep streak alive
          </p>
        </Card>

        <Card accent="month2" tinted radius="md" padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted">Longest Streak</span>
            <Trophy className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            {streaks.longestStreak} day{streaks.longestStreak === 1 ? '' : 's'}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {streaks.activeDaysCount} total active day(s) recorded
          </p>
        </Card>

        <Card accent="month3" tinted radius="md" padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted">
              Week {currentWeekIndex} Hours
            </span>
            <Clock className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            {hoursSummary.currentWeekHours} / {hoursSummary.weeklyTargetHours}h
          </div>
          <ProgressBar
            value={hoursSummary.weeklyPercent}
            variant="month"
            month={3}
            size="sm"
            className="mt-2"
          />
        </Card>

        <Card accent="month5" tinted radius="md" padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted">Total Logged Hours</span>
            <CalendarDays className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            {hoursSummary.totalHours}h
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Daily target: {dailyTargetHours}h/day ({logs.length} log entries)
          </p>
        </Card>
      </div>

      {/* Form + Weekly Hours Summary */}
      <div className="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card accent="none" radius="md" className="notebook-ruled w-full min-w-0 max-w-full overflow-hidden border border-nb-border lg:col-span-7">
          <h2 className="font-hand text-2xl font-bold text-nb-ink">Daily Study Diary</h2>
          <p className="mt-0.5 text-xs text-nb-ink-2">
            Focus area defaults from your timetable; ticked tasks from that day auto-populate below.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3.5">
              <div>
                <label htmlFor="log-date" className="mb-1 block text-xs font-bold text-ink">
                  Date
                </label>
                <input
                  id="log-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="log-hours" className="mb-1 block text-xs font-bold text-ink">
                  Hours Studied
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-poster-border bg-poster-pink/40 p-1.5">
                  <button
                    type="button"
                    aria-label="Decrease hours by 0.5"
                    onClick={() => {
                      const next = Math.max(0, Math.round(((Number(hoursStudied) || 0) - 0.5) * 10) / 10);
                      setHoursStudied(String(next));
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white text-ink hover:bg-month-1-tint"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="log-hours"
                    type="number"
                    step="0.5"
                    min={0}
                    max={24}
                    value={hoursStudied}
                    onChange={(e) => setHoursStudied(e.target.value)}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-center text-base font-extrabold tabular-nums text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase hours by 0.5"
                    onClick={() => {
                      const next = Math.min(24, Math.round(((Number(hoursStudied) || 0) + 0.5) * 10) / 10);
                      setHoursStudied(String(next));
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white text-ink hover:bg-month-1-tint"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {HOUR_PRESETS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHoursStudied(String(h))}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[30px] sm:min-w-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                        Number(hoursStudied) === h
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-ink-muted hover:text-ink'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="log-focus" className="mb-1 block text-xs font-bold text-ink">
                Focus Area (Timetable: {getTimetableForDate(selectedDate).shortDay})
              </label>
              <input
                id="log-focus"
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold text-ink">Mood / Energy</span>
              <div className="flex flex-wrap gap-2">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[32px] sm:px-3 sm:py-1 ${
                      mood === m
                        ? 'border-brand-red bg-month-1-tint text-brand-red-deep'
                        : 'border-gray-200 bg-white text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-pulled Topics Done */}
            <div>
              <span className="mb-1 block text-xs font-bold text-ink">
                Topics Done ({combinedTopics.length})
              </span>
              {combinedTopics.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No roadmap tasks ticked on {selectedDate} yet — add manual topics or tick tasks!
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {combinedTopics.map((topic) => (
                    <Badge key={topic} variant="success">
                      {topic}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  aria-label="Extra topic studied"
                  value={topicDraft}
                  onChange={(e) => setTopicDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTopic();
                    }
                  }}
                  placeholder="Add extra topic studied..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-poster-border/70 px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-[36px] sm:py-1.5 sm:text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={handleAddTopic}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  Add
                </Button>
              </div>
            </div>

            <div>
              <label htmlFor="log-note" className="mb-1 block text-xs font-bold text-ink">
                Reflection / Notes
              </label>
              <textarea
                id="log-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What clicked today? Any blocker to revisit tomorrow?"
                className={INPUT_CLASS}
              />
            </div>

            <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full sm:w-auto">
              Save Study Log
            </Button>
          </form>
        </Card>

        {/* Weekly Hours Summary vs Target */}
        <Card accent="red" radius="md" className="flex w-full min-w-0 max-w-full flex-col justify-between overflow-hidden lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-extrabold text-ink">
              Weekly Hours vs Target ({hoursSummary.weeklyTargetHours}h/wk)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Based on {dailyTargetHours} hrs/day target across your 24-week dates.
            </p>

            {weeks.length === 0 ? (
              <Skeleton variant="rect" className="mt-4 h-36" />
            ) : (
              <div className="mt-4 space-y-3">
                {recentWeeksSummary.map((w) => {
                  const pct =
                    w.target > 0 ? Math.min(100, Math.round((w.hours / w.target) * 100)) : 0;
                  return (
                    <div key={w.weekId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-ink">
                          Week {w.index}
                          {w.index === currentWeekIndex && (
                            <span className="ml-1.5 text-[10px] font-bold text-brand-red">
                              (Current)
                            </span>
                          )}
                        </span>
                        <span className="font-semibold tabular-nums text-ink-muted">
                          {w.hours} / {w.target}h ({pct}%)
                        </span>
                      </div>
                      <ProgressBar value={pct} variant="timetable" size="md" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* 24-Week Heatmap */}
      <div className="mt-6">
        <ActivityHeatmap
          startDate={startDate}
          activityMap={activityMap}
          selectedDate={selectedDate}
          onSelectDate={(date) => setSelectedDate(date)}
        />
      </div>

      {/* Recent Logs History */}
      <Card accent="red" radius="md" className="mt-6">
        <h2 className="font-display text-base font-extrabold text-ink">
          Logged Days History ({logs.length})
        </h2>

        {loading ? (
          <Skeleton variant="rect" className="mt-3 h-24" />
        ) : logs.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              illustration="logs"
              title={EMPTY_STATE_COPY.logs.title}
              description={EMPTY_STATE_COPY.logs.description}
            />
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {logs.map((entry) => (
              <li
                key={entry.date}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-black/5 bg-poster-pink/45 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold tabular-nums text-ink">{entry.date}</span>
                    <Badge variant="gold">{entry.hoursStudied}h</Badge>
                    {entry.mood && <Badge variant="default">{entry.mood}</Badge>}
                    <span className="font-semibold text-brand-red-deep">{entry.focusArea}</span>
                  </div>
                  {entry.note && <p className="mt-1 text-ink-muted">{entry.note}</p>}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedDate(entry.date)}
                    className="min-h-[44px] sm:min-h-[32px]"
                  >
                    Edit
                  </Button>
                  <TouchTarget
                    aria-label={`Delete log for ${entry.date}`}
                    onClick={() => void handleDelete(entry.date)}
                    className="text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-[32px] sm:min-w-[32px]"
                  >
                    <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  </TouchTarget>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </AppShell>
  );
}
