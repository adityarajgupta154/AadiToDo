// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WM2KDARCWO
import { useEffect, useRef } from 'react';
import { formatYmd } from '@/utils/dateYmd';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import { computeGroupProgress, computeSectionProgress } from '@/data/a2z/progress';
import { toDateFromDoneAt } from '@/data/a2z/selectors';
import {
  buildTrackerInputFromA2z,
  findSolvedTrackerMatchForA2zItem,
  matchA2zToLeetcodeQuestion,
} from '@/data/a2z/trackerSync';
import type {
  A2zAutoLogMode,
  A2zItem,
  A2zLinkOverride,
  A2zProgressSectionDoc,
  A2zSettingsDoc,
} from '@/data/a2z/types';
import {
  addLeetCodeQuestion,
  deleteLeetCodeQuestion,
  removeA2zItemProgress,
  resetAllA2zProgress,
  setA2zLinkOverride,
  updateA2zItemProgress,
  updateA2zSettings,
  updateLeetCodeQuestion,
} from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { DsaStatus, LeetCodeQuestionDoc } from '@/types';
import { triggerMonthConfetti, triggerWeekConfetti } from '@/utils/confetti';
import { triggerHaptic } from '@/utils/haptics';
import { computeNextRevisionSchedule } from '@/utils/spacedRepetition';
import {
  getActiveA2zListenerCount,
  useA2zStore,
  useA2zSync,
  type A2zUndoBanner,
} from './a2zProgressStore';

export { getActiveA2zListenerCount, useA2zStore, useA2zSync };
export type { A2zUndoBanner };

interface PendingA2zItemWrite {
  uid: string;
  sectionId: string;
  itemId: string;
  patch: { done: boolean; doneAt?: unknown; clearDoneAt?: boolean };
  prevDone: boolean;
  prevDoneAt: unknown;
  onError?: (msg: string) => void;
}

const pendingItemWrites = new Map<string, PendingA2zItemWrite>();
let itemWriteTimerId: number | null = null;
let pendingLastOpened: { uid: string; itemId: string } | null = null;
let lastOpenedTimerId: number | null = null;
let localLastOpenedTimerId: number | null = null;
let lifecycleFlushBound = false;

export async function flushPendingA2zWrites(): Promise<void> {
  if (itemWriteTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(itemWriteTimerId);
    itemWriteTimerId = null;
  }
  if (lastOpenedTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(lastOpenedTimerId);
    lastOpenedTimerId = null;
  }

  const writes = [...pendingItemWrites.values()];
  pendingItemWrites.clear();
  const opened = pendingLastOpened;
  pendingLastOpened = null;

  await Promise.all([
    ...writes.map(async (w) => {
      try {
        await updateA2zItemProgress(w.uid, w.sectionId, w.itemId, w.patch);
      } catch (err) {
        useA2zStore.getState().patchLocalItem(w.sectionId, w.itemId, {
          done: w.prevDone,
          doneAt: w.prevDoneAt ?? undefined,
        });
        useA2zStore.getState().dismissUndoBanner();
        w.onError?.((err as Error).message || 'Could not save progress');
      }
    }),
    opened
      ? updateA2zSettings(opened.uid, { lastOpenedItemId: opened.itemId }).catch(() => {})
      : Promise.resolve(),
  ]);
}

function bindLifecycleFlush() {
  if (lifecycleFlushBound || typeof window === 'undefined') return;
  lifecycleFlushBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      void flushPendingA2zWrites();
    }
  });
  window.addEventListener('pagehide', () => {
    void flushPendingA2zWrites();
  });
}

function queueA2zItemWrite(entry: PendingA2zItemWrite) {
  bindLifecycleFlush();
  const key = `${entry.uid}:${entry.sectionId}:${entry.itemId}`;
  const existing = pendingItemWrites.get(key);
  pendingItemWrites.set(key, {
    ...entry,
    prevDone: existing ? existing.prevDone : entry.prevDone,
    prevDoneAt: existing ? existing.prevDoneAt : entry.prevDoneAt,
  });

  if (typeof window === 'undefined') {
    void flushPendingA2zWrites();
    return;
  }
  if (itemWriteTimerId !== null) window.clearTimeout(itemWriteTimerId);
  itemWriteTimerId = window.setTimeout(() => {
    itemWriteTimerId = null;
    void flushPendingA2zWrites();
  }, 80);
}

