// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OQXD7JW57F
import { create } from 'zustand';
import type {
  A2zCustomGroup,
  A2zCustomItem,
  A2zCustomSectionDoc,
} from '@/data/a2z/types';
import {
  getAllA2zCustomSections,
  subscribeA2zCustomSection,
} from '@/lib/firestoreService';

export interface A2zCustomUndoBanner {
  id: number;
  kind: 'added' | 'deleted';
  item: A2zCustomItem;
}

interface A2zCustomStoreState {
  customBySection: Record<string, A2zCustomSectionDoc | undefined>;
  loadedAllForUid: string | null;
  loadingAll: boolean;
  undoBanner: A2zCustomUndoBanner | null;
  error: string | null;

  setSectionDoc: (sectionId: string, doc: A2zCustomSectionDoc) => void;
  setAllSections: (uid: string, map: Record<string, A2zCustomSectionDoc>) => void;
  upsertLocalItem: (item: A2zCustomItem) => void;
  removeLocalItem: (sectionId: string, itemId: string) => void;
  upsertLocalGroup: (sectionId: string, group: A2zCustomGroup) => void;
  showUndoBanner: (kind: 'added' | 'deleted', item: A2zCustomItem) => void;
  dismissUndoBanner: () => void;
  setLoadingAll: (loading: boolean) => void;
  setError: (error: string | null) => void;
  resetAll: () => void;
}

let undoTimerId: number | null = null;

export const useA2zCustomStore = create<A2zCustomStoreState>((set) => ({
  customBySection: {},
  loadedAllForUid: null,
  loadingAll: false,
  undoBanner: null,
  error: null,

  setSectionDoc: (sectionId, doc) =>
    set((s) => ({
      customBySection: { ...s.customBySection, [sectionId]: doc },
    })),

  setAllSections: (uid, map) =>
    set((s) => ({
      customBySection: { ...s.customBySection, ...map },
      loadedAllForUid: uid,
      loadingAll: false,
    })),

  upsertLocalItem: (item) =>
    set((s) => {
      const prev = s.customBySection[item.sectionId] ?? { items: {}, groups: {} };
      return {
        customBySection: {
          ...s.customBySection,
          [item.sectionId]: {
            ...prev,
            updatedAt: new Date().toISOString(),
            items: { ...(prev.items ?? {}), [item.id]: item },
          },
        },
      };
    }),

  removeLocalItem: (sectionId, itemId) =>
    set((s) => {
      const prev = s.customBySection[sectionId];
      if (!prev?.items || !(itemId in prev.items)) return s;
      const nextItems = { ...prev.items };
      delete nextItems[itemId];
      return {
        customBySection: {
          ...s.customBySection,
          [sectionId]: {
            ...prev,
            updatedAt: new Date().toISOString(),
            items: nextItems,
          },
        },
      };
    }),

  upsertLocalGroup: (sectionId, group) =>
    set((s) => {
      const prev = s.customBySection[sectionId] ?? { items: {}, groups: {} };
      return {
        customBySection: {
          ...s.customBySection,
          [sectionId]: {
            ...prev,
            updatedAt: new Date().toISOString(),
            groups: { ...(prev.groups ?? {}), [group.id]: group },
          },
        },
      };
    }),

  showUndoBanner: (kind, item) => {
    if (undoTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerId);
    }
    const id = Date.now() + Math.random();
    set({ undoBanner: { id, kind, item } });
    if (typeof window !== 'undefined') {
      undoTimerId = window.setTimeout(() => {
        set((s) => (s.undoBanner?.id === id ? { undoBanner: null } : s));
      }, 5000);
    }
  },

  dismissUndoBanner: () => {
    if (undoTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerId);
      undoTimerId = null;
    }
    set({ undoBanner: null });
  },

  setLoadingAll: (loadingAll) => set({ loadingAll }),
  setError: (error) => set({ error }),
  resetAll: () => {
    stopAllCustomSectionListeners();
    set({
      customBySection: {},
      loadedAllForUid: null,
      loadingAll: false,
      undoBanner: null,
      error: null,
    });
  },
}));

// === Lazy Per-Section Listener Registry ===
const activeUnsubs = new Map<string, () => void>();
const refCounts = new Map<string, number>();
let boundUid: string | null = null;

export function getActiveCustomListenerCount(): number {
  return activeUnsubs.size;
}

export function stopAllCustomSectionListeners(): void {
  for (const unsub of activeUnsubs.values()) {
    unsub();
  }
  activeUnsubs.clear();
  refCounts.clear();
  boundUid = null;
}

export function retainCustomSectionListener(uid: string | undefined, sectionId: string): void {
  if (!uid || !sectionId) return;
  if (boundUid !== uid) {
    stopAllCustomSectionListeners();
    boundUid = uid;
  }
  const prevCount = refCounts.get(sectionId) ?? 0;
  refCounts.set(sectionId, prevCount + 1);
  if (activeUnsubs.has(sectionId)) return;

  const unsub = subscribeA2zCustomSection(
    uid,
    sectionId,
    (doc) => {
      if (doc) {
        useA2zCustomStore.getState().setSectionDoc(sectionId, doc);
      }
    },
    (err) => {
      useA2zCustomStore.getState().setError(err.message);
    }
  );
  activeUnsubs.set(sectionId, unsub);
}

export function releaseCustomSectionListener(sectionId: string): void {
  const prevCount = refCounts.get(sectionId) ?? 0;
  if (prevCount <= 1) {
    refCounts.delete(sectionId);
    const unsub = activeUnsubs.get(sectionId);
    unsub?.();
    activeUnsubs.delete(sectionId);
  } else {
    refCounts.set(sectionId, prevCount - 1);
  }
}

export async function loadAllCustomSectionsOnce(
  uid: string | undefined,
  force = false
): Promise<Record<string, A2zCustomSectionDoc>> {
  const store = useA2zCustomStore.getState();
  if (!uid) return store.customBySection as Record<string, A2zCustomSectionDoc>;
  if (!force && store.loadedAllForUid === uid) {
    return store.customBySection as Record<string, A2zCustomSectionDoc>;
  }
  store.setLoadingAll(true);
  try {
    const map = await getAllA2zCustomSections(uid);
    useA2zCustomStore.getState().setAllSections(uid, map);
    return map;
  } catch (err) {
    useA2zCustomStore.getState().setError((err as Error).message);
    useA2zCustomStore.getState().setLoadingAll(false);
    return store.customBySection as Record<string, A2zCustomSectionDoc>;
  }
}
