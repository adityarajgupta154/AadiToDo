// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XZB6V7Q26K
import { START_LECTURE } from '@/data/playlists/codehelpJava';
import {
  CODEHELP_SCHEDULE,
  PL1_KEPT_BASE_TASKS,
  PL2_REPLACED_SEED_IDS,
  ROADMAP_VERSION,
  SEED_TASKS,
  SEED_WEEKS,
} from '@/data/roadmap';
import { OLD_V1_WEEK_TITLES } from '@/data/roadmapLegacyV1';
import { getFirestoreDb } from '@/lib/firebaseDb';
import type {
  LeetCodeQuestionDoc,
  QuizAttemptDoc,
  QuizTopicStatsDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  TaskTrack,
  UserProfile,
} from '@/types';
import { computeWeekDates, formatDateKey } from '@/utils/progress';
import { getTaskCompletedDateKey } from '@/utils/studyStats';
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

export interface MinimalQuizCacheRecord {
  id: string;
  language?: string;
}

export type MigrationOp =
  | { kind: 'setTask'; id: string; data: Omit<RoadmapTaskDoc, 'id'>; mergeFalseOnly?: boolean }
  | { kind: 'updateTask'; id: string; patch: Partial<Omit<RoadmapTaskDoc, 'id'>> }
  | { kind: 'deleteTask'; id: string }
  | { kind: 'setWeek'; id: string; data: Omit<RoadmapWeekDoc, 'id'> }
  | { kind: 'updateWeek'; id: string; patch: Partial<Omit<RoadmapWeekDoc, 'id'>> }
  | { kind: 'deleteQuizAttempt'; id: string }
  | { kind: 'deleteQuizStat'; id: string }
  | { kind: 'deleteQuizCache'; id: string }
  | { kind: 'setLogMarker'; dateKey: string; data: Omit<StudyLogDoc, 'id'> };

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
  suspiciousCustomTasks: RoadmapTaskDoc[];
  deletedJsCompletedCount: number;
  deletedJsNotesCount: number;
  deletedQuizAttemptIds: string[];
  deletedQuizStatIds: string[];
  deletedQuizCacheIds: string[];
  preservedActivityDates: string[];
}

const JS_SEED_ID_REGEX = /^w\d+-js-\d+/i;
const LEGACY_V1_JS_IDS = new Set(['w4-t2', 'w4-t3']);
const CUSTOM_JS_TITLE_REGEX = /\b(javascript|js|es6|vanilla js|javascript\.info|30 days of js)\b/i;

export function isJsSeedTask(task: RoadmapTaskDoc): boolean {
  if (JS_SEED_ID_REGEX.test(task.id)) return true;
  if (LEGACY_V1_JS_IDS.has(task.id) && !task.isCustom) return true;
  const rawTrack = task.track as string | undefined;
  if (rawTrack === 'js' && !task.isCustom) return true;
  return false;
}

export function isSuspiciousCustomJsTask(task: RoadmapTaskDoc): boolean {
  if (isJsSeedTask(task)) return false;
  if (!task.isCustom && (task.track as string | undefined) !== 'js') return false;
  return (
    (task.track as string | undefined) === 'js' || CUSTOM_JS_TITLE_REGEX.test(task.title)
  );
}

const OLD_V2_WEEK_META: Record<string, { title: string; theme: string }> = {
  w1: {
    title: 'Week 1: Java + JS Basics & Control Flow',
    theme: 'Java & JS fundamentals, conditionals, loops & starter DSA',
  },
  w2: {
    title: 'Week 2: Methods, Arrays, Strings & JS Functions',
    theme: 'Java + JS arrays/strings/functions & DSA arrays foundation',
  },
  w3: {
    title: 'Week 3: Java OOP, JS Objects/ES6 & DSA Strings',
    theme: 'OOP vs JS classes, ES6 modules/closures & string algorithms',
  },
  w4: {
    title: 'Week 4: Big-O, DOM, Async JS & Mini App',
    theme: 'Complexity analysis, DOM/Async JS, localStorage app & Month 1 mock',
  },
  w5: {
    title: 'Week 5: Linked Lists, Python Basics & Async JS',
    theme: 'Pointer manipulation, Python syntax & Fetch/async JS',
  },
  w6: {
    title: 'Week 6: Stacks, Queues, JS Event Loop & React',
    theme: 'Linear ADTs, this/prototypes/Event Loop & React UI components',
  },
  w7: {
    title: 'Week 7: Binary Search, Python OOP, Immutable JS & React',
    theme: 'Search reduction, Python OOP, React patterns & module refactoring',
  },
  w8: {
    title: 'Week 8: Trees, React Hooks, JS Helpers & React App',
    theme: 'Binary trees/BST, JS in React hooks & shipping 1 React app',
  },
};

export function needsRoadmapMigration(
  profile: Pick<UserProfile, 'roadmapVersion'> | null | undefined,
  tasks: RoadmapTaskDoc[]
): boolean {
  if (!profile || tasks.length === 0) return false;
  const currentVersion = profile.roadmapVersion ?? 1;
  if (currentVersion < ROADMAP_VERSION) return true;
  return tasks.some((t) => isJsSeedTask(t));
}

function parseQuizAttemptDateKey(attempt: QuizAttemptDoc): string | null {
  const raw = attempt.finishedAt || attempt.startedAt;
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : formatDateKey(d);
}