function scheduleLastOpenedWrite(uid: string, itemId: string) {
  bindLifecycleFlush();
  pendingLastOpened = { uid, itemId };
  if (typeof window === 'undefined') return;
  if (lastOpenedTimerId !== null) window.clearTimeout(lastOpenedTimerId);
  lastOpenedTimerId = window.setTimeout(() => {
    lastOpenedTimerId = null;
    const target = pendingLastOpened;
    pendingLastOpened = null;
    if (target) {
      void updateA2zSettings(target.uid, { lastOpenedItemId: target.itemId }).catch(() => {});
    }
  }, 1200);
}

export const A2Z_DAILY_XP_CAP = 120;

export function getXpForA2zItem(item: Pick<A2zItem, 'kind' | 'level'>): number {
  if (item.kind === 'theory') return 5;
  if (item.level === 'Pro') return 20;
  if (item.level === 'Core') return 10;
  return 5;
}

const A2Z_ITEMS_BY_ID = new Map(
  A2Z_SHEET.sections.flatMap((s) =>
    s.groups.flatMap((g) => g.items.map((item) => [item.id, item] as const))
  )
);

export function computeA2zDailyXpAward(
  item: A2zItem,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  todayKey: string = formatYmd(new Date())
): number {
  const raw = getXpForA2zItem(item);
  let earnedBefore = 0;

  for (const secDoc of Object.values(progressBySection)) {
    if (!secDoc?.items) continue;
    for (const [id, entry] of Object.entries(secDoc.items)) {
      if (id === item.id || !entry?.done || entry.loggedQuestionId) continue;
      const doneDate = toDateFromDoneAt(entry.doneAt);
      if (doneDate && formatYmd(doneDate) === todayKey) {
        const meta = A2Z_ITEMS_BY_ID.get(id);
        if (meta) {
          earnedBefore += getXpForA2zItem(meta);
          if (earnedBefore >= A2Z_DAILY_XP_CAP) return 0;
        }
      }
    }
  }

  const remaining = Math.max(0, A2Z_DAILY_XP_CAP - earnedBefore);
  return Math.min(raw, remaining);
}

export async function toggleA2zItemDone(
  uid: string | undefined,
  item: A2zItem,
  nextDone: boolean,
  onError?: (msg: string) => void
): Promise<void> {
  const store = useA2zStore.getState();
  const prevEntry = store.progressBySection[item.sectionId]?.items?.[item.id];
  const prevDone = Boolean(prevEntry?.done);
  const prevDoneAt = prevEntry?.doneAt ?? null;
  const nowIso = new Date().toISOString();

  // Optimistic local state update
  store.patchLocalItem(item.sectionId, item.id, {
    done: nextDone,
    doneAt: nextDone ? nowIso : undefined,
  });

  if (nextDone) {
    playSfx('tick');
    triggerHaptic('complete');

    // Defer XP lookup, XP burst, undo toast banner & celebration check past the synchronous
    // checkbox commit so rapid consecutive ticks stay fast even on throttled mobile CPUs.
    window.setTimeout(() => {
      const updatedState = useA2zStore.getState();
      const xpAwarded = computeA2zDailyXpAward(item, updatedState.progressBySection);
      if (xpAwarded > 0) {
        useGamificationFeedbackStore.getState().pushXpBurst(xpAwarded, 'XP');
      }

      updatedState.showUndoBanner({
        sectionId: item.sectionId,
        itemId: item.id,
        title: item.title,
        prevDone,
        prevDoneAt,
      });

      const section = A2Z_SHEET.sections.find((s) => s.id === item.sectionId);
      if (section) {
        const secDoc = updatedState.progressBySection[section.id];
        const secProg = computeSectionProgress(section, secDoc);
        if (secProg.problemsTotal > 0 && secProg.problemsDone === secProg.problemsTotal) {
          triggerMonthConfetti();
          playSfx('levelUp');
          useGamificationFeedbackStore
            .getState()
            .showCelebration(
              `${section.title} Complete!`,
              `All ${secProg.problemsTotal} A2Z problems conquered.`
            );
        } else if (item.groupId) {
          const group = section.groups.find((g) => g.id === item.groupId);
          if (group) {
            const grpProg = computeGroupProgress(group, secDoc?.items);
            if (grpProg.problemsTotal > 0 && grpProg.problemsDone === grpProg.problemsTotal) {
              triggerWeekConfetti();
              playSfx('pour');
            }
          }
        }
      }
    }, 0);
  } else {
    triggerHaptic('tap');
  }

  if (!uid) return;
  if (typeof window !== 'undefined') {
    if (localLastOpenedTimerId !== null) window.clearTimeout(localLastOpenedTimerId);
    localLastOpenedTimerId = window.setTimeout(() => {
      localLastOpenedTimerId = null;
      const latestSettings = useA2zStore.getState().settings ?? {};
      if (latestSettings.lastOpenedItemId !== item.id) {
        useA2zStore.getState().setSettings({ ...latestSettings, lastOpenedItemId: item.id });
      }
    }, 250);
  }
  scheduleLastOpenedWrite(uid, item.id);
  queueA2zItemWrite({
    uid,
    sectionId: item.sectionId,
    itemId: item.id,
    patch: {
      done: nextDone,
      ...(nextDone ? { doneAt: nowIso } : { clearDoneAt: true }),
    },
    prevDone,
    prevDoneAt,
    onError,
  });
}

