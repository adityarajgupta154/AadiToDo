// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2QVN724WZ4
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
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
import { ROADMAP_VERSION, SEED_WEEKS } from '@/data/roadmapMeta';
import { resolveTaskTrack } from '@/utils/taskTrack';
import { getFirestoreDb } from '@/lib/firebaseDb';

async function requireDb(): Promise<Firestore> {
  const firestore = await getFirestoreDb();
  if (!firestore) throw new Error('Firestore is not initialized.');
  return firestore;
}
import type { QuizQuestion } from '@/data/quizBank/types';
import type { AllowedDsaTopic } from '@/utils/aiQuizShared';
import { validateA2zOverrideUrl } from '@/data/a2z/linkOverrides';
import type {
  A2zCustomCountsEntry,
  A2zCustomDifficulty,
  A2zCustomGroup,
  A2zCustomItem,
  A2zCustomSectionDoc,
  A2zExtraLink,
  A2zLinkOverride,
  A2zProgressItemEntry,
  A2zProgressSectionDoc,
  A2zSettingsDoc,
} from '@/data/a2z/types';
import type {
  AccentTheme,
  DailyQuestsDoc,
  EarnedBadgeDoc,
  FocusSessionDoc,
  LeetCodeQuestionDoc,
  MascotOutfit,
  ProjectDoc,
  QuizAttemptDoc,
  QuizCacheDoc,
  QuizDifficultyMode,
  QuizLanguage,
  QuizMasteryLevel,
  QuizReportDoc,
  QuizTopicStatsDoc,
  QuizUsageDoc,
  ResourceDoc,
  RewardsProfileDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  SoundAndThemePreferencesDoc,
  StudyLogDoc,
  TaskTrack,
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
  const existingPromise = inFlightSeeds.get(uid);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const firestore = await getFirestoreDb();
    if (!firestore) return false;
    const [weeksEmpty, projectsEmpty, resourcesEmpty] = await Promise.all([
      isCollectionEmpty(firestore, uid, 'weeks'),
      isCollectionEmpty(firestore, uid, 'projects'),
      isCollectionEmpty(firestore, uid, 'resources'),
    ]);

    const ops: BatchOp[] = [];

    if (weeksEmpty || projectsEmpty || resourcesEmpty) {
      const { KEY_PROJECTS, LEARNING_RESOURCES, SEED_TASKS } = await import('@/data/roadmap');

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
                resourceLink: t.resourceLink ?? '',
                track: t.track ?? resolveTaskTrack(t),
                ...(typeof t.lectureNo === 'number' ? { lectureNo: t.lectureNo } : {}),
                ...(typeof t.durationMin === 'number' ? { durationMin: t.durationMin } : {}),
                ...(t.source ? { source: t.source } : {}),
                ...(t.a2zSection ? { a2zSection: t.a2zSection } : {}),
                ...(t.quizTopic ? { quizTopic: t.quizTopic } : {}),
                isCustom: false,
                userEdited: false,
                legacy: false,
                preCompleted: false,
              })
            );
          }
        }
        const userRef = doc(firestore, 'users', uid);
        ops.push((batch) =>
          batch.set(userRef, { roadmapVersion: ROADMAP_VERSION }, { merge: true })
        );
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
  const firestore = await requireDb();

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
  const db = await requireDb();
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
    revisitNextAt: input.revisitNextAt ?? null,
    revisitIntervalDays:
      typeof input.revisitIntervalDays === 'number' ? input.revisitIntervalDays : 1,
  };
}

export async function addLeetCodeQuestion(
  uid: string,
  input: LeetCodeInput
): Promise<string> {
  const db = await requireDb();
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
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'leetcode', questionId);
  await updateDoc(docRef, toLeetCodePayload(input));
}

export async function deleteLeetCodeQuestion(
  uid: string,
  questionId: string
): Promise<void> {
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'leetcode', questionId);
  await deleteDoc(docRef);
}

export async function bulkUpdateLeetCodeStatus(
  uid: string,
  questionIds: string[],
  status: LeetCodeQuestionDoc['status']
): Promise<void> {
  const db = await requireDb();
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
  const db = await requireDb();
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
  const db = await requireDb();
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
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await deleteDoc(docRef);
}

export async function updateProjectMilestones(
  uid: string,
  projectId: string,
  milestones: ProjectDoc['milestones'],
  status: ProjectDoc['status']
): Promise<void> {
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await updateDoc(docRef, { milestones, status });
}

export async function saveStudyLog(uid: string, log: StudyLogDoc): Promise<void> {
  const db = await requireDb();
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
  const db = await requireDb();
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
  const db = await requireDb();
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  await updateDoc(taskRef, { plannedForDate });
}

export async function deleteStudyLog(uid: string, dateKey: string): Promise<void> {
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'logs', dateKey);
  await deleteDoc(docRef);
}

export type ResourceInput = Omit<ResourceDoc, 'id'>;

export async function addResource(uid: string, input: ResourceInput): Promise<string> {
  const db = await requireDb();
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
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'resources', resourceId);
  await updateDoc(docRef, {
    category: input.category.trim(),
    title: input.title.trim(),
    url: input.url.trim(),
  });
}

export async function deleteResource(uid: string, resourceId: string): Promise<void> {
  const db = await requireDb();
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
  track?: TaskTrack;
};

export async function addRoadmapTask(uid: string, input: NewTaskInput): Promise<string> {
  const db = await requireDb();
  const colRef = collection(db, 'users', uid, 'tasks');
  const title = input.title.trim();
  const docRef = await addDoc(colRef, {
    weekId: input.weekId,
    title,
    type: input.type,
    estMinutes: input.estMinutes,
    order: input.order,
    done: false,
    completedAt: null,
    notes: '',
    timeSpentMin: 0,
    resourceLink: input.resourceLink?.trim() ?? '',
    track: input.track ?? resolveTaskTrack({ title }),
    isCustom: true,
    userEdited: false,
  });
  return docRef.id;
}

export async function updateRoadmapTask(
  uid: string,
  taskId: string,
  patch: Partial<
    Pick<
      RoadmapTaskDoc,
      | 'title'
      | 'type'
      | 'estMinutes'
      | 'resourceLink'
      | 'notes'
      | 'timeSpentMin'
      | 'track'
      | 'userEdited'
      | 'plannedForDate'
      | 'revisitNextAt'
      | 'revisitIntervalDays'
    >
  >
): Promise<void> {
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'tasks', taskId);
  const editedMeta = 'title' in patch || 'type' in patch || 'estMinutes' in patch;
  const nextPatch = editedMeta
    ? { ...patch, userEdited: patch.userEdited ?? true }
    : patch;
  await updateDoc(docRef, nextPatch);
}

