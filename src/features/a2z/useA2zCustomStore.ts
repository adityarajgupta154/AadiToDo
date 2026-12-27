// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-V2R5VOHHXA
import {
  computeSectionCustomCounts,
  customDifficultyToXp,
  generateCustomId,
} from '@/data/a2z/customHelpers';
import {
  extractLeetCodeSlug,
  normalizeAndValidateCustomUrl,
} from '@/data/a2z/platforms';
import { normalizeProblemKey } from '@/data/a2z/trackerSync';
import type {
  A2zCustomDifficulty,
  A2zCustomGroup,
  A2zCustomItem,
  A2zCustomStatus,
  A2zExtraLink,
} from '@/data/a2z/types';
import {
  addLeetCodeQuestion,
  batchUpsertA2zCustomItems,
  deleteA2zCustomItem,
  deleteLeetCodeQuestion,
  patchA2zCustomItem,
  saveA2zExtraLinks,
  updateA2zCustomCounts,
  updateA2zSettings,
  updateLeetCodeQuestion,
  upsertA2zCustomGroup,
  upsertA2zCustomItem,
  type LeetCodeInput,
} from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { DsaStatus, LeetCodeQuestionDoc } from '@/types';
import { formatYmd } from '@/utils/dateYmd';
import { triggerHaptic } from '@/utils/haptics';
import { parseLocalDate } from '@/utils/progress';
import { computeNextRevisionSchedule } from '@/utils/spacedRepetition';
import { useA2zStore } from './a2zProgressStore';
import { useA2zCustomStore } from './a2zCustomStore';
import { A2Z_DAILY_XP_CAP, computeA2zDailyXpAward } from './useA2zStore';
import { A2Z_SHEET } from '@/data/a2z/sheet';

function mapCustomStatusToDsaStatus(status: A2zCustomStatus): DsaStatus {
  if (status === 'solved') return 'Solved';
  if (status === 'stuck') return 'Stuck';
  return 'Revisit';
}

function getSectionTitle(sectionId: string): string {
  return A2Z_SHEET.sections.find((s) => s.id === sectionId)?.title ?? sectionId;
}

function syncCountsToSettings(uid: string | undefined, sectionId: string): void {
  const secDoc = useA2zCustomStore.getState().customBySection[sectionId];
  const counts = computeSectionCustomCounts(secDoc);
  const a2zStore = useA2zStore.getState();
  const prevSettings = a2zStore.settings ?? {};
  a2zStore.setSettings({
    ...prevSettings,
    customCounts: { ...(prevSettings.customCounts ?? {}), [sectionId]: counts },
  });
  if (uid) {
    void updateA2zCustomCounts(uid, sectionId, counts).catch(() => {});
  }
}

export function computeSharedDailyA2zXpRemaining(
  todayKey: string = formatYmd(new Date())
): number {
  const progressBySection = useA2zStore.getState().progressBySection;
  const customBySection = useA2zCustomStore.getState().customBySection;
  let earned = 0;

  // Official A2Z XP earned today (non-tracker-linked)
  const officialAwardForCap = computeA2zDailyXpAward(
    {
      id: '__xp-probe__',
      title: '',
      kind: 'problem',
      level: 'Pro',
      orderIndex: 0,
      sectionId: '',
    },
    progressBySection,
    todayKey
  );
  if (officialAwardForCap === 0) return 0;

  for (const sec of A2Z_SHEET.sections) {
    const itemsMap = progressBySection[sec.id]?.items;
    if (!itemsMap) continue;
    for (const grp of sec.groups) {
      for (const item of grp.items) {
        const entry = itemsMap[item.id];
        if (!entry?.done || entry.loggedQuestionId) continue;
        const dt = typeof entry.doneAt === 'string' ? new Date(entry.doneAt) : null;
        if (dt && !Number.isNaN(dt.getTime()) && formatYmd(dt) === todayKey) {
          earned += item.kind === 'theory' ? 5 : item.level === 'Pro' ? 20 : item.level === 'Core' ? 10 : 5;
          if (earned >= A2Z_DAILY_XP_CAP) return 0;
        }
      }
    }
  }

  for (const secDoc of Object.values(customBySection)) {
    if (!secDoc?.items) continue;
    for (const item of Object.values(secDoc.items)) {
      if (!item || !item.done || item.loggedQuestionId) continue;
      const dt = item.doneAt ? new Date(item.doneAt) : null;
      if (dt && !Number.isNaN(dt.getTime()) && formatYmd(dt) === todayKey) {
        earned += customDifficultyToXp(item.level);
        if (earned >= A2Z_DAILY_XP_CAP) return 0;
      }
    }
  }
  return Math.max(0, A2Z_DAILY_XP_CAP - earned);
}