export async function undoLastA2zTick(
  uid: string | undefined,
  onError?: (msg: string) => void
): Promise<void> {
  const store = useA2zStore.getState();
  const banner = store.undoBanner;
  if (!banner) return;
  store.dismissUndoBanner();
  const prevDone = Boolean(store.progressBySection[banner.sectionId]?.items?.[banner.itemId]?.done);
  const prevDoneAt = store.progressBySection[banner.sectionId]?.items?.[banner.itemId]?.doneAt ?? null;
  store.patchLocalItem(banner.sectionId, banner.itemId, {
    done: banner.prevDone,
    doneAt: banner.prevDoneAt ?? undefined,
  });
  playSfx('pop');

  if (!uid) return;
  queueA2zItemWrite({
    uid,
    sectionId: banner.sectionId,
    itemId: banner.itemId,
    patch: {
      done: banner.prevDone,
      ...(banner.prevDone && banner.prevDoneAt
        ? { doneAt: banner.prevDoneAt }
        : { clearDoneAt: true }),
    },
    prevDone,
    prevDoneAt,
    onError,
  });
}

export async function toggleA2zBookmark(
  uid: string | undefined,
  item: A2zItem,
  onError?: (msg: string) => void
): Promise<boolean> {
  const store = useA2zStore.getState();
  const prev = Boolean(store.progressBySection[item.sectionId]?.items?.[item.id]?.bookmarked);
  const next = !prev;
  store.patchLocalItem(item.sectionId, item.id, { bookmarked: next });
  triggerHaptic('tap');

  if (!uid) return next;
  try {
    await updateA2zItemProgress(uid, item.sectionId, item.id, { bookmarked: next });
    return next;
  } catch (err) {
    store.patchLocalItem(item.sectionId, item.id, { bookmarked: prev });
    onError?.((err as Error).message || 'Could not update bookmark');
    return prev;
  }
}

export async function saveA2zNote(
  uid: string | undefined,
  item: A2zItem,
  note: string,
  onError?: (msg: string) => void
): Promise<void> {
  const store = useA2zStore.getState();
  const trimmed = note.slice(0, 2000);
  const prevNote = store.progressBySection[item.sectionId]?.items?.[item.id]?.note ?? '';
  store.patchLocalItem(item.sectionId, item.id, { note: trimmed });

  if (!uid) return;
  try {
    await updateA2zItemProgress(uid, item.sectionId, item.id, { note: trimmed });
  } catch (err) {
    store.patchLocalItem(item.sectionId, item.id, { note: prevNote });
    onError?.((err as Error).message || 'Could not save note');
  }
}

export async function resetA2zItemProgress(
  uid: string | undefined,
  item: A2zItem,
  onError?: (msg: string) => void
): Promise<void> {
  const store = useA2zStore.getState();
  const prevEntry = store.progressBySection[item.sectionId]?.items?.[item.id];
  store.patchLocalItem(item.sectionId, item.id, null);

  if (!uid) return;
  try {
    await removeA2zItemProgress(uid, item.sectionId, item.id);
  } catch (err) {
    if (prevEntry) store.patchLocalItem(item.sectionId, item.id, prevEntry as unknown as Record<string, unknown>);
    onError?.((err as Error).message || 'Could not reset problem');
  }
}

export async function updateA2zCollapsedGroups(
  uid: string | undefined,
  collapsedGroups: string[]
): Promise<void> {
  const store = useA2zStore.getState();
  const prevSettings = store.settings ?? {};
  store.setSettings({ ...prevSettings, collapsedGroups });
  if (!uid) return;
  await updateA2zSettings(uid, { collapsedGroups });
}

export async function updateA2zPaceTarget(
  uid: string | undefined,
  paceTargetPerWeek: number
): Promise<void> {
  const clamped = Math.max(1, Math.min(200, Math.round(paceTargetPerWeek)));
  const store = useA2zStore.getState();
  const prevSettings = store.settings ?? {};
  store.setSettings({ ...prevSettings, paceTargetPerWeek: clamped });
  if (!uid) return;
  await updateA2zSettings(uid, { paceTargetPerWeek: clamped });
}