export function planRoadmapMigration(params: {
  startDate: string;
  previousVersion: number;
  existingWeeks: RoadmapWeekDoc[];
  existingTasks: RoadmapTaskDoc[];
  existingLogs?: StudyLogDoc[];
  existingQuestions?: LeetCodeQuestionDoc[];
  existingQuizAttempts?: QuizAttemptDoc[];
  existingQuizStats?: QuizTopicStatsDoc[];
  existingQuizCache?: MinimalQuizCacheRecord[];
  deleteCustomTaskIds?: string[];
}): MigrationPlan {
  const {
    startDate,
    previousVersion,
    existingWeeks,
    existingTasks,
    existingLogs = [],
    existingQuestions = [],
    existingQuizAttempts = [],
    existingQuizStats = [],
    existingQuizCache = [],
    deleteCustomTaskIds = [],
  } = params;

  const customDeleteSet = new Set(deleteCustomTaskIds);
  const existingTaskMap = new Map(existingTasks.map((t) => [t.id, t]));
  const existingWeekMap = new Map(existingWeeks.map((w) => [w.id, w]));
  const v3SeedIds = new Set(SEED_TASKS.map((t) => t.id));

  const ops: MigrationOp[] = [];
  const addedTaskIds: string[] = [];
  const updatedTaskIds: string[] = [];
  const deletedTaskIds: string[] = [];
  const legacyTaskIds: string[] = [];
  const createdWeekIds: string[] = [];
  const updatedWeekIds: string[] = [];
  const suspiciousCustomTasks: RoadmapTaskDoc[] = [];

  // 1) Reconcile Weeks: create missing weeks; refresh untouched v1/v2 titles/themes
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

    const oldV1 = OLD_V1_WEEK_TITLES[w.id];
    const oldV2 = OLD_V2_WEEK_META[w.id];
    const isUntouchedV1 =
      oldV1 !== undefined && existingWeek.title.trim() === oldV1.title.trim();
    const isUntouchedV2 =
      oldV2 !== undefined && existingWeek.title.trim() === oldV2.title.trim();
    if (
      (isUntouchedV1 || isUntouchedV2) &&
      (existingWeek.title !== w.title || existingWeek.theme !== w.theme)
    ) {
      ops.push({ kind: 'updateWeek', id: w.id, patch: { title: w.title, theme: w.theme } });
      updatedWeekIds.push(w.id);
    }
  }

  // 2) Identify JS tasks to remove & suspicious custom JS tasks to prompt for
  const deletedTaskSet = new Set<string>();
  const minutesByDeletedDate = new Map<string, number>();
  let deletedJsCompletedCount = 0;
  let deletedJsNotesCount = 0;

  for (const existing of existingTasks) {
    if (isJsSeedTask(existing)) {
      deletedTaskSet.add(existing.id);
      deletedTaskIds.push(existing.id);
      ops.push({ kind: 'deleteTask', id: existing.id });
      if (existing.done) {
        deletedJsCompletedCount += 1;
        const dKey = getTaskCompletedDateKey(existing.completedAt);
        if (dKey) {
          const mins = existing.timeSpentMin && existing.timeSpentMin > 0 ? existing.timeSpentMin : 15;
          minutesByDeletedDate.set(dKey, (minutesByDeletedDate.get(dKey) ?? 0) + mins);
        }
      }
      if (existing.notes.trim().length > 0) deletedJsNotesCount += 1;
      continue;
    }

    if (isSuspiciousCustomJsTask(existing)) {
      suspiciousCustomTasks.push(existing);
      if (customDeleteSet.has(existing.id)) {
        deletedTaskSet.add(existing.id);
        deletedTaskIds.push(existing.id);
        ops.push({ kind: 'deleteTask', id: existing.id });
        if (existing.done) {
          deletedJsCompletedCount += 1;
          const dKey = getTaskCompletedDateKey(existing.completedAt);
          if (dKey) {
            const mins = existing.timeSpentMin && existing.timeSpentMin > 0 ? existing.timeSpentMin : 15;
            minutesByDeletedDate.set(dKey, (minutesByDeletedDate.get(dKey) ?? 0) + mins);
          }
        }
        if (existing.notes.trim().length > 0) deletedJsNotesCount += 1;
      }
    }
  }

  // 3) Reconcile JS quiz attempts, stats, and cache
  const deletedQuizAttemptIds: string[] = [];
  for (const qa of existingQuizAttempts) {
    if ((qa.language as string) === 'javascript') {
      deletedQuizAttemptIds.push(qa.id);
      ops.push({ kind: 'deleteQuizAttempt', id: qa.id });
      const dKey = parseQuizAttemptDateKey(qa);
      if (dKey) {
        minutesByDeletedDate.set(dKey, (minutesByDeletedDate.get(dKey) ?? 0) + 15);
      }
    }
  }

  const deletedQuizStatIds: string[] = [];
  for (const st of existingQuizStats) {
    if ((st.language as string) === 'javascript' || st.topicId.startsWith('js-')) {
      deletedQuizStatIds.push(st.topicId);
      ops.push({ kind: 'deleteQuizStat', id: st.topicId });
    }
  }

  const deletedQuizCacheIds: string[] = [];
  for (const cache of existingQuizCache) {
    if (cache.language === 'javascript' || cache.id.startsWith('javascript__')) {
      deletedQuizCacheIds.push(cache.id);
      ops.push({ kind: 'deleteQuizCache', id: cache.id });
    }
  }

  // 4) STREAK & HEATMAP PROTECTION:
  // Write a lightweight log marker ONLY for dates where surviving tasks/DSA/logs have NO activity
  const survivingActiveDates = new Set<string>();
  for (const log of existingLogs) {
    if ((log.hoursStudied ?? 0) > 0) survivingActiveDates.add(log.date);
  }
  for (const t of existingTasks) {
    if (deletedTaskSet.has(t.id) || !t.done) continue;
    const key = getTaskCompletedDateKey(t.completedAt);
    if (key) survivingActiveDates.add(key);
  }
  for (const q of existingQuestions) {
    if (q.status === 'Solved' && q.solvedAt) survivingActiveDates.add(q.solvedAt);
  }

  const preservedActivityDates: string[] = [];
  for (const [dateKey, mins] of minutesByDeletedDate.entries()) {
    if (survivingActiveDates.has(dateKey)) continue;
    const hours = Math.max(0.25, Math.min(8, Math.round((mins / 60) * 4) / 4));
    ops.push({
      kind: 'setLogMarker',
      dateKey,
      data: {
        date: dateKey,
        hoursStudied: hours,
        focusArea: 'Preserved study activity',
        topicsDone: [],
        note: 'Preserved from archived roadmap session (v3 update)',
        mood: '',
      },
    });
    preservedActivityDates.push(dateKey);
  }

  // 5) Add any missing non-JS seed tasks & refresh untouched w1-t6 title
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

    const patch: Partial<Omit<RoadmapTaskDoc, 'id'>> = {};
    if (
      seed.id === 'w1-t6' &&
      !existing.userEdited &&
      existing.title.includes('Java + JS')
    ) {
      patch.title = seed.title;
    }
    if (!existing.track || (existing.track as string) === 'js') {
      patch.track = resolvedTrack;
    }
    if (Object.keys(patch).length > 0) {
      ops.push({ kind: 'updateTask', id: seed.id, patch });
      updatedTaskIds.push(seed.id);
    }
  }

  // Keep any untouched non-JS custom tasks cleanly backfilled with a valid track
  for (const existing of existingTasks) {
    if (v3SeedIds.has(existing.id) || deletedTaskSet.has(existing.id)) continue;
    if ((existing.track as string | undefined) === 'js') {
      ops.push({ kind: 'updateTask', id: existing.id, patch: { track: 'general' } });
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
    suspiciousCustomTasks,
    deletedJsCompletedCount,
    deletedJsNotesCount,
    deletedQuizAttemptIds,
    deletedQuizStatIds,
    deletedQuizCacheIds,
    preservedActivityDates,
  };
}

