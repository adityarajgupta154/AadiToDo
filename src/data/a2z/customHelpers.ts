// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QUOXWPPYYI
import { formatYmd } from '@/utils/dateYmd';
import {
  A2Z_PLATFORM_BY_ID,
  extractLeetCodeSlug,
  extractTufSlug,
  normalizeAndValidateCustomUrl,
  type A2zPlatformId,
} from './platforms';
import { normalizeProblemKey } from './trackerSync';
import type {
  A2zCustomCountsEntry,
  A2zCustomDifficulty,
  A2zCustomItem,
  A2zCustomSectionDoc,
  A2zItem,
  A2zSheet,
} from './types';

export const MY_PROBLEMS_GROUP_SUFFIX = '__my-problems';

export function getMyProblemsGroupId(sectionId: string): string {
  return `${sectionId}${MY_PROBLEMS_GROUP_SUFFIX}`;
}

export function isMyProblemsGroupId(groupId: string): boolean {
  return groupId.endsWith(MY_PROBLEMS_GROUP_SUFFIX);
}

export function generateCustomId(prefix = 'cust'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function customDifficultyToXp(level: A2zCustomDifficulty): number {
  if (level === 'Hard') return 20;
  if (level === 'Medium') return 10;
  return 5;
}

export function computeSectionCustomCounts(
  sectionDoc?: A2zCustomSectionDoc | null
): A2zCustomCountsEntry {
  const items = Object.values(sectionDoc?.items ?? {});
  let total = 0;
  let solved = 0;
  let todo = 0;
  for (const item of items) {
    if (!item) continue;
    total += 1;
    if (item.done || item.status === 'solved') solved += 1;
    if (item.status === 'todo' && !item.done) todo += 1;
  }
  return { total, solved, todo };
}

export function sumCustomCountsMap(
  customCounts?: Record<string, A2zCustomCountsEntry | undefined>,
  customBySection?: Record<string, A2zCustomSectionDoc | undefined>
): A2zCustomCountsEntry {
  let total = 0;
  let solved = 0;
  let todo = 0;

  const sectionIds = new Set([
    ...Object.keys(customCounts ?? {}),
    ...Object.keys(customBySection ?? {}),
  ]);

  for (const sectionId of sectionIds) {
    const loadedDoc = customBySection?.[sectionId];
    if (loadedDoc) {
      const c = computeSectionCustomCounts(loadedDoc);
      total += c.total;
      solved += c.solved;
      todo += c.todo;
    } else if (customCounts?.[sectionId]) {
      total += customCounts[sectionId]!.total;
      solved += customCounts[sectionId]!.solved;
      todo += customCounts[sectionId]!.todo;
    }
  }
  return { total, solved, todo };
}

export interface EffectiveA2zProgress {
  officialDone: number;
  officialTotal: number;
  extraDone: number;
  extraTotal: number;
  extraTodo: number;
  displayDone: number;
  displayTotal: number;
  displayPercent: number;
  includeExtras: boolean;
}

export function computeEffectiveA2zProgress(params: {
  officialDone: number;
  officialTotal: number;
  customCounts?: Record<string, A2zCustomCountsEntry | undefined>;
  customBySection?: Record<string, A2zCustomSectionDoc | undefined>;
  includeExtras?: boolean;
}): EffectiveA2zProgress {
  const extras = sumCustomCountsMap(params.customCounts, params.customBySection);
  const includeExtras = Boolean(params.includeExtras);
  const displayDone = includeExtras ? params.officialDone + extras.solved : params.officialDone;
  const displayTotal = includeExtras ? params.officialTotal + extras.total : params.officialTotal;
  const displayPercent =
    displayTotal > 0 ? Math.round((displayDone / displayTotal) * 100) : 0;

  return {
    officialDone: params.officialDone,
    officialTotal: params.officialTotal,
    extraDone: extras.solved,
    extraTotal: extras.total,
    extraTodo: extras.todo,
    displayDone,
    displayTotal,
    displayPercent,
    includeExtras,
  };
}

export interface CustomDuplicateMatch {
  customMatch: A2zCustomItem | null;
  officialMatch: { item: A2zItem; sectionId: string; sectionTitle: string; groupId?: string; groupTitle?: string } | null;
}

/**
 * Checks whether a candidate URL/title duplicates an existing custom problem OR an official A2Z sheet item.
 */
export function findDuplicateCustomAndOfficial(
  candidate: { url?: string; title?: string; excludeCustomId?: string },
  sheet: A2zSheet,
  customBySection: Record<string, A2zCustomSectionDoc | undefined>
): CustomDuplicateMatch {
  const rawUrl = (candidate.url ?? '').trim();
  const urlCheck = rawUrl ? normalizeAndValidateCustomUrl(rawUrl) : null;
  const normalizedUrl = urlCheck?.valid ? urlCheck.normalized : '';
  const lcSlug = extractLeetCodeSlug(normalizedUrl || rawUrl);
  const tufSlug = extractTufSlug(normalizedUrl || rawUrl);
  const titleKey = normalizeProblemKey(candidate.title ?? '');

  // 1) Check existing custom problems
  let customMatch: A2zCustomItem | null = null;
  for (const secDoc of Object.values(customBySection)) {
    if (!secDoc?.items) continue;
    for (const item of Object.values(secDoc.items)) {
      if (!item || item.id === candidate.excludeCustomId) continue;
      const existingUrl = item.url ? normalizeAndValidateCustomUrl(item.url) : null;
      const existingNorm = existingUrl?.valid ? existingUrl.normalized : item.url;
      if (normalizedUrl && existingNorm && existingNorm === normalizedUrl) {
        customMatch = item;
        break;
      }
      if (lcSlug && extractLeetCodeSlug(item.url) === lcSlug) {
        customMatch = item;
        break;
      }
      if (!normalizedUrl && titleKey && titleKey.length >= 3 && normalizeProblemKey(item.title) === titleKey) {
        customMatch = item;
        break;
      }
    }
    if (customMatch) break;
  }

  // 2) Check official sheet problems
  let officialMatch: CustomDuplicateMatch['officialMatch'] = null;
  for (const section of sheet.sections) {
    const check = (item: A2zItem, groupId?: string, groupTitle?: string): boolean => {
      if (item.kind !== 'problem') return false;
      const itemLcSlug = item.links?.leetcode?.slug?.toLowerCase();
      const itemTufSlug = item.links?.tuf?.slug?.toLowerCase();
      if (lcSlug && itemLcSlug && lcSlug === itemLcSlug) {
        officialMatch = { item, sectionId: section.id, sectionTitle: section.title, groupId, groupTitle };
        return true;
      }
      if (tufSlug && itemTufSlug && tufSlug === itemTufSlug) {
        officialMatch = { item, sectionId: section.id, sectionTitle: section.title, groupId, groupTitle };
        return true;
      }
      if (titleKey && titleKey.length >= 3 && normalizeProblemKey(item.title) === titleKey) {
        officialMatch = { item, sectionId: section.id, sectionTitle: section.title, groupId, groupTitle };
        return true;
      }
      return false;
    };

    for (const group of section.groups) {
      for (const item of group.items) {
        if (check(item, group.id, group.title)) return { customMatch, officialMatch };
      }
    }
    for (const item of section.directItems ?? []) {
      if (check(item)) return { customMatch, officialMatch };
    }
  }

  return { customMatch, officialMatch };
}

export interface CustomBreakdownSummary {
  total: number;
  solved: number;
  revisit: number;
  stuck: number;
  todo: number;
  byPlatform: Array<{ platform: A2zPlatformId; label: string; count: number; color: string }>;
  byDifficulty: Record<A2zCustomDifficulty, number>;
  recentItems: A2zCustomItem[];
  savedForLater: A2zCustomItem[];
  allItems: A2zCustomItem[];
}

export function computeCustomBreakdown(
  customBySection: Record<string, A2zCustomSectionDoc | undefined>
): CustomBreakdownSummary {
  const allItems: A2zCustomItem[] = [];
  const platformMap = new Map<string, number>();
  const byDifficulty: Record<A2zCustomDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
  let solved = 0;
  let revisit = 0;
  let stuck = 0;
  let todo = 0;

  for (const secDoc of Object.values(customBySection)) {
    if (!secDoc?.items) continue;
    for (const item of Object.values(secDoc.items)) {
      if (!item) continue;
      allItems.push(item);
      if (item.done || item.status === 'solved') solved += 1;
      else if (item.status === 'revisit') revisit += 1;
      else if (item.status === 'stuck') stuck += 1;
      else todo += 1;

      const pKey = item.platform || 'other';
      platformMap.set(pKey, (platformMap.get(pKey) ?? 0) + 1);
      if (item.level in byDifficulty) {
        byDifficulty[item.level] += 1;
      }
    }
  }

  allItems.sort((a, b) => (b.solvedOn || b.createdAt || '').localeCompare(a.solvedOn || a.createdAt || ''));

  const byPlatform = Array.from(platformMap.entries())
    .map(([id, count]) => {
      const meta = A2Z_PLATFORM_BY_ID[id as A2zPlatformId] ?? A2Z_PLATFORM_BY_ID.other;
      return { platform: meta.id, label: meta.label, count, color: meta.accentHex };
    })
    .sort((a, b) => b.count - a.count);

  return {
    total: allItems.length,
    solved,
    revisit,
    stuck,
    todo,
    byPlatform,
    byDifficulty,
    recentItems: allItems.slice(0, 5),
    savedForLater: allItems.filter((i) => i.status === 'todo' && !i.done),
    allItems,
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCustomProblemsCsv(
  items: A2zCustomItem[],
  sectionTitleById: Map<string, string>
): string {
  const headers = [
    'Title',
    'Section',
    'Platform',
    'Difficulty',
    'Status',
    'Solved Date',
    'Attempts',
    'Time Taken (min)',
    'Tags',
    'Time Complexity',
    'Space Complexity',
    'URL',
    'Approach',
    'Notes',
  ];

  const rows = items.map((item) => [
    item.title,
    sectionTitleById.get(item.sectionId) ?? item.sectionId,
    A2Z_PLATFORM_BY_ID[item.platform as A2zPlatformId]?.label ?? item.platform,
    item.level,
    item.status,
    item.solvedOn ?? '',
    item.attempts,
    item.timeTakenMin,
    item.tags.join('; '),
    item.timeComplexity,
    item.spaceComplexity,
    item.url,
    item.approach,
    item.notes,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadCustomProblemsCsv(
  items: A2zCustomItem[],
  sectionTitleById: Map<string, string>
): void {
  const csv = buildCustomProblemsCsv(items, sectionTitleById);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `a2z-my-problems-${formatYmd(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
