// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-F5FFTFAOIB
import type {
  A2zAutoLogMode,
  A2zCustomCountsEntry,
  A2zCustomDifficulty,
  A2zCustomGroup,
  A2zCustomItem,
  A2zCustomSectionDoc,
  A2zCustomStatus,
  A2zExtraLink,
  A2zLinkOverride,
  A2zProgressItemEntry,
  A2zProgressSectionDoc,
  A2zSettingsDoc,
} from '@/data/a2z/types';
import type {
  LeetCodeQuestionDoc,
  ProjectDoc,
  ResourceDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  TaskTrack,
  ThemeMode,
} from '@/types';

export const BACKUP_SUBCOLLECTIONS = [
  'weeks',
  'tasks',
  'leetcode',
  'projects',
  'logs',
  'resources',
] as const;

export type BackupSubcollection = (typeof BACKUP_SUBCOLLECTIONS)[number];

export interface RoadmapBackupPayload {
  version: number;
  exportedAt: string;
  profile: {
    startDate: string;
    dailyTargetHours: number;
    theme: ThemeMode;
    roadmapVersion?: number;
  };
  weeks: RoadmapWeekDoc[];
  tasks: RoadmapTaskDoc[];
  leetcode: LeetCodeQuestionDoc[];
  projects: ProjectDoc[];
  logs: StudyLogDoc[];
  resources: ResourceDoc[];
  a2zProgress?: Record<string, A2zProgressSectionDoc>;
  a2zSettings?: A2zSettingsDoc | null;
  a2zCustom?: Record<string, A2zCustomSectionDoc>;
}

export interface BackupImportPlan {
  addedOrUpdatedCount: number;
  addedCount: number;
  updatedCount: number;
  removedCount: number;
  staleIdsByCollection: Record<BackupSubcollection, string[]>;
  perCollection: Record<
    BackupSubcollection,
    { incoming: number; added: number; updated: number; removed: number }
  >;
}

export interface ImportJournalRecord {
  status: 'in_progress' | 'completed' | 'failed';
  totalDocs: number;
  writtenDocs: number;
  deletedDocs: number;
  backupVersion: number;
  exportedAt: string;
  startedAt: string;
  updatedAt: string;
  errorMessage: string | null;
}

export type ImportWriteOp =
  | { kind: 'updateProfile'; data: RoadmapBackupPayload['profile'] }
  | {
      kind: 'set';
      subcollection: BackupSubcollection | 'a2zProgress' | 'a2zSettings' | 'a2zCustom';
      id: string;
      data: Record<string, unknown>;
    }
  | { kind: 'delete'; subcollection: BackupSubcollection; id: string };

export interface ImportProgress {
  phase: 'validating' | 'writing' | 'deleting' | 'completed';
  completedOps: number;
  totalOps: number;
  writtenDocs: number;
  deletedDocs: number;
}

export interface ImportStoreAdapter {
  listExistingIds: () => Promise<Record<BackupSubcollection, string[]>>;
  commitChunk: (ops: ImportWriteOp[]) => Promise<void>;
  readJournal: () => Promise<ImportJournalRecord | null>;
  writeJournal: (journal: ImportJournalRecord) => Promise<void>;
}

export interface SafeImportOptions {
  resume?: boolean;
  chunkSize?: number;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
  onProgress?: (progress: ImportProgress) => void;
}

const VALID_WEEK_STATUSES = new Set(['Upcoming', 'In Progress', 'Done', 'Late']);
const VALID_TASK_TYPES = new Set(['study', 'practice', 'build', 'revise']);
const VALID_TASK_TRACK_SET = new Set([
  'java',
  'dsa',
  'js',
  'python',
  'react',
  'ml',
  'ai',
  'devops',
  'general',
]);
const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const VALID_DSA_STATUSES = new Set(['Solved', 'Revisit', 'Stuck']);
const VALID_PROJECT_STATUSES = new Set(['Not Started', 'In Progress', 'Done']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function assertStr(v: unknown, label: string, maxLen: number, minLen = 0): string {
  if (typeof v !== 'string') throw new Error(`${label} must be a string.`);
  if (v.length < minLen) throw new Error(`${label} cannot be empty.`);
  if (v.length > maxLen) throw new Error(`${label} exceeds ${maxLen} characters.`);
  return v;
}

function assertNum(v: unknown, label: string, min: number, max: number, integer = false): number {
  if (typeof v !== 'number' || Number.isNaN(v) || !Number.isFinite(v)) {
    throw new Error(`${label} must be a valid number.`);
  }
  if (integer && !Number.isInteger(v)) throw new Error(`${label} must be an integer.`);
  if (v < min || v > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return v;
}

function assertStrArray(v: unknown, label: string, maxItems = 200, maxItemLen = 200): string[] {
  if (!Array.isArray(v)) throw new Error(`${label} must be an array.`);
  if (v.length > maxItems) throw new Error(`${label} exceeds ${maxItems} items.`);
  return v.map((item, idx) => assertStr(item, `${label}[${idx}]`, maxItemLen));
}

const ALLOWED_BACKUP_OVERRIDE_HOSTS = [
  'leetcode.com',
  'takeuforward.org',
  'geeksforgeeks.org',
  'codingninjas.com',
  'youtube.com',
  'github.com',
];

function validateA2zOverrideUrlStrict(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new Error('Override URL must be non-empty and <= 500 chars.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Override URL is not valid.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Override URL must use https://.');
  }
  const lower = parsed.hostname.toLowerCase();
  const ok = ALLOWED_BACKUP_OVERRIDE_HOSTS.some(
    (h) => lower === h || lower === `www.${h}` || lower.endsWith(`.${h}`)
  );
  if (!ok) {
    throw new Error(`Host "${parsed.hostname}" is not allowlisted for A2Z link overrides.`);
  }
  return parsed.toString();
}

function assertUniqueIds(ids: string[], collectionName: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) {
      throw new Error(`Duplicate document ID "${id}" in ${collectionName}.`);
    }
    seen.add(id);
  }
}