export function chunkOperations<T>(items: T[], size = MAX_MIGRATION_BATCH_OPS): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/** Converts Firestore Timestamp objects or ISO strings to an ISO timestamp string. */
export function toIsoTimestampString(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate === 'function') {
    const dt = (value as { toDate: () => Date }).toDate();
    if (dt instanceof Date && !Number.isNaN(dt.getTime())) {
      return dt.toISOString();
    }
  }
  return null;
}

/**
 * Strips document-ID-only `date` before writing to Firestore `logs/{dateKey}`,
 * since `firestore.rules` `isValidLog` rejects unknown keys.
 */
export function toFirestoreLogMarkerPayload(data: Omit<StudyLogDoc, 'id'>) {
  return {
    hoursStudied: data.hoursStudied,
    focusArea: data.focusArea,
    topicsDone: data.topicsDone,
    mood: data.mood,
    note: data.note,
  };
}

async function withMigrationStep<T>(step: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (err) {
    const baseMsg = err instanceof Error ? err.message : String(err);
    const wrapped = new Error(`[${step}] ${baseMsg}`);
    if (err && typeof err === 'object' && 'code' in err) {
      (wrapped as Error & { code?: unknown }).code = (err as { code?: unknown }).code;
    }
    throw wrapped;
  }
}

export interface MigrationPersistenceAdapter {
  readState: () => Promise<{
    previousVersion: number;
    existingWeeks: RoadmapWeekDoc[];
    existingTasks: RoadmapTaskDoc[];
    existingLogs?: StudyLogDoc[];
    existingQuestions?: LeetCodeQuestionDoc[];
    existingQuizAttempts?: QuizAttemptDoc[];
    existingQuizStats?: QuizTopicStatsDoc[];
    existingQuizCache?: MinimalQuizCacheRecord[];
    existingJournal: MigrationJournalDoc | null;
  }>;
  commitBatch: (ops: MigrationOp[]) => Promise<void>;
  writeJournal: (journal: MigrationJournalDoc) => Promise<void>;
  setUserRoadmapVersion: (version: number) => Promise<void>;
}

