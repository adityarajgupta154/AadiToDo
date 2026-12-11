import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Sparkles } from 'lucide-react';
import { Badge, Button, Modal, useToast } from '@/components/ui';
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  markWhatsNewPendingForUid,
  migrateRoadmap,
  needsRoadmapMigration,
  planRoadmapMigration,
  type MigrationPlan,
} from '@/lib/roadmapMigration';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { exportUserBackup } from '@/utils/backupExport';

export interface RoadmapMigrationModalProps {
  onMigrated?: (plan: MigrationPlan) => void;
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
  const setWhatsNewBannerVersion = useRoadmapStore((s) => s.setWhatsNewBannerVersion);
  const toast = useToast();

  const [migrating, setMigrating] = useState(false);
  const [backupForUid, setBackupForUid] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ uid: string; message: string } | null>(null);
  const [completedForUid, setCompletedForUid] = useState<string | null>(null);

  const uid = user?.uid ?? null;
  const completedLocally = uid !== null && completedForUid === uid;
  const backupDownloaded = uid !== null && backupForUid === uid;
  const errorMessage = uid !== null && errorState?.uid === uid ? errorState.message : null;

  const shouldOpen = useMemo(() => {
    if (completedLocally) return false;
    if (!user || !profile || loading) return false;
    return needsRoadmapMigration(profile, tasks);
  }, [completedLocally, loading, profile, tasks, user]);

  const previewPlan = useMemo(() => {
    if (!shouldOpen || !profile) return null;
    return planRoadmapMigration({
      startDate: profile.startDate,
      previousVersion: profile.roadmapVersion ?? 1,
      existingWeeks: weeks,
      existingTasks: tasks,
    });
  }, [profile, shouldOpen, tasks, weeks]);

  if (!shouldOpen || !user || !profile || !previewPlan) return null;

  const preservedDoneCount = tasks.filter((t) => t.done).length;
  const preservedCustomOrNotes = tasks.filter(
    (t) => t.isCustom || t.userEdited || t.notes.trim().length > 0 || (t.timeSpentMin ?? 0) > 0
  ).length;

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

  const handleConfirmMigration = async () => {
    setMigrating(true);
    setErrorState(null);
    try {
      const result = await migrateRoadmap(user.uid, {
        startDate: profile.startDate,
      });
      markWhatsNewPendingForUid(user.uid, ROADMAP_VERSION);
      setWhatsNewBannerVersion(ROADMAP_VERSION);
      setCompletedForUid(user.uid);
      onMigrated?.(result.plan);
      toast.success('JavaScript added from Week 1');
    } catch (err) {
      setErrorState({
        uid: user.uid,
        message:
          err instanceof Error
            ? err.message
            : 'Could not finish roadmap update. Your completed tasks are safe — click Retry to resume.',
      });
    } finally {
      setMigrating(false);
    }
  };

  return (
    <Modal
      open={shouldOpen}
      onClose={() => {
        // Explicit acknowledgement keeps v1 users informed before updating
      }}
      size="md"
      title="Roadmap update: JavaScript added from Week 1"
      description="Additive v2 curriculum upgrade — your checked tasks, notes, and custom items stay intact"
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
            leftIcon={<Sparkles className="h-4 w-4" />}
            loading={migrating}
            disabled={migrating}
            onClick={handleConfirmMigration}
            data-testid="migration-confirm-btn"
          >
            {errorMessage ? 'Retry update' : 'Update my roadmap'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm text-ink-muted" data-testid="roadmap-migration-modal">
        <div className="rounded-2xl border-2 border-[#1F2430]/15 bg-[#FFF6DF] p-3.5 text-ink dark:border-amber-400/35 dark:bg-[#192342]">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">JS From Week 1</Badge>
            <Badge variant="success">100% Additive &amp; Safe</Badge>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink">
            Weeks 1–4 now include practical JavaScript sessions (~4h/week) alongside Java &amp; DSA,
            and Weeks 5–8 reinforce async JS, closures, modules, and React prep (~2h/week).
          </p>
        </div>

        <ul className="space-y-2 rounded-2xl border border-[#1F2430]/15 bg-white p-3.5 text-xs dark:border-navy-border dark:bg-navy-card">
          <li className="flex items-start gap-2 text-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Adds <strong>{previewPlan.addedTaskIds.length}</strong> new JS tasks across W1–W8 and
              tags all existing tasks with track badges (Java, DSA, JS, Python, React, ML, AI).
            </span>
          </li>
          <li className="flex items-start gap-2 text-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Preserves all <strong>{preservedDoneCount}</strong> completed tasks and{' '}
              <strong>{preservedCustomOrNotes}</strong> custom/noted/timed items without overwrite.
            </span>
          </li>
          {previewPlan.legacyTaskIds.length > 0 && (
            <li className="flex items-start gap-2 text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                Keeps <strong>{previewPlan.legacyTaskIds.length}</strong> completed/edited W4 item(s)
                tagged as <em>Legacy</em> so your earned progress never drops.
              </span>
            </li>
          )}
        </ul>

        {backupDownloaded && (
          <p
            className="rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
            data-testid="migration-backup-confirmed"
          >
            Safety JSON backup saved. You can now click &ldquo;Update my roadmap&rdquo;.
          </p>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