export async function addCustomA2zGroup(
  uid: string | undefined,
  sectionId: string,
  name: string
): Promise<A2zCustomGroup> {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) throw new Error('Group name khali nahi ho sakta.');
  const existingGroups = Object.values(
    useA2zCustomStore.getState().customBySection[sectionId]?.groups ?? {}
  );
  const group: A2zCustomGroup = {
    id: generateCustomId('grp'),
    name: trimmed,
    order: existingGroups.length > 0 ? Math.max(...existingGroups.map((g) => g.order)) + 1 : 1,
  };
  useA2zCustomStore.getState().upsertLocalGroup(sectionId, group);
  if (uid) {
    await upsertA2zCustomGroup(uid, sectionId, group);
  }
  return group;
}

export interface SaveCustomA2zItemInput {
  id?: string;
  sectionId: string;
  groupId: string;
  title: string;
  url: string;
  platform: string;
  level: A2zCustomDifficulty;
  status: A2zCustomStatus;
  solvedOn?: string | null;
  attempts: number;
  timeTakenMin: number;
  tags: string[];
  approach: string;
  timeComplexity: string;
  spaceComplexity: string;
  notes: string;
  bookmarked: boolean;
  loggedQuestionId?: string | null;
}

export async function saveCustomA2zItem(
  uid: string | undefined,
  input: SaveCustomA2zItemInput,
  options?: {
    onError?: (msg: string) => void;
    rememberLastTopic?: boolean;
    includeExtrasInProgress?: boolean;
    suppressUndo?: boolean;
  }
): Promise<{ item: A2zCustomItem; xpAwarded: number }> {
  const nowIso = new Date().toISOString();
  const isEdit = Boolean(input.id);
  const existingItem =
    isEdit && input.id
      ? useA2zCustomStore.getState().customBySection[input.sectionId]?.items?.[input.id]
      : undefined;

  const done = input.status === 'solved';
  const secItems = Object.values(
    useA2zCustomStore.getState().customBySection[input.sectionId]?.items ?? {}
  );
  const nextOrder =
    existingItem?.order ??
    (secItems.length > 0 ? Math.max(...secItems.map((i) => i.order)) + 1 : 1);

  const normalizedUrl = input.url.trim()
    ? normalizeAndValidateCustomUrl(input.url).normalized || input.url.trim()
    : '';

  const item: A2zCustomItem = {
    id: input.id ?? generateCustomId('cust'),
    title: input.title.trim().slice(0, 200),
    url: normalizedUrl,
    platform: input.platform || 'other',
    level: input.level,
    groupId: input.groupId,
    sectionId: input.sectionId,
    status: input.status,
    done,
    doneAt: done ? (existingItem?.doneAt || (input.solvedOn ? `${input.solvedOn}T12:00:00.000Z` : nowIso)) : null,
    createdAt: existingItem?.createdAt ?? nowIso,
    updatedAt: nowIso,
    solvedOn: done ? (input.solvedOn || formatYmd(new Date())) : (input.solvedOn || null),
    attempts: Math.max(0, Math.min(1000, Math.round(input.attempts || 0))),
    timeTakenMin: Math.max(0, Math.min(1440, Math.round(input.timeTakenMin || 0))),
    tags: input.tags.slice(0, 10).map((t) => t.trim().slice(0, 30)).filter(Boolean),
    approach: input.approach.slice(0, 4000),
    timeComplexity: input.timeComplexity.trim().slice(0, 80),
    spaceComplexity: input.spaceComplexity.trim().slice(0, 80),
    notes: input.notes.slice(0, 2000),
    bookmarked: Boolean(input.bookmarked),
    loggedQuestionId: input.loggedQuestionId ?? existingItem?.loggedQuestionId ?? null,
    order: nextOrder,
  };

  let xpAwarded = 0;
  if (!isEdit && done) {
    const remaining = computeSharedDailyA2zXpRemaining();
    xpAwarded = Math.min(customDifficultyToXp(item.level), remaining);
  }

  // Optimistic update
  useA2zCustomStore.getState().upsertLocalItem(item);
  syncCountsToSettings(uid, item.sectionId);

  if (options?.rememberLastTopic !== false) {
    const prev = useA2zStore.getState().settings ?? {};
    const settingsPatch = {
      lastCustomSectionId: item.sectionId,
      lastCustomGroupId: item.groupId,
      ...(options?.includeExtrasInProgress !== undefined
        ? { includeExtrasInProgress: options.includeExtrasInProgress }
        : {}),
    };
    useA2zStore.getState().setSettings({ ...prev, ...settingsPatch });
    if (uid) {
      void updateA2zSettings(uid, settingsPatch).catch(() => {});
    }
  }

  if (!isEdit) {
    playSfx('tick');
    triggerHaptic('complete');
    if (!options?.suppressUndo) {
      useA2zCustomStore.getState().showUndoBanner('added', item);
    }
    if (xpAwarded > 0) {
      useGamificationFeedbackStore.getState().pushXpBurst(xpAwarded, 'XP');
    }
  }

  if (uid) {
    try {
      await upsertA2zCustomItem(uid, item.sectionId, item);
    } catch (err) {
      if (!isEdit) {
        useA2zCustomStore.getState().removeLocalItem(item.sectionId, item.id);
        syncCountsToSettings(uid, item.sectionId);
      } else if (existingItem) {
        useA2zCustomStore.getState().upsertLocalItem(existingItem);
      }
      options?.onError?.((err as Error).message || 'Save failed');
      throw err;
    }
  }

  return { item, xpAwarded };
}

