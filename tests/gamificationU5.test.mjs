// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5SBXDAHEHV
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

describe('Task U5 Game Features Logic', () => {
  let vite;
  let calculateXpStats;
  let computeStreaks;
  let buildActivityMap;
  let generateDailyQuests;
  let evaluateDailyQuestsProgress;
  let computeNextRevisionSchedule;
  let getDueRevisions;
  let resolveNextBestAction;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    ({ calculateXpStats } = await vite.ssrLoadModule('/src/utils/gamification.ts'));
    ({ computeStreaks, buildActivityMap } = await vite.ssrLoadModule('/src/utils/studyStats.ts'));
    ({ generateDailyQuests, evaluateDailyQuestsProgress } = await vite.ssrLoadModule(
      '/src/utils/dailyQuests.ts'
    ));
    ({ computeNextRevisionSchedule, getDueRevisions } = await vite.ssrLoadModule(
      '/src/utils/spacedRepetition.ts'
    ));
    ({ resolveNextBestAction } = await vite.ssrLoadModule('/src/utils/dailyPlan.ts'));
  });

  after(async () => {
    await vite?.close();
  });

  it('weights DSA difficulty and includes bonus XP up to Level 7', () => {
    const stats = calculateXpStats({
      tasksDone: 10, // 250
      dsaSolved: 6,
      dsaEasy: 2, // 40
      dsaMedium: 2, // 80
      dsaHard: 2, // 130
      bonusXp: 8000,
      currentStreak: 4,
      longestStreak: 4, // 60
      projectsDone: 1, // 100
      weeksDone: 1, // 75
    });

    assert.equal(stats.totalXp, 250 + 40 + 80 + 130 + 60 + 100 + 75 + 8000);
    assert.equal(stats.level, 7);
    assert.equal(stats.levelName, 'Grandmaster');
  });

  it('bridges streak continuity across frozen dates without inflating active days', () => {
    const logs = [
      { date: '2026-12-08', hoursStudied: 2, focusArea: 'ML', topicsDone: [], note: '' },
      // 2026-12-07 missed -> protected by freeze token!
      { date: '2026-12-06', hoursStudied: 2.5, focusArea: 'DSA', topicsDone: [], note: '' },
      { date: '2026-12-05', hoursStudied: 1.5, focusArea: 'Java', topicsDone: [], note: '' },
    ];
    const activity = buildActivityMap([], [], logs);
    const noFreeze = computeStreaks(activity, new Date('2026-12-08T12:00:00Z'), []);
    assert.equal(noFreeze.currentStreak, 1);

    const withFreeze = computeStreaks(activity, new Date('2026-12-08T12:00:00Z'), ['2026-12-07']);
    assert.equal(withFreeze.currentStreak, 3);
    assert.equal(withFreeze.activeDaysCount, 3);
  });

  it('generates 3 daily quests and evaluates progress + completion cleanly', () => {
    const doc = generateDailyQuests({
      dateKey: '2026-12-08',
      currentWeekId: 'w1',
      tasks: [
        {
          id: 't1',
          weekId: 'w1',
          title: 'T1',
          type: 'study',
          estMinutes: 30,
          order: 1,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          resourceLink: '',
        },
        {
          id: 't2',
          weekId: 'w1',
          title: 'T2',
          type: 'study',
          estMinutes: 30,
          order: 2,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          resourceLink: '',
        },
      ],
      questions: [],
    });

    assert.equal(doc.quests.length, 3);
    const evalResult = evaluateDailyQuestsProgress(doc, {
      dateKey: '2026-12-08',
      tasks: [
        {
          id: 't1',
          weekId: 'w1',
          title: 'T1',
          type: 'study',
          estMinutes: 30,
          order: 1,
          done: true,
          completedAt: '2026-12-08T10:00:00Z',
          notes: '',
          timeSpentMin: 30,
          resourceLink: '',
        },
        {
          id: 't2',
          weekId: 'w1',
          title: 'T2',
          type: 'study',
          estMinutes: 30,
          order: 2,
          done: true,
          completedAt: '2026-12-08T11:00:00Z',
          notes: '',
          timeSpentMin: 30,
          resourceLink: '',
        },
      ],
      questions: [
        {
          id: 'q1',
          title: 'Two Sum',
          link: '',
          difficulty: 'Easy',
          topicTags: ['Arrays'],
          status: 'Solved',
          attempts: 1,
          timeTakenMin: 15,
          approachNotes: '',
          complexity: '',
          weekId: 'w1',
          solvedAt: '2026-12-08',
          createdAt: '2026-12-08T09:00:00Z',
        },
      ],
      logs: [{ date: '2026-12-08', hoursStudied: 1.1, focusArea: 'DSA', topicsDone: [], note: '' }],
    });

    assert.equal(evalResult.allDone, true);
    assert.equal(evalResult.completedCount, 3);
  });

  it('schedules spaced repetition across [1, 3, 7, 14] intervals', () => {
    const baseDate = new Date('2026-12-08T00:00:00Z');
    assert.equal(computeNextRevisionSchedule(1, 'easy', baseDate).nextIntervalDays, 3);
    assert.equal(computeNextRevisionSchedule(3, 'easy', baseDate).nextIntervalDays, 7);
    assert.equal(computeNextRevisionSchedule(7, 'easy', baseDate).nextIntervalDays, 14);
    assert.equal(computeNextRevisionSchedule(7, 'hard', baseDate).nextIntervalDays, 1);

    const { dueQuestions } = getDueRevisions({
      todayKey: '2026-12-08',
      tasks: [],
      questions: [
        {
          id: 'q-due',
          title: '3Sum',
          link: '',
          difficulty: 'Medium',
          topicTags: ['Two Pointers'],
          status: 'Revisit',
          attempts: 1,
          timeTakenMin: 25,
          approachNotes: '',
          complexity: '',
          weekId: 'w2',
          solvedAt: '2026-12-01',
          createdAt: '2026-12-01T00:00:00Z',
          revisitNextAt: '2026-12-07',
          revisitIntervalDays: 1,
        },
        {
          id: 'q-future',
          title: 'Merge Intervals',
          link: '',
          difficulty: 'Medium',
          topicTags: ['Intervals'],
          status: 'Solved',
          attempts: 1,
          timeTakenMin: 20,
          approachNotes: '',
          complexity: '',
          weekId: 'w2',
          solvedAt: '2026-12-05',
          createdAt: '2026-12-05T00:00:00Z',
          revisitNextAt: '2026-12-12',
          revisitIntervalDays: 7,
        },
      ],
    });
    assert.deepEqual(
      dueQuestions.map((q) => q.id),
      ['q-due']
    );
  });

  it('prioritizes Next Best Action strictly: overdue -> today_task -> revisit -> dsa', () => {
    const taskStub = {
      id: 't1',
      weekId: 'w1',
      title: 'Finish Loops',
      type: 'study',
      estMinutes: 30,
      order: 1,
      done: false,
      completedAt: null,
      notes: '',
      timeSpentMin: 0,
      resourceLink: '',
    };
    const questionDue = {
      id: 'q1',
      title: 'Binary Search',
      link: '',
      difficulty: 'Easy',
      topicTags: ['Binary Search'],
      status: 'Revisit',
      attempts: 1,
      timeTakenMin: 15,
      approachNotes: '',
      complexity: '',
      weekId: 'w2',
      solvedAt: '2026-12-01',
      createdAt: '2026-12-01T00:00:00Z',
    };

    const r1 = resolveNextBestAction({
      overdueTasks: [{ task: taskStub, weekIndex: 1, weekEndDate: '2026-12-05' }],
      tasksForToday: [taskStub],
      questions: [questionDue],
      tasks: [taskStub],
      currentWeekId: 'w2',
      dsaTopic: 'Arrays',
      todayKey: '2026-12-08',
    });
    assert.equal(r1.kind, 'overdue');

    const r2 = resolveNextBestAction({
      overdueTasks: [],
      tasksForToday: [taskStub],
      questions: [questionDue],
      tasks: [taskStub],
      currentWeekId: 'w2',
      dsaTopic: 'Arrays',
      todayKey: '2026-12-08',
    });
    assert.equal(r2.kind, 'today_task');

    const r3 = resolveNextBestAction({
      overdueTasks: [],
      tasksForToday: [],
      questions: [questionDue],
      tasks: [],
      currentWeekId: 'w2',
      dsaTopic: 'Arrays',
      todayKey: '2026-12-08',
    });
    assert.equal(r3.kind, 'revisit');

    const r4 = resolveNextBestAction({
      overdueTasks: [],
      tasksForToday: [],
      questions: [],
      tasks: [],
      currentWeekId: 'w2',
      dsaTopic: 'Arrays',
      todayKey: '2026-12-08',
    });
    assert.equal(r4.kind, 'dsa');
  });
});
