// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5L6XZD3K57
import { addDays, subDays } from 'date-fns';
import { formatYmd } from '@/utils/dateYmd';
import { resolveA2zItemLinks } from './links';
import { computeOverallA2zProgress } from './progress';
import type {
  A2zDifficultyLevel,
  A2zItem,
  A2zProgressItemEntry,
  A2zProgressSectionDoc,
  A2zSection,
  A2zSettingsDoc,
  A2zSheet,
} from './types';

export interface LevelProgressCount {
  done: number;
  total: number;
}

export type LevelBreakdown = Record<A2zDifficultyLevel, LevelProgressCount>;

export interface A2zPaceEstimate {
  solvedTotal: number;
  problemsTotal: number;
  remaining: number;
  percent: number;
  solvedLast14Days: number;
  solvedThisWeek: number;
  dailyPace: number;
  weeklyPace: number;
  paceTargetPerWeek: number;
  projectedDateKey: string | null;
  projectedDateLabel: string | null;
  behindTarget: boolean;
  weeklyProgressPercent: number;
}

export interface A2zNextUpTarget {
  section: A2zSection;
  groupTitle?: string;
  item: A2zItem;
}

export type A2zStatusFilter = 'todo' | 'done' | 'bookmarked' | 'has-note';
export type A2zLinkTypeFilter = 'lc-direct' | 'lc-search' | 'none';

export interface A2zFilterCriteria {
  query: string;
  levels: A2zDifficultyLevel[];
  statuses: A2zStatusFilter[];
  linkTypes: A2zLinkTypeFilter[];
  sectionId: string | 'all';
}

export interface FilteredItemMatch {
  item: A2zItem;
  section: A2zSection;
  groupTitle?: string;
  groupSlug?: string;
}

export interface FilteredSectionGroupResult {
  section: A2zSection;
  matches: FilteredItemMatch[];
}