export async function toggleCustomA2zDone(
  uid: string | undefined,
  item: A2zCustomItem,
  nextDone: boolean,
  onError?: (msg: string) => void
): Promise<void> {
  const nowIso = new Date().toISOString();
  const nextStatus: A2zCustomStatus = nextDone ? 'solved' : 'todo';
  const nextSolvedOn = nextDone ? formatYmd(new Date()) : null;
  const updated: A2zCustomItem = {
    ...item,
    done: nextDone,
    status: nextStatus,
    doneAt: nextDone ? nowIso : null,
    solvedOn: nextSolvedOn,
    updatedAt: nowIso,
  };

  useA2zCustomStore.getState().upsertLocalItem(updated);
  syncCountsToSettings(uid, item.sectionId);

  if (nextDone) {
    playSfx('tick');
    triggerHaptic('complete');
    const remaining = computeSharedDailyA2zXpRemaining();
    const xpAwarded = Math.min(customDifficultyToXp(item.level), remaining);
    if (xpAwarded > 0) {
      useGamificationFeedbackStore.getState().pushXpBurst(xpAwarded, 'XP');
    }
  } else {
    triggerHaptic('tap');
  }

  if (!uid) return;
  try {
    await patchA2zCustomItem(uid, item.sectionId, item.id, {
      done: nextDone,
      status: nextStatus,
      doneAt: nextDone ? nowIso : null,
      solvedOn: nextSolvedOn,
      updatedAt: nowIso,
    });
  } catch (err) {
    useA2zCustomStore.getState().upsertLocalItem(item);
    syncCountsToSettings(uid, item.sectionId);
    onError?.((err as Error).message || 'Could not update problem');
  }
}

export async function toggleCustomA2zBookmark(
  uid: string | undefined,
  item: A2zCustomItem,
  onError?: (msg: string) => void
): Promise<void> {
  const next = !item.bookmarked;
  const nowIso = new Date().toISOString();
  useA2zCustomStore.getState().upsertLocalItem({ ...item, bookmarked: next, updatedAt: nowIso });
  triggerHaptic('tap');
  if (!uid) return;
  try {
    await patchA2zCustomItem(uid, item.sectionId, item.id, {
      bookmarked: next,
      updatedAt: nowIso,
    });
  } catch (err) {
    useA2zCustomStore.getState().upsertLocalItem(item);
    onError?.((err as Error).message || 'Could not update bookmark');
  }
}

