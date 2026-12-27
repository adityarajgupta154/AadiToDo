// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IJFGSVQ6LA
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  HelpCircle,
  Lock,
  Moon,
  MoreVertical,
  Palette,
  RefreshCw,
  RotateCcw,
  Share,
  Smartphone,
  Sparkles,
  Sun,
  Tv,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  HandDrawnUnderline,
  PaperCard,
  PaperToggle,
} from '@/components/notebook';
import { Badge, Button, Card, Mascot, Modal, Skeleton, useToast } from '@/components/ui';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { useAuth } from '@/features/auth/useAuth';
import { useInstallPrompt } from '@/hooks/usePwaInstall';
import {
  useAppPreferences,
  useLeetCode,
  useLogs,
  useProjects,
  useResources,
  useRoadmapMetrics,
  useTasks,
  useWeeks,
} from '@/hooks/useRoadmapData';
import {
  buildUserBackupPayload,
  downloadBackupPayload,
  exportUserBackup,
} from '@/utils/backupExport';
import { playSfx, unlockSoundPack } from '@/lib/soundPack';
import { readPageFlipSoundEnabled, writePageFlipSoundEnabled } from '@/motion/tokens';
import { ACCENT_THEMES, MASCOT_OUTFITS } from '@/utils/themeEngine';
import {
  clearPendingImportBackup,
  loadPendingImportBackup,
  savePendingImportBackup,
} from '@/lib/backupImport';
import {
  getPendingImportJournal,
  importUserBackup,
  previewUserBackupImport,
  type BackupImportPlan,
  type ImportJournalRecord,
  type ImportProgress,
  type RoadmapBackupPayload,
} from '@/lib/backupImportService';
import {
  resetRoadmapToDefault,
  updateUserSettings,
  updateUserStartDate,
} from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { ThemeMode, WeekStatus } from '@/types';
import { formatDateKey, formatShortDateRange } from '@/utils/progress';
import {
  getHapticsEnabled,
  isHapticsSupported,
  setHapticsEnabled,
  triggerHaptic,
} from '@/utils/haptics';
import { SPRINGS, useMotion, type FunLevelPreference } from '@/motion';
import { useA2zStore } from '@/features/a2z/a2zProgressStore';
import { loadAllCustomSectionsOnce, useA2zCustomStore } from '@/features/a2z/a2zCustomStore';
import { RoadmapCustomiser } from './components/RoadmapCustomiser';
import { StreakNotificationSettingsCard } from './components/StreakNotificationSettingsCard';
import { A2zSettingsCard } from './components/A2zSettingsCard';

const STATUS_BADGE: Record<WeekStatus, 'success' | 'danger' | 'info' | 'default'> = {
  Done: 'success',
  Late: 'danger',
  'In Progress': 'info',
  Upcoming: 'default',
};