export async function deleteRoadmapTask(uid: string, taskId: string): Promise<void> {
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'tasks', taskId);
  await deleteDoc(docRef);
}

export async function reorderWeekTasks(uid: string, orderedTaskIds: string[]): Promise<void> {
  const db = await requireDb();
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
  const db = await requireDb();
  const docRef = doc(db, 'users', uid, 'weeks', weekId);
  await updateDoc(docRef, patch);
}

export async function markWeekComplete(
  uid: string,
  weekId: string,
  pendingTaskIds: string[]
): Promise<void> {
  const firestore = await requireDb();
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
  const { migrateRoadmap } = await import('@/lib/roadmapMigration');
  await migrateRoadmap(uid, {
    startDate: userStartDate,
    forceEvenIfCurrent: true,
  });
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
      | 'animationLevel'
      | 'accentTheme'
      | 'mascotOutfit'
      | 'notificationSettings'
    >
  >
): Promise<void> {
  const db = await requireDb();
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, patch);
}

// Backup import helpers moved to `@/lib/backupImportService` so startup shell excludes backup validation logic.

function subscribeSubcollection<T>(
  uid: string,
  subcollection: string,
  mapDoc: (id: string, data: DocumentData) => T,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
  sortFn?: (a: T, b: T) => number
): Unsubscribe {
  let active = true;
  let unsubscribe = () => {};

  void getFirestoreDb()
    .then((firestore) => {
      if (!active) return;
      if (!firestore) {
        onData([]);
        return;
      }
      const colRef = collection(firestore, 'users', uid, subcollection);
      unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
          const items = snapshot.docs.map((d) => mapDoc(d.id, d.data()));
          if (sortFn) items.sort(sortFn);
          onData(items);
        },
        (err) => onError(err)
      );
    })
    .catch((err: unknown) => {
      if (active) {
        onError(err instanceof Error ? err : new Error('Failed to initialize Firestore.'));
      }
    });

  return () => {
    active = false;
    unsubscribe();
  };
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
      track: typeof d.track === 'string' ? (d.track as TaskTrack) : undefined,
      legacy: typeof d.legacy === 'boolean' ? d.legacy : undefined,
      preCompleted: typeof d.preCompleted === 'boolean' ? d.preCompleted : undefined,
      lectureNo: typeof d.lectureNo === 'number' ? d.lectureNo : undefined,
      durationMin: typeof d.durationMin === 'number' ? d.durationMin : undefined,
      source: d.source === 'codehelp-java' ? 'codehelp-java' : undefined,
      a2zSection: typeof d.a2zSection === 'string' ? d.a2zSection : undefined,
      quizTopic: typeof d.quizTopic === 'string' ? d.quizTopic : undefined,
      isCustom: typeof d.isCustom === 'boolean' ? d.isCustom : undefined,
      userEdited: typeof d.userEdited === 'boolean' ? d.userEdited : undefined,
      plannedForDate: typeof d.plannedForDate === 'string' ? d.plannedForDate : null,
      revisitNextAt: typeof d.revisitNextAt === 'string' ? d.revisitNextAt : null,
      revisitIntervalDays:
        typeof d.revisitIntervalDays === 'number' ? d.revisitIntervalDays : undefined,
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
      revisitNextAt: typeof d.revisitNextAt === 'string' ? d.revisitNextAt : null,
      revisitIntervalDays:
        typeof d.revisitIntervalDays === 'number' ? d.revisitIntervalDays : undefined,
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

export async function saveEarnedBadges(
  uid: string,
  badges: Array<{ badgeId: string; title: string; unlockedAt: string }>
): Promise<void> {
  if (badges.length === 0) return;
  const firestore = await requireDb();
  const ops: BatchOp[] = badges.map((badge) => (batch) => {
    const ref = doc(firestore, 'users', uid, 'badges', badge.badgeId);
    batch.set(ref, {
      badgeId: badge.badgeId,
      title: badge.title,
      unlockedAt: badge.unlockedAt,
    });
  });
  await commitInChunks(firestore, ops);
}