export async function runRoadmapMigrationWithAdapter(
  startDate: string,
  adapter: MigrationPersistenceAdapter,
  options: { batchSize?: number; deleteCustomTaskIds?: string[] } = {}
): Promise<{ migrated: boolean; plan: MigrationPlan; journal: MigrationJournalDoc }> {
  const batchSize = Math.min(
    MAX_MIGRATION_BATCH_OPS,
    Math.max(1, options.batchSize ?? MAX_MIGRATION_BATCH_OPS)
  );
  const state = await adapter.readState();
  const plan = planRoadmapMigration({
    startDate,
    previousVersion: state.previousVersion,
    existingWeeks: state.existingWeeks,
    existingTasks: state.existingTasks,
    existingLogs: state.existingLogs,
    existingQuestions: state.existingQuestions,
    existingQuizAttempts: state.existingQuizAttempts,
    existingQuizStats: state.existingQuizStats,
    existingQuizCache: state.existingQuizCache,
    deleteCustomTaskIds: options.deleteCustomTaskIds,
  });

  const nowIso = () => new Date().toISOString();
  const startedAt =
    state.existingJournal?.status === 'failed' || state.existingJournal?.status === 'in_progress'
      ? state.existingJournal.startedAt
      : nowIso();

  if (state.previousVersion >= ROADMAP_VERSION && plan.ops.length === 0) {
    const noopJournal: MigrationJournalDoc = state.existingJournal ?? {
      status: 'completed',
      targetVersion: ROADMAP_VERSION,
      previousVersion: state.previousVersion,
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
    previousVersion: state.previousVersion,
    totalOps: plan.ops.length,
    appliedOps: 0,
    addedCount: plan.addedTaskIds.length,
    updatedCount: plan.updatedTaskIds.length,
    deletedCount: plan.deletedTaskIds.length,
    legacyCount: plan.preservedActivityDates.length,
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
      // Preserve primary failure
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
      const [
        userSnap,
        weeksSnap,
        tasksSnap,
        logsSnap,
        lcSnap,
        quizAttSnap,
        quizStatsSnap,
        quizCacheSnap,
        journalSnap,
      ] = await Promise.all([
        withMigrationStep('read users/{uid}', () => getDoc(doc(firestore, 'users', uid))),
        withMigrationStep('read weeks', () => getDocs(collection(firestore, 'users', uid, 'weeks'))),
        withMigrationStep('read tasks', () => getDocs(collection(firestore, 'users', uid, 'tasks'))),
        withMigrationStep('read logs', () => getDocs(collection(firestore, 'users', uid, 'logs'))),
        withMigrationStep('read leetcode', () => getDocs(collection(firestore, 'users', uid, 'leetcode'))),
        withMigrationStep('read quizAttempts', () =>
          getDocs(collection(firestore, 'users', uid, 'quizAttempts'))
        ),
        withMigrationStep('read quizStats', () =>
          getDocs(collection(firestore, 'users', uid, 'quizStats'))
        ),
        withMigrationStep('read quizCache', () =>
          getDocs(collection(firestore, 'users', uid, 'quizCache'))
        ),
        withMigrationStep('read meta/migration', () =>
          getDoc(doc(firestore, 'users', uid, 'meta', 'migration'))
        ),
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
          completedAt: toIsoTimestampString(d.completedAt),
          notes: String(d.notes ?? ''),
          timeSpentMin: Number(d.timeSpentMin ?? 0),
          resourceLink: String(d.resourceLink ?? ''),
          track: typeof d.track === 'string' ? (d.track as TaskTrack) : undefined,
          legacy: Boolean(d.legacy),
          preCompleted: Boolean(d.preCompleted),
          lectureNo: typeof d.lectureNo === 'number' ? d.lectureNo : undefined,
          durationMin: typeof d.durationMin === 'number' ? d.durationMin : undefined,
          source: d.source === 'codehelp-java' ? 'codehelp-java' : undefined,
          a2zSection: typeof d.a2zSection === 'string' ? d.a2zSection : undefined,
          quizTopic: typeof d.quizTopic === 'string' ? d.quizTopic : undefined,
          isCustom: Boolean(d.isCustom),
          userEdited: Boolean(d.userEdited),
          plannedForDate: typeof d.plannedForDate === 'string' ? d.plannedForDate : null,
          revisitNextAt: typeof d.revisitNextAt === 'string' ? d.revisitNextAt : null,
          revisitIntervalDays:
            typeof d.revisitIntervalDays === 'number' ? d.revisitIntervalDays : undefined,
        };
      });

      const existingLogs: StudyLogDoc[] = logsSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          date: snap.id,
          hoursStudied: Number(d.hoursStudied ?? 0),
          plannedHours: typeof d.plannedHours === 'number' ? d.plannedHours : undefined,
          focusArea: String(d.focusArea ?? ''),
          topicsDone: Array.isArray(d.topicsDone) ? (d.topicsDone as string[]) : [],
          mood: typeof d.mood === 'string' ? d.mood : '',
          note: typeof d.note === 'string' ? d.note : '',
        };
      });

      const existingQuestions: LeetCodeQuestionDoc[] = lcSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          title: String(d.title ?? ''),
          link: String(d.link ?? ''),
          difficulty: (d.difficulty as LeetCodeQuestionDoc['difficulty']) ?? 'Easy',
          topicTags: Array.isArray(d.topicTags) ? (d.topicTags as string[]) : [],
          status: (d.status as LeetCodeQuestionDoc['status']) ?? 'Solved',
          attempts: Number(d.attempts ?? 1),
          timeTakenMin: Number(d.timeTakenMin ?? 0),
          approachNotes: String(d.approachNotes ?? ''),
          complexity: String(d.complexity ?? ''),
          weekId: String(d.weekId ?? ''),
          solvedAt: String(d.solvedAt ?? ''),
          createdAt: typeof d.createdAt === 'string' ? d.createdAt : '',
        };
      });

      const existingQuizAttempts: QuizAttemptDoc[] = quizAttSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          ...(d as Omit<QuizAttemptDoc, 'id'>),
        };
      });

      const existingQuizStats: QuizTopicStatsDoc[] = quizStatsSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          ...(d as Omit<QuizTopicStatsDoc, 'id'>),
        };
      });

      const existingQuizCache: MinimalQuizCacheRecord[] = quizCacheSnap.docs.map((snap) => ({
        id: snap.id,
        language: typeof snap.data().language === 'string' ? String(snap.data().language) : undefined,
      }));

      const existingJournal = journalSnap.exists()
        ? (journalSnap.data() as MigrationJournalDoc)
        : null;

      return {
        previousVersion,
        existingWeeks,
        existingTasks,
        existingLogs,
        existingQuestions,
        existingQuizAttempts,
        existingQuizStats,
        existingQuizCache,
        existingJournal,
      };
    },

    async commitBatch(ops) {
      const createTaskIds = ops
        .filter((o): o is Extract<MigrationOp, { kind: 'setTask' }> => o.kind === 'setTask' && Boolean(o.mergeFalseOnly))
        .map((o) => o.id);
      const existingCreateDocs = new Set<string>();
      for (const taskId of createTaskIds) {
        const snap = await getDoc(doc(firestore, 'users', uid, 'tasks', taskId));
        if (snap.exists()) existingCreateDocs.add(taskId);
      }

      const batch = writeBatch(firestore);
      for (const op of ops) {
        if (op.kind === 'setTask') {
          if (op.mergeFalseOnly && existingCreateDocs.has(op.id)) continue;
          batch.set(doc(firestore, 'users', uid, 'tasks', op.id), op.data);
        } else if (op.kind === 'updateTask') {
          batch.update(doc(firestore, 'users', uid, 'tasks', op.id), op.patch);
        } else if (op.kind === 'deleteTask') {
          batch.delete(doc(firestore, 'users', uid, 'tasks', op.id));
        } else if (op.kind === 'setWeek') {
          batch.set(doc(firestore, 'users', uid, 'weeks', op.id), op.data);
        } else if (op.kind === 'updateWeek') {
          batch.update(doc(firestore, 'users', uid, 'weeks', op.id), op.patch);
        } else if (op.kind === 'deleteQuizAttempt') {
          batch.delete(doc(firestore, 'users', uid, 'quizAttempts', op.id));
        } else if (op.kind === 'deleteQuizStat') {
          batch.delete(doc(firestore, 'users', uid, 'quizStats', op.id));
        } else if (op.kind === 'deleteQuizCache') {
          batch.delete(doc(firestore, 'users', uid, 'quizCache', op.id));
        } else if (op.kind === 'setLogMarker') {
          batch.set(
            doc(firestore, 'users', uid, 'logs', op.dateKey),
            toFirestoreLogMarkerPayload(op.data),
            { merge: true }
          );
        }
      }
      const kinds = Array.from(new Set(ops.map((o) => o.kind))).join(', ');
      await withMigrationStep(`commitBatch: ${kinds}`, () => batch.commit());
    },

    async writeJournal(journal) {
      await withMigrationStep('write meta/migration', () =>
        setDoc(doc(firestore, 'users', uid, 'meta', 'migration'), journal)
      );
    },

    async setUserRoadmapVersion(version) {
      await withMigrationStep('update users/{uid}.roadmapVersion', () =>
        updateDoc(doc(firestore, 'users', uid), { roadmapVersion: version })
      );
    },
  };
}