export function SettingsPage() {
  const { user, profile } = useAuth();
  const { weeks, loading } = useWeeks();
  const { tasks } = useTasks();
  const { questions } = useLeetCode();
  const { projects } = useProjects();
  const { logs } = useLogs();
  const { resources } = useResources();
  const {
    currentWeekIndex,
    overall,
    weekProgress,
    weekStatus,
    startDate,
    dailyTargetHours,
  } = useRoadmapMetrics();
  const previewRevisionBanner = useRoadmapStore((s) => s.previewRevisionBanner);
  const setPreviewRevisionBanner = useRoadmapStore((s) => s.setPreviewRevisionBanner);
  const {
    canInstall,
    isInstalled,
    isIOS,
    isAndroid,
    installing,
    neverShow,
    dismissedUntil,
    promptInstall,
    resetInstallPrompt,
  } = useInstallPrompt();
  const toast = useToast();

  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [hoursDraft, setHoursDraft] = useState<string | null>(null);
  const dateInput = dateDraft ?? startDate;
  const hoursInput = hoursDraft ?? String(dailyTargetHours);
  const setDateInput = (val: string) => setDateDraft(val);
  const setHoursInput = (val: string) => setHoursDraft(val);
  const [savingDate, setSavingDate] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<RoadmapBackupPayload | null>(null);
  const [importPlan, setImportPlan] = useState<BackupImportPlan | null>(null);
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null);
  const [importJournal, setImportJournal] = useState<ImportJournalRecord | null>(null);
  const [preparingImport, setPreparingImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => getHapticsEnabled());
  const { preferences, updatePreferences } = useAppPreferences();
  const { xp } = useGamificationStats();
  const setWeeklyStoryOpen = useRoadmapStore((s) => s.setWeeklyStoryOpen);
  const {
    preference: funPreference,
    level: activeFunLevel,
    autoDetectedLevel,
    adaptiveDowngraded,
    fpsEstimate,
    setPreference: setFunPreference,
    restoreFullMotion,
  } = useMotion();
  const [previewPulseKey, setPreviewPulseKey] = useState(0);

  const handleSelectFunLevel = (next: FunLevelPreference) => {
    setFunPreference(next);
    setPreviewPulseKey((k) => k + 1);
    if (user) {
      void updateUserSettings(user.uid, { animationLevel: next }).catch(() => {});
    }
    const label = next === 'auto' ? `Auto (${autoDetectedLevel})` : next.toUpperCase();
    toast.info(`Animation level: ${label}`);
  };

  const currentTheme: ThemeMode = profile?.theme === 'dark' ? 'dark' : 'light';
  const autoBriefingEnabled = profile?.showDailyBriefing !== false;

  const handleToggleAutoBriefing = async () => {
    if (!user) return;
    const next = !autoBriefingEnabled;
    try {
      await updateUserSettings(user.uid, { showDailyBriefing: next });
      toast.info(
        next ? 'Daily Briefing will open on first login each day.' : 'Auto Daily Briefing paused.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update briefing setting.');
    }
  };


  useEffect(() => {
    if (!user) return;
    let active = true;
    void getPendingImportJournal(user.uid)
      .then((journal) => {
        if (!active) return;
        setImportJournal(journal?.status === 'in_progress' ? journal : null);
      })
      .catch(() => {
        // Ignore journal check errors cleanly on offline/cold load
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!importing) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [importing]);


  const handleSaveStartDate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !dateInput) return;
    setSavingDate(true);
    try {
      await updateUserStartDate(user.uid, dateInput, weeks);
      setDateDraft(null);
      toast.success('Start date updated and all 24 weeks recalculated!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update start date.');
    } finally {
      setSavingDate(false);
    }
  };

  const handleSaveHours = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const parsed = Number(hoursInput);
    if (Number.isNaN(parsed) || parsed < 0.5 || parsed > 16) {
      toast.error('Daily target hours must be between 0.5 and 16.');
      return;
    }
    setSavingPrefs(true);
    try {
      await updateUserSettings(user.uid, {
        dailyTargetHours: Math.round(parsed * 10) / 10,
      });
      setHoursDraft(null);
      toast.success('Daily hour target saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save target.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleToggleTheme = async () => {
    if (!user) return;
    const nextTheme: ThemeMode = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    window.localStorage.setItem('ai-roadmap-theme', nextTheme);
    try {
      await updateUserSettings(user.uid, { theme: nextTheme });
      toast.info(`Switched to ${nextTheme} mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save theme.');
    }
  };

  const buildBackupPayload = (): RoadmapBackupPayload => {
    const a2zState = useA2zStore.getState();
    const a2zCustomState = useA2zCustomStore.getState();
    return buildUserBackupPayload({
      startDate,
      dailyTargetHours,
      theme: currentTheme,
      weeks,
      tasks,
      leetcode: questions,
      projects,
      logs,
      resources,
      a2zProgress: a2zState.progressBySection,
      a2zSettings: a2zState.settings,
      a2zCustom: a2zCustomState.customBySection,
    });
  };

  const handleExportJson = async () => {
    const a2zState = useA2zStore.getState();
    const a2zCustom = await loadAllCustomSectionsOnce(user?.uid).catch(
      () => useA2zCustomStore.getState().customBySection
    );
    exportUserBackup({
      startDate,
      dailyTargetHours,
      theme: currentTheme,
      weeks,
      tasks,
      leetcode: questions,
      projects,
      logs,
      resources,
      a2zProgress: a2zState.progressBySection,
      a2zSettings: a2zState.settings,
      a2zCustom,
    });
    toast.success('Full JSON backup (including A2Z progress & custom problems) downloaded!');
  };

  const handleFilePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setPreparingImport(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const { backup, plan } = await previewUserBackupImport(user.uid, parsed);
      setPendingImport(backup);
      setImportPlan(plan);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid backup JSON file format.');
    } finally {
      setPreparingImport(false);
    }
  };

  const executeImport = async (backup: RoadmapBackupPayload, resumeMode: boolean) => {
    if (!user) return;
    setImporting(true);
    setImportProgress(null);
    if (!resumeMode) {
      downloadBackupPayload(
        buildBackupPayload(),
        `ai-roadmap-pre-import-${formatDateKey(new Date())}.json`
      );
      toast.info('Safety backup downloaded before restore.');
    }
    savePendingImportBackup(user.uid, backup);
    try {
      await importUserBackup(user.uid, backup, {
        resume: resumeMode,
        onProgress: (p) => setImportProgress(p),
      });
      clearPendingImportBackup(user.uid);
      setImportJournal(null);
      toast.success('Backup restored to cloud!');
      setPendingImport(null);
      setImportPlan(null);
    } catch (err) {
      const latest = await getPendingImportJournal(user.uid).catch(() => null);
      if (latest?.status === 'in_progress') {
        setImportJournal(latest);
      }
      toast.error(
        err instanceof Error
          ? `${err.message} You can safely resume from Settings without losing existing data.`
          : 'Failed to restore backup.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    const isResuming =
      importJournal?.status === 'in_progress' &&
      importJournal.exportedAt === pendingImport.exportedAt;
    await executeImport(pendingImport, isResuming);
  };

  const handleResumeImport = async () => {
    if (!user || !importJournal) return;
    const cached = loadPendingImportBackup(user.uid);
    if (cached && cached.exportedAt === importJournal.exportedAt) {
      await executeImport(cached, true);
      return;
    }
    toast.info(
      `Select the backup file exported on ${importJournal.exportedAt.slice(0, 10)} to resume.`
    );
    fileInputRef.current?.click();
  };

  const handleConfirmReset = async () => {
    if (!user) return;
    setResetting(true);
    try {
      await resetRoadmapToDefault(user.uid, startDate);
      toast.success('Roadmap synced cleanly with v2 default weeks and tasks!');
      setResetOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Settings' }]} />

      <div className="mb-5">
        <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
          <span className="relative inline-block">
            Settings
            <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
          </span>
        </h1>
        <p className="mt-2 text-sm text-nb-ink-2">
          Customize your workspace and experience.
        </p>
      </div>

      {/* Notebook Appearance quick card — Handwritten Accents toggle wired to store */}
      <PaperCard tint="rose" hero padding="md" className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base font-bold text-nb-ink">
              Handwritten Accents
            </h2>
            <p className="mt-0.5 text-xs text-nb-ink-2">
              Use Caveat handwriting for page titles, stat numbers, and sticky notes (turn OFF for Nunito Sans bold).
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-nb-ink">
              {preferences.handwrittenAccents ?? true ? 'ON' : 'OFF'}
            </span>
            <PaperToggle
              id="handwritten-accents-toggle"
              checked={preferences.handwrittenAccents ?? true}
              label="Toggle Handwritten Accents font"
              onChange={(next) => {
                document.documentElement.dataset.handwritten = next ? 'true' : 'false';
                void updatePreferences({ handwrittenAccents: next });
                toast.info(next ? 'Handwritten Accents enabled (Caveat).' : 'Using clean bold headings (Nunito Sans).');
              }}
            />
          </div>
        </div>
      </PaperCard>

      {/* Top Grid: Schedule + Preferences + Backup/Reset */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Schedule & Daily Target */}
        <Card accent="red" radius="md" className="space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand-red" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-nb-ink">
                Schedule &amp; Daily Target
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Start date drives all 24 weekly deadlines; daily target drives log &amp; analytics bars.
            </p>
          </div>

          <form onSubmit={handleSaveStartDate} className="flex flex-wrap items-end gap-3">
            <div className="w-full min-w-0 sm:min-w-[180px] sm:flex-1">
              <label
                htmlFor="roadmap-start-date"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
              >
                Roadmap Start Date
              </label>
              <input
                id="roadmap-start-date"
                type="date"
                required
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-semibold text-ink focus:border-brand-red focus:outline-none sm:text-sm"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={savingDate}
              disabled={!dateInput || dateInput === startDate || loading}
              className="min-h-[44px] w-full sm:w-auto"
            >
              Recalculate Weeks
            </Button>
          </form>

          <form
            onSubmit={handleSaveHours}
            className="flex flex-wrap items-end gap-3 border-t border-black/5 pt-4"
          >
            <div className="w-full min-w-0 sm:min-w-[180px] sm:flex-1">
              <label
                htmlFor="daily-hours-target"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
              >
                Daily Target Hours
              </label>
              <input
                id="daily-hours-target"
                type="number"
                step="0.5"
                min={0.5}
                max={16}
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-semibold tabular-nums text-ink focus:border-brand-red focus:outline-none sm:text-sm"
              />
            </div>
            <Button
              type="submit"
              variant="gold"
              loading={savingPrefs}
              disabled={Number(hoursInput) === dailyTargetHours}
              className="min-h-[44px] w-full sm:w-auto"
            >
              Save Target
            </Button>
          </form>

          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="red">Current Week: W{currentWeekIndex}</Badge>
            <Badge variant="info">
              Overall: {overall.done}/{overall.total} ({overall.percent}%)
            </Badge>
          </div>
        </Card>

        {/* Appearance, Sunday Banner Preview, Backup & Reset */}
        <Card accent="red" radius="md" className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Theme, Backup &amp; Reset
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Switch light/dark theme, export/restore a full JSON snapshot, or reset roadmap tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-ink">Appearance Mode</div>
              <div className="text-[11px] text-ink-muted">
                Currently: <strong className="capitalize">{currentTheme}</strong>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={
                currentTheme === 'dark' ? (
                  <Sun className="h-4 w-4 text-brand-gold" />
                ) : (
                  <Moon className="h-4 w-4" />
                )
              }
              onClick={() => void handleToggleTheme()}
            >
              Switch to {currentTheme === 'dark' ? 'Light' : 'Dark'}
            </Button>
          </div>

          <div className="space-y-3 rounded-2xl border-2 border-[#1F2430]/12 bg-poster-pink/45 p-4 dark:border-navy-border dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink sm:text-xs">Animation level</div>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant={activeFunLevel === 'full' ? 'red' : activeFunLevel === 'lite' ? 'gold' : 'default'}>
                    Active: {activeFunLevel}
                    {fpsEstimate ? ` · ~${fpsEstimate} FPS` : ''}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-ink-muted sm:text-[11px]">
                  Lite saves battery on older phones. Auto selects {autoDetectedLevel} for this device.
                </p>
              </div>

              {/* Live preview pill demonstrating active animation physics immediately */}
              <motion.div
                key={`${activeFunLevel}-${previewPulseKey}`}
                initial={
                  activeFunLevel === 'off'
                    ? false
                    : activeFunLevel === 'lite'
                      ? { opacity: 0.7, scale: 0.97 }
                      : { opacity: 0.6, scale: 0.85, y: 4 }
                }
                animate={
                  activeFunLevel === 'off'
                    ? { opacity: 1, scale: 1, y: 0 }
                    : activeFunLevel === 'full'
                      ? { opacity: 1, scale: 1, y: 0 }
                      : { opacity: 1, scale: 1, y: 0 }
                }
                transition={
                  activeFunLevel === 'off'
                    ? { duration: 0 }
                    : activeFunLevel === 'lite'
                      ? { duration: 0.16 }
                      : SPRINGS.bouncy
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#1F2430] bg-white px-3 py-1 text-xs font-extrabold text-ink shadow-sticker-sm dark:border-amber-400/60 dark:bg-navy-elevated"
              >
                <Sparkles
                  className={`h-3.5 w-3.5 ${
                    activeFunLevel === 'full'
                      ? 'text-brand-red'
                      : activeFunLevel === 'lite'
                        ? 'text-brand-gold'
                        : 'text-ink-muted'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {activeFunLevel === 'full'
                    ? 'Full Spring'
                    : activeFunLevel === 'lite'
                      ? 'Lite Ease'
                      : 'Static UI'}
                </span>
              </motion.div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: 'auto', title: `Auto (${autoDetectedLevel})`, hint: 'Smart default' },
                  { id: 'full', title: 'Full', hint: 'All scenes & FX' },
                  { id: 'lite', title: 'Lite', hint: 'Saves battery' },
                  { id: 'off', title: 'Off', hint: 'Static instant UI' },
                ] as const
              ).map((opt) => {
                const selected = funPreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectFunLevel(opt.id)}
                    className={`flex min-h-[46px] flex-col items-start justify-center rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                      selected
                        ? 'toy-pressable toy-pressable-red border-[#1F2430] bg-ribbon-red text-white dark:border-amber-400/75'
                        : 'border-[#1F2430]/15 bg-white text-ink hover:bg-month-1-tint dark:border-navy-border dark:bg-navy-card'
                    }`}
                  >
                    <span className="text-xs font-extrabold leading-tight">{opt.title}</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        selected ? 'text-white/85' : 'text-ink-muted'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {adaptiveDowngraded && (
              <div
                data-testid="adaptive-fps-banner"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-50/90 px-3 py-2 text-xs dark:border-amber-400/35 dark:bg-amber-950/30"
              >
                <span className="font-semibold text-amber-900 dark:text-amber-200">
                  Smooth mode active: automatically shifted to Lite after slower scroll frames.
                </span>
                <Button size="sm" variant="outline" onClick={restoreFullMotion}>
                  Restore Full
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-ink">Daily Briefing on Login</div>
              <div className="text-[11px] text-ink-muted">
                Shows once per day automatically when you open the app.
              </div>
            </div>
            <Button
              variant={autoBriefingEnabled ? 'gold' : 'outline'}
              size="sm"
              onClick={() => void handleToggleAutoBriefing()}
            >
              {autoBriefingEnabled ? 'Auto-Show On' : 'Auto-Show Off'}
            </Button>
          </div>

          {import.meta.env.DEV && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
              <div>
                <div className="text-xs font-bold text-ink">Sunday Revision Banner</div>
                <div className="text-[11px] text-ink-muted">
                  Auto-shows on Sundays; toggle preview to test it on `/` today.
                </div>
              </div>
              <Button
                variant={previewRevisionBanner ? 'gold' : 'outline'}
                size="sm"
                leftIcon={<Eye className="h-4 w-4" />}
                onClick={() => setPreviewRevisionBanner(!previewRevisionBanner)}
              >
                {previewRevisionBanner ? 'Preview On' : 'Preview on Home'}
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-ink">Haptic Feedback (Vibration)</div>
              <div className="text-[11px] text-ink-muted">
                {isHapticsSupported()
                  ? 'Subtle tap vibration on phone when ticking off tasks & milestones.'
                  : 'Browser vibration API not supported on this device.'}
              </div>
            </div>
            <Button
              variant={hapticsOn ? 'gold' : 'outline'}
              size="sm"
              disabled={!isHapticsSupported()}
              onClick={() => {
                const next = !hapticsOn;
                setHapticsEnabled(next);
                setHapticsOn(next);
                void updatePreferences({ hapticsEnabled: next });
                if (next) triggerHaptic('tap');
                toast.info(next ? 'Task haptics enabled.' : 'Task haptics muted.');
              }}
            >
              {hapticsOn ? 'Haptics On' : 'Haptics Off'}
            </Button>
          </div>

          {/* Task U5: Accent Themes, Mascot Outfits & Sound Effects */}
          <div
            data-testid="settings-game-studio"
            className="space-y-4 rounded-2xl border-2 border-[#1F2430]/12 bg-poster-pink/45 p-4 dark:border-navy-border dark:bg-white/[0.03]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-brand-red" />
                <div>
                  <h3 className="font-display text-sm font-extrabold text-ink">
                    Accent Themes, Mascot Outfits &amp; Sound Pack
                  </h3>
                  <p className="text-[11px] text-ink-muted">
                    Customize app colors, Byte&apos;s hero suit (unlocked via XP levels), and UI SFX.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Tv className="h-3.5 w-3.5 text-brand-red" />}
                onClick={() => setWeeklyStoryOpen(true)}
                data-testid="settings-open-weekly-story"
              >
                Weekly Story
              </Button>
            </div>

            {/* 4 Accent Themes */}
            <div>
              <div className="mb-2 text-xs font-extrabold text-ink">Accent Theme</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ACCENT_THEMES.map((t) => {
                  const selected = preferences.accentTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`accent-theme-${t.id}`}
                      aria-pressed={selected}
                      onClick={() => {
                        unlockSoundPack();
                        playSfx('pop');
                        void updatePreferences({ accentTheme: t.id });
                        toast.info(`Theme switched to ${t.label}!`);
                      }}
                      className={`flex flex-col items-start gap-1 rounded-xl border-2 p-2.5 text-left transition ${
                        selected
                          ? 'border-[#1F2430] bg-white shadow-[0_3px_0_#1F2430] dark:border-amber-300 dark:bg-navy-elevated'
                          : 'border-[#1F2430]/15 bg-white/75 hover:bg-white dark:border-navy-border dark:bg-navy-card'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-[#1F2430]"
                          style={{ backgroundColor: t.primary }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-[#1F2430]"
                          style={{ backgroundColor: t.accent }}
                        />
                      </span>
                      <span className="text-xs font-extrabold text-ink">{t.label}</span>
                      <span className="text-[10px] font-medium text-ink-muted">{t.tagline}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mascot Outfits */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-ink">Mascot Hero Outfits</span>
                <Badge variant="gold">Your Level: Lv {xp.level}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MASCOT_OUTFITS.map((o) => {
                  const unlocked = xp.level >= o.unlockLevel;
                  const selected = preferences.mascotOutfit === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      disabled={!unlocked}
                      data-testid={`mascot-outfit-${o.id}`}
                      aria-pressed={selected}
                      onClick={() => {
                        if (!unlocked) return;
                        unlockSoundPack();
                        playSfx('levelUp');
                        void updatePreferences({ mascotOutfit: o.id });
                        toast.success(`Byte equipped ${o.label}!`);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-center transition ${
                        selected
                          ? 'border-[#1F2430] bg-white shadow-[0_3px_0_#1F2430] dark:border-amber-300 dark:bg-navy-elevated'
                          : 'border-[#1F2430]/15 bg-white/75 dark:border-navy-border dark:bg-navy-card'
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <Mascot outfit={o.id} mood={selected ? 'cheering' : 'happy'} size="xs" animate={false} />
                      <span className="text-xs font-extrabold text-ink">{o.label}</span>
                      {unlocked ? (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {selected ? 'Equipped' : 'Unlocked'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-ink-muted">
                          <Lock className="h-3 w-3" /> Unlocks Lv {o.unlockLevel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Topic Quiz Streak & Log Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F2430]/15 bg-white/80 px-3.5 py-2.5 dark:border-navy-border dark:bg-navy-card">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-ink">
                  Count Topic Quizzes Toward Study Streak
                </div>
                <div className="text-[11px] text-ink-muted">
                  When on (default), completing a Topic Quiz logs minutes spent &amp; keeps your streak alive.
                </div>
              </div>
              <Button
                variant={preferences.quizCountsForStreak !== false ? 'gold' : 'outline'}
                size="sm"
                data-testid="toggle-quiz-streak-btn"
                onClick={() => {
                  const next = preferences.quizCountsForStreak === false;
                  void updatePreferences({ quizCountsForStreak: next });
                  toast.info(
                    next
                      ? 'Topic Quizzes will count toward your study streak.'
                      : 'Topic Quizzes excluded from daily streak logging.'
                  );
                }}
              >
                {preferences.quizCountsForStreak !== false ? 'Enabled' : 'Disabled'}
              </Button>
            </div>

            {/* AI Quiz Explanation Style */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F2430]/15 bg-white/80 px-3.5 py-2.5 dark:border-navy-border dark:bg-navy-card">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-ink">AI Quiz Explanation Tone</div>
                <div className="text-[11px] text-ink-muted">
                  Choose warm Hinglish buddy notes or crisp English explanations for AI-generated MCQs.
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                data-testid="toggle-ai-explanation-style-btn"
                onClick={() => {
                  const next =
                    preferences.quizExplanationStyle === 'english' ? 'hinglish' : 'english';
                  void updatePreferences({ quizExplanationStyle: next });
                  toast.info(
                    next === 'english'
                      ? 'AI quiz explanations set to plain English.'
                      : 'AI quiz explanations set to Hinglish.'
                  );
                }}
              >
                {preferences.quizExplanationStyle === 'english' ? 'English' : 'Hinglish'}
              </Button>
            </div>

            {/* Procedural Sound Pack */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F2430]/15 bg-white/80 px-3.5 py-2.5 dark:border-navy-border dark:bg-navy-card">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-ink">UI Sound Effects Pack</div>
                <div className="text-[11px] text-ink-muted">
                  Crisp comic ticks, bubble pops, water-pour sync &amp; level-up fanfares.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="range"
                  aria-label="Sound effects volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={preferences.soundPackVolume}
                  onChange={(e) => {
                    const vol = Number(e.target.value);
                    void updatePreferences({ soundPackVolume: vol });
                  }}
                  className="w-24 accent-brand-red"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    unlockSoundPack();
                    playSfx('levelUp', true);
                  }}
                >
                  Test SFX
                </Button>
                <Button
                  variant={preferences.soundPackEnabled ? 'gold' : 'outline'}
                  size="sm"
                  leftIcon={
                    preferences.soundPackEnabled ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4" />
                    )
                  }
                  data-testid="toggle-sound-pack-btn"
                  onClick={() => {
                    const next = !preferences.soundPackEnabled;
                    unlockSoundPack();
                    void updatePreferences({ soundPackEnabled: next });
                    if (next) playSfx('pop', true);
                  }}
                >
                  {preferences.soundPackEnabled ? 'SFX On' : 'SFX Muted'}
                </Button>
              </div>
            </div>

            {/* Optional Paper-Flip Page Transition Sound (Task N1, default OFF) */}
            <PageFlipSoundRow />
          </div>

          {importJournal?.status === 'in_progress' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/70 bg-amber-50/90 px-3 py-2.5 text-xs text-amber-950 dark:border-amber-600/60 dark:bg-amber-950/35 dark:text-amber-100">
              <div>
                <p className="font-bold">Interrupted backup import detected</p>
                <p className="text-amber-900/80 dark:text-amber-200/80">
                  {importJournal.writtenDocs} of {importJournal.totalDocs} steps saved. Existing
                  items were preserved cleanly.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                loading={importing}
                disabled={importing}
                onClick={handleResumeImport}
              >
                Resume import
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-2.5 border-t border-black/5 pt-4 sm:flex-row sm:flex-wrap">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => void handleExportJson()}
              disabled={importing}
              className="min-h-[48px] w-full sm:min-h-[38px] sm:w-auto"
            >
              Export JSON
            </Button>
            <Button
              variant="outline"
              size="md"
              leftIcon={<Upload className="h-4 w-4" />}
              loading={preparingImport}
              disabled={importing || preparingImport}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] w-full sm:min-h-[38px] sm:w-auto"
            >
              Import JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleFilePick}
            />
            <Button
              variant="ghost"
              size="md"
              leftIcon={<RotateCcw className="h-4 w-4 text-brand-red-deep" />}
              disabled={importing || resetting}
              onClick={() => setResetOpen(true)}
              className="min-h-[48px] w-full sm:min-h-[38px] sm:w-auto"
            >
              Reset Roadmap
            </Button>
          </div>
        </Card>
      </div>

      {/* Always-available Install App Card */}
      <Card accent={isInstalled ? 'gold' : 'red'} radius="md" className="mt-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${
                  isInstalled ? 'bg-emerald-600' : 'bg-ribbon-red'
                }`}
              >
                {isInstalled ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-extrabold text-ink">
                    Install App
                  </h2>
                  {isInstalled ? (
                    <Badge variant="success">App is installed</Badge>
                  ) : canInstall ? (
                    <Badge variant="info">Ready to install</Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {isInstalled ? (
                    'Running as an installed standalone app. Offline caching and Home Screen launch are active.'
                  ) : canInstall ? (
                    'Install AI Roadmap Tracker as a standalone app for instant launch, offline support, and streak reminders.'
                  ) : isIOS ? (
                    <span className="inline-flex flex-wrap items-center gap-1">
                      On iPhone or iPad Safari, tap{' '}
                      <Share className="inline h-3.5 w-3.5 text-brand-red" aria-hidden="true" />{' '}
                      <strong>Share → Add to Home Screen</strong>.
                    </span>
                  ) : isAndroid ? (
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Open Chrome menu{' '}
                      <MoreVertical className="inline h-3.5 w-3.5 text-brand-red" aria-hidden="true" />{' '}
                      <strong>(⋮) → Install app / Add to Home screen</strong>.
                    </span>
                  ) : (
                    'Use Chrome or Edge (address bar Install icon or browser menu ⋮ → Install AI Roadmap Tracker) to install as a desktop app.'
                  )}
                </p>
              </div>
            </div>

            {canInstall && !isInstalled && (
              <Button
                variant="primary"
                size="md"
                loading={installing}
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => void promptInstall()}
                className="min-h-[44px] w-full shrink-0 sm:w-auto"
              >
                Install App
              </Button>
            )}
          </div>

          {/* Fallback visual guide + explainer when browser hasn't fired beforeinstallprompt */}
          {!isInstalled && !canInstall && (
            <div className="space-y-2.5 rounded-xl border border-poster-border/70 bg-surface-soft/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex min-w-0 items-center gap-3">
                <svg
                  viewBox="0 0 64 44"
                  className="h-11 w-16 shrink-0 text-ink"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="1.5"
                    y="1.5"
                    width="61"
                    height="41"
                    rx="7"
                    className="fill-white stroke-poster-border dark:fill-[#181d29] dark:stroke-white/20"
                    strokeWidth="2"
                  />
                  <line x1="2" y1="13" x2="62" y2="13" className="stroke-poster-border dark:stroke-white/15" strokeWidth="1.5" />
                  <rect x="8" y="5.5" width="32" height="4" rx="2" className="fill-ink/15" />
                  {isIOS ? (
                    <>
                      <path
                        d="M32 34V22M32 22L27 27M32 22L37 27"
                        stroke="#d7263d"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="24" y="29" width="16" height="9" rx="2" stroke="#d7263d" strokeWidth="1.8" />
                    </>
                  ) : (
                    <>
                      <circle cx="53" cy="7.5" r="1.3" fill="#d7263d" />
                      <circle cx="53" cy="10.8" r="1.3" fill="#d7263d" />
                      <rect x="22" y="18" width="34" height="19" rx="4" className="fill-white stroke-[#d7263d]/40 dark:fill-[#111726]" strokeWidth="1.5" />
                      <path d="M29 27.5H49" stroke="#d7263d" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M29 32H42" className="stroke-ink/30" strokeWidth="2" strokeLinecap="round" />
                    </>
                  )}
                </svg>
                <div className="min-w-0 flex-1 text-xs leading-relaxed text-ink-muted">
                  {isIOS ? (
                    <span>
                      Tap Safari&apos;s <strong className="text-ink">Share</strong> button, scroll down, and choose{' '}
                      <strong className="text-ink">Add to Home Screen</strong>.
                    </span>
                  ) : (
                    <span>
                      Tap Chrome&apos;s <strong className="text-ink">⋮ menu</strong> at top-right and pick{' '}
                      <strong className="text-ink">Install app</strong> or{' '}
                      <strong className="text-ink">Add to Home screen</strong>.
                    </span>
                  )}
                </div>
              </div>

              <details className="group text-xs text-ink-muted">
                <summary className="inline-flex min-h-[36px] cursor-pointer list-none items-center gap-1.5 font-semibold text-ink hover:text-brand-red">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0 text-brand-red" aria-hidden="true" />
                  <span>Why can&apos;t I see the install popup?</span>
                </summary>
                <p className="mt-1.5 leading-relaxed">
                  After uninstalling or dismissing an install prompt, Chrome and Android temporarily suppress the automatic popup for a cooldown window, and incognito/private tabs or non-Chromium browsers do not emit it. Manual installation from the browser menu above still installs the full app immediately.
                </p>
              </details>
            </div>
          )}

          {/* Reset install prompt action (always accessible to recover from dismissal or browser cooldown) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-3 dark:border-white/10">
            <span className="text-xs text-ink-muted">
              {neverShow
                ? 'Install banner is currently hidden ("Never show again").'
                : dismissedUntil
                  ? 'Install banner was snoozed for 3 days.'
                  : 'Re-enable dismissed banners and re-check browser install eligibility.'}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => {
                resetInstallPrompt();
                toast.info('Install prompt state cleared — reloading page…');
                window.location.reload();
              }}
              className="min-h-[40px]"
            >
              Reset install prompt
            </Button>
          </div>
        </div>
      </Card>

      {/* Streak Notifications Settings & Simulator */}
      <StreakNotificationSettingsCard />

      {/* Striver A2Z DSA Sheet Settings */}
      <A2zSettingsCard />

      {/* Task & Week Customiser */}
      <RoadmapCustomiser />

      {/* 24-Week Computed Schedule */}
      <Card accent="red" radius="md" className="mt-6 max-w-full overflow-hidden">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-ink">
            Computed 24-Week Schedule
          </h2>
          <span className="text-xs text-ink-muted">
            Updates live when you change your Start Date
          </span>
        </div>

        {loading ? (
          <Skeleton variant="rect" className="h-40" />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {weeks.map((w) => {
              const prog = weekProgress[w.id] ?? { done: 0, total: 0, percent: 0 };
              const status = weekStatus[w.id] ?? 'Upcoming';
              return (
                <Link
                  key={w.id}
                  to={`/week/${w.index}`}
                  className="flex min-h-[48px] w-full min-w-0 max-w-full flex-col justify-between gap-2 rounded-xl border border-black/10 bg-poster-pink/40 px-3 py-2.5 text-xs transition-colors hover:bg-month-1-tint/60 dark:border-white/10 sm:flex-row sm:items-center sm:gap-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    {/* Line 1: week badge + wrapped title */}
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="mt-0.5 shrink-0 rounded-md bg-brand-red px-1.5 py-0.5 font-display text-[11px] font-extrabold leading-none text-white">
                        W{w.index}
                      </span>
                      <span className="line-clamp-2 min-w-0 flex-1 text-sm font-bold leading-snug text-ink sm:text-xs">
                        {w.title.replace(/^Week \d+:\s*/, '')}
                      </span>
                    </div>

                    {/* Line 2 on mobile (< sm): date + (done/total) + status chip */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-start">
                      <span className="text-xs font-medium tracking-normal tabular-nums text-ink-muted sm:text-[11px]">
                        <span className="md:hidden">
                          {formatShortDateRange(w.startDate, w.endDate)}
                        </span>
                        <span className="hidden md:inline">
                          {w.startDate} → {w.endDate}
                        </span>{' '}
                        ({prog.done}/{prog.total})
                      </span>
                      <Badge variant={STATUS_BADGE[status]} className="shrink-0 sm:hidden">
                        {status}
                      </Badge>
                    </div>
                  </div>

                  {/* Single-row right chip on sm+ */}
                  <Badge variant={STATUS_BADGE[status]} className="hidden shrink-0 sm:inline-flex">
                    {status}
                  </Badge>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      {/* Reset Confirmation Modal */}
      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        size="sm"
        title="Reset Roadmap to Default?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)} disabled={resetting}>
              Cancel
            </Button>
            <Button variant="primary" loading={resetting} onClick={handleConfirmReset}>
              Reset Weeks &amp; Tasks
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Restores all 24 default weeks and starter tasks from the v3 roadmap (Java, DSA, Python,
          React, ML &amp; AI) without losing your checked tasks, notes, time spent, or custom
          tasks. Your DSA logs, projects, study hours, and resources are preserved.
        </p>
      </Modal>

      {/* Import Confirmation Modal */}
      <Modal
        open={Boolean(pendingImport)}
        onClose={() => {
          if (importing) return;
          setPendingImport(null);
          setImportPlan(null);
        }}
        size="sm"
        title="Restore JSON Backup?"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setPendingImport(null);
                setImportPlan(null);
              }}
              disabled={importing}
            >
              Cancel
            </Button>
            <Button variant="primary" loading={importing} disabled={importing} onClick={handleConfirmImport}>
              Restore Backup
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs text-ink-muted">
          <p>
            Backup exported on{' '}
            <strong className="text-ink">{pendingImport?.exportedAt.slice(0, 10)}</strong>.
          </p>
          {importPlan && (
            <p className="rounded-xl border border-black/10 bg-poster-pink/40 px-3 py-2 font-semibold text-ink">
              {importPlan.addedOrUpdatedCount} documents will be added/updated,{' '}
              {importPlan.removedCount} removed.
            </p>
          )}
          <ul className="list-disc pl-5 font-semibold text-ink">
            <li>{pendingImport?.weeks.length} weeks</li>
            <li>{pendingImport?.tasks.length} tasks</li>
            <li>{pendingImport?.leetcode.length} DSA questions</li>
            <li>{pendingImport?.projects.length} projects</li>
            <li>{pendingImport?.logs.length} study logs</li>
            <li>{pendingImport?.resources.length} resources</li>
          </ul>
          <p>
            Your current data will auto-download as a safety backup before importing. Imported
            documents are written first; stale documents are only removed after all writes succeed.
          </p>
          {importing && importProgress && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between font-semibold text-ink">
                <span className="capitalize">{importProgress.phase}...</span>
                <span className="tabular-nums">
                  {importProgress.completedOps} / {Math.max(importProgress.totalOps, 1)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full bg-brand-red transition-[width] duration-150"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (importProgress.completedOps / Math.max(importProgress.totalOps, 1)) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </Modal>
    </AppShell>
  );
}

function PageFlipSoundRow() {
  const [enabled, setEnabled] = useState(() => readPageFlipSoundEnabled());

  const handleToggle = (next: boolean) => {
    setEnabled(next);
    writePageFlipSoundEnabled(next);
    if (next) {
      unlockSoundPack();
      playSfx('pageFlip', true);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-nb-border bg-nb-paper px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-nb-ink">Page-flip sound</div>
          <div className="text-[11px] text-nb-ink-2">
            Optional soft paper-turn sound (&lt; 110ms) when switching pages. Default OFF.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              unlockSoundPack();
              playSfx('pageFlip', true);
            }}
          >
            Test Flip
          </Button>
          <PaperToggle
            checked={enabled}
            onChange={handleToggle}
            label={enabled ? 'ON' : 'OFF'}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-dashed border-nb-border bg-nb-paper-2/60 px-3.5 py-2 text-[11px] text-nb-ink-2">
        <span>
          <strong className="text-nb-ink">Motion levels:</strong> Full (page turns, ink strokes &amp; paper confetti) · Lite (fades &amp; fills only) · Off (instant static UI).
        </span>
        {import.meta.env.DEV && (
          <Link to="/motion-lab" className="font-semibold text-nb-red underline">
            Open Motion Lab →
          </Link>
        )}
      </div>
    </div>
  );
}
