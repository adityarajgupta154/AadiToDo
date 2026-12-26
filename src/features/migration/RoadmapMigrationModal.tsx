import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Modal, useToast } from '@/components/ui';
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  addPythonBasics,
  hasLegacyJsTasks,
  markWhatsNewPendingForUid,
  needsRoadmapMigration,
  planPythonBasicsMigration,
  planRoadmapMigration,
  removeJavaScriptContent,
  type MigrationPlan,
  type PythonBasicsPlan,
} from '@/lib/roadmapMigration';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { exportUserBackup } from '@/utils/backupExport';

export interface RoadmapMigrationModalProps {
  onMigrated?: (plan: MigrationPlan | PythonBasicsPlan) => void;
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

  const pyPlan = useMemo(() => {
    if (!shouldOpen || isLegacyJsCleanup || !profile) return null;
    return planPythonBasicsMigration({
      startDate: profile.startDate,
      previousVersion: profile.roadmapVersion ?? 1,
      existingWeeks: weeks,
      existingTasks: tasks,
    });
  }, [isLegacyJsCleanup, profile, shouldOpen, tasks, weeks]);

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

  if (!shouldOpen || !user || !profile || (!pyPlan && !previewPlan)) return null;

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

  if (pyPlan && !isLegacyJsCleanup) {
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