export async function saveA2zLinkOverrideAction(
  uid: string | undefined,
  itemId: string,
  override: A2zLinkOverride
): Promise<void> {
  const store = useA2zStore.getState();
  const prevSettings = store.settings ?? {};
  const nextOverrides = { ...(prevSettings.linkOverrides ?? {}) };
  if (!override.leetcode && !override.tuf) {
    delete nextOverrides[itemId];
  } else {
    nextOverrides[itemId] = override;
  }
  store.setSettings({ ...prevSettings, linkOverrides: nextOverrides });

  if (!uid) return;
  if (!override.leetcode && !override.tuf) {
    await updateA2zSettings(uid, { linkOverrides: nextOverrides });
  } else {
    await setA2zLinkOverride(uid, itemId, override);
  }
}

export async function recordA2zOpenedItem(
  uid: string | undefined,
  itemId: string
): Promise<void> {
  const store = useA2zStore.getState();
  const prevSettings = store.settings ?? {};
  if (prevSettings.lastOpenedItemId !== itemId) {
    store.setSettings({ ...prevSettings, lastOpenedItemId: itemId });
  }
  if (!uid) return;
  scheduleLastOpenedWrite(uid, itemId);
}

export async function syncA2zItemToDsaTracker(params: {
  uid: string | undefined;
  item: A2zItem;
  status: DsaStatus;
  weekId: string;
}): Promise<{ questionId: string; created: boolean; estimated: boolean; title: string } | null> {
  const { uid, item, status, weekId } = params;
  if (!uid) return null;

  const store = useA2zStore.getState();
  const roadmapStore = useRoadmapStore.getState();
  const section = A2Z_SHEET.sections.find((s) => s.id === item.sectionId);
  const resolved = resolveA2zItemLinks(item, store.settings?.linkOverrides?.[item.id]);
  const prevEntry = store.progressBySection[item.sectionId]?.items?.[item.id];
  const existingMatch = matchA2zToLeetcodeQuestion(
    item,
    resolved,
    roadmapStore.leetcode,
    prevEntry
  );

  const built = buildTrackerInputFromA2z({
    item,
    sectionTitle: section?.title ?? 'DSA',
    resolved,
    status,
    weekId,
    prevQuestion: existingMatch,
  });
  const { estimatedDifficulty, ...trackerPayload } = built;

  let questionId: string;
  let created = false;
  if (existingMatch) {
    questionId = existingMatch.id;
    await updateLeetCodeQuestion(uid, existingMatch.id, trackerPayload);
    roadmapStore.setLeetcode(
      roadmapStore.leetcode.map((q) =>
        q.id === existingMatch.id ? { ...q, ...trackerPayload } : q
      )
    );
  } else {
    created = true;
    questionId = await addLeetCodeQuestion(uid, trackerPayload);
    roadmapStore.setLeetcode([
      {
        id: questionId,
        ...trackerPayload,
        createdAt: new Date().toISOString(),
      },
      ...roadmapStore.leetcode,
    ]);
  }

  store.patchLocalItem(item.sectionId, item.id, { loggedQuestionId: questionId });
  await updateA2zItemProgress(uid, item.sectionId, item.id, {
    loggedQuestionId: questionId,
  });

  return {
    questionId,
    created,
    estimated: estimatedDifficulty,
    title: trackerPayload.title,
  };
}

