import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
  type WriteBatch,
} from 'firebase/firestore';
import { KEY_PROJECTS, LEARNING_RESOURCES, SEED_TASKS, SEED_WEEKS } from '@/data/roadmap';
import {
  BACKUP_SUBCOLLECTIONS,
  computeBackupImportPlan,
  runSafeBackupImport,
  validateRoadmapBackup,
  type BackupImportPlan,
  type BackupSubcollection,
  type ImportJournalRecord,
  type ImportProgress,
  type ImportStoreAdapter,
  type ImportWriteOp,
  type RoadmapBackupPayload,
  type SafeImportOptions,
} from '@/lib/backupImport';
import { db } from '@/lib/firebase';
import type {
  LeetCodeQuestionDoc,
  ProjectDoc,
  ResourceDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  UserProfile,
} from '@/types';
import { computeWeekDates } from '@/utils/progress';

const MAX_BATCH_OPS = 400; // Firestore allows up to 500 writes per WriteBatch
const inFlightSeeds = new Map<string, Promise<boolean>>();

type BatchOp = (batch: WriteBatch) => void;

export async function commitInChunks(firestore: Firestore, ops: BatchOp[]): Promise<void> {
  for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
    const batch = writeBatch(firestore);
    const slice = ops.slice(i, i + MAX_BATCH_OPS);
    for (const apply of slice) {
      apply(batch);
    }
    await batch.commit();
  }
}

function toIsoOrNull(val: unknown): string | null {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  return typeof val === 'string' ? val : null;
}

async function isCollectionEmpty(
  firestore: Firestore,
  uid: string,
  subcollection: string
): Promise<boolean> {
  const q = query(collection(firestore, 'users', uid, subcollection), limit(1));
  const snap = await getDocs(q);
  return snap.empty;
}

/**
 * Idempotently seeds weeks, tasks, default projects, and default resources on first login.
 * Returns true if any seeding write occurred.
 */
export async function seedUserRoadmapIfEmpty(
  uid: string,
  userStartDate: string
): Promise<boolean> {
  if (!db) return false;
  const existingPromise = inFlightSeeds.get(uid);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const firestore = db!;
    const [weeksEmpty, projectsEmpty, resourcesEmpty] = await Promise.all([
      isCollectionEmpty(firestore, uid, 'weeks'),
      isCollectionEmpty(firestore, uid, 'projects'),
      isCollectionEmpty(firestore, uid, 'resources'),
    ]);

    const ops: BatchOp[] = [];

    if (weeksEmpty) {
      for (const week of SEED_WEEKS) {
        const { startDate, endDate } = computeWeekDates(userStartDate, week.index);
        const weekRef = doc(firestore, 'users', uid, 'weeks', week.id);
        ops.push((batch) =>
          batch.set(weekRef, {
            index: week.index,
            month: week.month,
            title: week.title,
            theme: week.theme,
            startDate,
            endDate,
            status: week.index === 1 ? 'In Progress' : 'Upcoming',
            reflection: '',
          })
        );
      }

      const tasksEmpty = await isCollectionEmpty(firestore, uid, 'tasks');
      if (tasksEmpty) {
        for (const t of SEED_TASKS) {
          const taskRef = doc(firestore, 'users', uid, 'tasks', t.id);
          ops.push((batch) =>
            batch.set(taskRef, {
              weekId: t.weekId,
              title: t.title,
              type: t.type,
              estMinutes: t.estMinutes,
              order: t.order,
              done: false,
              completedAt: null,
              notes: '',
              timeSpentMin: 0,
              resourceLink: '',
            })
          );
        }
      }
    }

    if (projectsEmpty) {
      for (const proj of KEY_PROJECTS) {
        const projRef = doc(firestore, 'users', uid, 'projects', proj.id);
        ops.push((batch) =>
          batch.set(projRef, {
            name: proj.name,
            description: proj.description,
            techUsed: proj.techUsed,
            githubLink: '',
            liveLink: '',
            status: 'Not Started',
            milestones: proj.defaultMilestones.map((title, idx) => ({
              id: `${proj.id}-m${idx + 1}`,
              title,
              done: false,
            })),
            month: proj.month,
          })
        );
      }
    }

    if (resourcesEmpty) {
      for (const res of LEARNING_RESOURCES) {
        const resRef = doc(firestore, 'users', uid, 'resources', res.id);
        ops.push((batch) =>
          batch.set(resRef, {
            category: res.category,
            title: res.title,
            url: res.url,
          })
        );
      }
    }

    if (ops.length === 0) return false;

    await commitInChunks(firestore, ops);
    return true;
  })().finally(() => {
    inFlightSeeds.delete(uid);
  });

  inFlightSeeds.set(uid, task);
  return task;
}

