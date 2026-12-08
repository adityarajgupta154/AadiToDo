import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Download,
  Eye,
  Moon,
  RotateCcw,
  Share,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { AppShell, Breadcrumbs, RibbonBanner } from '@/components/layout';
import { Badge, Button, Card, Modal, Skeleton, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import {
  useLeetCode,
  useLogs,
  useProjects,
  useResources,
  useRoadmapMetrics,
  useTasks,
  useWeeks,
} from '@/hooks/useRoadmapData';
import {
  clearPendingImportBackup,
  loadPendingImportBackup,
  savePendingImportBackup,
} from '@/lib/backupImport';
import {
  getPendingImportJournal,
  importUserBackup,
  previewUserBackupImport,
  resetRoadmapToDefault,
  updateUserSettings,
  updateUserStartDate,
  type BackupImportPlan,
  type ImportJournalRecord,
  type ImportProgress,
  type RoadmapBackupPayload,
} from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { ThemeMode, WeekStatus } from '@/types';
import { formatDateKey, formatShortDateRange } from '@/utils';
import {
  getHapticsEnabled,
  isHapticsSupported,
  setHapticsEnabled,
  triggerHaptic,
} from '@/utils/haptics';
import {
  getReduceAnimationsPreference,
  setReduceAnimationsPreference,
} from '@/utils/motion';
import { RoadmapCustomiser } from './components/RoadmapCustomiser';
import { StreakNotificationSettingsCard } from './components/StreakNotificationSettingsCard';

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
    showSettingsInstallCard,
    isIos,
    canPromptInstall,
    installing,
    promptInstall,
  } = usePwaInstall();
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
  const [reduceAnimations, setReduceAnimations] = useState<boolean>(() =>
    getReduceAnimationsPreference()
  );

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

  const buildBackupPayload = (): RoadmapBackupPayload => ({
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: {
      startDate,
      dailyTargetHours,
      theme: currentTheme,
    },
    weeks,
    tasks,
    leetcode: questions,
    projects,
    logs,
    resources,
  });

  const downloadBackupFile = (payload: RoadmapBackupPayload, filename: string) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadBackupFile(buildBackupPayload(), `ai-roadmap-backup-${formatDateKey(new Date())}.json`);
    toast.success('Full JSON backup downloaded!');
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
      downloadBackupFile(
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
      toast.success('Roadmap weeks and tasks reset to default!');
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
      <div className="mb-6">
        <RibbonBanner title="Settings, Backup & Customisation" />
      </div>

      {/* Top Grid: Schedule + Preferences + Backup/Reset */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Schedule & Daily Target */}
        <Card accent="red" radius="md" className="space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand-red" aria-hidden="true" />
              <h1 className="font-display text-lg font-extrabold text-ink">
                Schedule &amp; Daily Target
              </h1>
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

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-ink">Reduce Animations</div>
              <div className="text-[11px] text-ink-muted">
                Overrides motion across the app to show crisp static states immediately.
              </div>
            </div>
            <Button
              variant={reduceAnimations ? 'gold' : 'outline'}
              size="sm"
              onClick={() => {
                const next = !reduceAnimations;
                setReduceAnimationsPreference(next);
                setReduceAnimations(next);
                toast.info(next ? 'Animations reduced.' : 'Full animations enabled.');
              }}
            >
              {reduceAnimations ? 'Reduced On' : 'Full Motion'}
            </Button>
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
                if (next) triggerHaptic('tap');
                toast.info(next ? 'Task haptics enabled.' : 'Task haptics muted.');
              }}
            >
              {hapticsOn ? 'Haptics On' : 'Haptics Off'}
            </Button>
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
              onClick={handleExportJson}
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

      {/* Mobile-only Install App Card (hidden on desktop and when already installed in standalone mode) */}
      {showSettingsInstallCard && (
        <Card accent="red" radius="md" className="mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ribbon-red text-white shadow-sm">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-extrabold text-ink">
                  Install App on Phone
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  {isIos ? (
                    <span className="inline-flex flex-wrap items-center gap-1">
                      On iPhone Safari, tap{' '}
                      <Share className="inline h-3.5 w-3.5 text-brand-red" aria-hidden="true" />{' '}
                      <strong>Share → Add to Home Screen</strong> for full-screen launch and OS streak notifications.
                    </span>
                  ) : canPromptInstall ? (
                    'Add AI Roadmap Tracker to your Home Screen for full-screen launch and offline access.'
                  ) : (
                    'Open browser menu (⋮) → Add to Home screen / Install app to run full-screen like an installed app.'
                  )}
                </p>
              </div>
            </div>

            {canPromptInstall && (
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
        </Card>
      )}

      {/* Streak Notifications Settings & Simulator */}
      <StreakNotificationSettingsCard />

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
          This restores all 24 default weeks and 144 starter tasks (all unchecked). Your DSA logs,
          projects, study hours, and custom resources will NOT be deleted.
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