export interface A2zHeatmapCell {
  dateKey: string;
  count: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface A2zSectionChartEntry {
  sectionId: string;
  shortTitle: string;
  title: string;
  done: number;
  total: number;
  percent: number;
}

export function formatLocalDateKey(d: Date): string {
  return formatYmd(d);
}

export function toDateFromDoneAt(doneAt: unknown): Date | null {
  if (!doneAt) return null;
  if (doneAt instanceof Date) {
    return Number.isNaN(doneAt.getTime()) ? null : doneAt;
  }
  if (typeof doneAt === 'string') {
    const parsed = new Date(doneAt);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof doneAt === 'number') {
    const parsed = new Date(doneAt);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof doneAt === 'object') {
    const maybeTs = doneAt as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      const d = maybeTs.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof maybeTs.seconds === 'number') {
      const d = new Date(maybeTs.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

export function getProgressEntry(
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  sectionId: string,
  itemId: string
): A2zProgressItemEntry | undefined {
  return progressBySection[sectionId]?.items?.[itemId];
}

export function computeLevelBreakdown(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>
): LevelBreakdown {
  const counts: LevelBreakdown = {
    Basic: { done: 0, total: 0 },
    Core: { done: 0, total: 0 },
    Pro: { done: 0, total: 0 },
  };

  for (const section of sheet.sections) {
    const secItems = progressBySection[section.id]?.items;
    const visit = (item: A2zItem) => {
      if (item.kind !== 'problem' || !item.level) return;
      counts[item.level].total += 1;
      if (secItems?.[item.id]?.done) {
        counts[item.level].done += 1;
      }
    };
    for (const g of section.groups) {
      for (const item of g.items) visit(item);
    }
    for (const item of section.directItems ?? []) visit(item);
  }

  return counts;
}

export function computeSolvedTodayCount(
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  todayDateKey: string = formatLocalDateKey(new Date())
): number {
  let count = 0;
  for (const secDoc of Object.values(progressBySection)) {
    if (!secDoc?.items) continue;
    for (const entry of Object.values(secDoc.items)) {
      if (!entry?.done) continue;
      const dt = toDateFromDoneAt(entry.doneAt);
      if (dt && formatLocalDateKey(dt) === todayDateKey) {
        count += 1;
      }
    }
  }
  return count;
}

export function computeA2zPaceEstimate(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  paceTargetPerWeek = 15,
  now: Date = new Date()
): A2zPaceEstimate {
  const safeTarget = Math.max(1, Math.min(200, Math.round(paceTargetPerWeek || 15)));
  const overall = computeOverallA2zProgress(sheet, progressBySection);
  const cutoff14 = subDays(now, 14).getTime();
  const cutoff7 = subDays(now, 7).getTime();

  let solvedLast14Days = 0;
  let solvedThisWeek = 0;

  for (const section of sheet.sections) {
    const itemsMap = progressBySection[section.id]?.items;
    if (!itemsMap) continue;
    for (const g of section.groups) {
      for (const item of g.items) {
        if (item.kind !== 'problem') continue;
        const entry = itemsMap[item.id];
        if (!entry?.done) continue;
        const dt = toDateFromDoneAt(entry.doneAt);
        if (!dt) continue;
        const t = dt.getTime();
        if (t >= cutoff14 && t <= now.getTime()) solvedLast14Days += 1;
        if (t >= cutoff7 && t <= now.getTime()) solvedThisWeek += 1;
      }
    }
  }

  const remaining = Math.max(0, overall.problemsTotal - overall.problemsDone);
  const dailyPace = solvedLast14Days / 14;
  const weeklyPace = Math.round((dailyPace * 7) * 10) / 10;

  let projectedDateKey: string | null = null;
  let projectedDateLabel: string | null = null;
  if (remaining === 0) {
    projectedDateKey = formatLocalDateKey(now);
    projectedDateLabel = 'Completed!';
  } else if (dailyPace > 0) {
    const daysLeft = Math.min(3650, Math.ceil(remaining / dailyPace));
    const eta = addDays(now, daysLeft);
    projectedDateKey = formatLocalDateKey(eta);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    projectedDateLabel = `${months[eta.getMonth()]} ${eta.getDate()}, ${eta.getFullYear()}`;
  }

  const behindTarget = remaining > 0 && solvedThisWeek < safeTarget;
  const weeklyProgressPercent = Math.min(100, Math.round((solvedThisWeek / safeTarget) * 100));

  return {
    solvedTotal: overall.problemsDone,
    problemsTotal: overall.problemsTotal,
    remaining,
    percent: overall.percent,
    solvedLast14Days,
    solvedThisWeek,
    dailyPace: Math.round(dailyPace * 100) / 100,
    weeklyPace,
    paceTargetPerWeek: safeTarget,
    projectedDateKey,
    projectedDateLabel,
    behindTarget,
    weeklyProgressPercent,
  };
}

export function findNextUpItem(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  lastOpenedItemId?: string
): A2zNextUpTarget | null {
  const preferredSectionId = lastOpenedItemId?.split('/')[0];
  const orderedSections = preferredSectionId
    ? [
        ...sheet.sections.filter((s) => s.id === preferredSectionId),
        ...sheet.sections.filter((s) => s.id !== preferredSectionId),
      ]
    : sheet.sections;

  for (const section of orderedSections) {
    const itemsMap = progressBySection[section.id]?.items;
    for (const group of section.groups) {
      for (const item of group.items) {
        if (item.kind !== 'problem') continue;
        if (!itemsMap?.[item.id]?.done) {
          return { section, groupTitle: group.title, item };
        }
      }
    }
    for (const item of section.directItems ?? []) {
      if (item.kind !== 'problem') continue;
      if (!itemsMap?.[item.id]?.done) {
        return { section, item };
      }
    }
  }
  return null;
}

export function findResumeItem(
  sheet: A2zSheet,
  lastOpenedItemId?: string
): A2zNextUpTarget | null {
  if (!lastOpenedItemId) return null;
  for (const section of sheet.sections) {
    for (const group of section.groups) {
      const found = group.items.find((i) => i.id === lastOpenedItemId);
      if (found) return { section, groupTitle: group.title, item: found };
    }
    const direct = (section.directItems ?? []).find((i) => i.id === lastOpenedItemId);
    if (direct) return { section, item: direct };
  }
  return null;
}

export function fuzzyTitleMatch(title: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = title.toLowerCase();
  if (hay.includes(q)) return true;

  // Token match: every whitespace word appears in title
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => hay.includes(w))) return true;

  // Subsequence fuzzy match (skip whitespace in query)
  const compactQ = q.replace(/\s+/g, '');
  let qi = 0;
  for (let i = 0; i < hay.length && qi < compactQ.length; i += 1) {
    if (hay[i] === compactQ[qi]) qi += 1;
  }
  return qi === compactQ.length;
}

export function hasActiveA2zFilters(filters: A2zFilterCriteria): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.levels.length > 0 ||
    filters.statuses.length > 0 ||
    filters.linkTypes.length > 0 ||
    (filters.sectionId !== 'all' && filters.sectionId.length > 0)
  );
}