export async function updateUserStartDate(
  uid: string,
  newStartDate: string,
  weeks: RoadmapWeekDoc[]
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const firestore = db;

  const userRef = doc(firestore, 'users', uid);
  await updateDoc(userRef, { startDate: newStartDate });

  const targetWeeks =
    weeks.length > 0
      ? weeks
      : SEED_WEEKS.map((w) => ({ id: w.id, index: w.index }));

  const ops: BatchOp[] = targetWeeks.map((w) => {
    const { startDate, endDate } = computeWeekDates(newStartDate, w.index);
    const weekRef = doc(firestore, 'users', uid, 'weeks', w.id);
    return (batch) => batch.update(weekRef, { startDate, endDate });
  });

  await commitInChunks(firestore, ops);
}

export async function toggleTaskDone(
  uid: string,
  taskId: string,
  done: boolean
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  await updateDoc(taskRef, {
    done,
    completedAt: done ? serverTimestamp() : null,
  });
}

export type LeetCodeInput = Omit<LeetCodeQuestionDoc, 'id' | 'createdAt'>;

function toLeetCodePayload(input: LeetCodeInput) {
  return {
    title: input.title.trim(),
    link: input.link.trim(),
    number: typeof input.number === 'number' && !Number.isNaN(input.number) ? input.number : null,
    difficulty: input.difficulty,
    topicTags: input.topicTags,
    status: input.status,
    attempts: input.attempts,
    timeTakenMin: input.timeTakenMin,
    approachNotes: input.approachNotes,
    complexity: input.complexity.trim(),
    weekId: input.weekId,
    solvedAt: input.solvedAt,
  };
}