/**
 * Strictly validates an exported JSON backup payload against the app & Firestore schemas.
 */
export function validateRoadmapBackup(raw: unknown): RoadmapBackupPayload {
  if (!isPlainObject(raw)) {
    throw new Error('Backup file must be a JSON object.');
  }

  const version = assertNum(raw.version, 'version', 1, 100, true);
  const exportedAt = assertStr(raw.exportedAt, 'exportedAt', 64, 1);

  if (!isPlainObject(raw.profile)) {
    throw new Error('Backup is missing the profile object.');
  }
  const startDate = assertStr(raw.profile.startDate, 'profile.startDate', 32, 1);
  const dailyTargetHours = assertNum(raw.profile.dailyTargetHours, 'profile.dailyTargetHours', 0, 24);
  if (raw.profile.theme !== 'light' && raw.profile.theme !== 'dark') {
    throw new Error('profile.theme must be "light" or "dark".');
  }
  const theme: ThemeMode = raw.profile.theme;
  const roadmapVersion =
    raw.profile.roadmapVersion === undefined
      ? undefined
      : assertNum(raw.profile.roadmapVersion, 'profile.roadmapVersion', 1, 100, true);

  if (!Array.isArray(raw.weeks) || raw.weeks.length > 50) {
    throw new Error('weeks must be an array of at most 50 entries.');
  }
  const weeks: RoadmapWeekDoc[] = raw.weeks.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`weeks[${idx}] must be an object.`);
    const status = assertStr(item.status, `weeks[${idx}].status`, 32, 1);
    if (!VALID_WEEK_STATUSES.has(status)) throw new Error(`weeks[${idx}].status is invalid.`);
    return {
      id: assertStr(item.id, `weeks[${idx}].id`, 64, 1),
      index: assertNum(item.index, `weeks[${idx}].index`, 1, 24, true),
      month: assertNum(item.month, `weeks[${idx}].month`, 1, 6, true) as RoadmapWeekDoc['month'],
      title: assertStr(item.title, `weeks[${idx}].title`, 500),
      theme: assertStr(item.theme, `weeks[${idx}].theme`, 500),
      startDate: assertStr(item.startDate, `weeks[${idx}].startDate`, 32, 1),
      endDate: assertStr(item.endDate, `weeks[${idx}].endDate`, 32, 1),
      status: status as RoadmapWeekDoc['status'],
      reflection: assertStr(item.reflection ?? '', `weeks[${idx}].reflection`, 20000),
    };
  });
  assertUniqueIds(
    weeks.map((w) => w.id),
    'weeks'
  );

  if (!Array.isArray(raw.tasks) || raw.tasks.length > 5000) {
    throw new Error('tasks must be an array of at most 5000 entries.');
  }
  const tasks: RoadmapTaskDoc[] = raw.tasks.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`tasks[${idx}] must be an object.`);
    const type = assertStr(item.type, `tasks[${idx}].type`, 32, 1);
    if (!VALID_TASK_TYPES.has(type)) throw new Error(`tasks[${idx}].type is invalid.`);
    if (typeof item.done !== 'boolean') throw new Error(`tasks[${idx}].done must be a boolean.`);
    const completedAt =
      item.completedAt === null || item.completedAt === undefined
        ? null
        : assertStr(item.completedAt, `tasks[${idx}].completedAt`, 64);
    const plannedForDate =
      item.plannedForDate === null || item.plannedForDate === undefined
        ? null
        : assertStr(item.plannedForDate, `tasks[${idx}].plannedForDate`, 32);
    let track: TaskTrack | undefined;
    if (item.track !== undefined && item.track !== null && item.track !== '') {
      const parsedTrack = assertStr(item.track, `tasks[${idx}].track`, 32, 1);
      if (!VALID_TASK_TRACK_SET.has(parsedTrack)) {
        throw new Error(`tasks[${idx}].track is invalid.`);
      }
      track = parsedTrack as TaskTrack;
    }
    return {
      id: assertStr(item.id, `tasks[${idx}].id`, 128, 1),
      weekId: assertStr(item.weekId, `tasks[${idx}].weekId`, 64, 1),
      title: assertStr(item.title, `tasks[${idx}].title`, 500),
      type: type as RoadmapTaskDoc['type'],
      estMinutes: assertNum(item.estMinutes, `tasks[${idx}].estMinutes`, 0, 10000),
      order: assertNum(item.order, `tasks[${idx}].order`, 0, 10000),
      done: item.done,
      completedAt,
      notes: assertStr(item.notes ?? '', `tasks[${idx}].notes`, 20000),
      timeSpentMin: assertNum(item.timeSpentMin ?? 0, `tasks[${idx}].timeSpentMin`, 0, 100000),
      resourceLink: assertStr(item.resourceLink ?? '', `tasks[${idx}].resourceLink`, 2000),
      ...(track !== undefined ? { track } : {}),
      ...(typeof item.legacy === 'boolean' ? { legacy: item.legacy } : {}),
      ...(typeof item.isCustom === 'boolean' ? { isCustom: item.isCustom } : {}),
      ...(typeof item.userEdited === 'boolean' ? { userEdited: item.userEdited } : {}),
      ...(plannedForDate !== null ? { plannedForDate } : {}),
    };
  });
  assertUniqueIds(
    tasks.map((t) => t.id),
    'tasks'
  );

  if (!Array.isArray(raw.leetcode) || raw.leetcode.length > 5000) {
    throw new Error('leetcode must be an array of at most 5000 entries.');
  }
  const leetcode: LeetCodeQuestionDoc[] = raw.leetcode.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`leetcode[${idx}] must be an object.`);
    const difficulty = assertStr(item.difficulty, `leetcode[${idx}].difficulty`, 32, 1);
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      throw new Error(`leetcode[${idx}].difficulty is invalid.`);
    }
    const status = assertStr(item.status, `leetcode[${idx}].status`, 32, 1);
    if (!VALID_DSA_STATUSES.has(status)) throw new Error(`leetcode[${idx}].status is invalid.`);
    const num =
      item.number === null || item.number === undefined
        ? undefined
        : assertNum(item.number, `leetcode[${idx}].number`, 0, 1000000);
    return {
      id: assertStr(item.id, `leetcode[${idx}].id`, 128, 1),
      title: assertStr(item.title, `leetcode[${idx}].title`, 500),
      link: assertStr(item.link ?? '', `leetcode[${idx}].link`, 2000),
      ...(num !== undefined ? { number: num } : {}),
      difficulty: difficulty as LeetCodeQuestionDoc['difficulty'],
      topicTags: assertStrArray(item.topicTags ?? [], `leetcode[${idx}].topicTags`, 200),
      status: status as LeetCodeQuestionDoc['status'],
      attempts: assertNum(item.attempts ?? 1, `leetcode[${idx}].attempts`, 0, 10000),
      timeTakenMin: assertNum(item.timeTakenMin ?? 0, `leetcode[${idx}].timeTakenMin`, 0, 10000),
      approachNotes: assertStr(item.approachNotes ?? '', `leetcode[${idx}].approachNotes`, 20000),
      complexity: assertStr(item.complexity ?? '', `leetcode[${idx}].complexity`, 500),
      weekId: assertStr(item.weekId, `leetcode[${idx}].weekId`, 64, 1),
      solvedAt: assertStr(item.solvedAt ?? '', `leetcode[${idx}].solvedAt`, 32),
      createdAt: assertStr(item.createdAt ?? '', `leetcode[${idx}].createdAt`, 64),
    };
  });
  assertUniqueIds(
    leetcode.map((q) => q.id),
    'leetcode'
  );

  if (!Array.isArray(raw.projects) || raw.projects.length > 500) {
    throw new Error('projects must be an array of at most 500 entries.');
  }
  const projects: ProjectDoc[] = raw.projects.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`projects[${idx}] must be an object.`);
    const status = assertStr(item.status, `projects[${idx}].status`, 32, 1);
    if (!VALID_PROJECT_STATUSES.has(status)) {
      throw new Error(`projects[${idx}].status is invalid.`);
    }
    if (!Array.isArray(item.milestones) || item.milestones.length > 200) {
      throw new Error(`projects[${idx}].milestones must be an array of at most 200 items.`);
    }
    const milestones = item.milestones.map((m, mIdx) => {
      if (!isPlainObject(m)) {
        throw new Error(`projects[${idx}].milestones[${mIdx}] must be an object.`);
      }
      if (typeof m.done !== 'boolean') {
        throw new Error(`projects[${idx}].milestones[${mIdx}].done must be a boolean.`);
      }
      return {
        id: assertStr(m.id, `projects[${idx}].milestones[${mIdx}].id`, 128, 1),
        title: assertStr(m.title, `projects[${idx}].milestones[${mIdx}].title`, 500),
        done: m.done,
      };
    });
    return {
      id: assertStr(item.id, `projects[${idx}].id`, 128, 1),
      name: assertStr(item.name, `projects[${idx}].name`, 500),
      description: assertStr(item.description ?? '', `projects[${idx}].description`, 5000),
      techUsed: assertStrArray(item.techUsed ?? [], `projects[${idx}].techUsed`, 200),
      githubLink: assertStr(item.githubLink ?? '', `projects[${idx}].githubLink`, 2000),
      liveLink: assertStr(item.liveLink ?? '', `projects[${idx}].liveLink`, 2000),
      status: status as ProjectDoc['status'],
      milestones,
      month: assertNum(item.month, `projects[${idx}].month`, 1, 6, true) as ProjectDoc['month'],
    };
  });
  assertUniqueIds(
    projects.map((p) => p.id),
    'projects'
  );

  if (!Array.isArray(raw.logs) || raw.logs.length > 5000) {
    throw new Error('logs must be an array of at most 5000 entries.');
  }
  const logs: StudyLogDoc[] = raw.logs.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`logs[${idx}] must be an object.`);
    const plannedHours =
      item.plannedHours === undefined || item.plannedHours === null
        ? undefined
        : assertNum(item.plannedHours, `logs[${idx}].plannedHours`, 0, 24);
    const mood =
      item.mood === undefined || item.mood === null
        ? undefined
        : assertStr(item.mood, `logs[${idx}].mood`, 200);
    return {
      date: assertStr(item.date, `logs[${idx}].date`, 32, 1),
      hoursStudied: assertNum(item.hoursStudied ?? 0, `logs[${idx}].hoursStudied`, 0, 24),
      ...(plannedHours !== undefined ? { plannedHours } : {}),
      focusArea: assertStr(item.focusArea ?? '', `logs[${idx}].focusArea`, 500),
      topicsDone: assertStrArray(item.topicsDone ?? [], `logs[${idx}].topicsDone`, 200),
      ...(mood !== undefined ? { mood } : {}),
      note: assertStr(item.note ?? '', `logs[${idx}].note`, 20000),
    };
  });
  assertUniqueIds(
    logs.map((l) => l.date),
    'logs'
  );

  if (!Array.isArray(raw.resources) || raw.resources.length > 1000) {
    throw new Error('resources must be an array of at most 1000 entries.');
  }
  const resources: ResourceDoc[] = raw.resources.map((item, idx) => {
    if (!isPlainObject(item)) throw new Error(`resources[${idx}] must be an object.`);
    return {
      id: assertStr(item.id, `resources[${idx}].id`, 128, 1),
      category: assertStr(item.category, `resources[${idx}].category`, 500),
      title: assertStr(item.title, `resources[${idx}].title`, 500),
      url: assertStr(item.url, `resources[${idx}].url`, 2000),
    };
  });
  assertUniqueIds(
    resources.map((r) => r.id),
    'resources'
  );

  let a2zProgress: Record<string, A2zProgressSectionDoc> | undefined;
  if (raw.a2zProgress !== undefined) {
    if (!isPlainObject(raw.a2zProgress)) {
      throw new Error('a2zProgress must be an object keyed by sectionId.');
    }
    const entries = Object.entries(raw.a2zProgress);
    if (entries.length > 40) {
      throw new Error('a2zProgress exceeds 40 sections.');
    }
    a2zProgress = {};
    for (const [sectionId, secRaw] of entries) {
      assertStr(sectionId, 'a2zProgress sectionId', 80, 1);
      if (!isPlainObject(secRaw) || !isPlainObject(secRaw.items)) {
        throw new Error(`a2zProgress.${sectionId}.items must be an object.`);
      }
      const itemEntries = Object.entries(secRaw.items);
      if (itemEntries.length > 100) {
        throw new Error(`a2zProgress.${sectionId}.items exceeds 100 entries.`);
      }
      const cleanItems: Record<string, A2zProgressItemEntry> = {};
      for (const [itemId, itemRaw] of itemEntries) {
        assertStr(itemId, `a2zProgress.${sectionId}.items key`, 160, 1);
        if (!isPlainObject(itemRaw)) {
          throw new Error(`a2zProgress.${sectionId}.items["${itemId}"] must be an object.`);
        }
        const entry: A2zProgressItemEntry = {
          done: Boolean(itemRaw.done),
        };
        if (typeof itemRaw.doneAt === 'string') {
          entry.doneAt = assertStr(itemRaw.doneAt, `${itemId}.doneAt`, 64);
        }
        if (typeof itemRaw.bookmarked === 'boolean') {
          entry.bookmarked = itemRaw.bookmarked;
        }
        if (itemRaw.note !== undefined) {
          entry.note = assertStr(itemRaw.note, `${itemId}.note`, 2000);
        }
        if (itemRaw.attempts !== undefined) {
          entry.attempts = assertNum(itemRaw.attempts, `${itemId}.attempts`, 0, 10000, true);
        }
        if (itemRaw.loggedQuestionId !== undefined) {
          entry.loggedQuestionId = assertStr(
            itemRaw.loggedQuestionId,
            `${itemId}.loggedQuestionId`,
            128
          );
        }
        cleanItems[itemId] = entry;
      }
      a2zProgress[sectionId] = {
        ...(typeof secRaw.updatedAt === 'string'
          ? { updatedAt: assertStr(secRaw.updatedAt, `${sectionId}.updatedAt`, 64) }
          : {}),
        items: cleanItems,
      };
    }
  }

  let a2zSettings: A2zSettingsDoc | undefined;
  if (raw.a2zSettings !== undefined && raw.a2zSettings !== null) {
    if (!isPlainObject(raw.a2zSettings)) {
      throw new Error('a2zSettings must be an object.');
    }
    const sRaw = raw.a2zSettings;
    const cleanSettings: A2zSettingsDoc = {};
    if (sRaw.startedAt !== undefined) {
      cleanSettings.startedAt = assertStr(sRaw.startedAt, 'a2zSettings.startedAt', 64);
    }
    if (sRaw.paceTargetPerWeek !== undefined) {
      cleanSettings.paceTargetPerWeek = assertNum(
        sRaw.paceTargetPerWeek,
        'a2zSettings.paceTargetPerWeek',
        1,
        200,
        true
      );
    }
    if (sRaw.collapsedGroups !== undefined) {
      cleanSettings.collapsedGroups = assertStrArray(
        sRaw.collapsedGroups,
        'a2zSettings.collapsedGroups',
        120,
        160
      );
    }
    if (sRaw.lastOpenedItemId !== undefined) {
      cleanSettings.lastOpenedItemId = assertStr(
        sRaw.lastOpenedItemId,
        'a2zSettings.lastOpenedItemId',
        160
      );
    }
    if (sRaw.autoLogMode !== undefined) {
      if (
        sRaw.autoLogMode !== 'ask' &&
        sRaw.autoLogMode !== 'always' &&
        sRaw.autoLogMode !== 'never'
      ) {
        throw new Error('a2zSettings.autoLogMode must be "ask", "always", or "never".');
      }
      cleanSettings.autoLogMode = sRaw.autoLogMode as A2zAutoLogMode;
    }
    if (sRaw.syncFromTracker !== undefined) {
      if (typeof sRaw.syncFromTracker !== 'boolean') {
        throw new Error('a2zSettings.syncFromTracker must be a boolean.');
      }
      cleanSettings.syncFromTracker = sRaw.syncFromTracker;
    }
    if (sRaw.linkOverrides !== undefined) {
      if (!isPlainObject(sRaw.linkOverrides)) {
        throw new Error('a2zSettings.linkOverrides must be an object.');
      }
      const cleanOverrides: Record<string, A2zLinkOverride> = {};
      for (const [ovId, ovRaw] of Object.entries(sRaw.linkOverrides)) {
        assertStr(ovId, 'a2zSettings.linkOverrides key', 160, 1);
        if (!isPlainObject(ovRaw)) {
          throw new Error(`a2zSettings.linkOverrides["${ovId}"] must be an object.`);
        }
        const entry: A2zLinkOverride = {};
        if (ovRaw.leetcode !== undefined) {
          entry.leetcode = validateA2zOverrideUrlStrict(
            assertStr(ovRaw.leetcode, `${ovId}.leetcode`, 500)
          );
        }
        if (ovRaw.tuf !== undefined) {
          entry.tuf = validateA2zOverrideUrlStrict(assertStr(ovRaw.tuf, `${ovId}.tuf`, 500));
        }
        cleanOverrides[ovId] = entry;
      }
      cleanSettings.linkOverrides = cleanOverrides;
    }
    if (sRaw.weekMapOverrides !== undefined) {
      if (!isPlainObject(sRaw.weekMapOverrides)) {
        throw new Error('a2zSettings.weekMapOverrides must be an object.');
      }
      const cleanMap: Record<string, string[]> = {};
      for (const [wkKey, grpList] of Object.entries(sRaw.weekMapOverrides)) {
        assertStr(wkKey, 'weekMapOverrides key', 16, 1);
        cleanMap[wkKey] = assertStrArray(grpList, `weekMapOverrides.${wkKey}`, 30, 160);
      }
      cleanSettings.weekMapOverrides = cleanMap;
    }
    if (sRaw.extraLinks !== undefined) {
      if (!isPlainObject(sRaw.extraLinks)) {
        throw new Error('a2zSettings.extraLinks must be an object.');
      }
      const cleanExtra: Record<string, A2zExtraLink[]> = {};
      for (const [itemId, list] of Object.entries(sRaw.extraLinks)) {
        assertStr(itemId, 'a2zSettings.extraLinks key', 160, 1);
        if (!Array.isArray(list) || list.length > 5) {
          throw new Error(`a2zSettings.extraLinks["${itemId}"] must be an array (<= 5).`);
        }
        cleanExtra[itemId] = list.map((el, i) => {
          if (!isPlainObject(el)) throw new Error(`extraLinks.${itemId}[${i}] must be an object.`);
          const url = assertStr(el.url, `extraLinks.${itemId}[${i}].url`, 500, 10);
          let parsed: URL;
          try {
            parsed = new URL(url);
          } catch {
            throw new Error(`extraLinks.${itemId}[${i}].url is invalid.`);
          }
          if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
            throw new Error(`extraLinks.${itemId}[${i}].url must be safe https://.`);
          }
          return {
            url: parsed.toString(),
            platform: assertStr(el.platform ?? 'other', `extraLinks.${itemId}[${i}].platform`, 32, 1),
            ...(el.label !== undefined ? { label: assertStr(el.label, `extraLinks.${itemId}[${i}].label`, 60) } : {}),
          };
        });
      }
      cleanSettings.extraLinks = cleanExtra;
    }
    if (sRaw.customCounts !== undefined) {
      if (!isPlainObject(sRaw.customCounts)) {
        throw new Error('a2zSettings.customCounts must be an object.');
      }
      const cleanCounts: Record<string, A2zCustomCountsEntry> = {};
      for (const [secId, entry] of Object.entries(sRaw.customCounts)) {
        if (!isPlainObject(entry)) continue;
        cleanCounts[assertStr(secId, 'customCounts key', 80, 1)] = {
          total: assertNum(entry.total ?? 0, `customCounts.${secId}.total`, 0, 500, true),
          solved: assertNum(entry.solved ?? 0, `customCounts.${secId}.solved`, 0, 500, true),
          todo: assertNum(entry.todo ?? 0, `customCounts.${secId}.todo`, 0, 500, true),
        };
      }
      cleanSettings.customCounts = cleanCounts;
    }
    if (sRaw.includeExtrasInProgress !== undefined) {
      if (typeof sRaw.includeExtrasInProgress !== 'boolean') {
        throw new Error('a2zSettings.includeExtrasInProgress must be a boolean.');
      }
      cleanSettings.includeExtrasInProgress = sRaw.includeExtrasInProgress;
    }
    if (sRaw.defaultCustomPlatform !== undefined) {
      cleanSettings.defaultCustomPlatform = assertStr(sRaw.defaultCustomPlatform, 'a2zSettings.defaultCustomPlatform', 32);
    }
    if (sRaw.defaultCustomDifficulty !== undefined) {
      if (!VALID_DIFFICULTIES.has(String(sRaw.defaultCustomDifficulty))) {
        throw new Error('a2zSettings.defaultCustomDifficulty is invalid.');
      }
      cleanSettings.defaultCustomDifficulty = sRaw.defaultCustomDifficulty as A2zCustomDifficulty;
    }
    if (sRaw.rememberLastTopic !== undefined) {
      if (typeof sRaw.rememberLastTopic !== 'boolean') {
        throw new Error('a2zSettings.rememberLastTopic must be a boolean.');
      }
      cleanSettings.rememberLastTopic = sRaw.rememberLastTopic;
    }
    if (sRaw.lastCustomSectionId !== undefined) {
      cleanSettings.lastCustomSectionId = assertStr(sRaw.lastCustomSectionId, 'a2zSettings.lastCustomSectionId', 80);
    }
    if (sRaw.lastCustomGroupId !== undefined) {
      cleanSettings.lastCustomGroupId = assertStr(sRaw.lastCustomGroupId, 'a2zSettings.lastCustomGroupId', 160);
    }
    a2zSettings = cleanSettings;
  }

  let a2zCustom: Record<string, A2zCustomSectionDoc> | undefined;
  if (raw.a2zCustom !== undefined && raw.a2zCustom !== null) {
    if (!isPlainObject(raw.a2zCustom)) {
      throw new Error('a2zCustom must be an object.');
    }
    const cleanCustom: Record<string, A2zCustomSectionDoc> = {};
    const validCustomStatuses = new Set(['todo', 'solved', 'revisit', 'stuck']);
    for (const [secId, secRaw] of Object.entries(raw.a2zCustom)) {
      assertStr(secId, 'a2zCustom section key', 80, 1);
      if (!isPlainObject(secRaw) || !isPlainObject(secRaw.items)) {
        throw new Error(`a2zCustom["${secId}"] must contain an items map.`);
      }
      const itemEntries = Object.entries(secRaw.items);
      if (itemEntries.length > 300) {
        throw new Error(`a2zCustom["${secId}"] exceeds 300 items.`);
      }
      const cleanGroups: Record<string, A2zCustomGroup> = {};
      if (isPlainObject(secRaw.groups)) {
        for (const [gId, gRaw] of Object.entries(secRaw.groups)) {
          if (!isPlainObject(gRaw)) continue;
          cleanGroups[assertStr(gId, `a2zCustom.${secId}.groups key`, 160, 1)] = {
            id: assertStr(gRaw.id ?? gId, `group.id`, 160, 1),
            name: assertStr(gRaw.name, `group.name`, 80, 1),
            order: assertNum(gRaw.order ?? 0, `group.order`, 0, 10000),
          };
        }
      }
      const cleanItems: Record<string, A2zCustomItem> = {};
      for (const [itemId, iRaw] of itemEntries) {
        assertStr(itemId, `a2zCustom.${secId}.items key`, 128, 1);
        if (!isPlainObject(iRaw)) continue;
        const levelStr = assertStr(iRaw.level ?? 'Easy', `custom.level`, 16, 1);
        if (!VALID_DIFFICULTIES.has(levelStr)) {
          throw new Error(`a2zCustom.${secId}.${itemId}.level is invalid.`);
        }
        const statusStr = assertStr(iRaw.status ?? 'todo', `custom.status`, 16, 1);
        if (!validCustomStatuses.has(statusStr)) {
          throw new Error(`a2zCustom.${secId}.${itemId}.status is invalid.`);
        }
        const urlStr = assertStr(iRaw.url ?? '', `custom.url`, 500);
        if (urlStr) {
          let parsed: URL;
          try {
            parsed = new URL(urlStr);
          } catch {
            throw new Error(`a2zCustom.${secId}.${itemId}.url is invalid.`);
          }
          if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
            throw new Error(`a2zCustom.${secId}.${itemId}.url must be safe https://.`);
          }
        }
        cleanItems[itemId] = {
          id: assertStr(iRaw.id ?? itemId, `custom.id`, 128, 1),
          title: assertStr(iRaw.title, `custom.title`, 200, 1),
          url: urlStr,
          platform: assertStr(iRaw.platform ?? 'other', `custom.platform`, 32, 1),
          level: levelStr as A2zCustomDifficulty,
          groupId: assertStr(iRaw.groupId, `custom.groupId`, 160, 1),
          sectionId: assertStr(iRaw.sectionId ?? secId, `custom.sectionId`, 80, 1),
          status: statusStr as A2zCustomStatus,
          done: Boolean(iRaw.done),
          doneAt: typeof iRaw.doneAt === 'string' ? iRaw.doneAt.slice(0, 64) : null,
          createdAt: assertStr(iRaw.createdAt ?? new Date().toISOString(), `custom.createdAt`, 64, 1),
          updatedAt: assertStr(iRaw.updatedAt ?? new Date().toISOString(), `custom.updatedAt`, 64, 1),
          solvedOn: typeof iRaw.solvedOn === 'string' ? iRaw.solvedOn.slice(0, 32) : null,
          attempts: assertNum(iRaw.attempts ?? 1, `custom.attempts`, 0, 1000, true),
          timeTakenMin: assertNum(iRaw.timeTakenMin ?? 0, `custom.timeTakenMin`, 0, 1440, true),
          tags: Array.isArray(iRaw.tags) ? assertStrArray(iRaw.tags, `custom.tags`, 10, 30) : [],
          approach: assertStr(iRaw.approach ?? '', `custom.approach`, 4000),
          timeComplexity: assertStr(iRaw.timeComplexity ?? '', `custom.timeComplexity`, 80),
          spaceComplexity: assertStr(iRaw.spaceComplexity ?? '', `custom.spaceComplexity`, 80),
          notes: assertStr(iRaw.notes ?? '', `custom.notes`, 2000),
          bookmarked: Boolean(iRaw.bookmarked),
          loggedQuestionId: typeof iRaw.loggedQuestionId === 'string' ? iRaw.loggedQuestionId.slice(0, 128) : null,
          order: assertNum(iRaw.order ?? 0, `custom.order`, 0, 100000),
        };
      }
      cleanCustom[secId] = {
        updatedAt: typeof secRaw.updatedAt === 'string' ? secRaw.updatedAt : new Date().toISOString(),
        groups: cleanGroups,
        items: cleanItems,
      };
    }
    a2zCustom = cleanCustom;
  }

  return {
    version,
    exportedAt,
    profile: {
      startDate,
      dailyTargetHours,
      theme,
      ...(roadmapVersion !== undefined ? { roadmapVersion } : {}),
    },
    weeks,
    tasks,
    leetcode,
    projects,
    logs,
    resources,
    ...(a2zProgress !== undefined ? { a2zProgress } : {}),
    ...(a2zSettings !== undefined ? { a2zSettings } : {}),
    ...(a2zCustom !== undefined ? { a2zCustom } : {}),
  };
}