export function subscribeBadges(
  uid: string,
  onData: (items: EarnedBadgeDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSubcollection<EarnedBadgeDoc>(
    uid,
    'badges',
    (id, d) => ({
      id,
      badgeId: String(d.badgeId ?? id),
      title: String(d.title ?? ''),
      unlockedAt: toIsoOrNull(d.unlockedAt) ?? new Date().toISOString(),
    }),
    onData,
    onError,
    (a, b) => b.unlockedAt.localeCompare(a.unlockedAt)
  );
}

function subscribeSingleDoc<T>(
  uid: string,
  subcollection: string,
  docId: string,
  mapDoc: (id: string, data: DocumentData) => T,
  onData: (item: T | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let active = true;
  let unsubscribe = () => {};

  void getFirestoreDb()
    .then((firestore) => {
      if (!active) return;
      if (!firestore) {
        onData(null);
        return;
      }
      const ref = doc(firestore, 'users', uid, subcollection, docId);
      unsubscribe = onSnapshot(
        ref,
        (snap) => {
          if (!snap.exists()) {
            onData(null);
            return;
          }
          onData(mapDoc(snap.id, snap.data()));
        },
        (err) => onError(err)
      );
    })
    .catch((err: unknown) => {
      if (active) {
        onError(err instanceof Error ? err : new Error('Failed to initialize Firestore.'));
      }
    });

  return () => {
    active = false;
    unsubscribe();
  };
}

export function subscribeTodayQuests(
  uid: string,
  dateKey: string,
  onData: (docData: DailyQuestsDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSingleDoc<DailyQuestsDoc>(
    uid,
    'quests',
    dateKey,
    (id, d) => ({
      id,
      dateKey: String(d.dateKey ?? id),
      quests: Array.isArray(d.quests) ? d.quests : [],
      bonusChestClaimed: Boolean(d.bonusChestClaimed),
      updatedAt: String(d.updatedAt ?? ''),
    }),
    onData,
    onError
  );
}

export async function saveDailyQuests(
  uid: string,
  data: Omit<DailyQuestsDoc, 'id'>
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'quests', data.dateKey);
  await setDoc(ref, {
    dateKey: data.dateKey,
    quests: data.quests,
    bonusChestClaimed: data.bonusChestClaimed,
    updatedAt: data.updatedAt,
  });
}

export function subscribeRewardsSummary(
  uid: string,
  onData: (docData: RewardsProfileDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSingleDoc<RewardsProfileDoc>(
    uid,
    'rewards',
    'summary',
    (id, d) => ({
      id,
      bonusXp: Number(d.bonusXp ?? 0),
      freezeTokens: Number(d.freezeTokens ?? 0),
      freezeWeekKey: String(d.freezeWeekKey ?? ''),
      frozenDateKeys: Array.isArray(d.frozenDateKeys) ? d.frozenDateKeys.map(String) : [],
      unlockedOutfits: Array.isArray(d.unlockedOutfits)
        ? (d.unlockedOutfits.map(String) as MascotOutfit[])
        : ['classic'],
      lastCelebratedLevel: Number(d.lastCelebratedLevel ?? 1),
      updatedAt: String(d.updatedAt ?? ''),
    }),
    onData,
    onError
  );
}

export async function saveRewardsProfile(
  uid: string,
  data: Omit<RewardsProfileDoc, 'id'>
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'rewards', 'summary');
  await setDoc(ref, {
    bonusXp: Math.max(0, Math.round(data.bonusXp)),
    freezeTokens: Math.max(0, Math.min(10, Math.round(data.freezeTokens))),
    freezeWeekKey: data.freezeWeekKey,
    frozenDateKeys: data.frozenDateKeys.slice(-400),
    unlockedOutfits: data.unlockedOutfits.slice(0, 20),
    lastCelebratedLevel: Math.max(1, Math.round(data.lastCelebratedLevel)),
    updatedAt: data.updatedAt,
  });
}

export function subscribeRecentFocusSessions(
  uid: string,
  onData: (items: FocusSessionDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let active = true;
  let unsubscribe = () => {};

  void getFirestoreDb()
    .then((firestore) => {
      if (!active) return;
      if (!firestore) {
        onData([]);
        return;
      }
      const q = query(
        collection(firestore, 'users', uid, 'focusSessions'),
        orderBy('completedAt', 'desc'),
        limit(20)
      );
      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const items: FocusSessionDoc[] = snapshot.docs.map((snap) => {
            const d = snap.data();
            return {
              id: snap.id,
              taskId: typeof d.taskId === 'string' ? d.taskId : null,
              taskTitle: typeof d.taskTitle === 'string' ? d.taskTitle : null,
              mode: (d.mode as FocusSessionDoc['mode']) ?? '25/5',
              focusMinutes: Number(d.focusMinutes ?? 25),
              breakMinutes: Number(d.breakMinutes ?? 5),
              ambientSound: (d.ambientSound as FocusSessionDoc['ambientSound']) ?? 'none',
              completedAt: String(d.completedAt ?? ''),
              xpEarned: Number(d.xpEarned ?? 0),
            };
          });
          onData(items);
        },
        (err) => onError(err)
      );
    })
    .catch((err: unknown) => {
      if (active) {
        onError(err instanceof Error ? err : new Error('Failed to initialize Firestore.'));
      }
    });

  return () => {
    active = false;
    unsubscribe();
  };
}

export interface CompleteFocusSessionInput {
  session: Omit<FocusSessionDoc, 'id'>;
  dateKey: string;
  taskId?: string | null;
  newTaskTimeSpentMin?: number;
  existingTodayLog?: StudyLogDoc | null;
  focusAreaFallback?: string;
  nextRewards: Omit<RewardsProfileDoc, 'id'>;
}

export async function recordFocusSessionBatch(
  uid: string,
  input: CompleteFocusSessionInput
): Promise<string> {
  const firestore = await requireDb();
  const batch = writeBatch(firestore);

  const sessionRef = doc(collection(firestore, 'users', uid, 'focusSessions'));
  batch.set(sessionRef, {
    taskId: input.session.taskId ?? null,
    taskTitle: input.session.taskTitle ?? null,
    mode: input.session.mode,
    focusMinutes: input.session.focusMinutes,
    breakMinutes: input.session.breakMinutes,
    ambientSound: input.session.ambientSound,
    completedAt: input.session.completedAt,
    xpEarned: input.session.xpEarned,
  });

  if (input.taskId && typeof input.newTaskTimeSpentMin === 'number') {
    const taskRef = doc(firestore, 'users', uid, 'tasks', input.taskId);
    batch.update(taskRef, { timeSpentMin: Math.max(0, Math.round(input.newTaskTimeSpentMin)) });
  }

  const addedHours = Math.round((input.session.focusMinutes / 60) * 100) / 100;
  const prevHours = input.existingTodayLog?.hoursStudied ?? 0;
  const logRef = doc(firestore, 'users', uid, 'logs', input.dateKey);
  batch.set(
    logRef,
    {
      hoursStudied: Math.min(24, Math.round((prevHours + addedHours) * 100) / 100),
      focusArea:
        input.existingTodayLog?.focusArea ||
        input.session.taskTitle ||
        input.focusAreaFallback ||
        'Focus Pomodoro Session',
      topicsDone: input.existingTodayLog?.topicsDone ?? [],
      mood: input.existingTodayLog?.mood ?? 'Focused',
      note: input.existingTodayLog?.note ?? '',
    },
    { merge: true }
  );

  const rewardsRef = doc(firestore, 'users', uid, 'rewards', 'summary');
  batch.set(rewardsRef, {
    bonusXp: Math.max(0, Math.round(input.nextRewards.bonusXp)),
    freezeTokens: Math.max(0, Math.min(10, Math.round(input.nextRewards.freezeTokens))),
    freezeWeekKey: input.nextRewards.freezeWeekKey,
    frozenDateKeys: input.nextRewards.frozenDateKeys.slice(-400),
    unlockedOutfits: input.nextRewards.unlockedOutfits.slice(0, 20),
    lastCelebratedLevel: Math.max(1, Math.round(input.nextRewards.lastCelebratedLevel)),
    updatedAt: input.nextRewards.updatedAt,
  });

  await batch.commit();
  return sessionRef.id;
}

export function subscribeAppPreferences(
  uid: string,
  onData: (prefs: Partial<SoundAndThemePreferencesDoc> | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSingleDoc<Partial<SoundAndThemePreferencesDoc>>(
    uid,
    'settings',
    'preferences',
    (_id, d) => ({
      accentTheme:
        typeof d.accentTheme === 'string' ? (d.accentTheme as AccentTheme) : undefined,
      mascotOutfit:
        typeof d.mascotOutfit === 'string' ? (d.mascotOutfit as MascotOutfit) : undefined,
      soundPackEnabled:
        typeof d.soundPackEnabled === 'boolean' ? d.soundPackEnabled : undefined,
      soundPackVolume:
        typeof d.soundPackVolume === 'number' ? d.soundPackVolume : undefined,
      hapticsEnabled:
        typeof d.hapticsEnabled === 'boolean' ? d.hapticsEnabled : undefined,
      quizCountsForStreak:
        typeof d.quizCountsForStreak === 'boolean' ? d.quizCountsForStreak : undefined,
      quizExplanationStyle:
        d.quizExplanationStyle === 'english' || d.quizExplanationStyle === 'hinglish'
          ? d.quizExplanationStyle
          : undefined,
    }),
    onData,
    onError
  );
}

export async function saveAppPreferences(
  uid: string,
  patch: Partial<SoundAndThemePreferencesDoc>
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'settings', 'preferences');
  await setDoc(ref, patch, { merge: true });
}

export async function rescheduleTaskRevision(
  uid: string,
  taskId: string,
  revisitNextAt: string | null,
  revisitIntervalDays: number,
  done?: boolean
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'tasks', taskId);
  const payload: Record<string, unknown> = {
    revisitNextAt,
    revisitIntervalDays,
  };
  if (typeof done === 'boolean') {
    payload.done = done;
    payload.completedAt = done ? serverTimestamp() : null;
  }
  await updateDoc(ref, payload);
}

