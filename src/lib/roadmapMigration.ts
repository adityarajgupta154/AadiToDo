import { ROADMAP_VERSION, SEED_TASKS, SEED_WEEKS } from '@/data/roadmap';
import { OLD_V1_DEFAULT_TITLES, OLD_V1_WEEK_TITLES } from '@/data/roadmapLegacyV1';
import { getFirestoreDb } from '@/lib/firebaseDb';
import type { RoadmapTaskDoc, RoadmapWeekDoc, TaskTrack, UserProfile } from '@/types';
import { computeWeekDates } from '@/utils/progress';
import { resolveTaskTrack } from '@/utils/taskTrack';

export const MAX_MIGRATION_BATCH_OPS = 400;

export type MigrationStatus = 'in_progress' | 'completed' | 'failed';

export interface MigrationJournalDoc {
  status: MigrationStatus;
  targetVersion: number;
  previousVersion: number;
  totalOps: number;
  appliedOps: number;
  addedCount: number;
  updatedCount: number;
  deletedCount: number;
  legacyCount: number;
  startedAt: string;
  updatedAt: string;
  errorMessage: string | null;
}

export type MigrationOp =
  | { kind: 'setTask'; id: string; data: Omit<RoadmapTaskDoc, 'id'>; mergeFalseOnly?: boolean }
  | { kind: 'updateTask'; id: string; patch: Partial<Omit<RoadmapTaskDoc, 'id'>> }
  | { kind: 'deleteTask'; id: string }
  | { kind: 'setWeek'; id: string; data: Omit<RoadmapWeekDoc, 'id'> }
  | { kind: 'updateWeek'; id: string; patch: Partial<Omit<RoadmapWeekDoc, 'id'>> };

export interface MigrationPlan {
  targetVersion: number;
  previousVersion: number;
  ops: MigrationOp[];
  addedTaskIds: string[];
  updatedTaskIds: string[];
  deletedTaskIds: string[];
  legacyTaskIds: string[];
  createdWeekIds: string[];
  updatedWeekIds: string[];
}

export function needsRoadmapMigration(
  profile: Pick<UserProfile, 'roadmapVersion'> | null | undefined,
  tasks: RoadmapTaskDoc[]
): boolean {
  if (!profile || tasks.length === 0) return false;
  const currentVersion = profile.roadmapVersion ?? 1;
  if (currentVersion >= ROADMAP_VERSION) return false;
  if (profile.roadmapVersion === 1) return true;
  // Backwards check for legacy accounts missing explicit roadmapVersion field:
  // avoid false positive on synthetic v2 mounts that already contain track + W1 JS tasks.
  const hasMissingTracks = tasks.some((t) => !t.track);
  const missingJsStarter = !tasks.some((t) => t.id === 'w1-js-01');
  return hasMissingTracks || missingJsStarter;
}

function isTaskModifiedOrProgressed(
  existing: RoadmapTaskDoc,
  knownOldTitle: string | undefined,
  newTitle: string | undefined
): boolean {
  if (existing.done) return true;
  if (existing.notes.trim().length > 0) return true;
  if ((existing.timeSpentMin ?? 0) > 0) return true;
  if (existing.resourceLink.trim().length > 0) return true;
  if (existing.isCustom || existing.userEdited) return true;
  if (existing.plannedForDate) return true;

  const curTitle = existing.title.trim();
  if (knownOldTitle !== undefined) {
    return curTitle !== knownOldTitle.trim() && (newTitle === undefined || curTitle !== newTitle.trim());
  }
  return newTitle !== undefined && curTitle !== newTitle.trim();
}