export const PYTHON_BASICS_TASK_IDS = [
  'w2-py-01',
  'w2-py-02',
  'w2-py-03',
  'w2-py-04',
  'w3-py-01',
  'w3-py-02',
  'w3-py-03',
  'w3-py-04',
  'w4-py-01',
  'w4-py-02',
  'w4-py-03',
  'w4-py-04',
] as const;

const PYTHON_BASICS_ID_SET = new Set<string>(PYTHON_BASICS_TASK_IDS);

export function hasLegacyJsTasks(tasks: RoadmapTaskDoc[]): boolean {
  return tasks.some((t) => isJsSeedTask(t));
}

export function isMissingPythonBasicsTasks(tasks: RoadmapTaskDoc[]): boolean {
  const ids = new Set(tasks.map((t) => t.id));
  return PYTHON_BASICS_TASK_IDS.some((id) => !ids.has(id));
}

const PRE_PL1_REPLACED_META: Record<string, { title: string; estMinutes: number }> = {
  'w2-t1': { title: 'Java: learn methods, pass-by-value, 1D/2D arrays & StringBuilder', estMinutes: 90 },
  'w2-t2': { title: 'Java: write 5 programs on array traversal, matrix & string manipulation', estMinutes: 120 },
  'w2-t3': { title: 'DSA: solve 8 easy array problems (two-sum, rotate, max subarray)', estMinutes: 150 },
  'w2-t4': { title: 'DSA: implement linear search, second-largest & prefix sum from scratch', estMinutes: 90 },
  'w2-t5': { title: 'Code review: refactor Week 1-2 solutions into clean helper methods', estMinutes: 60 },
  'w3-t1': { title: 'Java OOP: study classes, objects, constructors & access modifiers', estMinutes: 90 },
  'w3-t2': { title: 'Java OOP: learn inheritance, polymorphism, encapsulation & abstraction', estMinutes: 105 },
  'w3-t3': { title: 'Java OOP: build 5 mini programs (BankAccount, Shape hierarchy, etc.)', estMinutes: 120 },
  'w3-t4': { title: 'DSA: solve 8 string problems (palindrome, anagram, longest prefix)', estMinutes: 150 },
  'w3-t5': { title: 'DSA: revisit 3 missed array problems from Week 2 without hints', estMinutes: 75 },
  'w4-t1': { title: 'DSA: master Big-O time & space complexity with recursion tree basics', estMinutes: 90 },
  'w4-t4': { title: 'DSA: solve 8 mixed Arrays + Strings problems on LeetCode', estMinutes: 150 },
  'w4-t5': { title: 'Analyze time & space complexity of all Month 1 solved problems', estMinutes: 75 },
  'w5-t1': { title: 'DSA: study Singly & Doubly Linked Lists (pointers, fast/slow)', estMinutes: 90 },
  'w5-t3': { title: 'DSA: solve 8 Linked List problems on LeetCode (reverse, cycle, merge)', estMinutes: 150 },
  'w5-t5': { title: 'DSA: review 3 tricky Month 1 array/string questions', estMinutes: 60 },
  'w6-t1': { title: 'DSA: study Stack, Queue, Monotonic Stack & Circular Queue patterns', estMinutes: 90 },
  'w6-t3': { title: 'DSA: solve 9 Stack & Queue problems (valid parens, next greater element)', estMinutes: 150 },
  'w7-t1': { title: 'DSA: master Binary Search on arrays & Binary Search on answer space', estMinutes: 90 },
  'w7-t4': { title: 'DSA: solve 9 Binary Search problems (rotated array, koko bananas)', estMinutes: 150 },
  'w8-t1': { title: 'DSA: study Binary Trees (DFS/BFS traversals) & BST operations', estMinutes: 105 },
  'w8-t3': { title: 'DSA: solve 9 Tree/BST problems on LeetCode (level order, LCA, depth)', estMinutes: 150 },
  'w9-t4': { title: 'DSA: solve 6 Recursion & Backtracking warm-up problems', estMinutes: 120 },
  'w10-t4': { title: 'DSA: solve 6 Hashing & Sliding Window problems on LeetCode', estMinutes: 120 },
  'w11-t4': { title: 'DSA: solve 6 Heap / Priority Queue & Two-Pointer problems', estMinutes: 120 },
  'w12-t3': { title: 'DSA: solve 6 Graph traversal (BFS/DFS) starter problems', estMinutes: 120 },
  'w13-t4': { title: 'DSA: solve 8 Dynamic Programming (1D DP: climb stairs, house robber)', estMinutes: 150 },
  'w14-t4': { title: 'DSA: solve 8 2D DP & Greedy problems on LeetCode', estMinutes: 150 },
  'w15-t4': { title: 'DSA: solve 8 Graph & Shortest Path / Topological Sort problems', estMinutes: 150 },
  'w15-t5': { title: 'Revisit 4 medium DSA problems marked Revisit from Months 2-3', estMinutes: 75 },
  'w16-t4': { title: 'DSA: solve 8 mixed Medium problems targeting 120+ cumulative Qs', estMinutes: 150 },
  'w17-t4': { title: 'DSA: solve 5 mixed Interview Medium problems (Trees/Graphs/DP)', estMinutes: 120 },
  'w18-t4': { title: 'DSA: solve 5 Trie / Sliding Window / Heap interview problems', estMinutes: 120 },
  'w19-t4': { title: 'DSA: solve 5 Graph/DP LeetCode problems to stay sharp', estMinutes: 120 },
  'w20-t4': { title: 'DSA: solve 5 timed LeetCode Medium problems (45 min cap)', estMinutes: 120 },
  'w21-t4': { title: 'DSA: solve 5 Company-tagged Medium/Hard revision problems', estMinutes: 120 },
  'w22-t4': { title: 'DSA: solve 5 blind-75 style mixed interview problems', estMinutes: 120 },
  'w23-t4': { title: 'DSA: solve 5 timed interview problems focusing on clean optimal code', estMinutes: 120 },
  'w24-t3': { title: 'DSA: clear remaining Revisit queue questions & review top patterns', estMinutes: 120 },
};