export async function rescheduleLeetCodeRevision(
  uid: string,
  questionId: string,
  revisitNextAt: string | null,
  revisitIntervalDays: number,
  status?: LeetCodeQuestionDoc['status']
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'leetcode', questionId);
  const payload: Record<string, unknown> = {
    revisitNextAt,
    revisitIntervalDays,
  };
  if (status) {
    payload.status = status;
  }
  await updateDoc(ref, payload);
}

export function subscribeQuizAttempts(
  uid: string,
  onData: (attempts: QuizAttemptDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let active = true;
  let unsub: Unsubscribe = () => {};

  void requireDb()
    .then((firestore) => {
      if (!active) return;
      const q = query(
        collection(firestore, 'users', uid, 'quizAttempts'),
        orderBy('finishedAt', 'desc'),
        limit(100)
      );
      unsub = onSnapshot(
        q,
        (snap) => {
          const items: QuizAttemptDoc[] = snap.docs.map((d) => {
            const raw = d.data() as DocumentData;
            return {
              id: typeof raw.id === 'string' ? raw.id : d.id,
              language: 'java' as QuizLanguage,
              topicId: typeof raw.topicId === 'string' ? raw.topicId : '',
              topicName: typeof raw.topicName === 'string' ? raw.topicName : '',
              difficulty: (raw.difficulty === 'easy' || raw.difficulty === 'medium'
                ? raw.difficulty
                : 'mixed') as QuizDifficultyMode,
              startedAt: typeof raw.startedAt === 'string' ? raw.startedAt : '',
              finishedAt: typeof raw.finishedAt === 'string' ? raw.finishedAt : '',
              score: typeof raw.score === 'number' ? raw.score : 0,
              total: typeof raw.total === 'number' ? raw.total : 5,
              questionIds: Array.isArray(raw.questionIds)
                ? raw.questionIds.filter((x): x is string => typeof x === 'string')
                : [],
              answers: Array.isArray(raw.answers)
                ? raw.answers.filter((x): x is number => typeof x === 'number')
                : [],
              xpEarned: typeof raw.xpEarned === 'number' ? raw.xpEarned : 0,
              durationSec: typeof raw.durationSec === 'number' ? raw.durationSec : 0,
              weekId: typeof raw.weekId === 'string' ? raw.weekId : null,
              source: raw.source === 'ai' ? 'ai' : 'bank',
              countedForStreak:
                typeof raw.countedForStreak === 'boolean' ? raw.countedForStreak : true,
            };
          });
          onData(items);
        },
        onError
      );
    })
    .catch((err) => onError(err instanceof Error ? err : new Error(String(err))));

  return () => {
    active = false;
    unsub();
  };
}

export function subscribeQuizStats(
  uid: string,
  onData: (stats: Record<string, QuizTopicStatsDoc>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let active = true;
  let unsub: Unsubscribe = () => {};

  void requireDb()
    .then((firestore) => {
      if (!active) return;
      const colRef = collection(firestore, 'users', uid, 'quizStats');
      unsub = onSnapshot(
        colRef,
        (snap) => {
          const record: Record<string, QuizTopicStatsDoc> = {};
          for (const d of snap.docs) {
            const raw = d.data() as DocumentData;
            const topicId = typeof raw.topicId === 'string' ? raw.topicId : d.id;
            record[topicId] = {
              topicId,
              language: 'java' as QuizLanguage,
              topicName: typeof raw.topicName === 'string' ? raw.topicName : topicId,
              bestScore: typeof raw.bestScore === 'number' ? raw.bestScore : 0,
              lastScore: typeof raw.lastScore === 'number' ? raw.lastScore : 0,
              attempts: typeof raw.attempts === 'number' ? raw.attempts : 0,
              masteryLevel: (raw.masteryLevel === 'mastered' || raw.masteryLevel === 'developing'
                ? raw.masteryLevel
                : 'novice') as QuizMasteryLevel,
              recentQuestionIds: Array.isArray(raw.recentQuestionIds)
                ? raw.recentQuestionIds.filter((x): x is string => typeof x === 'string')
                : [],
              wrongQuestionIds: Array.isArray(raw.wrongQuestionIds)
                ? raw.wrongQuestionIds.filter((x): x is string => typeof x === 'string')
                : [],
              revisitNextAt: typeof raw.revisitNextAt === 'string' ? raw.revisitNextAt : null,
              revisitIntervalDays:
                typeof raw.revisitIntervalDays === 'number' ? raw.revisitIntervalDays : null,
              lastAttemptAt: typeof raw.lastAttemptAt === 'string' ? raw.lastAttemptAt : '',
            };
          }
          onData(record);
        },
        onError
      );
    })
    .catch((err) => onError(err instanceof Error ? err : new Error(String(err))));

  return () => {
    active = false;
    unsub();
  };
}

export interface RecordCompletedQuizInput {
  attempt: Omit<QuizAttemptDoc, 'id'>;
  nextTopicStats: QuizTopicStatsDoc;
  dateKey: string;
  countForStreak: boolean;
  existingTodayLog?: StudyLogDoc | null;
  nextRewards?: Omit<RewardsProfileDoc, 'id'> | null;
}

export async function recordCompletedQuizBatch(
  uid: string,
  input: RecordCompletedQuizInput
): Promise<string> {
  const firestore = await requireDb();
  const batch = writeBatch(firestore);

  const attemptRef = doc(collection(firestore, 'users', uid, 'quizAttempts'));
  batch.set(attemptRef, {
    id: attemptRef.id,
    language: input.attempt.language,
    topicId: input.attempt.topicId,
    topicName: input.attempt.topicName,
    difficulty: input.attempt.difficulty,
    startedAt: input.attempt.startedAt,
    finishedAt: input.attempt.finishedAt,
    score: Math.max(0, Math.min(5, Math.round(input.attempt.score))),
    total: Math.max(1, Math.min(5, Math.round(input.attempt.total))),
    questionIds: input.attempt.questionIds.slice(0, 5),
    answers: input.attempt.answers.slice(0, 5),
    xpEarned: Math.max(0, Math.min(60, Math.round(input.attempt.xpEarned))),
    durationSec: Math.max(0, Math.min(7200, Math.round(input.attempt.durationSec))),
    weekId: input.attempt.weekId ?? null,
    source: input.attempt.source,
    countedForStreak: Boolean(input.countForStreak),
  });

  const statsRef = doc(firestore, 'users', uid, 'quizStats', input.nextTopicStats.topicId);
  batch.set(statsRef, {
    topicId: input.nextTopicStats.topicId,
    language: input.nextTopicStats.language,
    topicName: input.nextTopicStats.topicName,
    bestScore: Math.max(0, Math.min(5, Math.round(input.nextTopicStats.bestScore))),
    lastScore: Math.max(0, Math.min(5, Math.round(input.nextTopicStats.lastScore))),
    attempts: Math.max(0, Math.round(input.nextTopicStats.attempts)),
    masteryLevel: input.nextTopicStats.masteryLevel,
    recentQuestionIds: input.nextTopicStats.recentQuestionIds.slice(0, 30),
    wrongQuestionIds: input.nextTopicStats.wrongQuestionIds.slice(0, 50),
    revisitNextAt: input.nextTopicStats.revisitNextAt ?? null,
    revisitIntervalDays: input.nextTopicStats.revisitIntervalDays ?? null,
    lastAttemptAt: input.nextTopicStats.lastAttemptAt,
  });

  if (input.countForStreak) {
    const minutesRounded = Math.max(1, Math.round(input.attempt.durationSec / 60));
    const addedHours = Math.max(0.02, Math.round((minutesRounded / 60) * 100) / 100);
    const prevHours = input.existingTodayLog?.hoursStudied ?? 0;
    const prevTopics = input.existingTodayLog?.topicsDone ?? [];
    const quizTag = `Java: ${input.attempt.topicName} Quiz`;
    const nextTopics = prevTopics.includes(quizTag)
      ? prevTopics
      : [...prevTopics, quizTag].slice(0, 200);
    const logRef = doc(firestore, 'users', uid, 'logs', input.dateKey);
    batch.set(
      logRef,
      {
        hoursStudied: Math.min(24, Math.round((prevHours + addedHours) * 100) / 100),
        focusArea: input.existingTodayLog?.focusArea || `${input.attempt.topicName} Topic Quiz`,
        topicsDone: nextTopics,
        mood: input.existingTodayLog?.mood ?? 'Focused',
        note: input.existingTodayLog?.note ?? '',
      },
      { merge: true }
    );
  }

  if (input.nextRewards && input.attempt.xpEarned > 0) {
    const rewardsRef = doc(firestore, 'users', uid, 'rewards', 'summary');
    batch.set(rewardsRef, {
      bonusXp: Math.max(0, Math.round(input.nextRewards.bonusXp)),
      freezeTokens: Math.max(0, Math.min(10, Math.round(input.nextRewards.freezeTokens))),
      freezeWeekKey: input.nextRewards.freezeWeekKey,
      frozenDateKeys: input.nextRewards.frozenDateKeys.slice(-400),
      unlockedOutfits: input.nextRewards.unlockedOutfits.slice(0, 20),
      lastCelebratedLevel: Math.max(1, Math.round(input.nextRewards.lastCelebratedLevel)),
      updatedAt: input.nextRewards.updatedAt,
    });
  }

  await batch.commit();
  return attemptRef.id;
}

export async function rescheduleQuizTopicRevision(
  uid: string,
  topicId: string,
  patch: {
    wrongQuestionIds: string[];
    revisitNextAt: string | null;
    revisitIntervalDays: number | null;
  }
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'quizStats', topicId);
  await updateDoc(ref, {
    wrongQuestionIds: patch.wrongQuestionIds.slice(0, 50),
    revisitNextAt: patch.revisitNextAt,
    revisitIntervalDays: patch.revisitIntervalDays,
  });
}

export function subscribeQuizUsage(
  uid: string,
  onData: (usage: QuizUsageDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSingleDoc<QuizUsageDoc>(
    uid,
    'meta',
    'quizUsage',
    (_id, raw) => ({
      dateKey: typeof raw.dateKey === 'string' ? raw.dateKey : '',
      minuteBucket: typeof raw.minuteBucket === 'number' ? raw.minuteBucket : 0,
      dailyCount: typeof raw.dailyCount === 'number' ? raw.dailyCount : 0,
      minuteCount: typeof raw.minuteCount === 'number' ? raw.minuteCount : 0,
      dailyLimit: typeof raw.dailyLimit === 'number' ? raw.dailyLimit : 20,
      minuteLimit: typeof raw.minuteLimit === 'number' ? raw.minuteLimit : 5,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    }),
    onData,
    onError
  );
}

export async function getCachedAiQuiz(
  uid: string,
  cacheKey: string
): Promise<QuizCacheDoc | null> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'quizCache', cacheKey);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const raw = snap.data() as DocumentData;
  const expiresAt = typeof raw.expiresAt === 'string' ? raw.expiresAt : '';
  if (!expiresAt || expiresAt <= new Date().toISOString()) {
    return null;
  }
  const questions = Array.isArray(raw.questions) ? (raw.questions as QuizQuestion[]) : [];
  if (questions.length === 0) return null;
  return {
    cacheKey: typeof raw.cacheKey === 'string' ? raw.cacheKey : cacheKey,
    language: 'java' as QuizLanguage,
    topic: typeof raw.topic === 'string' ? raw.topic : '',
    normalizedTopic: typeof raw.normalizedTopic === 'string' ? raw.normalizedTopic : '',
    difficulty: (raw.difficulty === 'easy' || raw.difficulty === 'medium'
      ? raw.difficulty
      : 'mixed') as QuizDifficultyMode,
    questions: questions.map((q) => ({ ...q, aiGenerated: true })),
    dsaTopics: Array.isArray(raw.dsaTopics) ? (raw.dsaTopics as AllowedDsaTopic[]) : [],
    modelUsed: typeof raw.modelUsed === 'string' ? raw.modelUsed : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    expiresAt,
  };
}