export async function addLeetCodeQuestion(
  uid: string,
  input: LeetCodeInput
): Promise<string> {
  if (!db) throw new Error('Firestore is not initialized.');
  const colRef = collection(db, 'users', uid, 'leetcode');
  const docRef = await addDoc(colRef, {
    ...toLeetCodePayload(input),
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateLeetCodeQuestion(
  uid: string,
  questionId: string,
  input: LeetCodeInput
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'leetcode', questionId);
  await updateDoc(docRef, toLeetCodePayload(input));
}

export async function deleteLeetCodeQuestion(
  uid: string,
  questionId: string
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'leetcode', questionId);
  await deleteDoc(docRef);
}

export async function bulkUpdateLeetCodeStatus(
  uid: string,
  questionIds: string[],
  status: LeetCodeQuestionDoc['status']
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  if (questionIds.length === 0) return;
  const firestore = db;
  const ops: BatchOp[] = questionIds.map((id) => {
    const ref = doc(firestore, 'users', uid, 'leetcode', id);
    return (batch) => batch.update(ref, { status });
  });
  await commitInChunks(firestore, ops);
}

export type ProjectInput = Omit<ProjectDoc, 'id'>;

export function deriveProjectStatus(
  milestones: ProjectDoc['milestones'],
  fallback: ProjectDoc['status'] = 'Not Started'
): ProjectDoc['status'] {
  if (milestones.length === 0) return fallback;
  const doneCount = milestones.filter((m) => m.done).length;
  if (doneCount === 0) return 'Not Started';
  if (doneCount === milestones.length) return 'Done';
  return 'In Progress';
}

export async function addProject(uid: string, input: ProjectInput): Promise<string> {
  if (!db) throw new Error('Firestore is not initialized.');
  const colRef = collection(db, 'users', uid, 'projects');
  const docRef = await addDoc(colRef, {
    name: input.name.trim(),
    description: input.description.trim(),
    techUsed: input.techUsed,
    githubLink: input.githubLink.trim(),
    liveLink: input.liveLink.trim(),
    status: input.status,
    milestones: input.milestones,
    month: input.month,
  });
  return docRef.id;
}

export async function updateProject(
  uid: string,
  projectId: string,
  input: ProjectInput
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await updateDoc(docRef, {
    name: input.name.trim(),
    description: input.description.trim(),
    techUsed: input.techUsed,
    githubLink: input.githubLink.trim(),
    liveLink: input.liveLink.trim(),
    status: input.status,
    milestones: input.milestones,
    month: input.month,
  });
}

export async function deleteProject(uid: string, projectId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await deleteDoc(docRef);
}

export async function updateProjectMilestones(
  uid: string,
  projectId: string,
  milestones: ProjectDoc['milestones'],
  status: ProjectDoc['status']
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await updateDoc(docRef, { milestones, status });
}

export async function saveStudyLog(uid: string, log: StudyLogDoc): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'logs', log.date);
  await setDoc(
    docRef,
    {
      hoursStudied: log.hoursStudied,
      focusArea: log.focusArea.trim(),
      topicsDone: log.topicsDone,
      mood: log.mood ?? '',
      note: log.note.trim(),
      ...(typeof log.plannedHours === 'number' ? { plannedHours: log.plannedHours } : {}),
    },
    { merge: true }
  );
}

export async function savePlannedHours(
  uid: string,
  dateKey: string,
  plannedHours: number,
  defaultFocusArea: string
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'logs', dateKey);
  await setDoc(
    docRef,
    {
      plannedHours,
      focusArea: defaultFocusArea,
    },
    { merge: true }
  );
}

export async function toggleTaskPlannedForDate(
  uid: string,
  taskId: string,
  plannedForDate: string | null
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  await updateDoc(taskRef, { plannedForDate });
}

export async function deleteStudyLog(uid: string, dateKey: string): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'logs', dateKey);
  await deleteDoc(docRef);
}

export type ResourceInput = Omit<ResourceDoc, 'id'>;

export async function addResource(uid: string, input: ResourceInput): Promise<string> {
  if (!db) throw new Error('Firestore is not initialized.');
  const colRef = collection(db, 'users', uid, 'resources');
  const docRef = await addDoc(colRef, {
    category: input.category.trim(),
    title: input.title.trim(),
    url: input.url.trim(),
  });
  return docRef.id;
}

export async function updateResource(
  uid: string,
  resourceId: string,
  input: ResourceInput
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'resources', resourceId);
  await updateDoc(docRef, {
    category: input.category.trim(),
    title: input.title.trim(),
    url: input.url.trim(),
  });
}

export async function deleteResource(uid: string, resourceId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'resources', resourceId);
  await deleteDoc(docRef);
}

export type NewTaskInput = {
  weekId: string;
  title: string;
  type: RoadmapTaskDoc['type'];
  estMinutes: number;
  order: number;
  resourceLink?: string;
};

export async function addRoadmapTask(uid: string, input: NewTaskInput): Promise<string> {
  if (!db) throw new Error('Firestore is not initialized.');
  const colRef = collection(db, 'users', uid, 'tasks');
  const docRef = await addDoc(colRef, {
    weekId: input.weekId,
    title: input.title.trim(),
    type: input.type,
    estMinutes: input.estMinutes,
    order: input.order,
    done: false,
    completedAt: null,
    notes: '',
    timeSpentMin: 0,
    resourceLink: input.resourceLink?.trim() ?? '',
  });
  return docRef.id;
}