const PL2_NEW_ID_SET = new Set(CODEHELP_SCHEDULE.tasks.map((t) => t.id));

export function isPl1ObsoleteTask(task: RoadmapTaskDoc): boolean {
  if (task.source !== 'codehelp-java' && !task.id.startsWith('lec-')) return false;
  if (task.isCustom || task.userEdited) return false;
  // Any lecture task below START_LECTURE (Intro / 0..11) is obsolete
  if (typeof task.lectureNo === 'number' && task.lectureNo < START_LECTURE) return true;
  if (/^lec-0(?:0[0-9]|1[01])(?:-|$)/.test(task.id)) return true;
  if (/^lec-prac-0(?:0[0-9]|1[01])/.test(task.id)) return true;
  // Any PL1 task not present in the new PL2 schedule (or displaced)
  if (!PL2_NEW_ID_SET.has(task.id)) return true;
  return false;
}

export interface CodehelpPlaylistMigrationPlan {
  targetVersion: number;
  previousVersion: number;
  ops: MigrationOp[];
  removableTasks: RoadmapTaskDoc[];
  legacyKeepTasks: RoadmapTaskDoc[];
  deletedTaskIds: string[];
  legacyFlagTaskIds: string[];
  addedTaskIds: string[];
  skippedTaskIds: string[];
  preCompletedTaskIds: string[];
  finishedUpToLecture: number | null;
}