export async function saveCachedAiQuiz(
  uid: string,
  cacheDoc: QuizCacheDoc
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'quizCache', cacheDoc.cacheKey);
  await setDoc(ref, {
    cacheKey: cacheDoc.cacheKey,
    language: cacheDoc.language,
    topic: cacheDoc.topic.slice(0, 80),
    normalizedTopic: cacheDoc.normalizedTopic.slice(0, 80),
    difficulty: cacheDoc.difficulty,
    questions: cacheDoc.questions.slice(0, 5),
    dsaTopics: cacheDoc.dsaTopics.slice(0, 6),
    modelUsed: cacheDoc.modelUsed ?? null,
    createdAt: cacheDoc.createdAt,
    expiresAt: cacheDoc.expiresAt,
  });

  // Cap stored cached AI quizzes at 20 per user by pruning oldest entries
  const snap = await getDocs(
    query(collection(firestore, 'users', uid, 'quizCache'), orderBy('createdAt', 'desc'))
  );
  if (snap.docs.length > 20) {
    const ops: BatchOp[] = snap.docs
      .slice(20)
      .map((d) => (batch) => batch.delete(d.ref));
    await commitInChunks(firestore, ops);
  }
}

export async function submitQuizQuestionReport(
  uid: string,
  input: Omit<QuizReportDoc, 'id' | 'createdAt'>
): Promise<string> {
  const firestore = await requireDb();
  const ref = doc(collection(firestore, 'users', uid, 'quizReports'));
  await setDoc(ref, {
    id: ref.id,
    questionHash: input.questionHash.slice(0, 64),
    language: input.language,
    topicName: input.topicName.slice(0, 160),
    questionText: input.questionText.slice(0, 600),
    reason: input.reason.slice(0, 120),
    details: input.details ? input.details.slice(0, 500) : null,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
}

// === Striver's A2Z DSA Sheet Firestore Persistence ===

export function subscribeA2zProgress(
  uid: string,
  onData: (bySection: Record<string, A2zProgressSectionDoc>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let cancelled = false;
  let unsubscribeImpl: Unsubscribe | null = null;

  void requireDb()
    .then((firestore) => {
      if (cancelled) return;
      const colRef = collection(firestore, 'users', uid, 'a2zProgress');
      unsubscribeImpl = onSnapshot(
        colRef,
        (snap) => {
          const map: Record<string, A2zProgressSectionDoc> = {};
          snap.forEach((docSnap) => {
            const raw = docSnap.data() as DocumentData;
            const items =
              raw && typeof raw.items === 'object' && raw.items !== null
                ? (raw.items as Record<string, A2zProgressItemEntry>)
                : {};
            map[docSnap.id] = {
              updatedAt: raw?.updatedAt,
              items,
            };
          });
          onData(map);
        },
        onError
      );
    })
    .catch(onError);

  return () => {
    cancelled = true;
    unsubscribeImpl?.();
  };
}

/**
 * Merges per-item A2Z progress updates using Firestore `FieldPath` (`items.<id>.<field>`)
 * so concurrent edits to different items inside the same section document never overwrite
 * each other. Creates the section document cleanly if it does not exist yet.
 */
export async function updateA2zItemProgress(
  uid: string,
  sectionId: string,
  itemId: string,
  patch: Partial<A2zProgressItemEntry> & { clearDoneAt?: boolean; clearLoggedQuestionId?: boolean }
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zProgress', sectionId);
  const args: unknown[] = [new FieldPath('updatedAt'), serverTimestamp()];

  if (patch.done !== undefined) {
    args.push(new FieldPath('items', itemId, 'done'), patch.done);
  }
  if (patch.clearDoneAt) {
    args.push(new FieldPath('items', itemId, 'doneAt'), deleteField());
  } else if (patch.doneAt !== undefined) {
    args.push(new FieldPath('items', itemId, 'doneAt'), patch.doneAt);
  } else if (patch.done === true) {
    args.push(new FieldPath('items', itemId, 'doneAt'), serverTimestamp());
  } else if (patch.done === false) {
    args.push(new FieldPath('items', itemId, 'doneAt'), deleteField());
  }

  if (patch.bookmarked !== undefined) {
    args.push(new FieldPath('items', itemId, 'bookmarked'), patch.bookmarked);
  }
  if (patch.note !== undefined) {
    args.push(new FieldPath('items', itemId, 'note'), patch.note.slice(0, 2000));
  }
  if (patch.attempts !== undefined) {
    args.push(new FieldPath('items', itemId, 'attempts'), Math.max(0, Math.min(10000, Math.round(patch.attempts))));
  }
  if (patch.clearLoggedQuestionId) {
    args.push(new FieldPath('items', itemId, 'loggedQuestionId'), deleteField());
  } else if (patch.loggedQuestionId !== undefined) {
    args.push(new FieldPath('items', itemId, 'loggedQuestionId'), patch.loggedQuestionId.slice(0, 128));
  }

  try {
    await updateDoc(ref, ...(args as [FieldPath, unknown, ...unknown[]]));
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      const initialEntry: Record<string, unknown> = {};
      if (patch.done !== undefined) initialEntry.done = patch.done;
      if (patch.done === true && !patch.clearDoneAt) {
        initialEntry.doneAt = patch.doneAt ?? serverTimestamp();
      }
      if (patch.bookmarked !== undefined) initialEntry.bookmarked = patch.bookmarked;
      if (patch.note !== undefined) initialEntry.note = patch.note.slice(0, 2000);
      if (patch.attempts !== undefined) initialEntry.attempts = Math.max(0, Math.min(10000, Math.round(patch.attempts)));
      if (patch.loggedQuestionId !== undefined) initialEntry.loggedQuestionId = patch.loggedQuestionId.slice(0, 128);
      await setDoc(ref, {
        updatedAt: serverTimestamp(),
        items: { [itemId]: initialEntry },
      });
      return;
    }
    throw err;
  }
}

export async function removeA2zItemProgress(
  uid: string,
  sectionId: string,
  itemId: string
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zProgress', sectionId);
  await updateDoc(
    ref,
    new FieldPath('updatedAt'),
    serverTimestamp(),
    new FieldPath('items', itemId),
    deleteField()
  );
}

export function subscribeA2zSettings(
  uid: string,
  onData: (settings: A2zSettingsDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return subscribeSingleDoc<A2zSettingsDoc>(
    uid,
    'a2zSettings',
    'main',
    (_id, raw) => ({
      startedAt: typeof raw.startedAt === 'string' ? raw.startedAt : undefined,
      paceTargetPerWeek: typeof raw.paceTargetPerWeek === 'number' ? raw.paceTargetPerWeek : undefined,
      linkOverrides:
        raw.linkOverrides && typeof raw.linkOverrides === 'object'
          ? (raw.linkOverrides as Record<string, A2zLinkOverride>)
          : undefined,
      collapsedGroups: Array.isArray(raw.collapsedGroups)
        ? (raw.collapsedGroups as string[])
        : undefined,
      lastOpenedItemId:
        typeof raw.lastOpenedItemId === 'string' ? raw.lastOpenedItemId : undefined,
      autoLogMode:
        raw.autoLogMode === 'ask' || raw.autoLogMode === 'always' || raw.autoLogMode === 'never'
          ? raw.autoLogMode
          : undefined,
      syncFromTracker:
        typeof raw.syncFromTracker === 'boolean' ? raw.syncFromTracker : undefined,
      weekMapOverrides:
        raw.weekMapOverrides && typeof raw.weekMapOverrides === 'object'
          ? (raw.weekMapOverrides as Record<string, string[]>)
          : undefined,
      extraLinks:
        raw.extraLinks && typeof raw.extraLinks === 'object'
          ? (raw.extraLinks as Record<string, A2zExtraLink[]>)
          : undefined,
      customCounts:
        raw.customCounts && typeof raw.customCounts === 'object'
          ? (raw.customCounts as Record<string, A2zCustomCountsEntry>)
          : undefined,
      includeExtrasInProgress:
        typeof raw.includeExtrasInProgress === 'boolean'
          ? raw.includeExtrasInProgress
          : undefined,
      defaultCustomPlatform:
        typeof raw.defaultCustomPlatform === 'string' ? raw.defaultCustomPlatform : undefined,
      defaultCustomDifficulty:
        raw.defaultCustomDifficulty === 'Easy' ||
        raw.defaultCustomDifficulty === 'Medium' ||
        raw.defaultCustomDifficulty === 'Hard'
          ? (raw.defaultCustomDifficulty as A2zCustomDifficulty)
          : undefined,
      rememberLastTopic:
        typeof raw.rememberLastTopic === 'boolean' ? raw.rememberLastTopic : undefined,
      lastCustomSectionId:
        typeof raw.lastCustomSectionId === 'string' ? raw.lastCustomSectionId : undefined,
      lastCustomGroupId:
        typeof raw.lastCustomGroupId === 'string' ? raw.lastCustomGroupId : undefined,
    }),
    onData,
    onError
  );
}

export async function updateA2zSettings(
  uid: string,
  patch: Partial<A2zSettingsDoc>
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zSettings', 'main');
  const cleanPatch: Record<string, unknown> = {};
  if (patch.startedAt !== undefined) cleanPatch.startedAt = patch.startedAt.slice(0, 64);
  if (patch.paceTargetPerWeek !== undefined) {
    cleanPatch.paceTargetPerWeek = Math.max(1, Math.min(200, Math.round(patch.paceTargetPerWeek)));
  }
  if (patch.collapsedGroups !== undefined) {
    cleanPatch.collapsedGroups = patch.collapsedGroups.slice(0, 120);
  }
  if (patch.lastOpenedItemId !== undefined) {
    cleanPatch.lastOpenedItemId = patch.lastOpenedItemId.slice(0, 160);
  }
  if (patch.linkOverrides !== undefined) {
    cleanPatch.linkOverrides = patch.linkOverrides;
  }
  if (patch.autoLogMode !== undefined) {
    cleanPatch.autoLogMode = patch.autoLogMode;
  }
  if (patch.syncFromTracker !== undefined) {
    cleanPatch.syncFromTracker = Boolean(patch.syncFromTracker);
  }
  if (patch.weekMapOverrides !== undefined) {
    cleanPatch.weekMapOverrides = patch.weekMapOverrides;
  }
  if (patch.extraLinks !== undefined) {
    cleanPatch.extraLinks = patch.extraLinks;
  }
  if (patch.customCounts !== undefined) {
    cleanPatch.customCounts = patch.customCounts;
  }
  if (patch.includeExtrasInProgress !== undefined) {
    cleanPatch.includeExtrasInProgress = Boolean(patch.includeExtrasInProgress);
  }
  if (patch.defaultCustomPlatform !== undefined) {
    cleanPatch.defaultCustomPlatform = patch.defaultCustomPlatform.slice(0, 32);
  }
  if (patch.defaultCustomDifficulty !== undefined) {
    cleanPatch.defaultCustomDifficulty = patch.defaultCustomDifficulty;
  }
  if (patch.rememberLastTopic !== undefined) {
    cleanPatch.rememberLastTopic = Boolean(patch.rememberLastTopic);
  }
  if (patch.lastCustomSectionId !== undefined) {
    cleanPatch.lastCustomSectionId = patch.lastCustomSectionId.slice(0, 80);
  }
  if (patch.lastCustomGroupId !== undefined) {
    cleanPatch.lastCustomGroupId = patch.lastCustomGroupId.slice(0, 160);
  }
  await setDoc(ref, cleanPatch, { merge: true });
}

export async function resetAllA2zProgress(uid: string): Promise<number> {
  const firestore = await requireDb();
  const colRef = collection(firestore, 'users', uid, 'a2zProgress');
  const snap = await getDocs(colRef);
  let deleted = 0;
  let batch: WriteBatch = writeBatch(firestore);
  let count = 0;

  for (const d of snap.docs) {
    batch.delete(d.ref);
    count += 1;
    deleted += 1;
    if (count >= 400) {
      await batch.commit();
      batch = writeBatch(firestore);
      count = 0;
    }
  }
  if (count > 0) {
    await batch.commit();
  }
  await setDoc(
    doc(firestore, 'users', uid, 'a2zSettings', 'main'),
    { lastOpenedItemId: '' },
    { merge: true }
  );
  return deleted;
}

export async function setA2zLinkOverride(
  uid: string,
  itemId: string,
  override: A2zLinkOverride
): Promise<void> {
  const clean: Record<string, unknown> = {};
  if (override.leetcode !== undefined) {
    const check = validateA2zOverrideUrl(override.leetcode);
    if (!check.valid || !check.normalized) {
      throw new Error(check.reason ?? 'Invalid LeetCode override URL');
    }
    clean.leetcode = check.normalized;
  }
  if (override.tuf !== undefined) {
    const check = validateA2zOverrideUrl(override.tuf);
    if (!check.valid || !check.normalized) {
      throw new Error(check.reason ?? 'Invalid takeUforward override URL');
    }
    clean.tuf = check.normalized;
  }

  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zSettings', 'main');
  try {
    await updateDoc(ref, new FieldPath('linkOverrides', itemId), clean);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      await setDoc(ref, { linkOverrides: { [itemId]: clean } });
      return;
    }
    throw err;
  }
}

// === Task S5: Custom A2Z Problems & Extra Solution Links ===

export function subscribeA2zCustomSection(
  uid: string,
  sectionId: string,
  onData: (sectionDoc: A2zCustomSectionDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  let cancelled = false;
  let innerUnsub: Unsubscribe | undefined;

  void getFirestoreDb()
    .then((firestore) => {
      if (cancelled || !firestore) return;
      const docRef = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
      innerUnsub = onSnapshot(
        docRef,
        (snap) => {
          if (!snap.exists()) {
            onData({ items: {}, groups: {} });
            return;
          }
          const raw = snap.data() as Record<string, unknown>;
          onData({
            updatedAt: raw.updatedAt,
            groups:
              raw.groups && typeof raw.groups === 'object'
                ? (raw.groups as Record<string, A2zCustomGroup>)
                : {},
            items:
              raw.items && typeof raw.items === 'object'
                ? (raw.items as Record<string, A2zCustomItem>)
                : {},
          });
        },
        (err) => onError(err instanceof Error ? err : new Error(String(err)))
      );
    })
    .catch((err) => {
      if (!cancelled) onError(err instanceof Error ? err : new Error(String(err)));
    });

  return () => {
    cancelled = true;
    innerUnsub?.();
  };
}

export async function getAllA2zCustomSections(
  uid: string
): Promise<Record<string, A2zCustomSectionDoc>> {
  const firestore = await requireDb();
  const colRef = collection(firestore, 'users', uid, 'a2zCustom');
  const snap = await getDocs(colRef);
  const map: Record<string, A2zCustomSectionDoc> = {};
  snap.forEach((docSnap) => {
    const raw = docSnap.data() as Record<string, unknown>;
    map[docSnap.id] = {
      updatedAt: raw.updatedAt,
      groups:
        raw.groups && typeof raw.groups === 'object'
          ? (raw.groups as Record<string, A2zCustomGroup>)
          : {},
      items:
        raw.items && typeof raw.items === 'object'
          ? (raw.items as Record<string, A2zCustomItem>)
          : {},
    };
  });
  return map;
}

export async function upsertA2zCustomItem(
  uid: string,
  sectionId: string,
  item: A2zCustomItem
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
  try {
    await updateDoc(
      ref,
      new FieldPath('updatedAt'),
      serverTimestamp(),
      new FieldPath('items', item.id),
      item
    );
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      await setDoc(ref, {
        updatedAt: serverTimestamp(),
        groups: {},
        items: { [item.id]: item },
      });
      return;
    }
    throw err;
  }
}

export async function patchA2zCustomItem(
  uid: string,
  sectionId: string,
  itemId: string,
  patch: Partial<A2zCustomItem>
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
  const args: unknown[] = [new FieldPath('updatedAt'), serverTimestamp()];
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    args.push(new FieldPath('items', itemId, k), v);
  }
  if (args.length <= 2) return;
  await updateDoc(ref, ...(args as [FieldPath, unknown, ...unknown[]]));
}

export async function deleteA2zCustomItem(
  uid: string,
  sectionId: string,
  itemId: string
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
  await updateDoc(
    ref,
    new FieldPath('updatedAt'),
    serverTimestamp(),
    new FieldPath('items', itemId),
    deleteField()
  );
}

export async function upsertA2zCustomGroup(
  uid: string,
  sectionId: string,
  group: A2zCustomGroup
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
  try {
    await updateDoc(
      ref,
      new FieldPath('updatedAt'),
      serverTimestamp(),
      new FieldPath('groups', group.id),
      group
    );
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      await setDoc(ref, {
        updatedAt: serverTimestamp(),
        groups: { [group.id]: group },
        items: {},
      });
      return;
    }
    throw err;
  }
}

