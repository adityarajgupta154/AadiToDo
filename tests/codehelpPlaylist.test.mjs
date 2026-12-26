import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';
import {
  buildLectureUrl,
  parseDurationMinutes,
  parsePlaylistText,
} from '../scripts/parsePlaylist.mjs';

function createMemoryHarness({
  initialVersion = 4,
  initialWeeks = [],
  initialTasks = [],
  failOnBatchNumber = null,
} = {}) {
  const weeks = new Map(initialWeeks.map((w) => [w.id, { ...w }]));
  const tasks = new Map(initialTasks.map((t) => [t.id, { ...t }]));
  let roadmapVersion = initialVersion;
  let journal = null;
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
        if (op.kind === 'setTask') {
          if (op.mergeFalseOnly && tasks.has(op.id)) continue;
          tasks.set(op.id, { id: op.id, ...op.data });
        } else if (op.kind === 'updateTask') {
          const cur = tasks.get(op.id);
          if (cur) tasks.set(op.id, { ...cur, ...op.patch });
        } else if (op.kind === 'deleteTask') {
          tasks.delete(op.id);
        }
      }
    },
    async writeJournal(nextJournal) {
      journal = { ...nextJournal };
    },
    async setUserRoadmapVersion(nextVer) {
      roadmapVersion = nextVer;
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
        tasks: Array.from(tasks.values()),
      };
    },
  };
}