export function planRoadmapMigration(params: {
  startDate: string;
  previousVersion: number;
  existingWeeks: RoadmapWeekDoc[];
  existingTasks: RoadmapTaskDoc[];
}): MigrationPlan {
  const { startDate, previousVersion, existingWeeks, existingTasks } = params;
  const existingTaskMap = new Map(existingTasks.map((t) => [t.id, t]));
  const existingWeekMap = new Map(existingWeeks.map((w) => [w.id, w]));
  const v2TaskIds = new Set(SEED_TASKS.map((t) => t.id));

  const ops: MigrationOp[] = [];
  const addedTaskIds: string[] = [];
  const updatedTaskIds: string[] = [];
  const deletedTaskIds: string[] = [];
  const legacyTaskIds: string[] = [];
  const createdWeekIds: string[] = [];
  const updatedWeekIds: string[] = [];

  // 1) Reconcile Weeks: add missing weeks cleanly; update only untouched v1 default titles/themes
  for (const w of SEED_WEEKS) {
    const existingWeek = existingWeekMap.get(w.id);
    if (!existingWeek) {
      const { startDate: sDate, endDate: eDate } = computeWeekDates(startDate, w.index);
      ops.push({
        kind: 'setWeek',
        id: w.id,
        data: {
          index: w.index,
          month: w.month,
          title: w.title,
          theme: w.theme,
          startDate: sDate,
          endDate: eDate,
          status: w.index === 1 ? 'In Progress' : 'Upcoming',
          reflection: '',
        },
      });
      createdWeekIds.push(w.id);
      continue;
    }

    const oldMeta = OLD_V1_WEEK_TITLES[w.id];
    const isUntouchedWeekMeta =
      oldMeta !== undefined &&
      existingWeek.title.trim() === oldMeta.title.trim() &&
      existingWeek.theme.trim() === oldMeta.theme.trim();
    if (isUntouchedWeekMeta && (existingWeek.title !== w.title || existingWeek.theme !== w.theme)) {
      ops.push({
        kind: 'updateWeek',
        id: w.id,
        patch: { title: w.title, theme: w.theme },
      });
      updatedWeekIds.push(w.id);
    }
  }

  // 2) Reconcile v2 Seed Tasks (additive + safe in-place updates + track backfill)
  for (const seed of SEED_TASKS) {
    const resolvedTrack: TaskTrack = seed.track ?? resolveTaskTrack(seed);
    const existing = existingTaskMap.get(seed.id);

    if (!existing) {
      ops.push({
        kind: 'setTask',
        id: seed.id,
        mergeFalseOnly: true,
        data: {
          weekId: seed.weekId,
          title: seed.title,
          type: seed.type,
          estMinutes: seed.estMinutes,
          order: seed.order,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          resourceLink: '',
          track: resolvedTrack,
          isCustom: false,
          userEdited: false,
          legacy: false,
        },
      });
      addedTaskIds.push(seed.id);
      continue;
    }

    const knownOldTitle = OLD_V1_DEFAULT_TITLES[seed.id] ?? seed.title;
    const touched = isTaskModifiedOrProgressed(existing, knownOldTitle, seed.title);

    if (!touched) {
      const patch: Partial<Omit<RoadmapTaskDoc, 'id'>> = {};
      if (existing.title !== seed.title) patch.title = seed.title;
      if (existing.type !== seed.type) patch.type = seed.type;
      if (existing.estMinutes !== seed.estMinutes) patch.estMinutes = seed.estMinutes;
      if (existing.order !== seed.order) patch.order = seed.order;
      if (existing.track !== resolvedTrack) patch.track = resolvedTrack;
      if (Object.keys(patch).length > 0) {
        ops.push({ kind: 'updateTask', id: seed.id, patch });
        updatedTaskIds.push(seed.id);
      }
    } else if (existing.track !== resolvedTrack) {
      // Never overwrite title, done, notes, or timeSpentMin on progressed/edited tasks; only backfill track
      ops.push({ kind: 'updateTask', id: seed.id, patch: { track: resolvedTrack } });
      updatedTaskIds.push(seed.id);
    }
  }

  // 3) Reconcile existing tasks absent from v2 seed (removed v1 defaults vs user custom tasks)
  for (const existing of existingTasks) {
    if (v2TaskIds.has(existing.id)) continue;

    const oldV1Title = OLD_V1_DEFAULT_TITLES[existing.id];
    const resolvedTrack = resolveTaskTrack(existing);

    if (oldV1Title !== undefined) {
      const hasWorkOrEdit = isTaskModifiedOrProgressed(existing, oldV1Title, undefined);
      if (!hasWorkOrEdit) {
        ops.push({ kind: 'deleteTask', id: existing.id });
        deletedTaskIds.push(existing.id);
      } else {
        const patch: Partial<Omit<RoadmapTaskDoc, 'id'>> = {};
        if (!existing.legacy) patch.legacy = true;
        if (existing.track !== resolvedTrack) patch.track = resolvedTrack;
        if (Object.keys(patch).length > 0) {
          ops.push({ kind: 'updateTask', id: existing.id, patch });
          updatedTaskIds.push(existing.id);
        }
        legacyTaskIds.push(existing.id);
      }
      continue;
    }

    // Custom task (not a v1 or v2 seed ID): keep intact and only backfill track / isCustom if missing
    const patch: Partial<Omit<RoadmapTaskDoc, 'id'>> = {};
    if (!existing.track) patch.track = resolvedTrack;
    if (existing.isCustom === undefined) patch.isCustom = true;
    if (Object.keys(patch).length > 0) {
      ops.push({ kind: 'updateTask', id: existing.id, patch });
      updatedTaskIds.push(existing.id);
    }
  }

  return {
    targetVersion: ROADMAP_VERSION,
    previousVersion,
    ops,
    addedTaskIds,
    updatedTaskIds,
    deletedTaskIds,
    legacyTaskIds,
    createdWeekIds,
    updatedWeekIds,
  };
}

