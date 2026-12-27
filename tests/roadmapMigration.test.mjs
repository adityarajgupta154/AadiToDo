// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LHHSSZ4WMV
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

function createMemoryMigrationHarness({
  initialVersion = 2,
  initialWeeks = [],
  initialTasks = [],
  initialLogs = [],
  initialQuestions = [],
  initialQuizAttempts = [],
  initialQuizStats = [],
  initialQuizCache = [],
  initialJournal = null,
  failOnBatchNumber = null,
} = {}) {
  const weeks = new Map(initialWeeks.map((w) => [w.id, { ...w }]));
  const tasks = new Map(initialTasks.map((t) => [t.id, { ...t }]));
  const logs = new Map(initialLogs.map((l) => [l.date, { ...l }]));
  const questions = new Map(initialQuestions.map((q) => [q.id, { ...q }]));
  const quizAttempts = new Map(initialQuizAttempts.map((a) => [a.id, { ...a }]));
  const quizStats = new Map(initialQuizStats.map((s) => [s.topicId, { ...s }]));
  const quizCache = new Map(initialQuizCache.map((c) => [c.id, { ...c }]));
  let roadmapVersion = initialVersion;
  let journal = initialJournal ? { ...initialJournal } : null;
  let batchCommits = 0;

  const adapter = {
    async readState() {
      return {
        previousVersion: roadmapVersion,
        existingWeeks: Array.from(weeks.values()).map((w) => ({ ...w })),
        existingTasks: Array.from(tasks.values()).map((t) => ({ ...t })),
        existingLogs: Array.from(logs.values()).map((l) => ({ ...l })),
        existingQuestions: Array.from(questions.values()).map((q) => ({ ...q })),
        existingQuizAttempts: Array.from(quizAttempts.values()).map((a) => ({ ...a })),
        existingQuizStats: Array.from(quizStats.values()).map((s) => ({ ...s })),
        existingQuizCache: Array.from(quizCache.values()).map((c) => ({ ...c })),
        existingJournal: journal ? { ...journal } : null,
      };
    },
    async commitBatch(ops) {
      batchCommits += 1;
      if (failOnBatchNumber !== null && batchCommits === failOnBatchNumber) {
        throw new Error(`Simulated failure at batch #${batchCommits}`);
      }
      for (const op of ops) {
        if (op.kind === 'setTask') {
          if (op.mergeFalseOnly && tasks.has(op.id)) continue;
          tasks.set(op.id, { id: op.id, ...op.data });
        } else if (op.kind === 'updateTask') {
          const cur = tasks.get(op.id);
          if (!cur) throw new Error(`Missing task ${op.id}`);
          tasks.set(op.id, { ...cur, ...op.patch });
        } else if (op.kind === 'deleteTask') {
          tasks.delete(op.id);
        } else if (op.kind === 'setWeek') {
          weeks.set(op.id, { id: op.id, ...op.data });
        } else if (op.kind === 'updateWeek') {
          const cur = weeks.get(op.id);
          if (!cur) throw new Error(`Missing week ${op.id}`);
          weeks.set(op.id, { ...cur, ...op.patch });
        } else if (op.kind === 'deleteQuizAttempt') {
          quizAttempts.delete(op.id);
        } else if (op.kind === 'deleteQuizStat') {
          quizStats.delete(op.id);
        } else if (op.kind === 'deleteQuizCache') {
          quizCache.delete(op.id);
        } else if (op.kind === 'setLogMarker') {
          logs.set(op.dateKey, { id: op.dateKey, ...op.data });
        }
      }
    },
    async writeJournal(nextJournal) {
      journal = { ...nextJournal };
    },
    async setUserRoadmapVersion(nextVersion) {
      roadmapVersion = nextVersion;
    },
  };

  return {
    adapter,
    setFailOnBatch(n) {
      failOnBatchNumber = n;
      batchCommits = 0;
    },
    snapshot() {
      return {
        roadmapVersion,
        journal: journal ? { ...journal } : null,
        weeks: Array.from(weeks.values()),
        tasks: Array.from(tasks.values()),
        logs: Array.from(logs.values()),
        questions: Array.from(questions.values()),
        quizAttempts: Array.from(quizAttempts.values()),
        quizStats: Array.from(quizStats.values()),
        quizCache: Array.from(quizCache.values()),
      };
    },
  };
}

