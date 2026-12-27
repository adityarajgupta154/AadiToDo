// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-FOJQLDUIEH
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore';
import {
  BACKUP_SUBCOLLECTIONS,
  computeBackupImportPlan,
  runSafeBackupImport,
  validateRoadmapBackup,
  type BackupImportPlan,
  type BackupSubcollection,
  type ImportJournalRecord,
  type ImportProgress,
  type ImportStoreAdapter,
  type ImportWriteOp,
  type RoadmapBackupPayload,
  type SafeImportOptions,
} from '@/lib/backupImport';
import { getFirestoreDb } from '@/lib/firebaseDb';

export type {
  BackupImportPlan,
  ImportJournalRecord,
  ImportProgress,
  RoadmapBackupPayload,
  SafeImportOptions,
};
export { validateRoadmapBackup };

const MAX_BATCH_OPS = 400;

async function requireDb(): Promise<Firestore> {
  const firestore = await getFirestoreDb();
  if (!firestore) throw new Error('Firestore is not initialized.');
  return firestore;
}

async function commitOpsInChunks(
  firestore: Firestore,
  ops: Array<(batch: WriteBatch) => void>
): Promise<void> {
  for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
    const batch = writeBatch(firestore);
    for (const apply of ops.slice(i, i + MAX_BATCH_OPS)) {
      apply(batch);
    }
    await batch.commit();
  }
}

function createFirestoreImportAdapter(firestore: Firestore, uid: string): ImportStoreAdapter {
  const journalRef = doc(firestore, 'users', uid, 'meta', 'import');

  return {
    async listExistingIds() {
      const snaps = await Promise.all(
        BACKUP_SUBCOLLECTIONS.map((sub) => getDocs(collection(firestore, 'users', uid, sub)))
      );
      const out = {} as Record<BackupSubcollection, string[]>;
      BACKUP_SUBCOLLECTIONS.forEach((sub, idx) => {
        out[sub] = snaps[idx].docs.map((d) => d.id);
      });
      return out;
    },
    async commitChunk(ops: ImportWriteOp[]) {
      const batchOps = ops.map((op) => {
        if (op.kind === 'updateProfile') {
          const userRef = doc(firestore, 'users', uid);
          return (batch: WriteBatch) => batch.update(userRef, op.data);
        }
        const ref = doc(firestore, 'users', uid, op.subcollection, op.id);
        if (op.kind === 'set') {
          if (
            op.subcollection === 'a2zProgress' ||
            op.subcollection === 'a2zSettings' ||
            op.subcollection === 'a2zCustom'
          ) {
            return (batch: WriteBatch) => batch.set(ref, op.data, { merge: true });
          }
          return (batch: WriteBatch) => batch.set(ref, op.data);
        }
        return (batch: WriteBatch) => batch.delete(ref);
      });
      await commitOpsInChunks(firestore, batchOps);
    },
    async readJournal() {
      const snap = await getDoc(journalRef);
      if (!snap.exists()) return null;
      return snap.data() as ImportJournalRecord;
    },
    async writeJournal(journal: ImportJournalRecord) {
      await setDoc(journalRef, journal);
    },
  };
}

export async function getPendingImportJournal(uid: string): Promise<ImportJournalRecord | null> {
  const firestore = await getFirestoreDb();
  if (!firestore) return null;
  const adapter = createFirestoreImportAdapter(firestore, uid);
  return adapter.readJournal();
}

export async function previewUserBackupImport(
  uid: string,
  rawBackup: unknown
): Promise<{ backup: RoadmapBackupPayload; plan: BackupImportPlan }> {
  const db = await requireDb();
  const backup = validateRoadmapBackup(rawBackup);
  const adapter = createFirestoreImportAdapter(db, uid);
  const existingIds = await adapter.listExistingIds();
  return {
    backup,
    plan: computeBackupImportPlan(existingIds, backup),
  };
}

export async function importUserBackup(
  uid: string,
  rawBackup: unknown,
  options: SafeImportOptions = {}
): Promise<BackupImportPlan> {
  const db = await requireDb();
  const adapter = createFirestoreImportAdapter(db, uid);
  return runSafeBackupImport(adapter, rawBackup, options);
}