export function chunkOperations<T>(items: T[], size = MAX_MIGRATION_BATCH_OPS): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export interface MigrationPersistenceAdapter {
  readState: () => Promise<{
    previousVersion: number;
    existingWeeks: RoadmapWeekDoc[];
    existingTasks: RoadmapTaskDoc[];
    existingJournal: MigrationJournalDoc | null;
  }>;
  commitBatch: (ops: MigrationOp[]) => Promise<void>;
  writeJournal: (journal: MigrationJournalDoc) => Promise<void>;
  setUserRoadmapVersion: (version: number) => Promise<void>;
}

export async function runRoadmapMigrationWithAdapter(
  startDate: string,
  adapter: MigrationPersistenceAdapter,
  options: { batchSize?: number; forceEvenIfCurrent?: boolean } = {}
): Promise<{ migrated: boolean; plan: MigrationPlan; journal: MigrationJournalDoc }> {
  const batchSize = Math.min(MAX_MIGRATION_BATCH_OPS, Math.max(1, options.batchSize ?? MAX_MIGRATION_BATCH_OPS));
  const { previousVersion, existingWeeks, existingTasks, existingJournal } = await adapter.readState();
  const plan = planRoadmapMigration({
    startDate,
    previousVersion,
    existingWeeks,
    existingTasks,
  });

  const nowIso = () => new Date().toISOString();
  const startedAt =
    existingJournal?.status === 'failed' || existingJournal?.status === 'in_progress'
      ? existingJournal.startedAt
      : nowIso();

  // If already at targetVersion and nothing differs in DB, idempotent short-circuit
  if (previousVersion >= ROADMAP_VERSION && plan.ops.length === 0) {
    const noopJournal: MigrationJournalDoc = existingJournal ?? {
      status: 'completed',
      targetVersion: ROADMAP_VERSION,
      previousVersion,
      totalOps: 0,
      appliedOps: 0,
      addedCount: 0,
      updatedCount: 0,
      deletedCount: 0,
      legacyCount: 0,
      startedAt,
      updatedAt: nowIso(),
      errorMessage: null,
    };
    return { migrated: false, plan, journal: noopJournal };
  }

  let appliedOps = 0;
  const journal: MigrationJournalDoc = {
    status: 'in_progress',
    targetVersion: ROADMAP_VERSION,
    previousVersion,
    totalOps: plan.ops.length,
    appliedOps: 0,
    addedCount: plan.addedTaskIds.length,
    updatedCount: plan.updatedTaskIds.length,
    deletedCount: plan.deletedTaskIds.length,
    legacyCount: plan.legacyTaskIds.length,
    startedAt,
    updatedAt: nowIso(),
    errorMessage: null,
  };

  await adapter.writeJournal(journal);

  const chunks = chunkOperations(plan.ops, batchSize);
  try {
    for (const chunk of chunks) {
      await adapter.commitBatch(chunk);
      appliedOps += chunk.length;
      journal.appliedOps = appliedOps;
      journal.updatedAt = nowIso();
      await adapter.writeJournal(journal);
    }

    // Update roadmapVersion ONLY after every chunk succeeded cleanly
    await adapter.setUserRoadmapVersion(ROADMAP_VERSION);

    journal.status = 'completed';
    journal.updatedAt = nowIso();
    await adapter.writeJournal(journal);
    return { migrated: true, plan, journal };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Roadmap migration failed.';
    journal.status = 'failed';
    journal.updatedAt = nowIso();
    journal.errorMessage = message.slice(0, 1900);
    try {
      await adapter.writeJournal(journal);
    } catch {
      // Preserve primary migration failure
    }
    throw err;
  }
}