function getBackupDocIds(backup: RoadmapBackupPayload): Record<BackupSubcollection, string[]> {
  return {
    weeks: backup.weeks.map((w) => w.id),
    tasks: backup.tasks.map((t) => t.id),
    leetcode: backup.leetcode.map((q) => q.id),
    projects: backup.projects.map((p) => p.id),
    logs: backup.logs.map((l) => l.date),
    resources: backup.resources.map((r) => r.id),
  };
}

/**
 * Computes exact document diff counts between existing cloud docs and a validated backup.
 */
export function computeBackupImportPlan(
  existingIds: Record<BackupSubcollection, string[]>,
  backup: RoadmapBackupPayload
): BackupImportPlan {
  const incomingIds = getBackupDocIds(backup);
  const staleIdsByCollection = {} as Record<BackupSubcollection, string[]>;
  const perCollection = {} as BackupImportPlan['perCollection'];

  let addedCount = 0;
  let updatedCount = 1; // users/{uid} profile update
  let removedCount = 0;

  for (const sub of BACKUP_SUBCOLLECTIONS) {
    const existingSet = new Set(existingIds[sub] ?? []);
    const incomingSet = new Set(incomingIds[sub]);

    let added = 0;
    let updated = 0;
    for (const id of incomingIds[sub]) {
      if (existingSet.has(id)) updated += 1;
      else added += 1;
    }
    const stale = (existingIds[sub] ?? []).filter((id) => !incomingSet.has(id));
    staleIdsByCollection[sub] = stale;
    perCollection[sub] = {
      incoming: incomingIds[sub].length,
      added,
      updated,
      removed: stale.length,
    };

    addedCount += added;
    updatedCount += updated;
    removedCount += stale.length;
  }

  return {
    addedOrUpdatedCount: addedCount + updatedCount,
    addedCount,
    updatedCount,
    removedCount,
    staleIdsByCollection,
    perCollection,
  };
}

