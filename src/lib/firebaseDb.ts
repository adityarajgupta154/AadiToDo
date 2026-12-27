// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4TNY3JX72Z
import type { Firestore } from 'firebase/firestore';
import { getFirebaseApp, isFirebaseConfigured } from './firebase';

let dbPromise: Promise<Firestore | null> | null = null;

export async function getFirestoreDb(): Promise<Firestore | null> {
  if (!isFirebaseConfigured) return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      const app = await getFirebaseApp();
      if (!app) return null;
      const {
        getFirestore,
        initializeFirestore,
        persistentLocalCache,
        persistentMultipleTabManager,
      } = await import('firebase/firestore');
      try {
        return initializeFirestore(app, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        });
      } catch {
        return getFirestore(app);
      }
    })();
  }
  return dbPromise;
}
