// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5KQ5JAJ7TV
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeBackupImportPlan,
  runSafeBackupImport,
  validateRoadmapBackup,
} from '../src/lib/backupImport.ts';

function makeValidBackup(overrides = {}) {
  return {
    version: 1,
    exportedAt: '2026-12-08T10:00:00.000Z',
    profile: {
      startDate: '2026-01-01',
      dailyTargetHours: 3.5,
      theme: 'light',
    },
    weeks: [
      {
        id: 'w1',
        index: 1,
        month: 1,
        title: 'Week 1: Foundations',
        theme: 'Python',
        startDate: '2026-01-01',
        endDate: '2026-01-07',
        status: 'In Progress',
        reflection: '',
      },
    ],
    tasks: [
      {
        id: 't1',
        weekId: 'w1',
        title: 'Task 1',
        type: 'study',
        estMinutes: 60,
        order: 1,
        done: true,
        completedAt: '2026-12-08T09:00:00.000Z',
        notes: 'Finished',
        timeSpentMin: 45,
        resourceLink: '',
      },
      {
        id: 't2',
        weekId: 'w1',
        title: 'Task 2',
        type: 'practice',
        estMinutes: 45,
        order: 2,
        done: false,
        completedAt: null,
        notes: '',
        timeSpentMin: 0,
        resourceLink: '',
      },
    ],
    leetcode: [
      {
        id: 'q1',
        title: 'Two Sum',
        link: 'https://leetcode.com/problems/two-sum/',
        number: 1,
        difficulty: 'Easy',
        topicTags: ['Array'],
        status: 'Solved',
        attempts: 1,
        timeTakenMin: 12,
        approachNotes: 'Hash map',
        complexity: 'O(n)',
        weekId: 'w1',
        solvedAt: '2026-12-08',
        createdAt: '2026-12-08T09:00:00.000Z',
      },
    ],
    projects: [
      {
        id: 'p1',
        name: 'RAG App',
        description: 'Document search',
        techUsed: ['Python'],
        githubLink: '',
        liveLink: '',
        status: 'Not Started',
        milestones: [{ id: 'm1', title: 'Setup', done: false }],
        month: 3,
      },
    ],
    logs: [
      {
        date: '2026-12-08',
        hoursStudied: 3.5,
        focusArea: 'DSA',
        topicsDone: ['Arrays'],
        note: 'Solid day',
      },
    ],
    resources: [
      {
        id: 'r1',
        category: 'AI',
        title: 'Docs',
        url: 'https://example.com',
      },
    ],
    ...overrides,
  };
}

class MemoryImportAdapter {
  constructor(initial = {}) {
    this.store = {
      weeks: new Map(initial.weeks ?? []),
      tasks: new Map(initial.tasks ?? []),
      leetcode: new Map(initial.leetcode ?? []),
      projects: new Map(initial.projects ?? []),
      logs: new Map(initial.logs ?? []),
      resources: new Map(initial.resources ?? []),
    };
    this.profile = { startDate: '2025-12-01', dailyTargetHours: 2, theme: 'dark' };
    this.journal = null;
    this.committedOpsLog = [];
    this.failOnChunkCall = null;
    this.chunkCalls = 0;
  }

  async listExistingIds() {
    return {
      weeks: [...this.store.weeks.keys()],
      tasks: [...this.store.tasks.keys()],
      leetcode: [...this.store.leetcode.keys()],
      projects: [...this.store.projects.keys()],
      logs: [...this.store.logs.keys()],
      resources: [...this.store.resources.keys()],
    };
  }

  async commitChunk(ops) {
    this.chunkCalls += 1;
    if (this.failOnChunkCall !== null && this.chunkCalls >= this.failOnChunkCall) {
      throw new Error(`Simulated network failure on chunk ${this.chunkCalls}`);
    }
    this.committedOpsLog.push({ kinds: ops.map((o) => o.kind), count: ops.length });
    for (const op of ops) {
      if (op.kind === 'updateProfile') {
        this.profile = { ...this.profile, ...op.data };
      } else if (op.kind === 'set') {
        this.store[op.subcollection].set(op.id, op.data);
      } else if (op.kind === 'delete') {
        this.store[op.subcollection].delete(op.id);
      }
    }
  }