export function buildDeterministicWriteOps(backup: RoadmapBackupPayload): ImportWriteOp[] {
  const ops: ImportWriteOp[] = [{ kind: 'updateProfile', data: backup.profile }];

  for (const w of backup.weeks) {
    const { id, ...rest } = w;
    ops.push({ kind: 'set', subcollection: 'weeks', id, data: rest });
  }
  for (const t of backup.tasks) {
    const { id, ...rest } = t;
    ops.push({ kind: 'set', subcollection: 'tasks', id, data: rest });
  }
  for (const q of backup.leetcode) {
    const { id, ...rest } = q;
    ops.push({
      kind: 'set',
      subcollection: 'leetcode',
      id,
      data: { ...rest, number: rest.number ?? null },
    });
  }
  for (const p of backup.projects) {
    const { id, ...rest } = p;
    ops.push({ kind: 'set', subcollection: 'projects', id, data: rest });
  }
  for (const l of backup.logs) {
    const { date, ...rest } = l;
    ops.push({ kind: 'set', subcollection: 'logs', id: date, data: rest });
  }
  for (const r of backup.resources) {
    const { id, ...rest } = r;
    ops.push({ kind: 'set', subcollection: 'resources', id, data: rest });
  }
  if (backup.a2zProgress) {
    for (const [sectionId, secDoc] of Object.entries(backup.a2zProgress)) {
      ops.push({
        kind: 'set',
        subcollection: 'a2zProgress',
        id: sectionId,
        data: { updatedAt: secDoc.updatedAt ?? new Date().toISOString(), items: secDoc.items },
      });
    }
  }
  if (backup.a2zSettings) {
    ops.push({
      kind: 'set',
      subcollection: 'a2zSettings',
      id: 'main',
      data: backup.a2zSettings as Record<string, unknown>,
    });
  }
  if (backup.a2zCustom) {
    for (const [sectionId, secDoc] of Object.entries(backup.a2zCustom)) {
      ops.push({
        kind: 'set',
        subcollection: 'a2zCustom',
        id: sectionId,
        data: {
          updatedAt: secDoc.updatedAt ?? new Date().toISOString(),
          groups: secDoc.groups ?? {},
          items: secDoc.items,
        },
      });
    }
  }

  return ops;
}

