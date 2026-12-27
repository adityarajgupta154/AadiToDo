// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XAKVU4IRN4
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Youtube,
} from 'lucide-react';
import { Badge, Button, Modal, useToast } from '@/components/ui';
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  addPythonBasics,
  hasLegacyJsTasks,
  isMissingPythonBasicsTasks,
  markWhatsNewPendingForUid,
  needsRoadmapMigration,
  planCodehelpPlaylistMigration,
  planPythonBasicsMigration,
  planRoadmapMigration,
  rebuildCodehelpPlaylist,
  removeJavaScriptContent,
  type CodehelpPlaylistMigrationPlan,
  type MigrationPlan,
  type PythonBasicsPlan,
} from '@/lib/roadmapMigration';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { exportUserBackup } from '@/utils/backupExport';

export interface RoadmapMigrationModalProps {
  onMigrated?: (plan: MigrationPlan | PythonBasicsPlan | CodehelpPlaylistMigrationPlan) => void;
}

export function RoadmapMigrationModal({ onMigrated }: RoadmapMigrationModalProps) {
  const { user, profile } = useAuth();
  const loading = useRoadmapStore((s) => s.loading);
  const weeks = useRoadmapStore((s) => s.weeks);
  const tasks = useRoadmapStore((s) => s.tasks);
  const leetcode = useRoadmapStore((s) => s.leetcode);
  const projects = useRoadmapStore((s) => s.projects);
  const logs = useRoadmapStore((s) => s.logs);
  const resources = useRoadmapStore((s) => s.resources);
  const quizAttempts = useRoadmapStore((s) => s.quizAttempts);
  const setWhatsNewBannerVersion = useRoadmapStore((s) => s.setWhatsNewBannerVersion);
  const toast = useToast();

  const [migrating, setMigrating] = useState(false);
  const [backupForUid, setBackupForUid] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ uid: string; message: string } | null>(null);
  const [completedForUid, setCompletedForUid] = useState<string | null>(null);
  const [selectedCustomIds, setSelectedCustomIds] = useState<Set<string>>(() => new Set());
  const [untickedReplaceIds, setUntickedReplaceIds] = useState<Set<string>>(() => new Set());
  const [finishedUpToInput, setFinishedUpToInput] = useState('11');

  const uid = user?.uid ?? null;
  const completedLocally = uid !== null && completedForUid === uid;
  const backupDownloaded = uid !== null && backupForUid === uid;
  const errorMessage = uid !== null && errorState?.uid === uid ? errorState.message : null;

  const shouldOpen = useMemo(() => {
    if (completedLocally) return false;
    if (!user || !profile || loading) return false;
    return needsRoadmapMigration(profile, tasks);
  }, [completedLocally, loading, profile, tasks, user]);

  const isLegacyJsCleanup = useMemo(() => shouldOpen && hasLegacyJsTasks(tasks), [shouldOpen, tasks]);
  const isMissingPython = useMemo(
    () => shouldOpen && !isLegacyJsCleanup && (profile?.roadmapVersion ?? 1) < 4 && isMissingPythonBasicsTasks(tasks),
    [isLegacyJsCleanup, profile?.roadmapVersion, shouldOpen, tasks]
  );
  const isCodehelpPlaylistStep = shouldOpen && !isLegacyJsCleanup && !isMissingPython;

  const pl1Plan = useMemo(() => {
    if (!isCodehelpPlaylistStep || !profile) return null;
    const rawNum = finishedUpToInput.trim() === '' ? null : Number(finishedUpToInput);
    const base = planCodehelpPlaylistMigration({
      previousVersion: profile.roadmapVersion ?? 1,
      existingTasks: tasks,
      finishedUpToLecture: rawNum !== null && Number.isFinite(rawNum) && rawNum >= 0 ? rawNum : null,
    });
    const selectedDeleteIds = base.removableTasks
      .map((t) => t.id)
      .filter((id) => !untickedReplaceIds.has(id));
    return planCodehelpPlaylistMigration({
      previousVersion: profile.roadmapVersion ?? 1,
      existingTasks: tasks,
      selectedDeleteIds,
      finishedUpToLecture: rawNum !== null && Number.isFinite(rawNum) && rawNum >= 0 ? rawNum : null,
    });
  }, [finishedUpToInput, isCodehelpPlaylistStep, profile, tasks, untickedReplaceIds]);

  const pyPlan = useMemo(() => {
    if (!isMissingPython || !profile) return null;
    return planPythonBasicsMigration({
      startDate: profile.startDate,
      previousVersion: profile.roadmapVersion ?? 1,
      existingWeeks: weeks,
      existingTasks: tasks,
    });
  }, [isMissingPython, profile, tasks, weeks]);

  const previewPlan = useMemo(() => {
    if (!shouldOpen || !isLegacyJsCleanup || !profile) return null;
    return planRoadmapMigration({
      startDate: profile.startDate,
      previousVersion: profile.roadmapVersion ?? 1,
      existingWeeks: weeks,
      existingTasks: tasks,
      existingLogs: logs,
      existingQuestions: leetcode,
      existingQuizAttempts: quizAttempts,
    });
  }, [isLegacyJsCleanup, leetcode, logs, profile, quizAttempts, shouldOpen, tasks, weeks]);

  if (!shouldOpen || !user || !profile || (!pl1Plan && !pyPlan && !previewPlan)) return null;

  const toggleReplaceId = (id: string) => {
    setUntickedReplaceIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmPlaylistMigration = async () => {
    if (!pl1Plan) return;
    setMigrating(true);
    setErrorState(null);
    try {
      const rawNum = finishedUpToInput.trim() === '' ? 11 : Number(finishedUpToInput);
      const result = await rebuildCodehelpPlaylist(user.uid, {
        selectedDeleteIds: pl1Plan.deletedTaskIds,
        finishedUpToLecture:
          Number.isFinite(rawNum) && rawNum >= 11 ? rawNum : 11,
      });
      markWhatsNewPendingForUid(user.uid, ROADMAP_VERSION);
      setWhatsNewBannerVersion(ROADMAP_VERSION);
      setCompletedForUid(user.uid);
      onMigrated?.(result.plan);
      toast.success('Playlist updated: starts from Lecture 12');
    } catch (err) {
      setErrorState({
        uid: user.uid,
        message:
          err instanceof Error
            ? err.message
            : 'Could not finish roadmap update. Your data is safe — click Retry to resume.',
      });
    } finally {
      setMigrating(false);
    }
  };

  const toggleCustomId = (id: string) => {
    setSelectedCustomIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDownloadBackup = () => {
    exportUserBackup({
      startDate: profile.startDate,
      dailyTargetHours: profile.dailyTargetHours,
      theme: profile.theme,
      weeks,
      tasks,
      leetcode,
      projects,
      logs,
      resources,
    });
    setBackupForUid(user.uid);
    toast.success('Backup JSON downloaded! Ready to update safely.');
  };

  const handleConfirmPythonMigration = async () => {
    setMigrating(true);
    setErrorState(null);
    try {
      const result = await addPythonBasics(user.uid, {
        startDate: profile.startDate,
      });
      markWhatsNewPendingForUid(user.uid, ROADMAP_VERSION);
      setWhatsNewBannerVersion(ROADMAP_VERSION);
      setCompletedForUid(user.uid);
      onMigrated?.(result.plan);
      toast.success('Python added from Week 2');
    } catch (err) {
      setErrorState({
        uid: user.uid,
        message:
          err instanceof Error
            ? err.message
            : 'Could not finish roadmap update. Your data is safe — click Retry to resume.',
      });
    } finally {
      setMigrating(false);
    }
  };

  const handleConfirmJsMigration = async () => {
    setMigrating(true);
    setErrorState(null);
    try {
      const result = await removeJavaScriptContent(user.uid, {
        startDate: profile.startDate,
        deleteCustomTaskIds: Array.from(selectedCustomIds),
      });
      markWhatsNewPendingForUid(user.uid, ROADMAP_VERSION);
      setWhatsNewBannerVersion(ROADMAP_VERSION);
      setCompletedForUid(user.uid);
      onMigrated?.(result.plan);
      toast.success('Roadmap updated: JavaScript removed and Python basics added from Week 2.');
    } catch (err) {
      setErrorState({
        uid: user.uid,
        message:
          err instanceof Error
            ? err.message
            : 'Could not finish roadmap update. Your data is safe — click Retry to resume.',
      });
    } finally {
      setMigrating(false);
    }
  };

  if (pl1Plan && isCodehelpPlaylistStep) {
    return (
      <Modal
        open={shouldOpen}
        onClose={() => {
          // Explicit user confirmation required before updating roadmap
        }}
        size="md"
        title="Roadmap update: playlist starts from Lecture 12 (Week 2)"
        description="Safe v6 update — replaces all old W2–W24 Java/DSA tasks & removes PL1 Lectures 0–11"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownloadBackup}
              disabled={migrating}
              data-testid="migration-backup-btn"
            >
              Download backup (JSON)
            </Button>
            <Button
              type="button"
              variant="primary"
              leftIcon={<Youtube className="h-4 w-4" />}
              loading={migrating}
              disabled={migrating}
              onClick={handleConfirmPlaylistMigration}
              data-testid="migration-confirm-btn"
            >
              {errorMessage ? 'Retry update' : 'Update my roadmap'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs text-ink">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-brand-red">
                {pl1Plan.deletedTaskIds.length}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">To replace</div>
            </div>
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-ink">
                {pl1Plan.legacyKeepTasks.length}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">Kept legacy</div>
            </div>
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                {pl1Plan.addedTaskIds.length}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">New tasks</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-3 dark:border-white/10 dark:bg-white/[0.04]">
            <label
              htmlFor="pl1-finished-up-to"
              className="block text-xs font-extrabold text-ink"
            >
              I have already finished lectures up to number N (optional)
            </label>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Default is 11 (Intro &amp; Lectures 1–11 are already excluded). Enter e.g. 15 to
              pre-mark Lectures 12–15 done with 0 XP or streak change.
            </p>
            <input
              id="pl1-finished-up-to"
              data-testid="pl1-finished-input"
              type="number"
              min={11}
              max={141}
              value={finishedUpToInput}
              onChange={(e) => setFinishedUpToInput(e.target.value)}
              placeholder="11"
              className="mt-2 min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 text-sm font-semibold text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:w-40"
            />
            {pl1Plan.preCompletedTaskIds.length > 0 && (
              <p className="mt-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                {pl1Plan.preCompletedTaskIds.length} lecture task(s) will be pre-marked done (0 XP /
                0 streak change).
              </p>
            )}
          </div>

          {pl1Plan.removableTasks.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-amber-500/35 bg-amber-50/75 p-3 dark:bg-amber-950/25">
              <p className="font-bold text-amber-950 dark:text-amber-200">
                Old tasks to replace (untick any you want to keep as legacy):
              </p>
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {pl1Plan.removableTasks.map((rt) => {
                  const checked = !untickedReplaceIds.has(rt.id);
                  return (
                    <label
                      key={rt.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/85 px-2.5 py-1.5 font-semibold text-ink dark:bg-[#141B30]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleReplaceId(rt.id)}
                        data-testid={`pl1-replace-check-${rt.id}`}
                        className="h-4 w-4 rounded border-gray-300 text-brand-red"
                      />
                      <span className="min-w-0 flex-1 truncate">{rt.title}</span>
                      <Badge variant="default">{rt.weekId.toUpperCase()}</Badge>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-50/75 p-3 dark:bg-emerald-950/30">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <p className="text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
              <strong>Streak, XP &amp; history protected:</strong> Any task already done or with
              notes is kept under &ldquo;Old tasks (kept)&rdquo;. Week 1, Python, React, ML, AI, DSA
              practice &amp; custom tasks are untouched.
            </p>
          </div>

          {backupDownloaded && (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>JSON backup saved locally!</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-50 p-3 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </Modal>
    );
  }

  if (pyPlan && isMissingPython) {
    return (
      <Modal
        open={shouldOpen}
        onClose={() => {
          // Explicit user confirmation required before adding new tasks
        }}
        size="md"
        title="Roadmap update: Python basics added from Week 2"
        description="Additive v4 update — 12 new Python tasks across Weeks 2–4 alongside Java & DSA"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownloadBackup}
              disabled={migrating}
              data-testid="migration-backup-btn"
            >
              Download backup (JSON)
            </Button>
            <Button
              type="button"
              variant="primary"
              leftIcon={<PlusCircle className="h-4 w-4" />}
              loading={migrating}
              disabled={migrating}
              onClick={handleConfirmPythonMigration}
              data-testid="migration-confirm-btn"
            >
              {errorMessage ? 'Retry update' : 'Update my roadmap'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs text-ink">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-brand-red">
                {pyPlan.addedTaskIds.length}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">New tasks</div>
            </div>
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-ink">W2–W4</div>
              <div className="text-[11px] font-semibold text-ink-muted">3 weeks</div>
            </div>
            <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
              <div className="font-display text-lg font-extrabold text-ink">
                {pyPlan.skippedTaskIds.length > 0 ? pyPlan.skippedTaskIds.length : '+3h/wk'}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">
                {pyPlan.skippedTaskIds.length > 0 ? 'Already exist' : 'Per week'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-50/75 p-3 dark:bg-emerald-950/30">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <p className="text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
              <strong>Additive only:</strong> Existing tasks, notes, completed ticks, custom tasks,
              streak, XP, badges, quests, heatmap, and Weeks 5–8 stay 100% untouched. Nothing is
              edited or deleted.
            </p>
          </div>

          {pyPlan.week2PastDeadline && (
            <div
              className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-50/75 p-3 dark:bg-amber-950/25"
              data-testid="py1-week2-deadline-note"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                <strong>Heads up:</strong> Week 2 is already past its deadline ({pyPlan.week2EndDate}
                ), so its progress percentage will drop slightly until you finish the 4 new Python
                tasks. You can still mark Week 2 complete once all tasks are done.
              </p>
            </div>
          )}

          {backupDownloaded && (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>JSON backup saved locally!</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-50 p-3 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </Modal>
    );
  }

  if (!previewPlan) return null;

  return (
    <Modal
      open={shouldOpen}
      onClose={() => {
        // Explicit user confirmation required before removing JS tasks
      }}
      size="md"
      title="Roadmap update: JavaScript removed"
      description="Safe curriculum cleanup — your streak, XP, badges, and non-JS tasks stay 100% protected"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleDownloadBackup}
            disabled={migrating}
            data-testid="migration-backup-btn"
          >
            Download backup (JSON)
          </Button>
          <Button
            type="button"
            variant="primary"
            leftIcon={<Trash2 className="h-4 w-4" />}
            loading={migrating}
            disabled={migrating}
            onClick={handleConfirmJsMigration}
            data-testid="migration-confirm-btn"
          >
            {errorMessage ? 'Retry update' : 'Update my roadmap'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs text-ink">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <div className="font-display text-lg font-extrabold text-brand-red">
              {previewPlan.deletedTaskIds.length}
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">JS tasks</div>
          </div>
          <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <div className="font-display text-lg font-extrabold text-ink">
              {previewPlan.deletedJsCompletedCount}
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">Completed</div>
          </div>
          <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <div className="font-display text-lg font-extrabold text-ink">
              {previewPlan.deletedJsNotesCount}
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">With notes</div>
          </div>
          <div className="rounded-xl border border-[#1F2430]/15 bg-black/[0.02] p-2.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <div className="font-display text-lg font-extrabold text-ink">
              {previewPlan.deletedQuizAttemptIds.length}
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">Quiz attempts</div>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-50/75 p-3 dark:bg-emerald-950/30">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
          <p className="text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
            <strong>Streak &amp; XP protected:</strong>{' '}
            {previewPlan.preservedActivityDates.length > 0
              ? `${previewPlan.preservedActivityDates.length} day(s) will keep lightweight study-activity markers so your streak & heatmap stay identical.`
              : 'All active study days stay intact.'}{' '}
            Earned XP, levels, badges, Java, DSA, Python, React, ML, AI &amp; A2Z items are untouched.
          </p>
        </div>

        {previewPlan.suspiciousCustomTasks.length > 0 && (
          <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-50/75 p-3 dark:bg-amber-950/25">
            <p className="font-bold text-amber-950 dark:text-amber-200">
              I found {previewPlan.suspiciousCustomTasks.length} custom task
              {previewPlan.suspiciousCustomTasks.length === 1 ? '' : 's'} that mention JavaScript —
              delete them too?
            </p>
            <div className="space-y-1.5">
              {previewPlan.suspiciousCustomTasks.map((ct) => (
                <label
                  key={ct.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 font-semibold text-ink dark:bg-[#141B30]"
                >
                  <input
                    type="checkbox"
                    checked={selectedCustomIds.has(ct.id)}
                    onChange={() => toggleCustomId(ct.id)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-red"
                  />
                  <span className="min-w-0 flex-1 truncate">{ct.title}</span>
                  <Badge variant="default">{ct.weekId.toUpperCase()}</Badge>
                </label>
              ))}
            </div>
          </div>
        )}

        {backupDownloaded && (
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>JSON backup saved locally!</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-50 p-3 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