  async readJournal() {
    return this.journal;
  }

  async writeJournal(journal) {
    this.journal = { ...journal };
  }
}

describe('BUG-04 safe backup import', () => {
  it('rejects malformed or oversized backups before writing anything', () => {
    assert.throws(() => validateRoadmapBackup(null), /JSON object/);
    assert.throws(
      () => validateRoadmapBackup(makeValidBackup({ version: 0 })),
      /version must be between 1 and 100/
    );
    assert.throws(
      () =>
        validateRoadmapBackup(
          makeValidBackup({
            tasks: [
              {
                ...makeValidBackup().tasks[0],
                notes: 'x'.repeat(20001),
              },
            ],
          })
        ),
      /exceeds 20000/
    );
  });

  it('computes accurate diff counts and writes before deleting stale docs', async () => {
    const adapter = new MemoryImportAdapter({
      tasks: [
        ['t1', { title: 'Old Task 1' }],
        ['stale-task', { title: 'Should be deleted after writes' }],
      ],
      resources: [['stale-res', { category: 'Old', title: 'Old', url: 'https://old.test' }]],
    });
    const backup = makeValidBackup();
    const plan = computeBackupImportPlan(await adapter.listExistingIds(), backup);

    assert.equal(plan.removedCount, 2);
    assert.equal(plan.addedOrUpdatedCount, 8);

    await runSafeBackupImport(adapter, backup, {
      chunkSize: 3,
      sleep: async () => {},
    });

    const firstDeleteChunkIdx = adapter.committedOpsLog.findIndex((c) => c.kinds.includes('delete'));
    const lastWriteChunkIdx = adapter.committedOpsLog.reduce(
      (last, c, idx) => (c.kinds.some((k) => k !== 'delete') ? idx : last),
      -1
    );
    assert.ok(firstDeleteChunkIdx > lastWriteChunkIdx);
    assert.equal(adapter.store.tasks.has('stale-task'), false);
    assert.equal(adapter.store.tasks.has('t2'), true);
    assert.equal(adapter.journal?.status, 'completed');
  });

  it('preserves existing data on mid-chunk failure and resumes cleanly without data loss', async () => {
    const adapter = new MemoryImportAdapter({
      tasks: [
        ['t1', { title: 'Existing Task 1' }],
        ['stale-keep-until-done', { title: 'Must survive mid-import failure' }],
      ],
    });
    const backup = makeValidBackup();
    adapter.failOnChunkCall = 3;

    await assert.rejects(
      () =>
        runSafeBackupImport(adapter, backup, {
          chunkSize: 2,
          maxRetries: 2,
          sleep: async () => {},
        }),
      /Simulated network failure/
    );

    assert.equal(adapter.store.tasks.has('stale-keep-until-done'), true);
    assert.equal(adapter.journal?.status, 'in_progress');
    assert.equal(adapter.journal?.writtenDocs, 4);
    assert.equal(adapter.journal?.deletedDocs, 0);

    adapter.failOnChunkCall = null;
    adapter.chunkCalls = 0;

    await runSafeBackupImport(adapter, backup, {
      resume: true,
      chunkSize: 2,
      sleep: async () => {},
    });

    assert.equal(adapter.journal?.status, 'completed');
    assert.equal(adapter.journal?.writtenDocs, 8);
    assert.equal(adapter.journal?.deletedDocs, 1);
    assert.equal(adapter.store.tasks.has('stale-keep-until-done'), false);
    assert.equal(adapter.store.tasks.has('t2'), true);
    assert.equal(adapter.store.resources.get('r1')?.title, 'Docs');
  });
});
