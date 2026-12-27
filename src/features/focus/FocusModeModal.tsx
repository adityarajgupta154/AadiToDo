// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OXNZXHDKX6
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { Button, Mascot, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { recordFocusSessionBatch } from '@/lib/firestoreService';
import {
  playSfx,
  setAmbientVolume,
  startAmbientLoop,
  stopAmbientLoop,
  unlockSoundPack,
  type AmbientSoundKind,
} from '@/lib/soundPack';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { RewardsProfileDoc } from '@/types';
import { getCurrentWeekKey } from '@/utils/gamification';
import { triggerHaptic } from '@/utils/haptics';
import { triggerWeekConfetti } from '@/utils/confetti';
import { formatDateKey } from '@/utils/progress';

const MODE_PRESETS: Array<{ id: '25/5' | '50/10' | 'custom'; label: string; focus: number; brk: number }> = [
  { id: '25/5', label: '25 / 5', focus: 25, brk: 5 },
  { id: '50/10', label: '50 / 10', focus: 50, brk: 10 },
  { id: 'custom', label: 'Custom', focus: 35, brk: 5 },
];

const AMBIENT_OPTIONS: Array<{ id: AmbientSoundKind; label: string; emoji: string }> = [
  { id: 'none', label: 'Silent', emoji: '🔇' },
  { id: 'rain', label: 'Rain', emoji: '🌧️' },
  { id: 'lofi', label: 'Lo-Fi', emoji: '🎧' },
  { id: 'white-noise', label: 'Warm Noise', emoji: '🌊' },
];

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusModeModal() {
  const { user } = useAuth();
  const toast = useToast();
  const open = useRoadmapStore((s) => s.focusModalOpen);
  const setOpen = useRoadmapStore((s) => s.setFocusModalOpen);
  const pomodoro = useRoadmapStore((s) => s.pomodoro);
  const setPomodoroState = useRoadmapStore((s) => s.setPomodoroState);
  const tasks = useRoadmapStore((s) => s.tasks);
  const logs = useRoadmapStore((s) => s.logs);
  const rewards = useRoadmapStore((s) => s.rewards);
  const preferences = useRoadmapStore((s) => s.preferences);

  const isRunning = pomodoro.endTimestamp !== null && pomodoro.pausedRemainingMs === null;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [ambientVol, setAmbientVol] = useState(preferences.soundPackVolume || 0.65);
  const [customFocusMin, setCustomFocusMin] = useState(pomodoro.focusMinutes || 25);
  const [customBreakMin, setCustomBreakMin] = useState(pomodoro.breakMinutes || 5);
  const [submitting, setSubmitting] = useState(false);
  const [sessionCompletedSummary, setSessionCompletedSummary] = useState<{
    minutes: number;
    xpEarned: number;
    taskTitle: string | null;
  } | null>(null);

  const completionHandledRef = useRef<string | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const completeFocusPhaseRef = useRef<(minutesCompleted: number) => Promise<void>>(
    async () => {}
  );

  // Open automatically if timer is active/expired on load so reload survival feels seamless
  useEffect(() => {
    if (pomodoro.endTimestamp !== null) {
      setOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tick every 250ms while running or modal open (also triggers phase completion on expiry)
  useEffect(() => {
    if (!isRunning && !open) return;
    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      if (isRunning && pomodoro.endTimestamp && now >= pomodoro.endTimestamp) {
        if (pomodoro.phase === 'focus') {
          void completeFocusPhaseRef.current(pomodoro.focusMinutes);
        } else {
          playSfx('tick', true);
          setPomodoroState({
            phase: 'focus',
            endTimestamp: null,
            pausedRemainingMs: null,
          });
          toast.info('Break complete! Ready for your next focus sprint.');
        }
      }
    };

    const kickTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 250);
    return () => {
      window.clearTimeout(kickTimer);
      window.clearInterval(interval);
    };
  }, [
    isRunning,
    open,
    pomodoro.endTimestamp,
    pomodoro.focusMinutes,
    pomodoro.phase,
    setPomodoroState,
    toast,
  ]);

  // Wake Lock management when timer is actively running
  useEffect(() => {
    let active = true;
    const releaseWakeLock = () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };

    const acquireWakeLock = async () => {
      if (!isRunning || !open) {
        releaseWakeLock();
        return;
      }
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
        try {
          const sentinel = await navigator.wakeLock.request('screen');
          if (!active) {
            void sentinel.release().catch(() => {});
          } else {
            wakeLockRef.current = sentinel;
          }
        } catch {
          // Wake Lock may be denied by battery saver or desktop policy; ignore safely
        }
      }
    };

    void acquireWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible' && isRunning && open) {
        void acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      releaseWakeLock();
    };
  }, [isRunning, open]);

  // Ambient sound sync
  useEffect(() => {
    if (!open || !isRunning || pomodoro.ambientSound === 'none') {
      stopAmbientLoop();
      return;
    }
    startAmbientLoop(pomodoro.ambientSound, ambientVol);
    return () => stopAmbientLoop();
  }, [open, isRunning, pomodoro.ambientSound, ambientVol]);

  const totalPhaseSec = useMemo(() => {
    const mins = pomodoro.phase === 'break' ? pomodoro.breakMinutes : pomodoro.focusMinutes;
    return Math.max(60, mins * 60);
  }, [pomodoro.phase, pomodoro.breakMinutes, pomodoro.focusMinutes]);

  const remainingSec = useMemo(() => {
    if (pomodoro.endTimestamp !== null) {
      return Math.max(0, Math.ceil((pomodoro.endTimestamp - nowMs) / 1000));
    }
    if (pomodoro.pausedRemainingMs !== null) {
      return Math.max(0, Math.ceil(pomodoro.pausedRemainingMs / 1000));
    }
    return totalPhaseSec;
  }, [pomodoro.endTimestamp, pomodoro.pausedRemainingMs, nowMs, totalPhaseSec]);

  const progressRatio = useMemo(() => {
    return Math.max(0, Math.min(1, remainingSec / totalPhaseSec));
  }, [remainingSec, totalPhaseSec]);

  const completeFocusPhase = useCallback(
    async (minutesCompleted: number) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const sessionKey = `${pomodoro.endTimestamp ?? 'manual'}-${pomodoro.phase}`;
      if (completionHandledRef.current === sessionKey || submitting) return;
      completionHandledRef.current = sessionKey;

      const cleanMinutes = Math.max(1, Math.min(240, Math.round(minutesCompleted)));
      const xpEarned = Math.max(15, Math.round(cleanMinutes * 1.5));
      const todayKey = formatDateKey(new Date());
      const nowIso = new Date().toISOString();

      const targetTask = pomodoro.taskId
        ? tasks.find((t) => t.id === pomodoro.taskId) ?? null
        : null;
      const prevTaskMinutes = targetTask?.timeSpentMin ?? 0;
      const newTaskTimeSpentMin = targetTask ? prevTaskMinutes + cleanMinutes : undefined;

      const existingLog = logs.find((l) => l.date === todayKey) ?? null;
      const currentWeekKey = getCurrentWeekKey(new Date());
      const baseRewards: RewardsProfileDoc = rewards ?? {
        id: 'summary',
        bonusXp: 0,
        freezeTokens: 1,
        freezeWeekKey: currentWeekKey,
        frozenDateKeys: [],
        unlockedOutfits: ['classic'],
        lastCelebratedLevel: 1,
        updatedAt: nowIso,
      };

      const nextRewards: Omit<RewardsProfileDoc, 'id'> = {
        bonusXp: baseRewards.bonusXp + xpEarned,
        freezeTokens: baseRewards.freezeTokens,
        freezeWeekKey: baseRewards.freezeWeekKey || currentWeekKey,
        frozenDateKeys: baseRewards.frozenDateKeys,
        unlockedOutfits: baseRewards.unlockedOutfits,
        lastCelebratedLevel: baseRewards.lastCelebratedLevel,
        updatedAt: nowIso,
      };

      setSubmitting(true);
      stopAmbientLoop();

      // Optimistic updates so UI celebrates right away
      const prevTasks = store.tasks;
      const prevLogs = store.logs;
      const prevRewards = store.rewards;

      if (targetTask && typeof newTaskTimeSpentMin === 'number') {
        store.setTasks(
          prevTasks.map((t) =>
            t.id === targetTask.id ? { ...t, timeSpentMin: newTaskTimeSpentMin } : t
          )
        );
      }

      const addedHours = Math.round((cleanMinutes / 60) * 100) / 100;
      const nextHours = Math.min(24, Math.round(((existingLog?.hoursStudied ?? 0) + addedHours) * 100) / 100);
      const optimisticLog = {
        date: todayKey,
        hoursStudied: nextHours,
        focusArea: existingLog?.focusArea || pomodoro.taskTitle || 'Focus Pomodoro Session',
        topicsDone: existingLog?.topicsDone ?? [],
        mood: existingLog?.mood ?? 'Focused',
        note: existingLog?.note ?? '',
      };
      store.setLogs(
        existingLog
          ? prevLogs.map((l) => (l.date === todayKey ? optimisticLog : l))
          : [optimisticLog, ...prevLogs].sort((a, b) => b.date.localeCompare(a.date))
      );
      store.setRewards({ id: 'summary', ...nextRewards });

      try {
        await recordFocusSessionBatch(user.uid, {
          session: {
            taskId: targetTask?.id ?? null,
            taskTitle: targetTask?.title ?? pomodoro.taskTitle ?? null,
            mode: pomodoro.mode,
            focusMinutes: cleanMinutes,
            breakMinutes: pomodoro.breakMinutes,
            ambientSound: pomodoro.ambientSound,
            completedAt: nowIso,
            xpEarned,
          },
          dateKey: todayKey,
          taskId: targetTask?.id ?? null,
          newTaskTimeSpentMin,
          existingTodayLog: existingLog,
          nextRewards,
        });

        setPomodoroState({
          endTimestamp: null,
          pausedRemainingMs: null,
          phase: pomodoro.breakMinutes > 0 ? 'break' : 'focus',
        });

        playSfx('levelUp', true);
        triggerHaptic('milestone');
        triggerWeekConfetti();
        useGamificationFeedbackStore.getState().pushXpBurst(xpEarned, 'Focus XP ⚡');

        setSessionCompletedSummary({
          minutes: cleanMinutes,
          xpEarned,
          taskTitle: targetTask?.title ?? pomodoro.taskTitle ?? null,
        });
        toast.success(`Logged ${cleanMinutes}m focus & earned +${xpEarned} XP!`);
      } catch (err) {
        store.setTasks(prevTasks);
        store.setLogs(prevLogs);
        store.setRewards(prevRewards);
        toast.error(err instanceof Error ? err.message : 'Failed to save focus session.');
      } finally {
        setSubmitting(false);
      }
    },
    [logs, pomodoro, rewards, setPomodoroState, submitting, tasks, toast, user]
  );

  useEffect(() => {
    completeFocusPhaseRef.current = completeFocusPhase;
  }, [completeFocusPhase]);

  const handleSelectMode = (preset: (typeof MODE_PRESETS)[number]) => {
    if (isRunning) return;
    playSfx('pop');
    const fMin = preset.id === 'custom' ? Math.max(1, Math.min(240, customFocusMin)) : preset.focus;
    const bMin = preset.id === 'custom' ? Math.max(0, Math.min(60, customBreakMin)) : preset.brk;
    setPomodoroState({
      mode: preset.id,
      phase: 'focus',
      focusMinutes: fMin,
      breakMinutes: bMin,
      endTimestamp: null,
      pausedRemainingMs: null,
    });
  };

  const handleStart = () => {
    unlockSoundPack();
    playSfx('pour', true);
    triggerHaptic('complete');
    setSessionCompletedSummary(null);
    completionHandledRef.current = null;
    const secondsToRun = remainingSec > 0 ? remainingSec : totalPhaseSec;
    setPomodoroState({
      endTimestamp: Date.now() + secondsToRun * 1000,
      pausedRemainingMs: null,
    });
  };

  const handlePause = () => {
    playSfx('tick');
    triggerHaptic('tap');
    stopAmbientLoop();
    setPomodoroState({
      endTimestamp: null,
      pausedRemainingMs: remainingSec * 1000,
    });
  };

  const handleReset = () => {
    playSfx('tick');
    stopAmbientLoop();
    setSessionCompletedSummary(null);
    completionHandledRef.current = null;
    setPomodoroState({
      phase: 'focus',
      endTimestamp: null,
      pausedRemainingMs: null,
    });
  };

  const handleCompleteNow = () => {
    if (pomodoro.phase !== 'focus') return;
    const elapsedSec = Math.max(60, totalPhaseSec - remainingSec);
    const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));
    void completeFocusPhase(elapsedMin);
  };

  const pendingTasks = useMemo(
    () => tasks.filter((t) => !t.done).slice(0, 30),
    [tasks]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus Mode Pomodoro Timer"
      data-testid="focus-mode-modal"
      className="notebook-desk-bg fixed inset-0 z-50 flex flex-col overflow-y-auto text-nb-ink"
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pb-2 pt-[calc(0.9rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-border bg-nb-paper px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-nb-ink">
            <Flame className="h-3.5 w-3.5 text-nb-red" />
            {pomodoro.phase === 'break' ? 'Recharge Break' : 'Focus Desk'}
          </span>
          {isRunning && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-sage bg-[var(--tint-sage)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1D4E2B] dark:text-[#BBF7D0]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#1D4E2B] dark:bg-[#BBF7D0]" />
              Awake
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Minimize focus timer"
          data-testid="focus-close-btn"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-nb-border bg-nb-paper text-nb-ink transition hover:bg-nb-paper-2"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Main Focus Stage — Distraction-free writing desk */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-4 pb-8 pt-2">
        {/* Preset Selector (locked while running) */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {MODE_PRESETS.map((preset) => {
            const active = pomodoro.mode === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isRunning}
                onClick={() => handleSelectMode(preset)}
                data-testid={`focus-mode-${preset.id}`}
                className={`rounded-[10px] border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-nb-ink bg-nb-red text-white'
                    : 'border-nb-border bg-nb-paper text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink'
                } disabled:opacity-60`}
              >
                {preset.label} min
              </button>
            );
          })}
        </div>

        {pomodoro.mode === 'custom' && !isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-[11px] border border-nb-border bg-nb-paper px-4 py-2.5 text-xs">
            <label className="flex items-center gap-2 font-semibold text-nb-ink">
              Focus (m)
              <input
                type="number"
                min={1}
                max={240}
                value={customFocusMin}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(240, Number(e.target.value) || 25));
                  setCustomFocusMin(val);
                  setPomodoroState({ focusMinutes: val, pausedRemainingMs: null, endTimestamp: null });
                }}
                className="w-16 rounded-[8px] border border-nb-border bg-nb-paper-2 px-2 py-1 text-center font-bold text-nb-ink"
              />
            </label>
            <label className="flex items-center gap-2 font-semibold text-nb-ink">
              Break (m)
              <input
                type="number"
                min={0}
                max={60}
                value={customBreakMin}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(60, Number(e.target.value) || 0));
                  setCustomBreakMin(val);
                  setPomodoroState({ breakMinutes: val });
                }}
                className="w-16 rounded-[8px] border border-nb-border bg-nb-paper-2 px-2 py-1 text-center font-bold text-nb-ink"
              />
            </label>
          </div>
        )}

        {/* Linked Task Picker */}
        <div className="w-full max-w-md">
          <label htmlFor="focus-task-select" className="sr-only">
            Linked study task
          </label>
          <select
            id="focus-task-select"
            value={pomodoro.taskId ?? ''}
            onChange={(e) => {
              const id = e.target.value || null;
              const match = tasks.find((t) => t.id === id);
              setPomodoroState({
                taskId: id,
                taskTitle: match ? match.title : null,
              });
            }}
            className="w-full rounded-[10px] border border-nb-border bg-nb-paper px-3 py-2 text-xs font-semibold text-nb-ink"
          >
            <option value="">Free Deep Work (logs to daily study hours)</option>
            {pendingTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.weekId.toUpperCase()} · {t.title} ({t.estMinutes}m)
              </option>
            ))}
          </select>
        </div>

        {/* Cream Paper Writing Desk Timer Card */}
        <div className="relative flex w-full max-w-md flex-col items-center gap-3.5 rounded-[14px] border-[1.25px] border-nb-ink/80 bg-nb-paper px-8 py-7 notebook-shadow">
          <Mascot
            mood={
              sessionCompletedSummary
                ? 'celebrating'
                : isRunning
                  ? 'focused'
                  : 'happy'
            }
            size="lg"
            speech={
              sessionCompletedSummary
                ? `Shabash! +${sessionCompletedSummary.xpEarned} XP`
                : isRunning
                  ? 'Zero distractions.'
                  : 'Ready when you are.'
            }
            speechPlacement="top"
          />

          {/* Big Caveat Timer */}
          <div
            data-testid="focus-countdown-display"
            className="font-hand text-7xl font-bold leading-none tracking-tight tabular-nums text-nb-ink sm:text-8xl"
          >
            {formatMmSs(remainingSec)}
          </div>

          {/* Thin Ink Progress Line */}
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progressRatio * 100)}
            aria-label="Focus session progress"
            className="h-1.5 w-full overflow-hidden rounded-full border border-nb-line bg-nb-paper-2"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.round(progressRatio * 100)}%`,
                backgroundColor: pomodoro.phase === 'break' ? 'var(--sage)' : 'var(--marker-red)',
              }}
            />
          </div>

          <p className="max-w-sm truncate text-center text-xs font-medium text-nb-ink-2">
            {pomodoro.taskTitle ? `Working on: ${pomodoro.taskTitle}` : 'Deep Focus Sprint · Auto-logs on completion'}
          </p>

          {/* Session Completed Celebration Card */}
          {sessionCompletedSummary && (
            <div
              data-testid="focus-complete-banner"
              className="flex w-full items-center justify-between gap-3 rounded-[11px] border border-nb-sage bg-[var(--tint-sage)] px-4 py-3 text-xs font-semibold text-nb-ink"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1D4E2B] dark:text-[#BBF7D0]" />
                <div>
                  <p className="font-bold">
                    +{sessionCompletedSummary.minutes}m Logged &amp; +{sessionCompletedSummary.xpEarned} XP!
                  </p>
                  {sessionCompletedSummary.taskTitle && (
                    <p className="text-[11px] text-nb-ink-2">
                      Added to {sessionCompletedSummary.taskTitle}
                    </p>
                  )}
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-nb-red" />
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {!isRunning ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleStart}
                data-testid="focus-start-btn"
              >
                <Play className="h-4 w-4 fill-current" />
                {pomodoro.pausedRemainingMs !== null ? 'Resume' : pomodoro.phase === 'break' ? 'Start Break' : 'Start Focus'}
              </Button>
            ) : (
              <Button
                variant="gold"
                size="lg"
                onClick={handlePause}
                data-testid="focus-pause-btn"
              >
                <Pause className="h-4 w-4 fill-current" />
                Pause
              </Button>
            )}

            <Button
              variant="outline"
              size="md"
              onClick={handleReset}
              data-testid="focus-reset-btn"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>

            {pomodoro.phase === 'focus' && (
              <Button
                variant="outline"
                size="md"
                disabled={submitting}
                onClick={handleCompleteNow}
                data-testid="focus-finish-now-btn"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                {submitting ? 'Saving...' : 'Finish & Log'}
              </Button>
            )}
          </div>
        </div>

        {/* Ambient Sound Selector */}
        <div className="w-full max-w-md rounded-[12px] border border-nb-border bg-nb-paper p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-nb-ink">
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="h-3.5 w-3.5 text-nb-red" />
              Ambient Focus Soundscape
            </span>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-nb-ink-2">
              <Volume2 className="h-3.5 w-3.5" />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                aria-label="Ambient sound volume"
                value={ambientVol}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAmbientVol(v);
                  setAmbientVolume(v);
                }}
                className="w-20 accent-[#D94A4A]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {AMBIENT_OPTIONS.map((opt) => {
              const selected = pomodoro.ambientSound === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playSfx('pop');
                    setPomodoroState({ ambientSound: opt.id });
                  }}
                  data-testid={`ambient-${opt.id}`}
                  className={`rounded-[9px] border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    selected
                      ? 'border-nb-ink/75 bg-[var(--tint-yellow)] text-nb-ink'
                      : 'border-nb-line bg-nb-paper-2/60 text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink'
                  }`}
                >
                  {opt.emoji} {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
