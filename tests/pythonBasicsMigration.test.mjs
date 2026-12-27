// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-KDJGTB5CUI
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

const EXPECTED_NEW_PY_TASKS = [
  {
    id: 'w2-py-01',
    weekId: 'w2',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 7,
    title:
      'Python: install Python 3 + VS Code, run first script & REPL, Python vs Java (dynamic typing, indentation, no semicolons)',
  },
  {
    id: 'w2-py-02',
    weekId: 'w2',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 8,
    title:
      'Python: variables, data types (int/float/str/bool), type conversion, input() & print() with f-strings',
  },
  {
    id: 'w2-py-03',
    weekId: 'w2',
    type: 'practice',
    estMinutes: 60,
    track: 'python',
    order: 9,
    title:
      'Python: operators (arithmetic, comparison, logical, //, %, **) + write 5 small programs (calculator, even/odd, swap, simple interest, area)',
  },
  {
    id: 'w2-py-04',
    weekId: 'w2',
    type: 'revise',
    estMinutes: 30,
    track: 'python',
    order: 10,
    title:
      'Python: make a Java vs Python syntax cheat-sheet (types, printing, input, operators)',
  },
  {
    id: 'w3-py-01',
    weekId: 'w3',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 7,
    title: 'Python: if/elif/else, nested conditions, truthy/falsy values',
  },
  {
    id: 'w3-py-02',
    weekId: 'w3',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 8,
    title: 'Python: for (range) & while loops, break/continue, nested loops',
  },
  {
    id: 'w3-py-03',
    weekId: 'w3',
    type: 'practice',
    estMinutes: 60,
    track: 'python',
    order: 9,
    title:
      'Python: solve 6 programs (table, factorial, prime check, fibonacci, reverse a number, star pattern)',
  },
  {
    id: 'w3-py-04',
    weekId: 'w3',
    type: 'study',
    estMinutes: 30,
    track: 'python',
    order: 10,
    title:
      'Python: functions (def, parameters, default arguments, return values, scope basics)',
  },
  {
    id: 'w4-py-01',
    weekId: 'w4',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 5,
    title:
      'Python: strings (indexing, slicing, common methods, f-strings) + palindrome/anagram check',
  },
  {
    id: 'w4-py-02',
    weekId: 'w4',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 6,
    title:
      'Python: lists & tuples basics (indexing, append/pop/sort, slicing, loops over lists)',
  },
  {
    id: 'w4-py-03',
    weekId: 'w4',
    type: 'study',
    estMinutes: 45,
    track: 'python',
    order: 7,
    title:
      'Python: dictionaries & sets basics (add/update/delete, iterate, frequency count, set operations)',
  },
  {
    id: 'w4-py-04',
    weekId: 'w4',
    type: 'practice',
    estMinutes: 45,
    track: 'python',
    order: 8,
    title:
      'Python: mini programs (word counter, contact book with dict, unique elements, list statistics)',
  },
];

function createMemoryHarness({
  initialVersion = 3,
  initialWeeks = [],
  initialTasks = [],
  initialJournal = null,
  failOnBatchNumber = null,
} = {}) {
  const weeks = new Map(initialWeeks.map((w) => [w.id, { ...w }]));
  const tasks = new Map(initialTasks.map((t) => [t.id, { ...t }]));
  let roadmapVersion = initialVersion;
  let journal = initialJournal ? { ...initialJournal } : null;
  let batchCommits = 0;

  const adapter = {
    async readState() {
      return {
        previousVersion: roadmapVersion,
        existingWeeks: Array.from(weeks.values()).map((w) => ({ ...w })),
        existingTasks: Array.from(tasks.values()).map((t) => ({ ...t })),
        existingJournal: journal ? { ...journal } : null,
      };
    },
    async commitBatch(ops) {
      batchCommits += 1;
      if (failOnBatchNumber !== null && batchCommits === failOnBatchNumber) {
        throw new Error(`Simulated failure on batch #${batchCommits}`);
      }
      for (const op of ops) {
        if (op.kind !== 'setTask') {
          throw new Error(`Additive PY1 migration attempted non-setTask op: ${op.kind}`);
        }
        if (op.mergeFalseOnly && tasks.has(op.id)) continue;
        tasks.set(op.id, { id: op.id, ...op.data });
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
      };
    },
  };
}