export async function updateCustomA2zStatus(
  uid: string | undefined,
  item: A2zCustomItem,
  status: A2zCustomStatus,
  onError?: (msg: string) => void
): Promise<void> {
  const nowIso = new Date().toISOString();
  const done = status === 'solved';
  const updated: A2zCustomItem = {
    ...item,
    status,
    done,
    doneAt: done ? (item.doneAt || nowIso) : null,
    solvedOn: done ? (item.solvedOn || formatYmd(new Date())) : item.solvedOn ?? null,
    updatedAt: nowIso,
  };
  useA2zCustomStore.getState().upsertLocalItem(updated);
  syncCountsToSettings(uid, item.sectionId);
  if (!uid) return;
  try {
    await patchA2zCustomItem(uid, item.sectionId, item.id, {
      status,
      done,
      doneAt: updated.doneAt ?? null,
      solvedOn: updated.solvedOn ?? null,
      updatedAt: nowIso,
    });
  } catch (err) {
    useA2zCustomStore.getState().upsertLocalItem(item);
    syncCountsToSettings(uid, item.sectionId);
    onError?.((err as Error).message || 'Could not update status');
  }
}

export async function deleteCustomA2zItemAction(
  uid: string | undefined,
  item: A2zCustomItem,
  options?: { deleteTrackerEntry?: boolean; onError?: (msg: string) => void; suppressUndo?: boolean }
): Promise<void> {
  useA2zCustomStore.getState().removeLocalItem(item.sectionId, item.id);
  syncCountsToSettings(uid, item.sectionId);
  if (!options?.suppressUndo) {
    useA2zCustomStore.getState().showUndoBanner('deleted', item);
  }

  if (options?.deleteTrackerEntry && item.loggedQuestionId) {
    const roadmapStore = useRoadmapStore.getState();
    roadmapStore.setLeetcode(
      roadmapStore.leetcode.filter((q) => q.id !== item.loggedQuestionId)
    );
    if (uid) {
      await deleteLeetCodeQuestion(uid, item.loggedQuestionId).catch(() => {});
    }
  }

  if (!uid) return;
  try {
    await deleteA2zCustomItem(uid, item.sectionId, item.id);
  } catch (err) {
    useA2zCustomStore.getState().upsertLocalItem(item);
    syncCountsToSettings(uid, item.sectionId);
    options?.onError?.((err as Error).message || 'Could not delete problem');
  }
}

export async function undoCustomA2zAction(
  uid: string | undefined,
  onError?: (msg: string) => void
): Promise<void> {
  const store = useA2zCustomStore.getState();
  const banner = store.undoBanner;
  if (!banner) return;
  store.dismissUndoBanner();
  if (banner.kind === 'deleted') {
    store.upsertLocalItem(banner.item);
    syncCountsToSettings(uid, banner.item.sectionId);
    if (uid) {
      try {
        await upsertA2zCustomItem(uid, banner.item.sectionId, banner.item);
      } catch (err) {
        onError?.((err as Error).message || 'Could not restore problem');
      }
    }
  } else {
    store.removeLocalItem(banner.item.sectionId, banner.item.id);
    syncCountsToSettings(uid, banner.item.sectionId);
    if (uid) {
      try {
        await deleteA2zCustomItem(uid, banner.item.sectionId, banner.item.id);
      } catch (err) {
        onError?.((err as Error).message || 'Could not undo add');
      }
    }
  }
}