export function planCodehelpPlaylistMigration(params: {
  previousVersion: number;
  existingTasks: RoadmapTaskDoc[];
  /** IDs of removable old tasks ticked for deletion in the modal. Undefined = all removable tasks. */
  selectedDeleteIds?: string[];
  /** Pre-mark scheduled lectures 12..N as done: true, preCompleted: true, completedAt: null. Minimum 11. */
  finishedUpToLecture?: number | null;
}): CodehelpPlaylistMigrationPlan {
  const {
    previousVersion,
    existingTasks,
    selectedDeleteIds,
    finishedUpToLecture = 11,
  } = params;

  const existingById = new Map(existingTasks.map((t) => [t.id, t]));
  const ops: MigrationOp[] = [];
  const removableTasks: RoadmapTaskDoc[] = [];
  const legacyKeepTasks: RoadmapTaskDoc[] = [];
  const deletedTaskIds: string[] = [];
  const legacyFlagTaskIds: string[] = [];
  const addedTaskIds: string[] = [];
  const skippedTaskIds: string[] = [];
  const preCompletedTaskIds: string[] = [];

  // 1) Old seed Java/DSA tasks (W2..W24, ANY type: study/practice/revise/build)
  for (const id of PL2_REPLACED_SEED_IDS) {
    const existing = existingById.get(id);
    if (!existing) continue;
    if (existing.isCustom || existing.userEdited) continue;
    const oldMeta = PRE_PL1_REPLACED_META[id];
    const hasActivity =
      existing.done ||
      existing.notes.trim().length > 0 ||
      (existing.timeSpentMin ?? 0) > 0;
    const isUnmodified =
      oldMeta !== undefined &&
      existing.title.trim() === oldMeta.title.trim() &&
      existing.estMinutes === oldMeta.estMinutes;

    if (!hasActivity && isUnmodified) {
      removableTasks.push(existing);
    } else if (!existing.legacy) {
      legacyKeepTasks.push(existing);
    }
  }

  // 2) Obsolete PL1 tasks (Lectures 0..11, old lec-prac-001-004, etc.) + untouched relocated lec-* tasks
  for (const existing of existingTasks) {
    if (PL2_REPLACED_SEED_IDS.has(existing.id)) continue;
    if (existing.isCustom || existing.userEdited) continue;
    const isPl1Task = existing.source === 'codehelp-java' || existing.id.startsWith('lec-');
    if (!isPl1Task) continue;

    const obsolete = isPl1ObsoleteTask(existing);
    const matchesNewSchedule = PL2_NEW_ID_SET.has(existing.id);
    const hasActivity =
      existing.done ||
      existing.notes.trim().length > 0 ||
      (existing.timeSpentMin ?? 0) > 0;

    if (obsolete) {
      if (!hasActivity) {
        removableTasks.push(existing);
      } else if (!existing.legacy) {
        legacyKeepTasks.push(existing);
      }
      continue;
    }

    // Matching PL2 ID: if user ALREADY ticked/noted it, keep it as-is where it sits!
    if (matchesNewSchedule && !hasActivity) {
      // If it's in the wrong week from PL1, replace it into its new PL2 week
      const targetSeed = CODEHELP_SCHEDULE.tasks.find((s) => s.id === existing.id);
      if (targetSeed && existing.weekId !== targetSeed.weekId) {
        removableTasks.push(existing);
      }
    }
  }

  const deleteSet =
    selectedDeleteIds !== undefined
      ? new Set(selectedDeleteIds)
      : new Set(removableTasks.map((t) => t.id));

  for (const t of removableTasks) {
    if (deleteSet.has(t.id)) {
      ops.push({ kind: 'deleteTask', id: t.id });
      deletedTaskIds.push(t.id);
    } else if (!t.legacy) {
      ops.push({ kind: 'updateTask', id: t.id, patch: { legacy: true } });
      legacyFlagTaskIds.push(t.id);
      legacyKeepTasks.push(t);
    }
  }

  for (const t of legacyKeepTasks) {
    if (!t.legacy && !legacyFlagTaskIds.includes(t.id)) {
      ops.push({ kind: 'updateTask', id: t.id, patch: { legacy: true } });
      legacyFlagTaskIds.push(t.id);
    }
  }

  // 3) Strictly additive creation for new PL2 tasks (NEVER < START_LECTURE 12)
  const validCutoff =
    typeof finishedUpToLecture === 'number' && Number.isFinite(finishedUpToLecture)
      ? Math.max(START_LECTURE - 1, Math.floor(finishedUpToLecture))
      : START_LECTURE - 1;

  for (const seed of CODEHELP_SCHEDULE.tasks) {
    // Hard safety guard: never create tasks for lectures below START_LECTURE (12)
    if (typeof seed.lectureNo === 'number' && seed.lectureNo < START_LECTURE) continue;

    const existing = existingById.get(seed.id);
    const beingDeleted = deletedTaskIds.includes(seed.id);
    if (existing && !beingDeleted) {
      skippedTaskIds.push(seed.id);
      continue;
    }

    const shouldPreComplete =
      validCutoff >= START_LECTURE &&
      typeof seed.lectureNo === 'number' &&
      seed.lectureNo >= START_LECTURE &&
      seed.lectureNo <= validCutoff;

    ops.push({
      kind: 'setTask',
      id: seed.id,
      mergeFalseOnly: !beingDeleted,
      data: {
        weekId: seed.weekId,
        title: seed.title,
        type: seed.type,
        estMinutes: seed.estMinutes,
        order: seed.order,
        done: shouldPreComplete,
        completedAt: null,
        notes: seed.defaultNotes ?? '',
        timeSpentMin: 0,
        resourceLink: seed.resourceLink ?? '',
        track: seed.track ?? 'java',
        ...(typeof seed.lectureNo === 'number' ? { lectureNo: seed.lectureNo } : {}),
        ...(typeof seed.durationMin === 'number' ? { durationMin: seed.durationMin } : {}),
        ...(seed.source ? { source: seed.source } : {}),
        ...(seed.a2zSection ? { a2zSection: seed.a2zSection } : {}),
        ...(seed.quizTopic ? { quizTopic: seed.quizTopic } : {}),
        isCustom: false,
        userEdited: false,
        legacy: false,
        preCompleted: shouldPreComplete,
      },
    });
    addedTaskIds.push(seed.id);
    if (shouldPreComplete) preCompletedTaskIds.push(seed.id);
  }

  void PL1_KEPT_BASE_TASKS;

  return {
    targetVersion: ROADMAP_VERSION,
    previousVersion,
    ops,
    removableTasks,
    legacyKeepTasks,
    deletedTaskIds,
    legacyFlagTaskIds,
    addedTaskIds,
    skippedTaskIds,
    preCompletedTaskIds,
    finishedUpToLecture: validCutoff,
  };
}

export async function runCodehelpPlaylistMigrationWithAdapter(
  adapter: MigrationPersistenceAdapter,
  options: {
    batchSize?: number;
    selectedDeleteIds?: string[];
    finishedUpToLecture?: number | null;
  } = {}
): Promise<{
  migrated: boolean;
  plan: CodehelpPlaylistMigrationPlan;
  journal: MigrationJournalDoc;
}> {
  const batchSize = Math.min(
    MAX_MIGRATION_BATCH_OPS,
    Math.max(1, options.batchSize ?? MAX_MIGRATION_BATCH_OPS)
  );
  const state = await adapter.readState();
  const plan = planCodehelpPlaylistMigration({
    previousVersion: state.previousVersion,
    existingTasks: state.existingTasks,
    selectedDeleteIds: options.selectedDeleteIds,
    finishedUpToLecture: options.finishedUpToLecture,
  });

  const nowIso = () => new Date().toISOString();
  const startedAt =
    state.existingJournal?.status === 'failed' || state.existingJournal?.status === 'in_progress'
      ? state.existingJournal.startedAt
      : nowIso();

  if (state.previousVersion >= ROADMAP_VERSION && plan.ops.length === 0) {
    const noopJournal: MigrationJournalDoc = state.existingJournal ?? {
      status: 'completed',
      targetVersion: ROADMAP_VERSION,
      previousVersion: state.previousVersion,
      totalOps: 0,
      appliedOps: 0,
      addedCount: 0,
      updatedCount: 0,
      deletedCount: 0,
      legacyCount: plan.legacyFlagTaskIds.length,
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
    previousVersion: state.previousVersion,
    totalOps: plan.ops.length,
    appliedOps: 0,
    addedCount: plan.addedTaskIds.length,
    updatedCount: plan.legacyFlagTaskIds.length,
    deletedCount: plan.deletedTaskIds.length,
    legacyCount: plan.legacyKeepTasks.length,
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

    await adapter.setUserRoadmapVersion(ROADMAP_VERSION);
    journal.status = 'completed';
    journal.updatedAt = nowIso();
    await adapter.writeJournal(journal);
    return { migrated: true, plan, journal };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'CodeHelp playlist migration failed.';
    journal.status = 'failed';
    journal.updatedAt = nowIso();
    journal.errorMessage = message.slice(0, 1900);
    try {
      await adapter.writeJournal(journal);
    } catch {
      // Preserve primary failure
    }
    throw err;
  }
}

export async function rebuildCodehelpPlaylist(
  uid: string,
  options: { selectedDeleteIds?: string[]; finishedUpToLecture?: number | null } = {}
): Promise<{
  migrated: boolean;
  plan: CodehelpPlaylistMigrationPlan;
  journal: MigrationJournalDoc;
}> {
  const adapter = await createFirestoreMigrationAdapter(uid);
  return runCodehelpPlaylistMigrationWithAdapter(adapter, options);
}

export const applyCodehelpPlaylist = rebuildCodehelpPlaylist;

export interface PythonBasicsPlan {
  targetVersion: number;
  previousVersion: number;
  ops: Array<{ kind: 'setTask'; id: string; data: Omit<RoadmapTaskDoc, 'id'>; mergeFalseOnly: true }>;
  addedTaskIds: string[];
  skippedTaskIds: string[];
  week2PastDeadline: boolean;
  week2EndDate: string;
}

export function planPythonBasicsMigration(params: {
  startDate: string;
  previousVersion: number;
  existingWeeks: RoadmapWeekDoc[];
  existingTasks: RoadmapTaskDoc[];
  todayKey?: string;
}): PythonBasicsPlan {
  const {
    startDate,
    previousVersion,
    existingWeeks,
    existingTasks,
    todayKey = formatDateKey(new Date()),
  } = params;

  const existingIds = new Set(existingTasks.map((t) => t.id));
  const ops: PythonBasicsPlan['ops'] = [];
  const addedTaskIds: string[] = [];
  const skippedTaskIds: string[] = [];

  for (const seed of SEED_TASKS) {
    if (!PYTHON_BASICS_ID_SET.has(seed.id)) continue;
    if (existingIds.has(seed.id)) {
      skippedTaskIds.push(seed.id);
      continue;
    }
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
        track: 'python',
        isCustom: false,
        userEdited: false,
        legacy: false,
      },
    });
    addedTaskIds.push(seed.id);
  }

  const w2 = existingWeeks.find((w) => w.id === 'w2');
  const week2EndDate = w2?.endDate || computeWeekDates(startDate, 2).endDate;
  const week2PastDeadline = Boolean(week2EndDate && todayKey > week2EndDate);

  return {
    targetVersion: ROADMAP_VERSION,
    previousVersion,
    ops,
    addedTaskIds,
    skippedTaskIds,
    week2PastDeadline,
    week2EndDate,
  };
}

