// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IZI7MCAAD4
import { useEffect } from 'react';
import { create } from 'zustand';
import type { A2zProgressSectionDoc, A2zSettingsDoc } from '@/data/a2z/types';
import { useAuth } from '@/features/auth/useAuth';
import { subscribeA2zProgress, subscribeA2zSettings } from '@/lib/firestoreService';

export interface A2zUndoBanner {
  id: number;
  sectionId: string;
  itemId: string;
  title: string;
  prevDone: boolean;
  prevDoneAt: unknown;
}

interface A2zStoreState {
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>;
  settings: A2zSettingsDoc | null;
  loading: boolean;
  error: string | null;
  syncedUid: string | null;
  undoBanner: A2zUndoBanner | null;

  setProgressBySection: (map: Record<string, A2zProgressSectionDoc | undefined>) => void;
  patchLocalItem: (sectionId: string, itemId: string, patch: Record<string, unknown> | null) => void;
  setSettings: (settings: A2zSettingsDoc | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSyncedUid: (uid: string | null) => void;
  showUndoBanner: (banner: Omit<A2zUndoBanner, 'id'>) => void;
  dismissUndoBanner: () => void;
  resetAll: () => void;
}

let undoTimerId: number | null = null;

export const useA2zStore = create<A2zStoreState>((set) => ({
  progressBySection: {},
  settings: null,
  loading: false,
  error: null,
  syncedUid: null,
  undoBanner: null,

  setProgressBySection: (progressBySection) => set({ progressBySection, loading: false }),

  patchLocalItem: (sectionId, itemId, patch) =>
    set((state) => {
      const prevSection = state.progressBySection[sectionId] ?? { items: {} };
      const nextItems = { ...(prevSection.items ?? {}) };
      if (patch === null) {
        delete nextItems[itemId];
      } else {
        const existing = nextItems[itemId] ?? { done: false };
        nextItems[itemId] = { ...existing, ...patch } as typeof existing;
      }
      return {
        progressBySection: {
          ...state.progressBySection,
          [sectionId]: {
            ...prevSection,
            updatedAt: new Date().toISOString(),
            items: nextItems,
          },
        },
      };
    }),

  setSettings: (settings) => set({ settings }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setSyncedUid: (syncedUid) => set({ syncedUid }),

  showUndoBanner: (banner) => {
    if (undoTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerId);
    }
    const id = Date.now() + Math.random();
    set({ undoBanner: { ...banner, id } });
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

  resetAll: () =>
    set({
      progressBySection: {},
      settings: null,
      loading: false,
      error: null,
      syncedUid: null,
      undoBanner: null,
    }),
}));

let activeSubscriberCount = 0;
let activeUid: string | null = null;
let unsubProgress: (() => void) | null = null;
let unsubSettings: (() => void) | null = null;

function stopSharedListeners() {
  unsubProgress?.();
  unsubSettings?.();
  unsubProgress = null;
  unsubSettings = null;
  activeUid = null;
}

export function getActiveA2zListenerCount(): number {
  return (unsubProgress ? 1 : 0) + (unsubSettings ? 1 : 0);
}

/**
 * Starts the reference-counted singleton Firestore listener without subscribing
 * the calling React component to every store update.
 */
export function useA2zSyncEffect(deferMs = 0): void {
  const { user } = useAuth();

  useEffect(() => {
    const uid = user?.uid ?? null;
    if (!uid) {
      stopSharedListeners();
      useA2zStore.getState().resetAll();
      return;
    }

    activeSubscriberCount += 1;
    let timerId: number | null = null;

    const ensureStarted = () => {
      if (activeUid === uid && unsubProgress && unsubSettings) return;
      stopSharedListeners();
      activeUid = uid;
      const store = useA2zStore.getState();
      if (store.syncedUid !== uid) {
        store.setLoading(true);
        store.setSyncedUid(uid);
      }

      const onErr = (err: Error) => {
        useA2zStore.getState().setError(err.message);
        useA2zStore.getState().setLoading(false);
      };

      unsubProgress = subscribeA2zProgress(
        uid,
        (map) => {
          useA2zStore.getState().setProgressBySection(map);
          useA2zStore.getState().setError(null);
        },
        onErr
      );
      unsubSettings = subscribeA2zSettings(
        uid,
        (settingsDoc) => {
          useA2zStore.getState().setSettings(settingsDoc);
        },
        onErr
      );
    };

    if (deferMs > 0 && !unsubProgress) {
      timerId = window.setTimeout(ensureStarted, deferMs);
    } else {
      ensureStarted();
    }

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      activeSubscriberCount = Math.max(0, activeSubscriberCount - 1);
      if (activeSubscriberCount === 0) {
        stopSharedListeners();
      }
    };
  }, [deferMs, user?.uid]);
}

/**
 * Reference-counted singleton Firestore listener + full store hook for consumers
 * that read reactive progress/settings state.
 */
export function useA2zSync(deferMs = 0) {
  useA2zSyncEffect(deferMs);
  return useA2zStore();
}