export async function moveCustomA2zItemToTopic(
  uid: string | undefined,
  item: A2zCustomItem,
  targetSectionId: string,
  targetGroupId: string,
  onError?: (msg: string) => void
): Promise<A2zCustomItem> {
  const nowIso = new Date().toISOString();
  const moved: A2zCustomItem = {
    ...item,
    sectionId: targetSectionId,
    groupId: targetGroupId,
    updatedAt: nowIso,
  };

  if (item.sectionId === targetSectionId) {
    useA2zCustomStore.getState().upsertLocalItem(moved);
    if (uid) {
      try {
        await patchA2zCustomItem(uid, targetSectionId, item.id, {
          groupId: targetGroupId,
          updatedAt: nowIso,
        });
      } catch (err) {
        useA2zCustomStore.getState().upsertLocalItem(item);
        onError?.((err as Error).message || 'Could not move problem');
        throw err;
      }
    }
    return moved;
  }

  useA2zCustomStore.getState().removeLocalItem(item.sectionId, item.id);
  useA2zCustomStore.getState().upsertLocalItem(moved);
  syncCountsToSettings(uid, item.sectionId);
  syncCountsToSettings(uid, targetSectionId);

  if (uid) {
    try {
      await upsertA2zCustomItem(uid, targetSectionId, moved);
      await deleteA2zCustomItem(uid, item.sectionId, item.id);
    } catch (err) {
      useA2zCustomStore.getState().removeLocalItem(targetSectionId, item.id);
      useA2zCustomStore.getState().upsertLocalItem(item);
      syncCountsToSettings(uid, item.sectionId);
      syncCountsToSettings(uid, targetSectionId);
      onError?.((err as Error).message || 'Could not move problem');
      throw err;
    }
  }
  return moved;
}

export async function duplicateCustomA2zItem(
  uid: string | undefined,
  item: A2zCustomItem
): Promise<A2zCustomItem> {
  const nowIso = new Date().toISOString();
  const clone: A2zCustomItem = {
    ...item,
    id: generateCustomId('cust'),
    title: `${item.title} (Copy)`.slice(0, 200),
    createdAt: nowIso,
    updatedAt: nowIso,
    loggedQuestionId: null,
  };
  await saveCustomA2zItem(uid, clone, { suppressUndo: false });
  return clone;
}

export async function bulkAddCustomA2zItems(
  uid: string | undefined,
  items: A2zCustomItem[],
  onError?: (msg: string) => void
): Promise<void> {
  if (items.length === 0) return;
  const sectionId = items[0].sectionId;
  for (const item of items) {
    useA2zCustomStore.getState().upsertLocalItem(item);
  }
  syncCountsToSettings(uid, sectionId);
  playSfx('tick');
  triggerHaptic('complete');

  if (uid) {
    try {
      await batchUpsertA2zCustomItems(uid, sectionId, items);
    } catch (err) {
      for (const item of items) {
        useA2zCustomStore.getState().removeLocalItem(sectionId, item.id);
      }
      syncCountsToSettings(uid, sectionId);
      onError?.((err as Error).message || 'Bulk save failed');
      throw err;
    }
  }
}

export async function addExtraLinkToOfficialItem(
  uid: string | undefined,
  itemId: string,
  link: A2zExtraLink
): Promise<A2zExtraLink[]> {
  const store = useA2zStore.getState();
  const settings = store.settings ?? {};
  const existing = settings.extraLinks?.[itemId] ?? [];
  const check = normalizeAndValidateCustomUrl(link.url);
  if (!check.valid) throw new Error(check.reason || 'Invalid URL');

  const cleanLink: A2zExtraLink = {
    url: check.normalized,
    platform: check.platform,
    ...(link.label?.trim() ? { label: link.label.trim().slice(0, 60) } : {}),
  };

  const deduped = existing.filter((l) => l.url !== cleanLink.url);
  const next = [...deduped, cleanLink].slice(0, 5);
  store.setSettings({
    ...settings,
    extraLinks: { ...(settings.extraLinks ?? {}), [itemId]: next },
  });
  if (uid) {
    await saveA2zExtraLinks(uid, itemId, next);
  }
  return next;
}

export async function removeExtraLinkFromOfficialItem(
  uid: string | undefined,
  itemId: string,
  url: string
): Promise<void> {
  const store = useA2zStore.getState();
  const settings = store.settings ?? {};
  const existing = settings.extraLinks?.[itemId] ?? [];
  const next = existing.filter((l) => l.url !== url);
  const nextMap = { ...(settings.extraLinks ?? {}) };
  if (next.length > 0) nextMap[itemId] = next;
  else delete nextMap[itemId];
  store.setSettings({ ...settings, extraLinks: nextMap });
  if (uid) {
    await saveA2zExtraLinks(uid, itemId, next);
  }
}