describe('Task R1 — v3 Safe JavaScript-Removal Migration', () => {
  let vite;
  let ROADMAP_VERSION;
  let SEED_TASKS;
  let SEED_WEEKS;
  let needsRoadmapMigration;
  let planRoadmapMigration;
  let runRoadmapMigrationWithAdapter;
  let toFirestoreLogMarkerPayload;
  let toIsoTimestampString;
  let buildActivityMap;
  let computeStreaks;
  let computeOverallProgress;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    ({ ROADMAP_VERSION, SEED_TASKS, SEED_WEEKS } = await vite.ssrLoadModule('/src/data/roadmap.ts'));
    ({
      needsRoadmapMigration,
      planRoadmapMigration,
      runRoadmapMigrationWithAdapter,
      toFirestoreLogMarkerPayload,
      toIsoTimestampString,
    } = await vite.ssrLoadModule('/src/lib/roadmapMigration.ts'));
    ({ buildActivityMap, computeStreaks } = await vite.ssrLoadModule('/src/utils/studyStats.ts'));
    ({ computeOverallProgress } = await vite.ssrLoadModule('/src/utils/progress.ts'));
  });

  after(async () => {
    await vite?.close();
  });

  it('has zero JS tasks or js track values in the current seed data', () => {
    assert.equal(ROADMAP_VERSION, 6);
    assert.equal(SEED_TASKS.some((t) => /^w\d+-js-\d+/i.test(t.id)), false);
    assert.equal(SEED_TASKS.some((t) => t.track === 'js'), false);
    assert.equal(SEED_TASKS.some((t) => /\b(javascript|vanilla js)\b/i.test(t.title)), false);
  });

  it('removes JS tasks & quizzes, preserves non-JS progress, protects streak on JS-only days, and prompts for custom JS tasks', async () => {
    const today = new Date('2026-12-25T12:00:00.000Z');
    const initialTasks = [
      // Surviving Java task done on 2026-12-25
      {
        id: 'w1-t1',
        weekId: 'w1',
        title: 'Java: study variables, primitive data types, and operators',
        type: 'study',
        estMinutes: 90,
        order: 1,
        done: true,
        completedAt: '2026-12-25T09:00:00.000Z',
        notes: 'Keep my Java notes!',
        timeSpentMin: 45,
        resourceLink: '',
        track: 'java',
      },
      // Mixed w1-t6 untouched
      {
        id: 'w1-t6',
        weekId: 'w1',
        title: 'Sunday revision & 45-min Java + JS syntax & loops mock quiz',
        type: 'revise',
        estMinutes: 90,
        order: 6,
        done: false,
        completedAt: null,
        notes: '',
        timeSpentMin: 0,
        resourceLink: '',
        track: 'general',
      },
      // Completed JS task that is the ONLY activity on 2026-12-24!
      {
        id: 'w1-js-01',
        weekId: 'w1',
        title: 'JS: variables & ===',
        type: 'study',
        estMinutes: 60,
        order: 2,
        done: true,
        completedAt: '2026-12-24T10:00:00.000Z',
        notes: 'JS notes',
        timeSpentMin: 30,
        resourceLink: '',
        track: 'js',
      },
      // Custom task mentioning JavaScript -> must NOT be silently deleted!
      {
        id: 'custom-js-note',
        weekId: 'w1',
        title: 'My custom JavaScript interview note',
        type: 'study',
        estMinutes: 30,
        order: 99,
        done: false,
        completedAt: null,
        notes: 'Personal note',
        timeSpentMin: 0,
        resourceLink: '',
        isCustom: true,
      },
    ];

    const initialQuizAttempts = [
      {
        id: 'qa-js-1',
        language: 'javascript',
        topicId: 'js-closures',
        topicName: 'Closures',
        difficulty: 'mixed',
        startedAt: '2026-12-24T08:00:00.000Z',
        finishedAt: '2026-12-24T08:15:00.000Z',
        score: 4,
        total: 5,
        questionIds: [],
        answers: [],
        xpEarned: 20,
        durationSec: 120,
        source: 'bank',
      },
      {
        id: 'qa-java-1',
        language: 'java',
        topicId: 'java-loops',
        topicName: 'Loops',
        difficulty: 'mixed',
        startedAt: '2026-12-25T08:00:00.000Z',
        finishedAt: '2026-12-25T08:10:00.000Z',
        score: 5,
        total: 5,
        questionIds: [],
        answers: [],
        xpEarned: 35,
        durationSec: 90,
        source: 'bank',
      },
    ];

    const initialQuizStats = [
      { id: 'js-closures', topicId: 'js-closures', language: 'javascript', topicName: 'Closures', attempts: 1, bestScore: 4, lastScore: 4, masteryLevel: 'developing', wrongQuestionIds: [], lastAttemptAt: '2026-12-23T10:15:00.000Z' },
      { id: 'java-loops', topicId: 'java-loops', language: 'java', topicName: 'Loops', attempts: 1, bestScore: 5, lastScore: 5, masteryLevel: 'mastered', wrongQuestionIds: [], lastAttemptAt: '2026-12-25T08:10:00.000Z' },
    ];

    const initialQuizCache = [
      { id: 'javascript__streams__mixed__abcd1234', language: 'javascript' },
      { id: 'java__generics__mixed__efgh5678', language: 'java' },
    ];

    const harness = createMemoryMigrationHarness({
      initialVersion: 2,
      initialWeeks: SEED_WEEKS.map((w) => ({
        ...w,
        title: w.id === 'w1' ? 'Week 1: Java + JS Basics & Control Flow' : w.title,
        theme: w.id === 'w1' ? 'Java & JS fundamentals, conditionals, loops & starter DSA' : w.theme,
        startDate: '2026-12-21',
        endDate: '2026-12-27',
        status: 'In Progress',
        reflection: '',
      })),
      initialTasks,
      initialQuizAttempts,
      initialQuizStats,
      initialQuizCache,
    });

    assert.equal(needsRoadmapMigration({ roadmapVersion: 2 }, initialTasks), true);

    // Streak BEFORE migration (2026-12-24 JS task + 2026-12-25 Java task = 2 days)
    const beforeActivity = buildActivityMap(initialTasks, [], []);
    const beforeStreaks = computeStreaks(beforeActivity, today);
    assert.equal(beforeStreaks.currentStreak, 2);

    const preview = planRoadmapMigration({
      startDate: '2026-12-21',
      previousVersion: 2,
      existingWeeks: harness.snapshot().weeks,
      existingTasks: initialTasks,
      existingQuizAttempts: initialQuizAttempts,
      existingQuizStats: initialQuizStats,
      existingQuizCache: initialQuizCache,
    });
    assert.equal(preview.suspiciousCustomTasks.length, 1);
    assert.equal(preview.suspiciousCustomTasks[0].id, 'custom-js-note');
    assert.equal(preview.deletedJsCompletedCount, 1);
    assert.equal(preview.deletedJsNotesCount, 1);
    assert.ok(preview.preservedActivityDates.includes('2026-12-24'));
    assert.equal(preview.preservedActivityDates.includes('2026-12-25'), false);

    // Run migration WITHOUT ticking the suspicious custom task
    const res1 = await runRoadmapMigrationWithAdapter('2026-12-21', harness.adapter);
    assert.equal(res1.migrated, true);
    const snap = harness.snapshot();
    assert.equal(snap.roadmapVersion, 6);
    assert.equal(snap.tasks.some((t) => t.id === 'w1-js-01'), false);
    assert.ok(snap.tasks.some((t) => t.id === 'custom-js-note'), 'Custom JS task preserved when unchecked');
    const javaTask = snap.tasks.find((t) => t.id === 'w1-t1');
    assert.equal(javaTask?.done, true);
    assert.equal(javaTask?.notes, 'Keep my Java notes!');
    assert.equal(snap.tasks.find((t) => t.id === 'w1-t6')?.title.includes('Java + JS'), false);
    assert.equal(snap.quizAttempts.length, 1);
    assert.equal(snap.quizAttempts[0].language, 'java');
    assert.equal(snap.quizStats.length, 1);
    assert.equal(snap.quizStats[0].topicId, 'java-loops');
    assert.equal(snap.quizCache.length, 1);
    assert.equal(snap.quizCache[0].language, 'java');

    // Streak AFTER migration must remain IDENTICAL (2026-12-24 log marker + 2026-12-25 Java task)!
    const afterActivity = buildActivityMap(snap.tasks, snap.questions, snap.logs);
    const afterStreaks = computeStreaks(afterActivity, today);
    assert.equal(afterStreaks.currentStreak, beforeStreaks.currentStreak);
    assert.equal(afterStreaks.longestStreak, beforeStreaks.longestStreak);

    // Re-running migration is a strict no-op (idempotent)
    const res2 = await runRoadmapMigrationWithAdapter('2026-12-21', harness.adapter);
    assert.equal(res2.migrated, false);
    assert.equal(res2.plan.ops.length, 0);

    // Overall progress recomputes accurately over non-JS tasks
    const prog = computeOverallProgress(snap.tasks);
    assert.equal(prog.done, 1);
    assert.equal(prog.total, snap.tasks.length);
  });

  it('recovers cleanly on simulated mid-batch failure without bumping roadmapVersion early', async () => {
    const harness = createMemoryMigrationHarness({
      initialVersion: 2,
      initialWeeks: SEED_WEEKS.map((w) => ({
        ...w,
        startDate: '2026-12-21',
        endDate: '2026-12-27',
        status: 'Upcoming',
        reflection: '',
      })),
      initialTasks: [
        {
          id: 'w1-js-01',
          weekId: 'w1',
          title: 'JS: setup',
          type: 'study',
          estMinutes: 60,
          order: 1,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          resourceLink: '',
          track: 'js',
        },
        {
          id: 'w1-t1',
          weekId: 'w1',
          title: 'Java: setup',
          type: 'study',
          estMinutes: 60,
          order: 2,
          done: true,
          completedAt: '2026-12-25T10:00:00.000Z',
          notes: 'Safe!',
          timeSpentMin: 30,
          resourceLink: '',
          track: 'java',
        },
      ],
      failOnBatchNumber: 2,
    });

    await assert.rejects(() =>
      runRoadmapMigrationWithAdapter('2026-12-21', harness.adapter, { batchSize: 10 })
    );
    assert.equal(harness.snapshot().roadmapVersion, 2);
    assert.equal(harness.snapshot().journal?.status, 'failed');

    // Resume succeeds cleanly
    harness.setFailOnBatch(null);
    const resumed = await runRoadmapMigrationWithAdapter('2026-12-21', harness.adapter, {
      batchSize: 10,
    });
    assert.equal(resumed.migrated, true);
    assert.equal(harness.snapshot().roadmapVersion, 6);
    assert.equal(harness.snapshot().journal?.status, 'completed');
    assert.equal(harness.snapshot().tasks.some((t) => t.id === 'w1-js-01'), false);
    assert.equal(harness.snapshot().tasks.find((t) => t.id === 'w1-t1')?.notes, 'Safe!');
  });

  it('strips forbidden date field from log markers and parses Firestore Timestamp completedAt', () => {
    const payload = toFirestoreLogMarkerPayload({
      date: '2026-12-13',
      hoursStudied: 0.25,
      focusArea: 'Preserved study activity',
      topicsDone: [],
      mood: '',
      note: 'Preserved',
    });
    assert.equal('date' in payload, false);
    assert.deepEqual(Object.keys(payload).sort(), [
      'focusArea',
      'hoursStudied',
      'mood',
      'note',
      'topicsDone',
    ]);

    const ts = { toDate: () => new Date('2026-12-13T16:38:26.357Z') };
    assert.equal(toIsoTimestampString(ts), '2026-12-13T16:38:26.357Z');
    assert.equal(toIsoTimestampString('2026-12-14T10:00:00.000Z'), '2026-12-14T10:00:00.000Z');
    assert.equal(toIsoTimestampString(null), null);
  });
});