export async function updateRoadmapTask(
  uid: string,
  taskId: string,
  patch: Partial<
    Pick<
      RoadmapTaskDoc,
      'title' | 'type' | 'estMinutes' | 'resourceLink' | 'notes' | 'timeSpentMin'
    >
  >
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'tasks', taskId);
  await updateDoc(docRef, patch);
}

export async function deleteRoadmapTask(uid: string, taskId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'tasks', taskId);
  await deleteDoc(docRef);
}

export async function reorderWeekTasks(uid: string, orderedTaskIds: string[]): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  if (orderedTaskIds.length === 0) return;
  const firestore = db;
  const ops: BatchOp[] = orderedTaskIds.map((taskId, idx) => {
    const ref = doc(firestore, 'users', uid, 'tasks', taskId);
    return (batch) => batch.update(ref, { order: idx + 1 });
  });
  await commitInChunks(firestore, ops);
}

export async function updateWeekMeta(
  uid: string,
  weekId: string,
  patch: Partial<Pick<RoadmapWeekDoc, 'title' | 'theme' | 'reflection' | 'status'>>
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const docRef = doc(db, 'users', uid, 'weeks', weekId);
  await updateDoc(docRef, patch);
}

export async function markWeekComplete(
  uid: string,
  weekId: string,
  pendingTaskIds: string[]
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const firestore = db;
  const ops: BatchOp[] = pendingTaskIds.map((taskId) => {
    const taskRef = doc(firestore, 'users', uid, 'tasks', taskId);
    return (batch) =>
      batch.update(taskRef, {
        done: true,
        completedAt: serverTimestamp(),
      });
  });

  const weekRef = doc(firestore, 'users', uid, 'weeks', weekId);
  ops.push((batch) => batch.update(weekRef, { status: 'Done' }));

  await commitInChunks(firestore, ops);
}

export async function resetRoadmapToDefault(
  uid: string,
  userStartDate: string
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const firestore = db;

  const [existingWeeks, existingTasks] = await Promise.all([
    getDocs(collection(firestore, 'users', uid, 'weeks')),
    getDocs(collection(firestore, 'users', uid, 'tasks')),
  ]);

  const ops: BatchOp[] = [];
  existingWeeks.docs.forEach((d) => ops.push((batch) => batch.delete(d.ref)));
  existingTasks.docs.forEach((d) => ops.push((batch) => batch.delete(d.ref)));

  for (const week of SEED_WEEKS) {
    const { startDate, endDate } = computeWeekDates(userStartDate, week.index);
    const weekRef = doc(firestore, 'users', uid, 'weeks', week.id);
    ops.push((batch) =>
      batch.set(weekRef, {
        index: week.index,
        month: week.month,
        title: week.title,
        theme: week.theme,
        startDate,
        endDate,
        status: week.index === 1 ? 'In Progress' : 'Upcoming',
        reflection: '',
      })
    );
  }

  for (const t of SEED_TASKS) {
    const taskRef = doc(firestore, 'users', uid, 'tasks', t.id);
    ops.push((batch) =>
      batch.set(taskRef, {
        weekId: t.weekId,
        title: t.title,
        type: t.type,
        estMinutes: t.estMinutes,
        order: t.order,
        done: false,
        completedAt: null,
        notes: '',
        timeSpentMin: 0,
        resourceLink: '',
      })
    );
  }

  await commitInChunks(firestore, ops);
}

export async function updateUserSettings(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'dailyTargetHours'
      | 'theme'
      | 'lastBriefingDate'
      | 'showDailyBriefing'
      | 'notificationSettings'
    >
  >
): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, patch);
}

export type {
  BackupImportPlan,
  ImportJournalRecord,
  ImportProgress,
  RoadmapBackupPayload,
  SafeImportOptions,
};
export { validateRoadmapBackup };