/**
 * Syncs a custom A2Z problem into the main DSA Tracker (`leetcode` subcollection)
 * without duplicating entries matched by `loggedQuestionId`, normalised URL, LC slug, or title.
 */
export async function syncCustomA2zToTracker(params: {
  uid: string | undefined;
  item: A2zCustomItem;
  weekId: string;
}): Promise<{ questionId: string; created: boolean } | null> {
  const { uid, item, weekId } = params;
  const roadmapStore = useRoadmapStore.getState();
  const existingQuestions = roadmapStore.leetcode;

  const targetSlug = extractLeetCodeSlug(item.url);
  const normUrl = item.url ? normalizeAndValidateCustomUrl(item.url).normalized : '';
  const normTitle = normalizeProblemKey(item.title);

  let match: LeetCodeQuestionDoc | undefined;
  if (item.loggedQuestionId) {
    match = existingQuestions.find((q) => q.id === item.loggedQuestionId);
  }
  if (!match && targetSlug) {
    match = existingQuestions.find((q) => extractLeetCodeSlug(q.link) === targetSlug);
  }
  if (!match && normUrl) {
    match = existingQuestions.find(
      (q) => q.link && normalizeAndValidateCustomUrl(q.link).normalized === normUrl
    );
  }
  if (!match && normTitle) {
    match = existingQuestions.find((q) => normalizeProblemKey(q.title) === normTitle);
  }

  const dsaStatus = mapCustomStatusToDsaStatus(item.status);
  const todayKey = formatYmd(new Date());
  const schedule =
    dsaStatus === 'Stuck' || dsaStatus === 'Revisit'
      ? computeNextRevisionSchedule(match?.revisitIntervalDays, 'hard', parseLocalDate(todayKey))
      : null;

  const sectionTitle = getSectionTitle(item.sectionId);
  const mergedTags = Array.from(
    new Set([...(match?.topicTags ?? []), sectionTitle, ...item.tags].filter(Boolean))
  ).slice(0, 12);

  const complexityStr = [
    item.timeComplexity ? `Time: ${item.timeComplexity}` : '',
    item.spaceComplexity ? `Space: ${item.spaceComplexity}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const payload: LeetCodeInput = {
    title: item.title,
    link: item.url || match?.link || '',
    number: match?.number,
    difficulty: item.level,
    topicTags: mergedTags,
    status: dsaStatus,
    attempts: Math.max(1, item.attempts || match?.attempts || 1),
    timeTakenMin: item.timeTakenMin || match?.timeTakenMin || 0,
    approachNotes: item.approach || item.notes || match?.approachNotes || '',
    complexity: complexityStr || match?.complexity || '',
    weekId: match?.weekId || weekId,
    solvedAt: dsaStatus === 'Solved' ? item.solvedOn || match?.solvedAt || todayKey : match?.solvedAt || '',
    revisitNextAt: dsaStatus === 'Solved' ? null : schedule?.nextDateKey ?? null,
    revisitIntervalDays: dsaStatus === 'Solved' ? undefined : schedule?.nextIntervalDays ?? 1,
  };

  if (!uid) {
    return null;
  }

  let questionId: string;
  let created = false;
  if (match) {
    questionId = match.id;
    await updateLeetCodeQuestion(uid, match.id, payload);
    roadmapStore.setLeetcode(
      roadmapStore.leetcode.map((q) => (q.id === match!.id ? { ...q, ...payload } : q))
    );
  } else {
    created = true;
    questionId = await addLeetCodeQuestion(uid, payload);
    roadmapStore.setLeetcode([
      { id: questionId, ...payload, createdAt: new Date().toISOString() },
      ...roadmapStore.leetcode,
    ]);
  }

  const nowIso = new Date().toISOString();
  useA2zCustomStore.getState().upsertLocalItem({
    ...item,
    loggedQuestionId: questionId,
    updatedAt: nowIso,
  });
  await patchA2zCustomItem(uid, item.sectionId, item.id, {
    loggedQuestionId: questionId,
    updatedAt: nowIso,
  });

  return { questionId, created };
}
