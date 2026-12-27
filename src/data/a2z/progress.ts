// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-YHGEUDKPTF
import type {
  A2zGroup,
  A2zProgressItemEntry,
  A2zProgressSectionDoc,
  A2zSection,
  A2zSheet,
} from './types';

export interface A2zGroupProgressSummary {
  groupId: string;
  title: string;
  problemsDone: number;
  problemsTotal: number;
  lecturesDone: number;
  lecturesTotal: number;
  missingItems: number;
  percent: number;
}

export interface A2zSectionProgressSummary {
  sectionId: string;
  title: string;
  problemsDone: number;
  problemsTotal: number;
  lecturesDone: number;
  lecturesTotal: number;
  missingItems: number;
  bookmarkedCount: number;
  percent: number;
  groups: A2zGroupProgressSummary[];
}

export interface A2zOverallProgressSummary {
  problemsDone: number;
  problemsTotal: number;
  lecturesDone: number;
  lecturesTotal: number;
  missingItemsTotal: number;
  bookmarkedCount: number;
  percent: number;
  sections: A2zSectionProgressSummary[];
}

function getEntryDone(
  itemsMap: Record<string, A2zProgressItemEntry> | undefined,
  itemId: string
): boolean {
  return Boolean(itemsMap && itemsMap[itemId]?.done);
}

function getEntryBookmarked(
  itemsMap: Record<string, A2zProgressItemEntry> | undefined,
  itemId: string
): boolean {
  return Boolean(itemsMap && itemsMap[itemId]?.bookmarked);
}

export function computeGroupProgress(
  group: A2zGroup,
  sectionItemsMap?: Record<string, A2zProgressItemEntry>
): A2zGroupProgressSummary {
  let problemsDone = 0;
  let problemsTotal = 0;
  let lecturesDone = 0;
  let lecturesTotal = 0;

  for (const item of group.items) {
    if (item.kind === 'contest') continue;
    const isDone = getEntryDone(sectionItemsMap, item.id);
    if (item.kind === 'problem') {
      problemsTotal += 1;
      if (isDone) problemsDone += 1;
    } else if (item.kind === 'theory') {
      lecturesTotal += 1;
      if (isDone) lecturesDone += 1;
    }
  }

  const percent =
    problemsTotal > 0 ? Math.round((problemsDone / problemsTotal) * 100) : 0;

  return {
    groupId: group.id,
    title: group.title,
    problemsDone,
    problemsTotal,
    lecturesDone,
    lecturesTotal,
    missingItems: group.missingItems ?? 0,
    percent,
  };
}

export function computeSectionProgress(
  section: A2zSection,
  sectionDoc?: A2zProgressSectionDoc | null
): A2zSectionProgressSummary {
  const sectionItemsMap = sectionDoc?.items;
  const groups = section.groups.map((g) => computeGroupProgress(g, sectionItemsMap));

  let problemsDone = 0;
  let problemsTotal = 0;
  let lecturesDone = 0;
  let lecturesTotal = 0;
  let missingItems = 0;
  let bookmarkedCount = 0;

  for (const gSummary of groups) {
    problemsDone += gSummary.problemsDone;
    problemsTotal += gSummary.problemsTotal;
    lecturesDone += gSummary.lecturesDone;
    lecturesTotal += gSummary.lecturesTotal;
    missingItems += gSummary.missingItems;
  }

  for (const item of section.directItems ?? []) {
    if (item.kind === 'contest') continue;
    const isDone = getEntryDone(sectionItemsMap, item.id);
    if (item.kind === 'problem') {
      problemsTotal += 1;
      if (isDone) problemsDone += 1;
    } else if (item.kind === 'theory') {
      lecturesTotal += 1;
      if (isDone) lecturesDone += 1;
    }
  }

  for (const g of section.groups) {
    for (const item of g.items) {
      if (item.kind !== 'contest' && getEntryBookmarked(sectionItemsMap, item.id)) {
        bookmarkedCount += 1;
      }
    }
  }
  for (const item of section.directItems ?? []) {
    if (item.kind !== 'contest' && getEntryBookmarked(sectionItemsMap, item.id)) {
      bookmarkedCount += 1;
    }
  }

  const percent =
    problemsTotal > 0 ? Math.round((problemsDone / problemsTotal) * 100) : 0;

  return {
    sectionId: section.id,
    title: section.title,
    problemsDone,
    problemsTotal,
    lecturesDone,
    lecturesTotal,
    missingItems,
    bookmarkedCount,
    percent,
    groups,
  };
}

export function computeOverallA2zProgress(
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>
): A2zOverallProgressSummary {
  const sections = sheet.sections.map((section) =>
    computeSectionProgress(section, progressBySection[section.id])
  );

  let problemsDone = 0;
  let problemsTotal = 0;
  let lecturesDone = 0;
  let lecturesTotal = 0;
  let missingItemsTotal = 0;
  let bookmarkedCount = 0;

  for (const sec of sections) {
    problemsDone += sec.problemsDone;
    problemsTotal += sec.problemsTotal;
    lecturesDone += sec.lecturesDone;
    lecturesTotal += sec.lecturesTotal;
    missingItemsTotal += sec.missingItems;
    bookmarkedCount += sec.bookmarkedCount;
  }

  const percent =
    problemsTotal > 0 ? Math.round((problemsDone / problemsTotal) * 100) : 0;

  return {
    problemsDone,
    problemsTotal,
    lecturesDone,
    lecturesTotal,
    missingItemsTotal,
    bookmarkedCount,
    percent,
    sections,
  };
}