function createFirestoreImportAdapter(firestore: Firestore, uid: string): ImportStoreAdapter {
  const journalRef = doc(firestore, 'users', uid, 'meta', 'import');

  return {
    async listExistingIds() {
      const snaps = await Promise.all(
        BACKUP_SUBCOLLECTIONS.map((sub) => getDocs(collection(firestore, 'users', uid, sub)))
      );
      const out = {} as Record<BackupSubcollection, string[]>;
      BACKUP_SUBCOLLECTIONS.forEach((sub, idx) => {
        out[sub] = snaps[idx].docs.map((d) => d.id);
      });
      return out;
    },
    async commitChunk(ops: ImportWriteOp[]) {
      const batchOps: BatchOp[] = ops.map((op) => {
        if (op.kind === 'updateProfile') {
          const userRef = doc(firestore, 'users', uid);
          return (batch) => batch.update(userRef, op.data);
        }
        const ref = doc(firestore, 'users', uid, op.subcollection, op.id);
        if (op.kind === 'set') {
          return (batch) => batch.set(ref, op.data);
        }
        return (batch) => batch.delete(ref);
      });
      await commitInChunks(firestore, batchOps);
    },
    async readJournal() {
      const snap = await getDoc(journalRef);
      if (!snap.exists()) return null;
      return snap.data() as ImportJournalRecord;
    },
    async writeJournal(journal: ImportJournalRecord) {
      await setDoc(journalRef, journal);
    },
  };
}

export async function getPendingImportJournal(uid: string): Promise<ImportJournalRecord | null> {
  if (!db) return null;
  const adapter = createFirestoreImportAdapter(db, uid);
  return adapter.readJournal();
}

export async function previewUserBackupImport(
  uid: string,
  rawBackup: unknown
): Promise<{ backup: RoadmapBackupPayload; plan: BackupImportPlan }> {
  if (!db) throw new Error('Firestore is not initialized.');
  const backup = validateRoadmapBackup(rawBackup);
  const adapter = createFirestoreImportAdapter(db, uid);
  const existingIds = await adapter.listExistingIds();
  return {
    backup,
    plan: computeBackupImportPlan(existingIds, backup),
  };
}

export async function importUserBackup(
  uid: string,
  rawBackup: unknown,
  options: SafeImportOptions = {}
): Promise<BackupImportPlan> {
  if (!db) throw new Error('Firestore is not initialized.');
  const adapter = createFirestoreImportAdapter(db, uid);
  return runSafeBackupImport(adapter, rawBackup, options);
}

function subscribeSubcollection<T>(
  uid: string,
  subcollection: string,
  mapDoc: (id: string, data: DocumentData) => T,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
  sortFn?: (a: T, b: T) => number
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, 'users', uid, subcollection);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDoc(d.id, d.data()));
      if (sortFn) items.sort(sortFn);
      onData(items);
    },
    (err) => onError(err)
  );
}