async function createFirestoreMigrationAdapter(uid: string): Promise<MigrationPersistenceAdapter> {
  const firestore = await getFirestoreDb();
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  const { collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } = await import(
    'firebase/firestore'
  );

  return {
    async readState() {
      const [userSnap, weeksSnap, tasksSnap, journalSnap] = await Promise.all([
        getDoc(doc(firestore, 'users', uid)),
        getDocs(collection(firestore, 'users', uid, 'weeks')),
        getDocs(collection(firestore, 'users', uid, 'tasks')),
        getDoc(doc(firestore, 'users', uid, 'meta', 'migration')),
      ]);

      const userData = userSnap.data() ?? {};
      const previousVersion =
        typeof userData.roadmapVersion === 'number' ? userData.roadmapVersion : 1;

      const existingWeeks: RoadmapWeekDoc[] = weeksSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          index: Number(d.index ?? 1),
          month: Number(d.month ?? 1) as RoadmapWeekDoc['month'],
          title: String(d.title ?? ''),
          theme: String(d.theme ?? ''),
          startDate: String(d.startDate ?? ''),
          endDate: String(d.endDate ?? ''),
          status: (d.status as RoadmapWeekDoc['status']) ?? 'Upcoming',
          reflection: String(d.reflection ?? ''),
        };
      });

      const existingTasks: RoadmapTaskDoc[] = tasksSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          weekId: String(d.weekId ?? ''),
          title: String(d.title ?? ''),
          type: (d.type as RoadmapTaskDoc['type']) ?? 'study',
          estMinutes: Number(d.estMinutes ?? 60),
          order: Number(d.order ?? 0),
          done: Boolean(d.done),
          completedAt: typeof d.completedAt === 'string' ? d.completedAt : null,
          notes: String(d.notes ?? ''),
          timeSpentMin: Number(d.timeSpentMin ?? 0),
          resourceLink: String(d.resourceLink ?? ''),
          track: typeof d.track === 'string' ? (d.track as TaskTrack) : undefined,
          legacy: Boolean(d.legacy),
          isCustom: Boolean(d.isCustom),
          userEdited: Boolean(d.userEdited),
          plannedForDate: typeof d.plannedForDate === 'string' ? d.plannedForDate : null,
          revisitNextAt: typeof d.revisitNextAt === 'string' ? d.revisitNextAt : null,
          revisitIntervalDays:
            typeof d.revisitIntervalDays === 'number' ? d.revisitIntervalDays : undefined,
        };
      });

      const existingJournal = journalSnap.exists()
        ? (journalSnap.data() as MigrationJournalDoc)
        : null;

      return { previousVersion, existingWeeks, existingTasks, existingJournal };
    },

    async commitBatch(ops) {
      // Safety double-check for deterministic additive-only creation
      const createTaskIds = ops.filter((o) => o.kind === 'setTask' && o.mergeFalseOnly).map((o) => o.id);
      const existingCreateDocs = new Set<string>();
      for (const taskId of createTaskIds) {
        const snap = await getDoc(doc(firestore, 'users', uid, 'tasks', taskId));
        if (snap.exists()) existingCreateDocs.add(taskId);
      }

      const batch = writeBatch(firestore);
      for (const op of ops) {
        if (op.kind === 'setTask') {
          if (op.mergeFalseOnly && existingCreateDocs.has(op.id)) {
            continue; // Already exists (e.g., partial resume); never overwrite!
          }
          batch.set(doc(firestore, 'users', uid, 'tasks', op.id), op.data);
        } else if (op.kind === 'updateTask') {
          batch.update(doc(firestore, 'users', uid, 'tasks', op.id), op.patch);
        } else if (op.kind === 'deleteTask') {
          batch.delete(doc(firestore, 'users', uid, 'tasks', op.id));
        } else if (op.kind === 'setWeek') {
          batch.set(doc(firestore, 'users', uid, 'weeks', op.id), op.data);
        } else if (op.kind === 'updateWeek') {
          batch.update(doc(firestore, 'users', uid, 'weeks', op.id), op.patch);
        }
      }
      await batch.commit();
    },

    async writeJournal(journal) {
      await setDoc(doc(firestore, 'users', uid, 'meta', 'migration'), journal);
    },

    async setUserRoadmapVersion(version) {
      await updateDoc(doc(firestore, 'users', uid), { roadmapVersion: version });
    },
  };
}

export async function migrateRoadmap(
  uid: string,
  options: { startDate?: string; forceEvenIfCurrent?: boolean } = {}
): Promise<{ migrated: boolean; plan: MigrationPlan; journal: MigrationJournalDoc }> {
  const firestore = await getFirestoreDb();
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  let startDate = options.startDate;
  if (!startDate) {
    const { doc, getDoc } = await import('firebase/firestore');
    const userSnap = await getDoc(doc(firestore, 'users', uid));
    const rawDate = userSnap.data()?.startDate;
    startDate = typeof rawDate === 'string' && rawDate ? rawDate : new Date().toISOString().slice(0, 10);
  }
  const adapter = await createFirestoreMigrationAdapter(uid);
  return runRoadmapMigrationWithAdapter(startDate, adapter, {
    forceEvenIfCurrent: options.forceEvenIfCurrent,
  });
}

const WHATS_NEW_STORAGE_PREFIX = 'ai-roadmap-whats-new-v';

export function markWhatsNewPendingForUid(uid: string, version = ROADMAP_VERSION): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`, 'pending');
  } catch {
    // Ignore storage quota errors
  }
}

export function readWhatsNewPendingForUid(uid: string, version = ROADMAP_VERSION): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`) === 'pending';
  } catch {
    return false;
  }
}

export function dismissWhatsNewForUid(uid: string, version = ROADMAP_VERSION): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`);
  } catch {
    // Ignore storage quota errors
  }
}