export function filterA2zSheet(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  settings: A2zSettingsDoc | null | undefined,
  filters: A2zFilterCriteria
): {
  groups: FilteredSectionGroupResult[];
  totalMatched: number;
} {
  const q = filters.query.trim();
  const overrides = settings?.linkOverrides ?? {};
  const resultGroups: FilteredSectionGroupResult[] = [];
  let totalMatched = 0;

  for (const section of sheet.sections) {
    if (filters.sectionId !== 'all' && filters.sectionId && section.id !== filters.sectionId) {
      continue;
    }

    const itemsMap = progressBySection[section.id]?.items;
    const matches: FilteredItemMatch[] = [];

    const checkItem = (item: A2zItem, groupTitle?: string, groupSlug?: string) => {
      if (item.kind === 'contest') return;

      if (q && !fuzzyTitleMatch(item.title, q)) return;

      if (filters.levels.length > 0) {
        if (!item.level || !filters.levels.includes(item.level)) return;
      }

      const progress = itemsMap?.[item.id];
      if (filters.statuses.length > 0) {
        const isDone = Boolean(progress?.done);
        const isBookmarked = Boolean(progress?.bookmarked);
        const hasNote = Boolean(progress?.note && progress.note.trim().length > 0);
        const matchesAnyStatus = filters.statuses.some((st) => {
          if (st === 'done') return isDone;
          if (st === 'todo') return !isDone;
          if (st === 'bookmarked') return isBookmarked;
          if (st === 'has-note') return hasNote;
          return false;
        });
        if (!matchesAnyStatus) return;
      }

      if (filters.linkTypes.length > 0) {
        const resolved = resolveA2zItemLinks(item, overrides[item.id]);
        const matchesAnyLinkType = filters.linkTypes.some((lt) => {
          if (lt === 'lc-direct') {
            return resolved.leetcode.mode === 'verified' || resolved.leetcode.mode === 'override';
          }
          if (lt === 'lc-search') {
            return resolved.leetcode.mode === 'search';
          }
          if (lt === 'none') {
            return resolved.otherPlatform === 'none' && resolved.leetcode.mode === 'search';
          }
          return false;
        });
        if (!matchesAnyLinkType) return;
      }

      matches.push({ item, section, groupTitle, groupSlug });
    };

    for (const group of section.groups) {
      for (const item of group.items) checkItem(item, group.title, group.slug);
    }
    for (const item of section.directItems ?? []) checkItem(item);

    if (matches.length > 0) {
      resultGroups.push({ section, matches });
      totalMatched += matches.length;
    }
  }

  return { groups: resultGroups, totalMatched };
}

export function computeA2zHeatmap12Weeks(
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  now: Date = new Date()
): A2zHeatmapCell[] {
  const countsByDate = new Map<string, number>();

  for (const secDoc of Object.values(progressBySection)) {
    if (!secDoc?.items) continue;
    for (const entry of Object.values(secDoc.items)) {
      if (!entry?.done) continue;
      const dt = toDateFromDoneAt(entry.doneAt);
      if (!dt) continue;
      const key = formatLocalDateKey(dt);
      countsByDate.set(key, (countsByDate.get(key) ?? 0) + 1);
    }
  }

  const cells: A2zHeatmapCell[] = [];
  const totalDays = 84; // 12 weeks * 7 days
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const d = subDays(now, offset);
    const dateKey = formatLocalDateKey(d);
    const count = countsByDate.get(dateKey) ?? 0;
    const intensity: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    cells.push({ dateKey, count, intensity });
  }
  return cells;
}

export function computeA2zSectionChartData(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>
): A2zSectionChartEntry[] {
  const overall = computeOverallA2zProgress(sheet, progressBySection);
  return overall.sections.map((sec) => ({
    sectionId: sec.sectionId,
    shortTitle:
      sec.title.length > 14 ? `${sec.title.slice(0, 12).trim()}…` : sec.title,
    title: sec.title,
    done: sec.problemsDone,
    total: sec.problemsTotal,
    percent: sec.percent,
  }));
}

export function parseA2zHash(hash: string): {
  sectionSlug: string | null;
  groupSlug: string | null;
} {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return { sectionSlug: null, groupSlug: null };
  const [sectionSlug, groupSlug] = clean.split('/');
  return {
    sectionSlug: sectionSlug || null,
    groupSlug: groupSlug || null,
  };
}

export function buildA2zHash(sectionSlug: string, groupSlug?: string): string {
  return groupSlug ? `#${sectionSlug}/${groupSlug}` : `#${sectionSlug}`;
}