async function commitWithRetry(
  adapter: ImportStoreAdapter,
  ops: ImportWriteOp[],
  maxRetries: number,
  sleep: (ms: number) => Promise<void>
): Promise<void> {
  let attempt = 0;
  for (;;) {
    try {
      await adapter.commitChunk(ops);
      return;
    } catch (err) {
      attempt += 1;
      if (attempt > maxRetries) {
        throw err;
      }
      const delayMs = 250 * 2 ** (attempt - 1);
      await sleep(delayMs);
    }
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Executes a non-destructive, resumable backup import:
 * 1) Validates schema first
 * 2) Writes/updates all backup documents in bounded chunks with retry backoff
 * 3) Deletes only stale documents not present in the backup AFTER all writes succeed
 * 4) Tracks progress in an import journal so interrupted imports can resume cleanly
 */
export async function runSafeBackupImport(
  adapter: ImportStoreAdapter,
  rawBackup: unknown,
  options: SafeImportOptions = {}
): Promise<BackupImportPlan> {
  const chunkSize = options.chunkSize ?? 400;
  const maxRetries = options.maxRetries ?? 3;
  const sleep = options.sleep ?? defaultSleep;

  options.onProgress?.({
    phase: 'validating',
    completedOps: 0,
    totalOps: 0,
    writtenDocs: 0,
    deletedDocs: 0,
  });

  const backup = validateRoadmapBackup(rawBackup);
  const existingIds = await adapter.listExistingIds();
  const plan = computeBackupImportPlan(existingIds, backup);

  const writeOps = buildDeterministicWriteOps(backup);
  const deleteOps: ImportWriteOp[] = [];
  for (const sub of BACKUP_SUBCOLLECTIONS) {
    for (const id of plan.staleIdsByCollection[sub]) {
      deleteOps.push({ kind: 'delete', subcollection: sub, id });
    }
  }

  const totalOps = writeOps.length + deleteOps.length;
  const priorJournal = options.resume ? await adapter.readJournal() : null;
  const canResume =
    Boolean(priorJournal) &&
    priorJournal!.status === 'in_progress' &&
    priorJournal!.exportedAt === backup.exportedAt &&
    priorJournal!.backupVersion === backup.version;

  let writtenDocs = canResume
    ? Math.min(Math.max(priorJournal!.writtenDocs, 0), writeOps.length)
    : 0;
  let deletedDocs = canResume
    ? Math.min(Math.max(priorJournal!.deletedDocs, 0), deleteOps.length)
    : 0;
  const startedAt = canResume ? priorJournal!.startedAt : new Date().toISOString();

  await adapter.writeJournal({
    status: 'in_progress',
    totalDocs: totalOps,
    writtenDocs,
    deletedDocs,
    backupVersion: backup.version,
    exportedAt: backup.exportedAt,
    startedAt,
    updatedAt: new Date().toISOString(),
    errorMessage: null,
  });

  try {
    for (let i = writtenDocs; i < writeOps.length; i += chunkSize) {
      const slice = writeOps.slice(i, i + chunkSize);
      await commitWithRetry(adapter, slice, maxRetries, sleep);
      writtenDocs += slice.length;

      await adapter.writeJournal({
        status: 'in_progress',
        totalDocs: totalOps,
        writtenDocs,
        deletedDocs,
        backupVersion: backup.version,
        exportedAt: backup.exportedAt,
        startedAt,
        updatedAt: new Date().toISOString(),
        errorMessage: null,
      });

      options.onProgress?.({
        phase: 'writing',
        completedOps: writtenDocs + deletedDocs,
        totalOps,
        writtenDocs,
        deletedDocs,
      });
    }

    for (let i = deletedDocs; i < deleteOps.length; i += chunkSize) {
      const slice = deleteOps.slice(i, i + chunkSize);
      await commitWithRetry(adapter, slice, maxRetries, sleep);
      deletedDocs += slice.length;

      await adapter.writeJournal({
        status: 'in_progress',
        totalDocs: totalOps,
        writtenDocs,
        deletedDocs,
        backupVersion: backup.version,
        exportedAt: backup.exportedAt,
        startedAt,
        updatedAt: new Date().toISOString(),
        errorMessage: null,
      });

      options.onProgress?.({
        phase: 'deleting',
        completedOps: writtenDocs + deletedDocs,
        totalOps,
        writtenDocs,
        deletedDocs,
      });
    }

    await adapter.writeJournal({
      status: 'completed',
      totalDocs: totalOps,
      writtenDocs,
      deletedDocs,
      backupVersion: backup.version,
      exportedAt: backup.exportedAt,
      startedAt,
      updatedAt: new Date().toISOString(),
      errorMessage: null,
    });

    options.onProgress?.({
      phase: 'completed',
      completedOps: totalOps,
      totalOps,
      writtenDocs,
      deletedDocs,
    });

    return plan;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backup import failed.';
    try {
      await adapter.writeJournal({
        status: 'in_progress',
        totalDocs: totalOps,
        writtenDocs,
        deletedDocs,
        backupVersion: backup.version,
        exportedAt: backup.exportedAt,
        startedAt,
        updatedAt: new Date().toISOString(),
        errorMessage: message,
      });
    } catch {
      // Preserve original failure even if journal update fails
    }
    throw err;
  }
}

const PENDING_BACKUP_STORAGE_PREFIX = 'ai-roadmap-pending-import:';

export function savePendingImportBackup(uid: string, backup: RoadmapBackupPayload): void {
  try {
    window.localStorage.setItem(`${PENDING_BACKUP_STORAGE_PREFIX}${uid}`, JSON.stringify(backup));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadPendingImportBackup(uid: string): RoadmapBackupPayload | null {
  try {
    const raw = window.localStorage.getItem(`${PENDING_BACKUP_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    return validateRoadmapBackup(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearPendingImportBackup(uid: string): void {
  try {
    window.localStorage.removeItem(`${PENDING_BACKUP_STORAGE_PREFIX}${uid}`);
  } catch {
    // Ignore storage errors
  }
}
