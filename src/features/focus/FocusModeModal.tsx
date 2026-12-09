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
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-gradient-to-b from-[#0B1020] via-[#131B33] to-[#1A1330] text-white"
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pb-2 pt-[calc(0.9rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Flame className="h-3.5 w-3.5 text-brand-red" />
            {pomodoro.phase === 'break' ? 'Recharge Break' : 'Focus Mode'}
          </span>
          {isRunning && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Active &amp; Awake
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Minimize focus timer"
          data-testid="focus-close-btn"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/20 bg-white/10 text-white transition hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Main Focus Stage */}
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
                className={`rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'border-amber-300 bg-brand-red text-white shadow-[0_3px_0_rgba(0,0,0,0.45)]'
                    : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/15'
                } disabled:opacity-60`}
              >
                {preset.label} min
              </button>
            );
          })}
        </div>

        {pomodoro.mode === 'custom' && !isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-200">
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
                className="no-toy-input w-16 rounded-lg border border-white/25 bg-[#0B1020] px-2 py-1 text-center font-extrabold text-white"
              />
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-200">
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
                className="no-toy-input w-16 rounded-lg border border-white/25 bg-[#0B1020] px-2 py-1 text-center font-extrabold text-white"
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
            className="no-toy-input w-full rounded-xl border-2 border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="" className="bg-[#141B30] text-white">
              ⚡ Free Deep Work (logs to daily study hours)
            </option>
            {pendingTasks.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#141B30] text-white">
                {t.weekId.toUpperCase()} · {t.title} ({t.estMinutes}m)
              </option>
            ))}
          </select>
        </div>

        {/* Focused Mascot + Timer Progress */}
        <div className="relative flex flex-col items-center gap-3 rounded-3xl border-2 border-white/15 bg-white/5 px-8 py-6 backdrop-blur-md">
          <div className="flex flex-col items-center justify-center gap-3">
            <Mascot
              mood={
                sessionCompletedSummary
                  ? 'celebrating'
                  : isRunning
                    ? 'focused'
                    : 'happy'
              }
              size="xl"
              speech={
                sessionCompletedSummary
                  ? `Shabash! +${sessionCompletedSummary.xpEarned} XP ⚡`
                  : isRunning
                    ? 'Zero distractions!'
                    : 'Ready when you are!'
              }
              speechPlacement="top"
            />
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progressRatio * 100)}
              aria-label="Focus session progress"
              className="h-2.5 w-48 overflow-hidden rounded-full border border-white/20 bg-white/10"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(progressRatio * 100)}%`,
                  backgroundColor: pomodoro.phase === 'break' ? '#34D399' : '#F5B301',
                }}
              />
            </div>
          </div>

          {/* Big Countdown */}
          <div
            data-testid="focus-countdown-display"
            className="font-display text-5xl font-black tracking-tight tabular-nums text-white sm:text-6xl"
          >
            {formatMmSs(remainingSec)}
          </div>
          <p className="max-w-sm truncate text-xs font-semibold text-slate-300">
            {pomodoro.taskTitle ? `Mission: ${pomodoro.taskTitle}` : 'Deep Focus Sprint · Auto-logs on completion'}
          </p>

          {/* Session Completed Celebration Card */}
          {sessionCompletedSummary && (
            <div
              data-testid="focus-complete-banner"
              className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-emerald-400/50 bg-emerald-500/20 px-4 py-3 text-xs font-bold text-emerald-100"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="font-extrabold">
                    +{sessionCompletedSummary.minutes}m Logged &amp; +{sessionCompletedSummary.xpEarned} XP!
                  </p>
                  {sessionCompletedSummary.taskTitle && (
                    <p className="text-[11px] text-emerald-200/90">
                      Added to {sessionCompletedSummary.taskTitle}
                    </p>
                  )}
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-amber-300" />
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
              className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20"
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
                className="!border-emerald-400/50 !bg-emerald-500/20 !text-emerald-100 hover:!bg-emerald-500/30"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                {submitting ? 'Saving...' : 'Finish & Log'}
              </Button>
            )}
          </div>
        </div>

        {/* Ambient Sound Selector */}
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="h-3.5 w-3.5 text-amber-300" />
              Ambient Focus Soundscape
            </span>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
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
                className="w-20 accent-amber-400"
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
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                    selected
                      ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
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