describe('Task PY1 — Strict No-Change Guard & Additive Python Basics Migration (v4)', () => {
  let vite;
  let roadmapMod;
  let migrationMod;
  let dailyBriefingMod;
  let dailyPlanMod;
  let studyStatsMod;
  let preSnapshot;

  before(async () => {
    preSnapshot = JSON.parse(
      fs.readFileSync('tests/fixtures/pre-py1-roadmap-snapshot.json', 'utf8')
    );
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    roadmapMod = await vite.ssrLoadModule('/src/data/roadmap.ts');
    migrationMod = await vite.ssrLoadModule('/src/lib/roadmapMigration.ts');
    dailyBriefingMod = await vite.ssrLoadModule('/src/data/dailyBriefing.ts');
    dailyPlanMod = await vite.ssrLoadModule('/src/utils/dailyPlan.ts');
    studyStatsMod = await vite.ssrLoadModule('/src/utils/studyStats.ts');
  });

  after(async () => {
    await vite?.close();
  });

  it('keeps EVERY pre-existing non-replaced seed task, week, month, timetable, goal strip, and header byte-for-byte identical', () => {
    assert.ok(roadmapMod.ROADMAP_VERSION >= preSnapshot.ROADMAP_VERSION + 1);
    assert.deepEqual(roadmapMod.HEADER_TEXTS, preSnapshot.HEADER_TEXTS);
    assert.deepEqual(roadmapMod.GOAL_STRIP, preSnapshot.GOAL_STRIP);
    assert.deepEqual(roadmapMod.WEEKLY_TIMETABLE, preSnapshot.WEEKLY_TIMETABLE);
    assert.deepEqual(roadmapMod.SEED_MONTHS, preSnapshot.SEED_MONTHS);
    assert.deepEqual(roadmapMod.SEED_WEEKS, preSnapshot.SEED_WEEKS);

    const oldIds = new Set(preSnapshot.SEED_TASKS.map((t) => t.id));
    const newTaskMap = new Map(roadmapMod.SEED_TASKS.map((t) => [t.id, t]));
    const pl1Replaced = roadmapMod.PL1_REPLACED_SEED_IDS ?? new Set();

    for (const oldTask of preSnapshot.SEED_TASKS) {
      if (pl1Replaced.has(oldTask.id)) continue;
      assert.deepEqual(
        newTaskMap.get(oldTask.id),
        oldTask,
        `Existing task ${oldTask.id} was modified!`
      );
    }

    const addedPyTasks = roadmapMod.SEED_TASKS.filter(
      (t) => !oldIds.has(t.id) && /^w[234]-py-0[1-4]$/.test(t.id)
    );
    assert.equal(addedPyTasks.length, 12);
    assert.deepEqual(addedPyTasks, EXPECTED_NEW_PY_TASKS);
  });

  it('gives fresh users all 12 new Python tasks directly from seed', () => {
    const pyTasks = roadmapMod.SEED_TASKS.filter((t) => /^w[234]-py-0[1-4]$/.test(t.id));
    assert.equal(pyTasks.length, 12);
    assert.equal(pyTasks.every((t) => t.track === 'python'), true);
  });

  it('migrates an existing v3 user additively, preserves ticks/notes/custom tasks/streak, and skips pre-existing py IDs', async () => {
    const today = new Date('2026-12-26T12:00:00.000Z');
    const existingTasks = [
      {
        id: 'w1-t1',
        weekId: 'w1',
        title: 'Java: study variables, primitive data types, and operators',
        type: 'study',
        estMinutes: 90,
        order: 1,
        done: true,
        completedAt: '2026-12-25T09:00:00.000Z',
        notes: 'Keep my notes safe!',
        timeSpentMin: 40,
        resourceLink: '',
        track: 'java',
      },
      {
        id: 'w2-t1',
        weekId: 'w2',
        title: 'Java: learn methods, pass-by-value, 1D/2D arrays & StringBuilder',
        type: 'study',
        estMinutes: 90,
        order: 1,
        done: true,
        completedAt: '2026-12-26T08:00:00.000Z',
        notes: 'W2 tick stays intact',
        timeSpentMin: 50,
        resourceLink: '',
        track: 'java',
      },
      {
        id: 'custom-1',
        weekId: 'w2',
        title: 'My custom practice task',
        type: 'practice',
        estMinutes: 30,
        order: 99,
        done: false,
        completedAt: null,
        notes: 'Custom note',
        timeSpentMin: 0,
        resourceLink: '',
        isCustom: true,
        track: 'general',
      },
      // Simulate user already having w2-py-01 -> must NOT be overwritten
      {
        id: 'w2-py-01',
        weekId: 'w2',
        title: 'My custom w2-py-01 entry',
        type: 'study',
        estMinutes: 25,
        order: 7,
        done: true,
        completedAt: '2026-12-26T09:00:00.000Z',
        notes: 'Do not overwrite me!',
        timeSpentMin: 25,
        resourceLink: '',
        isCustom: true,
        track: 'python',
      },
    ];

    const existingWeeks = preSnapshot.SEED_WEEKS.map((w) => ({
      ...w,
      startDate: w.id === 'w2' ? '2026-12-14' : '2026-12-07',
      endDate: w.id === 'w2' ? '2026-12-20' : '2026-12-13',
      status: w.id === 'w2' ? 'Late' : 'Upcoming',
      reflection: '',
    }));

    const harness = createMemoryHarness({
      initialVersion: 3,
      initialWeeks: existingWeeks,
      initialTasks: existingTasks,
    });

    const beforeDone = existingTasks.filter((t) => t.done).length;
    const beforeStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(existingTasks, [], []),
      today
    );

    const preview = migrationMod.planPythonBasicsMigration({
      startDate: '2026-12-07',
      previousVersion: 3,
      existingWeeks,
      existingTasks,
      todayKey: '2026-12-26',
    });
    assert.equal(preview.addedTaskIds.length, 11);
    assert.deepEqual(preview.skippedTaskIds, ['w2-py-01']);
    assert.equal(preview.week2PastDeadline, true);

    const res1 = await migrationMod.runPythonBasicsMigrationWithAdapter(
      '2026-12-07',
      harness.adapter,
      { todayKey: '2026-12-26' }
    );
    assert.equal(res1.migrated, true);

    const snap = harness.snapshot();
    assert.equal(snap.roadmapVersion, 6);
    assert.equal(snap.tasks.length, existingTasks.length + 11);
    assert.equal(snap.tasks.find((t) => t.id === 'w1-t1')?.notes, 'Keep my notes safe!');
    assert.equal(snap.tasks.find((t) => t.id === 'custom-1')?.title, 'My custom practice task');
    assert.equal(
      snap.tasks.find((t) => t.id === 'w2-py-01')?.notes,
      'Do not overwrite me!',
      'Existing w2-py-01 must not be overwritten'
    );

    // Done count and streak stay IDENTICAL before and after
    const afterDone = snap.tasks.filter((t) => t.done).length;
    const afterStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(snap.tasks, [], []),
      today
    );
    assert.equal(afterDone, beforeDone);
    assert.deepEqual(afterStreak, beforeStreak);

    // Idempotent second run
    const res2 = await migrationMod.runPythonBasicsMigrationWithAdapter(
      '2026-12-07',
      harness.adapter,
      { todayKey: '2026-12-26' }
    );
    assert.equal(res2.migrated, false);
    assert.equal(res2.plan.ops.length, 0);
    assert.equal(harness.snapshot().tasks.length, existingTasks.length + 11);
  });

  it('resumes cleanly after a simulated failure on batch #2 without bumping roadmapVersion early', async () => {
    const harness = createMemoryHarness({
      initialVersion: 3,
      initialWeeks: preSnapshot.SEED_WEEKS.map((w) => ({
        ...w,
        startDate: '2026-12-21',
        endDate: '2026-12-27',
        status: 'Upcoming',
        reflection: '',
      })),
      initialTasks: [],
      failOnBatchNumber: 2,
    });

    await assert.rejects(() =>
      migrationMod.runPythonBasicsMigrationWithAdapter('2026-12-21', harness.adapter, {
        batchSize: 5,
        todayKey: '2026-12-26',
      })
    );
    assert.equal(harness.snapshot().roadmapVersion, 3);
    assert.equal(harness.snapshot().journal?.status, 'failed');
    assert.equal(harness.snapshot().tasks.length, 5);

    harness.setFailOnBatch(null);
    const resumed = await migrationMod.runPythonBasicsMigrationWithAdapter(
      '2026-12-21',
      harness.adapter,
      { batchSize: 5, todayKey: '2026-12-26' }
    );
    assert.equal(resumed.migrated, true);
    assert.equal(harness.snapshot().roadmapVersion, 6);
    assert.equal(harness.snapshot().journal?.status, 'completed');
    assert.equal(harness.snapshot().tasks.length, 12);
  });

  it('Tuesday Daily Briefing picks Python tasks from Week 2 automatically', () => {
    const tuesdayConfig = dailyBriefingMod.DAILY_TIMETABLE.find((d) => d.shortDay === 'Tue');
    assert.ok(tuesdayConfig);
    const w2Tasks = roadmapMod.SEED_TASKS.filter((t) => t.weekId === 'w2').map((t) => ({
      ...t,
      done: false,
      completedAt: null,
      notes: '',
      timeSpentMin: 0,
      resourceLink: '',
    }));
    const selected = dailyPlanMod.selectTasksForToday(w2Tasks, tuesdayConfig, '2026-12-22', 5);
    assert.equal(
      selected.some((t) => t.track === 'python'),
      true,
      'Tuesday briefing should select at least one Python task in Week 2'
    );
  });
});
