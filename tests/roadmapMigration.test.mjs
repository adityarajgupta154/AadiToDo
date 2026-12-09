import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

/**
 * In-memory transactional batch simulator matching Firestore WriteBatch guarantees:
 * - Batch fails atomically if triggered before commit or if updating/deleting missing doc.
 * - Track writes + roadmapVersion separately so partial batch failures never bump version early.
 */
function createMemoryMigrationHarness({
  initialVersion = 1,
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
        throw new Error(`Simulated network interruption at batch #${batchCommits}`);
      }
      // Stage changes to simulate atomic batch commit
      const nextWeeks = new Map(Array.from(weeks.entries()).map(([k, v]) => [k, { ...v }]));
      const nextTasks = new Map(Array.from(tasks.entries()).map(([k, v]) => [k, { ...v }]));

      for (const op of ops) {
        if (op.kind === 'setTask') {
          if (op.mergeFalseOnly && nextTasks.has(op.id)) {
            continue;
          }
          nextTasks.set(op.id, { id: op.id, ...op.data });
        } else if (op.kind === 'updateTask') {
          const cur = nextTasks.get(op.id);
          if (!cur) throw new Error(`Task ${op.id} missing for updateTask`);
          nextTasks.set(op.id, { ...cur, ...op.patch });
        } else if (op.kind === 'deleteTask') {
          nextTasks.delete(op.id);
        } else if (op.kind === 'setWeek') {
          nextWeeks.set(op.id, { id: op.id, ...op.data });
        } else if (op.kind === 'updateWeek') {
          const cur = nextWeeks.get(op.id);
          if (!cur) throw new Error(`Week ${op.id} missing for updateWeek`);
          nextWeeks.set(op.id, { ...cur, ...op.patch });
        }
      }

      weeks.clear();
      nextWeeks.forEach((v, k) => weeks.set(k, v));
      tasks.clear();
      nextTasks.clear();
    },
    async writeJournal(nextJournal) {
      journal = { ...nextJournal };
    },
    async setUserRoadmapVersion(nextVersion) {
      roadmapVersion = nextVersion;
    },
  };

  // Fix typo in atomic commit replacement cleanly:
  adapter.commitBatch = async (ops) => {
    batchCommits += 1;
    if (failOnBatchNumber !== null && batchCommits === failOnBatchNumber) {
      throw new Error(`Simulated network interruption at batch #${batchCommits}`);
    }
    const nextWeeks = new Map(Array.from(weeks.entries()).map(([k, v]) => [k, { ...v }]));
    const nextTasks = new Map(Array.from(tasks.entries()).map(([k, v]) => [k, { ...v }]));

    for (const op of ops) {
      if (op.kind === 'setTask') {
        if (op.mergeFalseOnly && nextTasks.has(op.id)) continue;
        nextTasks.set(op.id, { id: op.id, ...op.data });
      } else if (op.kind === 'updateTask') {
        const cur = nextTasks.get(op.id);
        if (!cur) throw new Error(`Task ${op.id} missing for updateTask`);
        nextTasks.set(op.id, { ...cur, ...op.patch });
      } else if (op.kind === 'deleteTask') {
        nextTasks.delete(op.id);
      } else if (op.kind === 'setWeek') {
        nextWeeks.set(op.id, { id: op.id, ...op.data });
      } else if (op.kind === 'updateWeek') {
        const cur = nextWeeks.get(op.id);
        if (!cur) throw new Error(`Week ${op.id} missing for updateWeek`);
        nextWeeks.set(op.id, { ...cur, ...op.patch });
      }
    }

    weeks.clear();
    for (const [k, v] of nextWeeks.entries()) weeks.set(k, v);
    tasks.clear();
    for (const [k, v] of nextTasks.entries()) tasks.set(k, v);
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
        weeks: Array.from(weeks.values()).sort((a, b) => a.index - b.index),
        tasks: Array.from(tasks.values()).sort((a, b) => a.id.localeCompare(b.id)),
      };
    },
  };
}