export async function unlinkOrUpdateTrackerOnA2zUntick(params: {
  uid: string | undefined;
  item: A2zItem;
  action: 'keep' | 'revisit' | 'delete';
  linkedQuestion: LeetCodeQuestionDoc;
}): Promise<void> {
  const { uid, item, action, linkedQuestion } = params;
  if (!uid || action === 'keep') return;

  const roadmapStore = useRoadmapStore.getState();
  const a2zStore = useA2zStore.getState();

  if (action === 'revisit') {
    const nextSchedule = computeNextRevisionSchedule(
      linkedQuestion.revisitIntervalDays,
      'hard'
    );
    const updatedInput = {
      title: linkedQuestion.title,
      link: linkedQuestion.link,
      number: linkedQuestion.number,
      difficulty: linkedQuestion.difficulty,
      topicTags: linkedQuestion.topicTags,
      status: 'Revisit' as const,
      attempts: linkedQuestion.attempts,
      timeTakenMin: linkedQuestion.timeTakenMin,
      approachNotes: linkedQuestion.approachNotes,
      complexity: linkedQuestion.complexity,
      weekId: linkedQuestion.weekId,
      solvedAt: linkedQuestion.solvedAt,
      revisitNextAt: nextSchedule.nextDateKey,
      revisitIntervalDays: nextSchedule.nextIntervalDays,
    };
    await updateLeetCodeQuestion(uid, linkedQuestion.id, updatedInput);
    roadmapStore.setLeetcode(
      roadmapStore.leetcode.map((q) =>
        q.id === linkedQuestion.id ? { ...q, ...updatedInput } : q
      )
    );
    return;
  }

  // Delete from DSA tracker after explicit user confirmation
  await deleteLeetCodeQuestion(uid, linkedQuestion.id);
  roadmapStore.setLeetcode(
    roadmapStore.leetcode.filter((q) => q.id !== linkedQuestion.id)
  );
  a2zStore.patchLocalItem(item.sectionId, item.id, { loggedQuestionId: undefined });
  await updateA2zItemProgress(uid, item.sectionId, item.id, {
    clearLoggedQuestionId: true,
  });
}

export async function updateA2zAutoLogMode(
  uid: string | undefined,
  autoLogMode: A2zAutoLogMode
): Promise<void> {
  const store = useA2zStore.getState();
  const prev = store.settings ?? {};
  store.setSettings({ ...prev, autoLogMode });
  if (!uid) return;
  await updateA2zSettings(uid, { autoLogMode });
}

export async function updateA2zSyncFromTracker(
  uid: string | undefined,
  syncFromTracker: boolean
): Promise<void> {
  const store = useA2zStore.getState();
  const prev = store.settings ?? {};
  store.setSettings({ ...prev, syncFromTracker });
  if (!uid) return;
  await updateA2zSettings(uid, { syncFromTracker });
}

export async function updateA2zWeekMapOverrides(
  uid: string | undefined,
  weekMapOverrides: Record<string, string[]>
): Promise<void> {
  const store = useA2zStore.getState();
  const prev = store.settings ?? {};
  store.setSettings({ ...prev, weekMapOverrides });
  if (!uid) return;
  await updateA2zSettings(uid, { weekMapOverrides });
}

export async function resetA2zProgressAction(uid: string | undefined): Promise<number> {
  const store = useA2zStore.getState();
  store.setProgressBySection({});
  if (store.settings) {
    store.setSettings({ ...store.settings, lastOpenedItemId: '' });
  }
  if (!uid) return 0;
  return resetAllA2zProgress(uid);
}

/**
 * When `a2zSettings.syncFromTracker === true`, marks A2Z problems as done
 * whenever a matching LeetCode entry is Solved in the DSA tracker.
 */
export function useA2zReverseTrackerSync(
  uid: string | undefined,
  questions: LeetCodeQuestionDoc[],
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  settings: A2zSettingsDoc | null
): void {
  const syncedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!uid || !settings?.syncFromTracker || questions.length === 0) return;

    const toSync: Array<{ item: A2zItem; match: LeetCodeQuestionDoc }> = [];
    for (const section of A2Z_SHEET.sections) {
      const secDoc = progressBySection[section.id];
      for (const group of section.groups) {
        for (const item of group.items) {
          if (item.kind !== 'problem') continue;
          const entry = secDoc?.items?.[item.id];
          if (entry?.done) continue;
          const resolved = resolveA2zItemLinks(item, settings?.linkOverrides?.[item.id]);
          const match = findSolvedTrackerMatchForA2zItem(item, resolved, questions, entry);
          if (match) {
            const fingerprint = `${uid}:${item.id}:${match.id}`;
            if (!syncedKeysRef.current.has(fingerprint)) {
              syncedKeysRef.current.add(fingerprint);
              toSync.push({ item, match });
            }
          }
        }
      }
    }

    if (toSync.length === 0) return;
    const store = useA2zStore.getState();
    for (const { item, match } of toSync) {
      const doneAtIso = match.solvedAt
        ? `${match.solvedAt}T12:00:00.000Z`
        : new Date().toISOString();
      store.patchLocalItem(item.sectionId, item.id, {
        done: true,
        doneAt: doneAtIso,
        loggedQuestionId: match.id,
      });
      void updateA2zItemProgress(uid, item.sectionId, item.id, {
        done: true,
        doneAt: doneAtIso,
        loggedQuestionId: match.id,
      }).catch(() => {});
    }
  }, [progressBySection, questions, settings?.linkOverrides, settings?.syncFromTracker, uid]);
}
