// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XKDCWKNUV3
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

describe('Task PL2 — CodeHelp Playlist Starts at Lecture 12, Replaces ALL W2-W24 Java/DSA Tasks (v6)', () => {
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

  it('enforces START_LECTURE=12 guard: zero Intro / 0..11 lectures in data, seed, or parser output', () => {
    assert.equal(playlistMod.START_LECTURE, 12);
    assert.equal(playlistMod.TOTAL_PLAYLIST_LECTURES, 129);
    assert.equal(playlistMod.CODEHELP_JAVA_PLAYLIST.lectures.length, 129);
    assert.equal(
      playlistMod.CODEHELP_JAVA_PLAYLIST.lectures.some((l) => l.lectureNo < 12),
      false
    );
    assert.equal(
      playlistMod.CODEHELP_JAVA_PLAYLIST.lectures.some((l) => l.lectureNo === 85),
      false
    );
    assert.equal(
      playlistMod.CODEHELP_JAVA_PLAYLIST.lectures.find((l) => l.lectureNo === 140)?.durationLabel,
      '20:54'
    );
    assert.equal(
      playlistMod.CODEHELP_JAVA_PLAYLIST.lectures.find((l) => l.lectureNo === 140)?.estimated,
      false
    );

    const parsed = parsePlaylistText(fs.readFileSync('docs/codehelp-playlist.txt', 'utf8'));
    assert.equal(parsed.startLecture, 12);
    assert.equal(parsed.lectures.length, 129);
    assert.equal(parsed.lectures[0].lectureNo, 12);
    assert.equal(parsed.lectures[parsed.lectures.length - 1].lectureNo, 141);
    for (let i = 1; i < parsed.lectures.length; i += 1) {
      assert.ok(parsed.lectures[i].lectureNo > parsed.lectures[i - 1].lectureNo);
    }

    assert.equal(
      roadmapMod.SEED_TASKS.some(
        (t) => typeof t.lectureNo === 'number' && t.lectureNo < 12
      ),
      false
    );
    assert.equal(
      roadmapMod.SEED_TASKS.some((t) => /^lec-0(?:0[0-9]|1[01])(?:-|$)/.test(t.id)),
      false
    );

    assert.deepEqual(parseDurationMinutes('20:54'), {
      durationMin: 21,
      estimated: false,
      durationLabel: '20:54',
    });
    const lec12 = parsed.lectures[0];
    assert.equal(
      buildLectureUrl(lec12, parsed.playlistId, { indexPatternVerified: false }),
      `https://www.youtube.com/playlist?list=${parsed.playlistId}`
    );
  });

  it('splits >90m lectures (19, 78), packs from Lecture 12 within budget+15m, and keeps zero lost/duplicated lectures', () => {
    const res = scheduleMod.scheduleCodehelpPlaylist();
    assert.equal(res.tasks[0].id, 'lec-012');
    assert.equal(res.tasks[0].weekId, 'w2');
    assert.equal(res.tasks[0].title.startsWith('Lecture 12: Methods in Java'), true);

    for (const ws of res.weekSummaries) {
      assert.ok(
        ws.addedMin <= ws.budgetMin + 15,
        `Week ${ws.weekId} exceeded budget by >15m (${ws.addedMin} > ${ws.budgetMin + 15})`
      );
    }

    const scheduledSet = new Set(
      res.tasks.filter((t) => typeof t.lectureNo === 'number').map((t) => t.lectureNo)
    );
    const backlogSet = new Set(res.backlog.map((l) => l.lectureNo));
    for (const lec of playlistMod.CODEHELP_JAVA_PLAYLIST.lectures) {
      assert.equal(
        scheduledSet.has(lec.lectureNo) !== backlogSet.has(lec.lectureNo),
        true,
        `Lecture ${lec.lectureNo} missing or duplicated`
      );
    }
  });

  it('flags all 4 explicitly named old tasks for removal and keeps ALL out-of-scope tasks byte-for-byte identical', () => {
    assert.equal(roadmapMod.ROADMAP_VERSION, 6);
    assert.deepEqual(roadmapMod.HEADER_TEXTS, preSnapshot.HEADER_TEXTS);
    assert.deepEqual(roadmapMod.GOAL_STRIP, preSnapshot.GOAL_STRIP);
    assert.deepEqual(roadmapMod.WEEKLY_TIMETABLE, preSnapshot.WEEKLY_TIMETABLE);
    assert.deepEqual(roadmapMod.SEED_MONTHS, preSnapshot.SEED_MONTHS);
    assert.deepEqual(roadmapMod.SEED_WEEKS, preSnapshot.SEED_WEEKS);

    const requiredRemovedTitles = [
      'DSA: solve 8 easy array problems (two-sum, rotate, max subarray)',
      'DSA: solve 8 string problems (palindrome, anagram, longest prefix)',
      'DSA: revisit 3 missed array problems from Week 2 without hints',
      'Java OOP: build 5 mini programs (BankAccount, Shape hierarchy, etc.)',
    ];
    for (const title of requiredRemovedTitles) {
      const oldTask = preSnapshot.SEED_TASKS.find((t) => t.title === title);
      assert.ok(oldTask, `Fixture missing ${title}`);
      assert.equal(
        roadmapMod.PL2_REPLACED_SEED_IDS.has(oldTask.id),
        true,
        `Expected ${title} to be replaced`
      );
    }

    const newTaskMap = new Map(roadmapMod.SEED_TASKS.map((t) => [t.id, t]));
    for (const oldTask of preSnapshot.SEED_TASKS) {
      if (roadmapMod.PL2_REPLACED_SEED_IDS.has(oldTask.id)) {
        assert.equal(newTaskMap.has(oldTask.id), false, `Removed task ${oldTask.id} still in seed`);
      } else {
        assert.deepEqual(
          newTaskMap.get(oldTask.id),
          oldTask,
          `Kept task ${oldTask.id} was modified!`
        );
      }
    }
  });

  it('works identically from all 3 starting states (pre-PL1 v4, PL1 v5 with 0-11, PL2 v6), protects streak/XP, and resumes on failure', async () => {
    const today = new Date('2026-12-26T12:00:00.000Z');
    const makeBaseUserTasks = () =>
      preSnapshot.SEED_TASKS.map((t) => ({
        ...t,
        done: t.weekId === 'w1' || t.id === 'w2-t1',
        completedAt:
          t.weekId === 'w1'
            ? '2026-12-13T10:00:00.000Z'
            : t.id === 'w2-t1'
              ? '2026-12-25T10:00:00.000Z'
              : null,
        notes: t.id === 'w3-t1' ? 'Keep OOP note' : '',
        timeSpentMin: t.id === 'w2-t1' ? 40 : 0,
        resourceLink: '',
        isCustom: false,
        userEdited: false,
        legacy: false,
      }));

    // (a) Starting from pre-PL1 v4
    const v4Tasks = makeBaseUserTasks();
    const beforeStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(v4Tasks, [], []),
      today
    );
    const beforeXp = gamificationMod.calculateXpStats({
      tasksDone: v4Tasks.filter((t) => t.done && !t.preCompleted).length,
      dsaSolved: 0,
      currentStreak: beforeStreak.currentStreak,
      longestStreak: beforeStreak.longestStreak,
      projectsDone: 0,
      weeksDone: 0,
    }).totalXp;

    const h4 = createMemoryHarness({
      initialVersion: 4,
      initialWeeks: preSnapshot.SEED_WEEKS,
      initialTasks: v4Tasks,
      failOnBatchNumber: 1,
    });

    // Mid-batch failure leaves version at 4
    await assert.rejects(() =>
      migrationMod.runCodehelpPlaylistMigrationWithAdapter(h4.adapter, {
        batchSize: 10,
        finishedUpToLecture: 13,
      })
    );
    assert.equal(h4.snapshot().roadmapVersion, 4);
    assert.equal(h4.snapshot().journal?.status, 'failed');

    // Resume succeeds cleanly
    h4.setFailOnBatch(null);
    await migrationMod.runCodehelpPlaylistMigrationWithAdapter(h4.adapter, {
      batchSize: 10,
      finishedUpToLecture: 13,
    });
    const s4 = h4.snapshot();
    assert.equal(s4.roadmapVersion, 6);
    assert.equal(s4.tasks.find((t) => t.id === 'w2-t1')?.legacy, true);
    assert.equal(s4.tasks.find((t) => t.id === 'w3-t1')?.legacy, true);
    assert.equal(s4.tasks.some((t) => t.id === 'w2-t3'), false);
    assert.equal(s4.tasks.find((t) => t.id === 'lec-012')?.preCompleted, true);
    assert.equal(s4.tasks.find((t) => t.id === 'lec-013')?.preCompleted, true);
    assert.equal(s4.tasks.find((t) => t.id === 'lec-014')?.done, false);
    assert.equal(s4.tasks.some((t) => typeof t.lectureNo === 'number' && t.lectureNo < 12), false);

    // XP & streak IDENTICAL after pre-marking Lectures 12-13!
    const afterStreak = studyStatsMod.computeStreaks(
      studyStatsMod.buildActivityMap(s4.tasks, [], []),
      today
    );
    const afterXp = gamificationMod.calculateXpStats({
      tasksDone: s4.tasks.filter((t) => t.done && !t.preCompleted).length,
      dsaSolved: 0,
      currentStreak: afterStreak.currentStreak,
      longestStreak: afterStreak.longestStreak,
      projectsDone: 0,
      weeksDone: 0,
    }).totalXp;
    assert.deepEqual(afterStreak, beforeStreak);
    assert.equal(afterXp, beforeXp);

    // (b) Starting from PL1 v5 WITH obsolete Lectures 0..11 (lec-000 done -> legacy, lec-005 not done -> deleted!)
    const v5Tasks = [
      ...makeBaseUserTasks(),
      {
        id: 'lec-000',
        weekId: 'w2',
        title: 'Lecture 0: Intro (9:09)',
        type: 'study',
        estMinutes: 15,
        order: 11,
        done: true,
        completedAt: '2026-12-26T08:00:00.000Z',
        notes: '',
        timeSpentMin: 10,
        resourceLink: '',
        track: 'java',
        lectureNo: 0,
        source: 'codehelp-java',
        isCustom: false,
        userEdited: false,
        legacy: false,
      },
      {
        id: 'lec-005',
        weekId: 'w2',
        title: 'Lecture 5: VARIABLES in Java (15:17)',
        type: 'study',
        estMinutes: 25,
        order: 12,
        done: false,
        completedAt: null,
        notes: '',
        timeSpentMin: 0,
        resourceLink: '',
        track: 'java',
        lectureNo: 5,
        source: 'codehelp-java',
        isCustom: false,
        userEdited: false,
        legacy: false,
      },
    ];
    const h5 = createMemoryHarness({
      initialVersion: 5,
      initialWeeks: preSnapshot.SEED_WEEKS,
      initialTasks: v5Tasks,
    });
    await migrationMod.runCodehelpPlaylistMigrationWithAdapter(h5.adapter, {
      finishedUpToLecture: 11,
    });
    const s5 = h5.snapshot();
    assert.equal(s5.roadmapVersion, 6);
    assert.equal(s5.tasks.find((t) => t.id === 'lec-000')?.legacy, true, 'Done Lec 0 kept as legacy');
    assert.equal(s5.tasks.some((t) => t.id === 'lec-005'), false, 'Undone Lec 5 removed');
    assert.equal(s5.tasks.find((t) => t.id === 'lec-012')?.done, false);

    // (c) Starting from already-migrated PL2 v6 -> strict no-op
    const resNoop = await migrationMod.runCodehelpPlaylistMigrationWithAdapter(h5.adapter, {
      finishedUpToLecture: 11,
    });
    assert.equal(resNoop.migrated, false);
    assert.equal(resNoop.plan.ops.length, 0);

    // Topic Quiz smart suggestions still resolve Java topics from lectures
    const suggestions = topicQuizMod.extractSmartQuizSuggestions(s5.tasks, 'w2', 3);
    assert.ok(suggestions.length > 0);
    assert.equal(suggestions[0].language, 'java');
  });
});