export function subscribeWeeks(
  uid: string,
  onData: (weeks: RoadmapWeekDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<RoadmapWeekDoc>(
    uid,
    'weeks',
    (id, d) => ({
      id,
      index: Number(d.index ?? 1),
      month: (Number(d.month ?? 1) as RoadmapWeekDoc['month']),
      title: String(d.title ?? ''),
      theme: String(d.theme ?? ''),
      startDate: String(d.startDate ?? ''),
      endDate: String(d.endDate ?? ''),
      status: (d.status as RoadmapWeekDoc['status']) ?? 'Upcoming',
      reflection: String(d.reflection ?? ''),
    }),
    onData,
    onError,
    (a, b) => a.index - b.index
  );
}

export function subscribeTasks(
  uid: string,
  onData: (tasks: RoadmapTaskDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<RoadmapTaskDoc>(
    uid,
    'tasks',
    (id, d) => ({
      id,
      weekId: String(d.weekId ?? ''),
      title: String(d.title ?? ''),
      type: (d.type as RoadmapTaskDoc['type']) ?? 'study',
      estMinutes: Number(d.estMinutes ?? 60),
      order: Number(d.order ?? 0),
      done: Boolean(d.done),
      completedAt: toIsoOrNull(d.completedAt),
      notes: String(d.notes ?? ''),
      timeSpentMin: Number(d.timeSpentMin ?? 0),
      resourceLink: String(d.resourceLink ?? ''),
      plannedForDate: typeof d.plannedForDate === 'string' ? d.plannedForDate : null,
    }),
    onData,
    onError,
    (a, b) => {
      const wA = Number(a.weekId.replace('w', '')) || 0;
      const wB = Number(b.weekId.replace('w', '')) || 0;
      return wA !== wB ? wA - wB : a.order - b.order;
    }
  );
}

export function subscribeLeetCode(
  uid: string,
  onData: (items: LeetCodeQuestionDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<LeetCodeQuestionDoc>(
    uid,
    'leetcode',
    (id, d) => ({
      id,
      title: String(d.title ?? ''),
      link: String(d.link ?? ''),
      number: typeof d.number === 'number' ? d.number : undefined,
      difficulty: (d.difficulty as LeetCodeQuestionDoc['difficulty']) ?? 'Medium',
      topicTags: Array.isArray(d.topicTags) ? d.topicTags.map(String) : [],
      status: (d.status as LeetCodeQuestionDoc['status']) ?? 'Solved',
      attempts: Number(d.attempts ?? 1),
      timeTakenMin: Number(d.timeTakenMin ?? 0),
      approachNotes: String(d.approachNotes ?? ''),
      complexity: String(d.complexity ?? ''),
      weekId: String(d.weekId ?? 'w1'),
      solvedAt: String(d.solvedAt ?? ''),
      createdAt: toIsoOrNull(d.createdAt) ?? '',
    }),
    onData,
    onError,
    (a, b) => b.solvedAt.localeCompare(a.solvedAt)
  );
}

export function subscribeProjects(
  uid: string,
  onData: (items: ProjectDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<ProjectDoc>(
    uid,
    'projects',
    (id, d) => ({
      id,
      name: String(d.name ?? ''),
      description: String(d.description ?? ''),
      techUsed: Array.isArray(d.techUsed) ? d.techUsed.map(String) : [],
      githubLink: String(d.githubLink ?? ''),
      liveLink: String(d.liveLink ?? ''),
      status: (d.status as ProjectDoc['status']) ?? 'Not Started',
      milestones: Array.isArray(d.milestones)
        ? d.milestones.map((m) => ({
            id: String(m?.id ?? ''),
            title: String(m?.title ?? ''),
            done: Boolean(m?.done),
          }))
        : [],
      month: (Number(d.month ?? 1) as ProjectDoc['month']),
    }),
    onData,
    onError,
    (a, b) => a.month - b.month
  );
}

export function subscribeLogs(
  uid: string,
  onData: (items: StudyLogDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<StudyLogDoc>(
    uid,
    'logs',
    (id, d) => ({
      date: id,
      hoursStudied: Number(d.hoursStudied ?? 0),
      plannedHours: typeof d.plannedHours === 'number' ? d.plannedHours : undefined,
      focusArea: String(d.focusArea ?? ''),
      topicsDone: Array.isArray(d.topicsDone) ? d.topicsDone.map(String) : [],
      mood: typeof d.mood === 'string' ? d.mood : undefined,
      note: String(d.note ?? ''),
    }),
    onData,
    onError,
    (a, b) => b.date.localeCompare(a.date)
  );
}

export function subscribeResources(
  uid: string,
  onData: (items: ResourceDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<ResourceDoc>(
    uid,
    'resources',
    (id, d) => ({
      id,
      category: String(d.category ?? ''),
      title: String(d.title ?? ''),
      url: String(d.url ?? ''),
    }),
    onData,
    onError,
    (a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title)
  );
}