export async function runPythonBasicsMigrationWithAdapter(
  startDate: string,
  adapter: MigrationPersistenceAdapter,
  options: { batchSize?: number; todayKey?: string } = {}
): Promise<{ migrated: boolean; plan: PythonBasicsPlan; journal: MigrationJournalDoc }> {
  const batchSize = Math.min(
    MAX_MIGRATION_BATCH_OPS,
    Math.max(1, options.batchSize ?? MAX_MIGRATION_BATCH_OPS)
  );
  const state = await adapter.readState();
  const plan = planPythonBasicsMigration({
    startDate,
    previousVersion: state.previousVersion,
    existingWeeks: state.existingWeeks,
    existingTasks: state.existingTasks,
    todayKey: options.todayKey,
  });

  const nowIso = () => new Date().toISOString();
  const startedAt =
    state.existingJournal?.status === 'failed' || state.existingJournal?.status === 'in_progress'
      ? state.existingJournal.startedAt
      : nowIso();

  if (state.previousVersion >= ROADMAP_VERSION && plan.ops.length === 0) {
    const noopJournal: MigrationJournalDoc = state.existingJournal ?? {
      status: 'completed',
      targetVersion: ROADMAP_VERSION,
      previousVersion: state.previousVersion,
      totalOps: 0,
      appliedOps: 0,
      addedCount: 0,
      updatedCount: 0,
      deletedCount: 0,
      legacyCount: plan.skippedTaskIds.length,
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
    previousVersion: state.previousVersion,
    totalOps: plan.ops.length,
    appliedOps: 0,
    addedCount: plan.addedTaskIds.length,
    updatedCount: 0,
    deletedCount: 0,
    legacyCount: plan.skippedTaskIds.length,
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

    await adapter.setUserRoadmapVersion(ROADMAP_VERSION);
    journal.status = 'completed';
    journal.updatedAt = nowIso();
    await adapter.writeJournal(journal);
    return { migrated: true, plan, journal };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Python basics migration failed.';
    journal.status = 'failed';
    journal.updatedAt = nowIso();
    journal.errorMessage = message.slice(0, 1900);
    try {
      await adapter.writeJournal(journal);
    } catch {
      // Preserve primary failure
    }
    throw err;
  }
}

export async function addPythonBasics(
  uid: string,
  options: { startDate?: string; todayKey?: string } = {}
): Promise<{ migrated: boolean; plan: PythonBasicsPlan; journal: MigrationJournalDoc }> {
  const firestore = await getFirestoreDb();
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  let startDate = options.startDate;
  if (!startDate) {
    const { doc, getDoc } = await import('firebase/firestore');
    const userSnap = await withMigrationStep('read users/{uid}', () =>
      getDoc(doc(firestore, 'users', uid))
    );
    const rawDate = userSnap.data()?.startDate;
    startDate = typeof rawDate === 'string' && rawDate ? rawDate : new Date().toISOString().slice(0, 10);
  }
  const adapter = await createFirestoreMigrationAdapter(uid);
  return runPythonBasicsMigrationWithAdapter(startDate, adapter, {
    todayKey: options.todayKey,
  });
}

export async function removeJavaScriptContent(
  uid: string,
  options: { startDate?: string; deleteCustomTaskIds?: string[]; forceEvenIfCurrent?: boolean } = {}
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
    deleteCustomTaskIds: options.deleteCustomTaskIds,
  });
}

export const migrateRoadmap = removeJavaScriptContent;

export {
  dismissWhatsNewForUid,
  markWhatsNewPendingForUid,
  readWhatsNewPendingForUid,
} from './roadmapMigrationCheck';