describe('Task PL1 — CodeHelp Java Playlist Parser, Schedule, Snapshot Guard & v5 Migration', () => {
  let vite;
  let roadmapMod;
  let playlistMod;
  let scheduleMod;
  let migrationMod;
  let studyStatsMod;
  let gamificationMod;
  let topicQuizMod;
  let preSnapshot;

  before(async () => {
    preSnapshot = JSON.parse(
      fs.readFileSync('tests/fixtures/pre-pl1-roadmap-snapshot.json', 'utf8')
    );
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    roadmapMod = await vite.ssrLoadModule('/src/data/roadmap.ts');
    playlistMod = await vite.ssrLoadModule('/src/data/playlists/codehelpJava.ts');
    scheduleMod = await vite.ssrLoadModule('/src/data/playlists/schedule.ts');
    migrationMod = await vite.ssrLoadModule('/src/lib/roadmapMigration.ts');
    studyStatsMod = await vite.ssrLoadModule('/src/utils/studyStats.ts');
    gamificationMod = await vite.ssrLoadModule('/src/utils/gamification.ts');
    topicQuizMod = await vite.ssrLoadModule('/src/utils/topicQuiz.ts');
  });

  after(async () => {
    await vite?.close();
  });

  it('parses durations (h:mm:ss, mm:ss, missing), sorts out-of-order lectures, and handles missing Lec 85', () => {
    assert.deepEqual(parseDurationMinutes('1:16:09'), {
      durationMin: 77,
      estimated: false,
      durationLabel: '1:16:09',
    });
    assert.deepEqual(parseDurationMinutes('14:55'), {
      durationMin: 15,
      estimated: false,
      durationLabel: '14:55',
    });
    assert.deepEqual(parseDurationMinutes(''), {
      durationMin: null,
      estimated: true,
      durationLabel: 'est. ~20m',
    });

    const parsed = parsePlaylistText(fs.readFileSync('docs/codehelp-playlist.txt', 'utf8'));
    assert.equal(parsed.lectures.length, 141);
    assert.equal(parsed.lectures.some((l) => l.lectureNo === 85), false);
    assert.equal(parsed.lectures.find((l) => l.lectureNo === 140)?.estimated, true);
    for (let i = 1; i < parsed.lectures.length; i += 1) {
      assert.ok(
        parsed.lectures[i].lectureNo > parsed.lectures[i - 1].lectureNo,
        'Lectures must be sorted strictly by lectureNo'
      );
    }

    const withId = parsed.lectures.find((l) => l.lectureNo === 5);
    assert.match(buildLectureUrl(withId, parsed.playlistId), /watch\?v=6WOkDnYr-Ow/);
    const withoutId = parsed.lectures.find((l) => l.lectureNo === 12);
    assert.equal(
      buildLectureUrl(withoutId, parsed.playlistId, { indexPatternVerified: false }),
      `https://www.youtube.com/playlist?list=${parsed.playlistId}`
    );
  });

  it('splits >90m lectures, packs sequentially within budget+15m, and keeps zero lost/duplicated lectures', () => {
    const res = scheduleMod.scheduleCodehelpPlaylist();
    const lec11Parts = res.tasks.filter((t) => t.id.startsWith('lec-011-p'));
    assert.equal(lec11Parts.length, 2);
    assert.match(lec11Parts[0].defaultNotes ?? '', /Part 1\/2:/);
    assert.match(lec11Parts[1].defaultNotes ?? '', /Part 2\/2:/);

    for (const ws of res.weekSummaries) {
      if (ws.budgetMin === 0) {
        assert.equal(ws.addedMin, 0);
      } else {
        assert.ok(
          ws.addedMin <= ws.budgetMin + 15,
          `Week ${ws.weekId} exceeded budget by >15m (${ws.addedMin} > ${ws.budgetMin + 15})`
        );
      }
    }

    const scheduledSet = new Set(
      res.tasks.filter((t) => typeof t.lectureNo === 'number').map((t) => t.lectureNo)
    );
    const backlogSet = new Set(res.backlog.map((l) => l.lectureNo));
    for (const lec of playlistMod.CODEHELP_JAVA_PLAYLIST.lectures) {
      const inSched = scheduledSet.has(lec.lectureNo);
      const inBacklog = backlogSet.has(lec.lectureNo);
      assert.equal(inSched !== inBacklog, true, `Lecture ${lec.lectureNo} missing or duplicated`);
    }
  });

  it('keeps ALL kept tasks outside PL1 scope (W1, Python, React, ML, AI, DSA practice) byte-for-byte identical', () => {
    assert.equal(roadmapMod.ROADMAP_VERSION, 5);
    assert.deepEqual(roadmapMod.HEADER_TEXTS, preSnapshot.HEADER_TEXTS);
    assert.deepEqual(roadmapMod.GOAL_STRIP, preSnapshot.GOAL_STRIP);
    assert.deepEqual(roadmapMod.WEEKLY_TIMETABLE, preSnapshot.WEEKLY_TIMETABLE);
    assert.deepEqual(roadmapMod.SEED_MONTHS, preSnapshot.SEED_MONTHS);
    assert.deepEqual(roadmapMod.SEED_WEEKS, preSnapshot.SEED_WEEKS);

    const newTaskMap = new Map(roadmapMod.SEED_TASKS.map((t) => [t.id, t]));
    for (const oldTask of preSnapshot.SEED_TASKS) {
      if (roadmapMod.PL1_REPLACED_SEED_IDS.has(oldTask.id)) {
        assert.equal(newTaskMap.has(oldTask.id), false, `Replaced task ${oldTask.id} still in seed`);
      } else {
        assert.deepEqual(
          newTaskMap.get(oldTask.id),
          oldTask,
          `Kept task ${oldTask.id} was modified!`
        );
      }
    }
  });

  it('migrates v4 -> v5 safely: deletes untouched checked tasks, keeps done/noted/unticked as legacy, pre-marks lectures 0..N with 0 XP/streak change, and resumes cleanly', async () => {
    const today = new Date('2026-12-26T12:00:00.000Z');
    const existingTasks = preSnapshot.SEED_TASKS.map((t) => ({
      ...t,
      done: t.weekId === 'w1' || t.id === 'w2-t1',
      completedAt:
        t.weekId === 'w1'
          ? '2026-12-13T10:00:00.000Z'
          : t.id === 'w2-t1'
            ? '2026-12-25T10:00:00.000Z'
            : null,
      notes: t.id === 'w3-t1' ? 'Important OOP notes' : '',
      timeSpentMin: t.id === 'w2-t1' ? 45 : 0,
      resourceLink: '',
      isCustom: false,
      userEdited: false,
      legacy: false,
    }));
    existingTasks.push({
      id: 'custom-user-task',
      weekId: 'w2',
      title: 'My custom task',
      type: 'build',
      estMinutes: 30,
      order: 99,
      done: true,
      completedAt: '2026-12-26T08:00:00.000Z',
      notes: 'Keep me!',
      timeSpentMin: 30,
      resourceLink: '',
      track: 'general',
      isCustom: true,
      userEdited: true,
      legacy: false,
    });

    const beforeStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(existingTasks, [], []),
      today
    );
    const beforeXpEligible = existingTasks.filter((t) => t.done && !t.preCompleted).length;
    const beforeXp = gamificationMod.calculateXpStats({
      tasksDone: beforeXpEligible,
      dsaSolved: 0,
      currentStreak: beforeStreak.currentStreak,
      longestStreak: beforeStreak.longestStreak,
      projectsDone: 0,
      weeksDone: 0,
    }).totalXp;

    // Preview & untick w2-t5 so it is kept as legacy instead of deleted
    const preview = migrationMod.planCodehelpPlaylistMigration({
      previousVersion: 4,
      existingTasks,
      finishedUpToLecture: 5,
    });
    assert.ok(preview.legacyKeepTasks.some((t) => t.id === 'w2-t1'));
    assert.ok(preview.legacyKeepTasks.some((t) => t.id === 'w3-t1'));
    assert.equal(preview.preCompletedTaskIds.length > 0, true);

    const selectedDeleteIds = preview.removableTasks
      .map((t) => t.id)
      .filter((id) => id !== 'w2-t5');

    const harness = createMemoryHarness({
      initialVersion: 4,
      initialWeeks: preSnapshot.SEED_WEEKS,
      initialTasks: existingTasks,
      failOnBatchNumber: 1,
    });

    // Failure after batch #1 does NOT bump version
    await assert.rejects(() =>
      migrationMod.runCodehelpPlaylistMigrationWithAdapter(harness.adapter, {
        batchSize: 5,
        selectedDeleteIds,
        finishedUpToLecture: 5,
      })
    );
    assert.equal(harness.snapshot().roadmapVersion, 4);
    assert.equal(harness.snapshot().journal?.status, 'failed');

    // Resume succeeds cleanly
    harness.setFailOnBatch(null);
    const res1 = await migrationMod.runCodehelpPlaylistMigrationWithAdapter(harness.adapter, {
      batchSize: 5,
      selectedDeleteIds,
      finishedUpToLecture: 5,
    });
    assert.equal(res1.migrated, true);
    const snap = harness.snapshot();
    assert.equal(snap.roadmapVersion, 5);
    assert.equal(snap.tasks.find((t) => t.id === 'w2-t1')?.legacy, true);
    assert.equal(snap.tasks.find((t) => t.id === 'w3-t1')?.legacy, true);
    assert.equal(snap.tasks.find((t) => t.id === 'w2-t5')?.legacy, true);
    assert.equal(snap.tasks.some((t) => t.id === 'w2-t2'), false);
    assert.equal(snap.tasks.find((t) => t.id === 'custom-user-task')?.notes, 'Keep me!');

    const lec5 = snap.tasks.find((t) => t.id === 'lec-005');
    assert.equal(lec5?.done, true);
    assert.equal(lec5?.preCompleted, true);
    assert.equal(lec5?.completedAt, null);

    // Streak & XP must remain 100% IDENTICAL after pre-marking lectures 0..5
    const afterStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(snap.tasks, [], []),
      today
    );
    const afterXpEligible = snap.tasks.filter((t) => t.done && !t.preCompleted).length;
    const afterXp = gamificationMod.calculateXpStats({
      tasksDone: afterXpEligible,
      dsaSolved: 0,
      currentStreak: afterStreak.currentStreak,
      longestStreak: afterStreak.longestStreak,
      projectsDone: 0,
      weeksDone: 0,
    }).totalXp;
    assert.deepEqual(afterStreak, beforeStreak);
    assert.equal(afterXp, beforeXp);

    // Done count never decreased
    assert.ok(
      snap.tasks.filter((t) => t.done).length >= existingTasks.filter((t) => t.done).length
    );

    // Topic Quiz smart suggestions still resolve explicit quizTopic from CodeHelp lectures
    const suggestions = topicQuizMod.extractSmartQuizSuggestions(snap.tasks, 'w3', 3);
    assert.ok(suggestions.length > 0);
    assert.equal(suggestions[0].language, 'java');

    // Second run is strictly idempotent
    const res2 = await migrationMod.runCodehelpPlaylistMigrationWithAdapter(harness.adapter, {
      selectedDeleteIds,
      finishedUpToLecture: 5,
    });
    assert.equal(res2.migrated, false);
    assert.equal(res2.plan.ops.length, 0);
  });
});