describe('Task J1 — v2 Roadmap Migration & JS Curriculum', () => {
  let vite;
  let ROADMAP_VERSION;
  let SEED_WEEKS;
  let SEED_TASKS;
  let OLD_V1_WEEK_TITLES;
  let OLD_V1_DEFAULT_TITLES;
  let needsRoadmapMigration;
  let runRoadmapMigrationWithAdapter;
  let computeMonthProgress;
  let computeOverallProgress;
  let computeWeekProgress;
  let computeWeekDates;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    ({ ROADMAP_VERSION, SEED_WEEKS, SEED_TASKS } = await vite.ssrLoadModule('/src/data/roadmap.ts'));
    ({ OLD_V1_WEEK_TITLES, OLD_V1_DEFAULT_TITLES } = await vite.ssrLoadModule(
      '/src/data/roadmapLegacyV1.ts'
    ));
    ({ needsRoadmapMigration, runRoadmapMigrationWithAdapter } = await vite.ssrLoadModule(
      '/src/lib/roadmapMigration.ts'
    ));
    ({ computeMonthProgress, computeOverallProgress, computeWeekProgress, computeWeekDates } =
      await vite.ssrLoadModule('/src/utils/progress.ts'));
  });

  after(async () => {
    await vite?.close();
  });

  function buildV1UserFixture(startDate = '2026-01-05') {
    const weeks = SEED_WEEKS.map((w) => {
      const legacyMeta = OLD_V1_WEEK_TITLES[w.id];
      const { startDate: s, endDate: e } = computeWeekDates(startDate, w.index);
      return {
        id: w.id,
        index: w.index,
        month: w.month,
        title: legacyMeta?.title ?? w.title,
        theme: legacyMeta?.theme ?? w.theme,
        startDate: s,
        endDate: e,
        status: w.index === 1 ? 'In Progress' : 'Upcoming',
        reflection: w.id === 'w1' ? 'Started strong with Java + Arrays!' : '',
      };
    });

    // Reconstruct every untouched v1 seed task without `track`, plus legacy `w4-t2` and `w4-t3`
    const v1SeedIds = Object.keys(OLD_V1_DEFAULT_TITLES);
    const v2ById = new Map(SEED_TASKS.map((t) => [t.id, t]));

    const tasks = v1SeedIds.map((id, idx) => {
      const weekMatch = id.match(/^(w\d+)-/);
      const weekId = weekMatch ? weekMatch[1] : 'w1';
      const v2Match = v2ById.get(id);
      return {
        id,
        weekId,
        title: OLD_V1_DEFAULT_TITLES[id],
        type: v2Match?.type ?? (id === 'w4-t3' ? 'build' : 'study'),
        estMinutes: v2Match?.estMinutes ?? (id === 'w4-t3' ? 120 : 105),
        order: v2Match?.order ?? ((idx % 6) + 1),
        done: false,
        completedAt: null,
        notes: '',
        timeSpentMin: 0,
        resourceLink: '',
      };
    });

    // Also include weeks 9-24 tasks from SEED_TASKS (just without track, simulating v1 doc shape)
    for (const s of SEED_TASKS) {
      if (!OLD_V1_DEFAULT_TITLES[s.id] && !s.id.includes('-js-')) {
        tasks.push({
          id: s.id,
          weekId: s.weekId,
          title: s.title,
          type: s.type,
          estMinutes: s.estMinutes,
          order: s.order,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          resourceLink: '',
        });
      }
    }

    // Mutate specific tasks representing real user activity:
    // 1. Ticked task with notes & study time
    const w1t1 = tasks.find((t) => t.id === 'w1-t1');
    w1t1.done = true;
    w1t1.completedAt = '2026-01-06T09:30:00.000Z';
    w1t1.notes = 'Completed JDK + loops exercises in VS Code.';
    w1t1.timeSpentMin = 85;

    // 2. Edited default task title (not yet done)
    const w1t2 = tasks.find((t) => t.id === 'w1-t2');
    w1t2.title = 'Java: my custom inheritance & polymorphism rewrite';

    // 3. Ticked & noted w4-t3 (removed default task that must be preserved as legacy!)
    const w4t3 = tasks.find((t) => t.id === 'w4-t3');
    w4t3.done = true;
    w4t3.completedAt = '2026-01-25T18:00:00.000Z';
    w4t3.notes = 'Built the v1 interactive counter script early.';
    w4t3.timeSpentMin = 120;

    // 4. Leave w4-t2 completely untouched (removed duplicate that can be safely removed)

    // 5. Add a custom user task without isCustom flag (legacy custom doc shape)
    tasks.push({
      id: 'custom-recursion-drill',
      weekId: 'w2',
      title: 'Custom: write recursive binary search from scratch',
      type: 'practice',
      estMinutes: 45,
      order: 99,
      done: true,
      completedAt: '2026-01-12T11:00:00.000Z',
      notes: 'Super helpful extra drill.',
      timeSpentMin: 50,
      resourceLink: 'https://javascript.info/',
    });

    return { weeks, tasks };
  }

  it('(a) fresh v2 seed includes 28 JS tasks W1-W8, valid tracks on all 170 tasks, and fits <= 24.5h/wk budget', async () => {
    assert.equal(ROADMAP_VERSION, 2);
    assert.equal(SEED_TASKS.length, 170);

    const jsTasks = SEED_TASKS.filter((t) => t.track === 'js');
    assert.equal(jsTasks.length, 28, 'Expected 28 dedicated JS tasks across W1-W8');
    assert.ok(SEED_TASKS.every((t) => Boolean(t.track)), 'Every seed task must have a track');

    // Weekly minute caps: W1-W4 JS = 240m, W5-W8 JS = 120m, every week <= 1470m (24.5h)
    for (let w = 1; w <= 8; w += 1) {
      const weekId = `w${w}`;
      const weekTasks = SEED_TASKS.filter((t) => t.weekId === weekId);
      const jsMin = weekTasks.filter((t) => t.track === 'js').reduce((acc, t) => acc + t.estMinutes, 0);
      const totalMin = weekTasks.reduce((acc, t) => acc + t.estMinutes, 0);
      assert.equal(jsMin, w <= 4 ? 240 : 120, `Week ${w} JS minutes mismatch`);
      assert.ok(totalMin <= 1470, `Week ${w} exceeds 24.5h (${totalMin}m)`);
    }

    const harness = createMemoryMigrationHarness({ initialVersion: 1 });
    const res = await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter);
    assert.equal(res.migrated, true);
    const snap = harness.snapshot();
    assert.equal(snap.roadmapVersion, 2);
    assert.equal(snap.weeks.length, 24);
    assert.equal(snap.tasks.length, 170);
    assert.equal(
      needsRoadmapMigration({ roadmapVersion: snap.roadmapVersion }, snap.tasks),
      false
    );
  });

  it('(b) existing v1 user preserves ticked tasks, notes, timeSpentMin, edits, custom tasks, and legacy W4 work', async () => {
    const { weeks, tasks } = buildV1UserFixture();
    const harness = createMemoryMigrationHarness({
      initialVersion: 1,
      initialWeeks: weeks,
      initialTasks: tasks,
    });

    assert.equal(needsRoadmapMigration({ roadmapVersion: 1 }, tasks), true);

    const result = await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter);
    assert.equal(result.migrated, true);
    assert.equal(result.journal.status, 'completed');

    const snap = harness.snapshot();
    assert.equal(snap.roadmapVersion, 2);

    // Untouched v1 Week 1 metadata upgraded cleanly
    const w1 = snap.weeks.find((w) => w.id === 'w1');
    const expectedW1 = SEED_WEEKS.find((w) => w.id === 'w1');
    assert.equal(w1.title, expectedW1.title);
    assert.equal(w1.reflection, 'Started strong with Java + Arrays!');

    // 1. Ticked task preserved 100%
    const w1t1 = snap.tasks.find((t) => t.id === 'w1-t1');
    assert.equal(w1t1.done, true);
    assert.equal(w1t1.notes, 'Completed JDK + loops exercises in VS Code.');
    assert.equal(w1t1.timeSpentMin, 85);
    assert.equal(w1t1.track, 'java');

    // 2. Edited default title NOT overwritten
    const w1t2 = snap.tasks.find((t) => t.id === 'w1-t2');
    assert.equal(w1t2.title, 'Java: my custom inheritance & polymorphism rewrite');
    assert.equal(w1t2.track, 'java');

    // 3. Untouched w4-t2 cleanly removed; progressed w4-t3 kept & tagged legacy
    assert.equal(snap.tasks.some((t) => t.id === 'w4-t2'), false);
    const w4t3 = snap.tasks.find((t) => t.id === 'w4-t3');
    assert.ok(w4t3, 'Completed w4-t3 must not be deleted');
    assert.equal(w4t3.done, true);
    assert.equal(w4t3.legacy, true);
    assert.equal(w4t3.track, 'js');
    assert.equal(w4t3.notes, 'Built the v1 interactive counter script early.');
    assert.equal(w4t3.timeSpentMin, 120);

    // 4. Custom task preserved + backfilled
    const custom = snap.tasks.find((t) => t.id === 'custom-recursion-drill');
    assert.ok(custom);
    assert.equal(custom.done, true);
    assert.equal(custom.isCustom, true);
    assert.equal(custom.notes, 'Super helpful extra drill.');
    assert.equal(custom.track, 'dsa');

    // 5. All new deterministic JS tasks added with done=false
    const w1Js = snap.tasks.filter((t) => t.weekId === 'w1' && t.id.startsWith('w1-js-'));
    assert.equal(w1Js.length, 4);
    assert.ok(w1Js.every((t) => t.done === false && t.track === 'js'));

    // 6. Track backfilled on every task
    assert.ok(snap.tasks.every((t) => Boolean(t.track)));
  });

  it('(c) running migration twice produces zero duplicates and stays idempotent', async () => {
    const { weeks, tasks } = buildV1UserFixture();
    const harness = createMemoryMigrationHarness({
      initialVersion: 1,
      initialWeeks: weeks,
      initialTasks: tasks,
    });

    await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter);
    const afterFirst = harness.snapshot();

    const secondNormal = await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter);
    assert.equal(secondNormal.migrated, false);

    const secondForced = await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter, {
      forceEvenIfCurrent: true,
    });
    assert.equal(secondForced.migrated, false);
    assert.equal(secondForced.plan.ops.length, 0);

    const afterSecond = harness.snapshot();
    assert.equal(afterSecond.tasks.length, afterFirst.tasks.length);
    assert.deepEqual(afterSecond.tasks, afterFirst.tasks);
    assert.deepEqual(afterSecond.weeks, afterFirst.weeks);
  });

  it('(d) simulated batch failure leaves roadmapVersion untouched and resumes cleanly to exact final state', async () => {
    const cleanFix = buildV1UserFixture();
    const cleanHarness = createMemoryMigrationHarness({
      initialVersion: 1,
      initialWeeks: cleanFix.weeks,
      initialTasks: cleanFix.tasks,
    });
    await runRoadmapMigrationWithAdapter('2026-01-05', cleanHarness.adapter, { batchSize: 15 });
    const expectedSnapshot = cleanHarness.snapshot();

    const failFix = buildV1UserFixture();
    const resumeHarness = createMemoryMigrationHarness({
      initialVersion: 1,
      initialWeeks: failFix.weeks,
      initialTasks: failFix.tasks,
      failOnBatchNumber: 2,
    });

    await assert.rejects(
      () => runRoadmapMigrationWithAdapter('2026-01-05', resumeHarness.adapter, { batchSize: 15 }),
      /Simulated network interruption at batch #2/
    );

    const midSnapshot = resumeHarness.snapshot();
    assert.equal(midSnapshot.roadmapVersion, 1, 'roadmapVersion must stay 1 after partial batch failure');
    assert.equal(midSnapshot.journal?.status, 'failed');
    assert.equal(midSnapshot.journal?.appliedOps, 15);

    // Clear failure and resume migration
    resumeHarness.setFailOnBatch(null);
    const resumed = await runRoadmapMigrationWithAdapter('2026-01-05', resumeHarness.adapter, {
      batchSize: 15,
    });
    assert.equal(resumed.migrated, true);
    assert.equal(resumed.journal.status, 'completed');

    const finalSnapshot = resumeHarness.snapshot();
    assert.equal(finalSnapshot.roadmapVersion, 2);
    assert.deepEqual(finalSnapshot.tasks, expectedSnapshot.tasks);
    assert.deepEqual(finalSnapshot.weeks, expectedSnapshot.weeks);
  });

  it('(e) progress counts recompute accurately and done count never decreases', async () => {
    const { weeks, tasks } = buildV1UserFixture();
    const beforeOverall = computeOverallProgress(tasks);
    const beforeM1 = computeMonthProgress(weeks, tasks, 1);
    const beforeW4 = computeWeekProgress(tasks.filter((t) => t.weekId === 'w4'));

    const harness = createMemoryMigrationHarness({
      initialVersion: 1,
      initialWeeks: weeks,
      initialTasks: tasks,
    });
    await runRoadmapMigrationWithAdapter('2026-01-05', harness.adapter);
    const snap = harness.snapshot();

    const afterOverall = computeOverallProgress(snap.tasks);
    const afterM1 = computeMonthProgress(snap.weeks, snap.tasks, 1);
    const afterW4 = computeWeekProgress(snap.tasks.filter((t) => t.weekId === 'w4'));

    assert.equal(beforeOverall.done, 3);
    assert.equal(afterOverall.done, beforeOverall.done, 'Completed task count must never drop');
    assert.equal(afterM1.done, beforeM1.done, 'Month 1 done count must never drop');
    assert.equal(afterW4.done, beforeW4.done, 'Week 4 done count (including legacy task) must stay intact');

    // +28 JS tasks added across W1-W8, minus 1 untouched removed w4-t2 => +27 total tasks
    assert.equal(afterOverall.total, beforeOverall.total + 27);
    assert.equal(afterOverall.percent, Math.round((afterOverall.done / afterOverall.total) * 100));
    assert.equal(afterM1.percent, Math.round((afterM1.done / afterM1.total) * 100));
  });
});