export async function batchUpsertA2zCustomItems(
  uid: string,
  sectionId: string,
  items: A2zCustomItem[]
): Promise<void> {
  if (items.length === 0) return;
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zCustom', sectionId);
  const existing = await getDoc(ref);

  const itemsPayload: Record<string, A2zCustomItem> = {};
  for (const item of items) {
    itemsPayload[item.id] = item;
  }

  if (!existing.exists()) {
    await setDoc(ref, {
      updatedAt: serverTimestamp(),
      groups: {},
      items: itemsPayload,
    });
    return;
  }

  const args: unknown[] = [new FieldPath('updatedAt'), serverTimestamp()];
  for (const item of items) {
    args.push(new FieldPath('items', item.id), item);
  }
  await updateDoc(ref, ...(args as [FieldPath, unknown, ...unknown[]]));
}

export async function saveA2zExtraLinks(
  uid: string,
  itemId: string,
  links: A2zExtraLink[]
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zSettings', 'main');
  const trimmed = links.slice(0, 5);
  try {
    await updateDoc(
      ref,
      new FieldPath('extraLinks', itemId),
      trimmed.length > 0 ? trimmed : deleteField()
    );
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      if (trimmed.length === 0) return;
      await setDoc(ref, { extraLinks: { [itemId]: trimmed } });
      return;
    }
    throw err;
  }
}

export async function updateA2zCustomCounts(
  uid: string,
  sectionId: string,
  counts: A2zCustomCountsEntry
): Promise<void> {
  const firestore = await requireDb();
  const ref = doc(firestore, 'users', uid, 'a2zSettings', 'main');
  try {
    await updateDoc(ref, new FieldPath('customCounts', sectionId), counts);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'not-found') {
      await setDoc(ref, { customCounts: { [sectionId]: counts } });
      return;
    }
    throw err;
  }
}
