import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

describe('Task Q1 Topic Quiz Engine', () => {
  let vite;
  let searchTopicsFuzzy;
  let findNearbyTopics;
  let selectQuizQuestions;
  let scoreQuizAnswers;
  let calculateQuizReward;
  let getQuizXpEarnedToday;
  let buildTopicStatsUpdate;
  let nextQuizRevisionSchedule;
  let extractSmartQuizSuggestions;
  let presentQuestionsBatch;
  let QUIZ_AI_DAILY_XP_CAP;
  let pickRelatedDsaForTopic;
  let pickRelatedDsaForAiTopics;
  let buildQuizCacheKey;
  let computeQuestionHash;
  let LEETCODE_PROBLEMS;
  let QUIZ_QUESTIONS_BY_TOPIC;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    ({
      searchTopicsFuzzy,
      findNearbyTopics,
      selectQuizQuestions,
      scoreQuizAnswers,
      calculateQuizReward,
      getQuizXpEarnedToday,
      buildTopicStatsUpdate,
      nextQuizRevisionSchedule,
      extractSmartQuizSuggestions,
      presentQuestionsBatch,
      QUIZ_AI_DAILY_XP_CAP,
    } = await vite.ssrLoadModule('/src/utils/topicQuiz.ts'));
    ({ pickRelatedDsaForTopic, pickRelatedDsaForAiTopics } = await vite.ssrLoadModule('/src/data/topicToDsa.ts'));
    ({ buildQuizCacheKey, computeQuestionHash } = await vite.ssrLoadModule('/src/utils/aiQuizShared.ts'));
    ({ LEETCODE_PROBLEMS } = await vite.ssrLoadModule('/src/data/leetcodeProblems.ts'));
    ({ QUIZ_QUESTIONS_BY_TOPIC } = await vite.ssrLoadModule('/src/data/quizBank/index.ts'));
    const { seedQuizBankCache } = await vite.ssrLoadModule('/src/data/quizBank/loader.ts');
    seedQuizBankCache(QUIZ_QUESTIONS_BY_TOPIC);
  });

  after(async () => {
    await vite?.close();
  });

  it('fuzzy matches partial, alias, and misspelled queries per language', () => {
    const javaLoops = searchTopicsFuzzy('java', 'loop');
    assert.ok(javaLoops.length > 0);
    assert.equal(javaLoops[0].topic.id, 'java-loops');

    const jsClosures = searchTopicsFuzzy('javascript', 'closure');
    assert.ok(jsClosures.length > 0);
    assert.equal(jsClosures[0].topic.id, 'js-closures');

    const jsCoercion = searchTopicsFuzzy('javascript', '=== equality');
    assert.ok(jsCoercion.some((m) => m.topic.id === 'js-operators-equality'));

    const unknownNearby = findNearbyTopics('javascript', 'quantum-blockchain-unknown', 4);
    assert.equal(unknownNearby.length, 4);
  });

  it('selects 5 unique questions, respects difficulty mix, avoids recent repeats, and remaps option indices', () => {
    const allLoops = QUIZ_QUESTIONS_BY_TOPIC['java-loops'] ?? [];
    assert.ok(allLoops.length >= 12);

    const recentIds = allLoops.slice(0, 5).map((q) => q.id);
    const picked = selectQuizQuestions({
      topicId: 'java-loops',
      difficulty: 'mixed',
      recentQuestionIds: recentIds,
      count: 5,
    });

    assert.equal(picked.length, 5);
    const pickedIds = new Set(picked.map((p) => p.question.id));
    assert.equal(pickedIds.size, 5);
    // All 5 should avoid the 5 recent IDs since 7 unseen remain in a 12+ question topic
    for (const id of recentIds) {
      assert.equal(pickedIds.has(id), false, `Should skip recently seen question ${id}`);
    }

    const difficulties = new Set(picked.map((p) => p.question.difficulty));
    assert.ok(difficulties.has('easy') && difficulties.has('medium'));

    // Verify option permutation faithfully points to the canonical correct option text
    for (const item of picked) {
      assert.equal(
        item.shuffledOptions[item.displayedCorrectIndex],
        item.question.options[item.question.correctIndex]
      );
      const mappedCanonical = item.originalIndices[item.displayedCorrectIndex];
      assert.equal(mappedCanonical, item.question.correctIndex);
    }

    const easyOnly = selectQuizQuestions({
      topicId: 'js-array-methods',
      difficulty: 'easy',
      count: 5,
    });
    assert.equal(easyOnly.length, 5);
    assert.ok(easyOnly.every((p) => p.question.difficulty === 'easy'));
  });

  it('scores canonical answers, treats -1 skips as wrong, and enforces daily 60 XP cap', () => {
    const picked = selectQuizQuestions({ topicId: 'java-arrays', difficulty: 'mixed', count: 5 });
    const qs = picked.map((p) => p.question);

    const perfectAns = qs.map((q) => q.correctIndex);
    const perfectScore = scoreQuizAnswers(qs, perfectAns);
    assert.equal(perfectScore.score, 5);
    assert.equal(perfectScore.wrongQuestionIds.length, 0);

    const rewardPerfect = calculateQuizReward({
      correctCount: 5,
      totalCount: 5,
      existingDailyQuizXp: 0,
    });
    assert.equal(rewardPerfect.rawXp, 35); // 5 * 5 + 10 bonus
    assert.equal(rewardPerfect.awardedXp, 35);
    assert.equal(rewardPerfect.cappedByDailyLimit, false);

    // Next perfect quiz hitting 60 XP/day cap awards remaining 25 instead of 35
    const rewardCapped = calculateQuizReward({
      correctCount: 5,
      totalCount: 5,
      existingDailyQuizXp: 35,
    });
    assert.equal(rewardCapped.awardedXp, 25);
    assert.equal(rewardCapped.cappedByDailyLimit, true);
    assert.equal(rewardCapped.newDailyQuizXp, 60);

    // Verify skip (-1) and wrong choice feed wrongQuestionIds
    const mixedAns = qs.map((q, idx) => (idx === 0 ? -1 : idx === 1 ? (q.correctIndex + 1) % 4 : q.correctIndex));
    const scoredMixed = scoreQuizAnswers(qs, mixedAns);
    assert.equal(scoredMixed.score, 3);
    assert.deepEqual(scoredMixed.wrongQuestionIds, [qs[0].id, qs[1].id]);

    const xpToday = getQuizXpEarnedToday(
      [
        {
          id: 'a1',
          language: 'java',
          topicId: 'java-loops',
          topicName: 'Loops',
          difficulty: 'mixed',
          startedAt: new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          score: 5,
          total: 5,
          questionIds: ['q1'],
          answers: [0],
          xpEarned: 35,
          durationSec: 60,
          source: 'bank',
        },
        {
          id: 'a2',
          language: 'java',
          topicId: 'java-arrays',
          topicName: 'Arrays',
          difficulty: 'mixed',
          startedAt: '2025-01-01T10:00:00.000Z',
          finishedAt: '2025-01-01T10:05:00.000Z',
          score: 4,
          total: 5,
          questionIds: ['q2'],
          answers: [0],
          xpEarned: 20,
          durationSec: 60,
          source: 'bank',
        },
      ],
      new Date()
    );
    assert.equal(xpToday, 35);
  });

  it('schedules spaced revision 1 -> 3 -> 7 -> 14 days for missed quiz questions', () => {
    const sched1 = nextQuizRevisionSchedule({
      currentIntervalDays: null,
      rating: 'hard',
      todayDateKey: '2026-12-09',
    });
    assert.deepEqual(sched1, { intervalDays: 1, nextDateKey: '2026-12-10' });

    const sched2 = nextQuizRevisionSchedule({
      currentIntervalDays: 1,
      rating: 'easy',
      todayDateKey: '2026-12-10',
    });
    assert.deepEqual(sched2, { intervalDays: 3, nextDateKey: '2026-12-13' });

    const sched3 = nextQuizRevisionSchedule({
      currentIntervalDays: 3,
      rating: 'easy',
      todayDateKey: '2026-12-13',
    });
    assert.deepEqual(sched3, { intervalDays: 7, nextDateKey: '2026-12-20' });

    const sched4 = nextQuizRevisionSchedule({
      currentIntervalDays: 7,
      rating: 'easy',
      todayDateKey: '2026-12-20',
    });
    assert.deepEqual(sched4, { intervalDays: 14, nextDateKey: '2027-01-03' });

    const updatedStats = buildTopicStatsUpdate({
      prev: null,
      attempt: {
        id: 'att-1',
        language: 'javascript',
        topicId: 'js-closures',
        topicName: 'Closures',
        difficulty: 'mixed',
        startedAt: '2026-12-09T10:00:00.000Z',
        finishedAt: '2026-12-09T10:02:00.000Z',
        score: 3,
        total: 5,
        questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
        answers: [0, 1, 2, 0, 1],
        xpEarned: 15,
        durationSec: 120,
        source: 'bank',
      },
      wrongQuestionIdsInAttempt: ['q4', 'q5'],
      correctQuestionIdsInAttempt: ['q1', 'q2', 'q3'],
      todayDateKey: '2026-12-09',
    });
    assert.equal(updatedStats.masteryLevel, 'developing');
    assert.deepEqual(updatedStats.wrongQuestionIds, ['q4', 'q5']);
    assert.equal(updatedStats.revisitNextAt, '2026-12-10');
    assert.equal(updatedStats.revisitIntervalDays, 1);
  });

  it('maps quiz topics strictly to verified LEETCODE_PROBLEMS with adaptive ordering', () => {
    const validSlugs = new Set(LEETCODE_PROBLEMS.map((p) => p.slug));

    // Score 5/5 mixed loops -> Medium first + 1 Hard stretch
    const highRec = pickRelatedDsaForTopic({
      topicId: 'java-loops',
      language: 'java',
      score: 5,
      difficultyMode: 'mixed',
      userQuestions: [],
    });
    assert.ok(highRec.orderedProblems.length > 0);
    assert.equal(highRec.orderedProblems[0].difficulty, 'Medium');
    assert.ok(highRec.stretchProblem && highRec.stretchProblem.difficulty === 'Hard');
    for (const p of [...highRec.orderedProblems, ...(highRec.stretchProblem ? [highRec.stretchProblem] : [])]) {
      assert.ok(validSlugs.has(p.slug), `Returned problem ${p.slug} must exist in LEETCODE_PROBLEMS`);
    }

    // Score 1/5 JS closures -> Easy first + suggestRevision
    const lowRec = pickRelatedDsaForTopic({
      topicId: 'js-closures',
      language: 'javascript',
      score: 1,
      difficultyMode: 'mixed',
      userQuestions: [],
    });
    assert.equal(lowRec.suggestRevision, true);
    assert.equal(lowRec.stretchProblem, null);
    assert.match(lowRec.languagePrompt, /JavaScript/);
    assert.equal(lowRec.orderedProblems[0].difficulty, 'Easy');

    // OOP topic -> no direct DSA list + fallback note
    const oopRec = pickRelatedDsaForTopic({
      topicId: 'java-oop-basics',
      language: 'java',
      score: 4,
      difficultyMode: 'mixed',
      userQuestions: [],
    });
    assert.equal(oopRec.orderedProblems.length, 0);
    assert.ok(oopRec.note && oopRec.note.includes('Design'));
  });

  it('extracts smart quiz suggestions from pending Java and JS roadmap tasks', () => {
    const suggestions = extractSmartQuizSuggestions(
      [
        {
          id: 't1',
          weekId: 'w1',
          title: 'Java: write 5 programs on loops & patterns',
          type: 'practice',
          estMinutes: 60,
          order: 1,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          track: 'java',
        },
        {
          id: 't2',
          weekId: 'w2',
          title: 'JS: arrays and map/filter/reduce methods',
          type: 'practice',
          estMinutes: 45,
          order: 2,
          done: false,
          completedAt: null,
          notes: '',
          timeSpentMin: 0,
          track: 'js',
        },
      ],
      'w1',
      3
    );

    assert.ok(suggestions.some((s) => s.topicId === 'java-loops'));
    assert.ok(suggestions.some((s) => s.topicId === 'js-array-methods'));
  });

  it('enforces lower AI XP daily cap, deterministic cache keys, and curated AI DSA filtering', () => {
    assert.equal(QUIZ_AI_DAILY_XP_CAP, 30);

    const k1 = buildQuizCacheKey('javascript', 'Streams   API', 'mixed');
    const k2 = buildQuizCacheKey('javascript', 'streams api', 'mixed');
    assert.equal(k1, k2);
    assert.ok(k1.startsWith('javascript__streams-api__mixed__'));

    const h1 = computeQuestionHash({
      language: 'javascript',
      question: 'What logs here?',
      code: 'console.log(1 + 1);',
    });
    const h2 = computeQuestionHash({
      language: 'javascript',
      question: 'What  logs   here?',
      code: 'console.log(1 + 1);',
    });
    assert.equal(h1, h2);

    const aiXpToday = getQuizXpEarnedToday(
      [
        {
          id: 'ai-1',
          language: 'javascript',
          topicId: 'ai-javascript-streams-api',
          topicName: 'Streams API',
          difficulty: 'mixed',
          startedAt: new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          score: 5,
          total: 5,
          questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
          answers: [0, 1, 2, 3, 0],
          xpEarned: 25,
          durationSec: 45,
          source: 'ai',
        },
        {
          id: 'bank-1',
          language: 'java',
          topicId: 'java-loops',
          topicName: 'Loops',
          difficulty: 'mixed',
          startedAt: new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          score: 5,
          total: 5,
          questionIds: ['q1'],
          answers: [0],
          xpEarned: 35,
          durationSec: 60,
          source: 'bank',
        },
      ],
      new Date(),
      'ai'
    );
    assert.equal(aiXpToday, 25);

    const aiReward = calculateQuizReward({
      correctCount: 5,
      totalCount: 5,
      existingDailyQuizXp: aiXpToday,
      countedForXp: true,
      isAiQuiz: true,
    });
    assert.equal(aiReward.awardedXp, 5);
    assert.equal(aiReward.cappedByDailyLimit, true);

    const sampleBankQs = QUIZ_QUESTIONS_BY_TOPIC['js-loops'].slice(0, 5);
    const batch = presentQuestionsBatch(sampleBankQs);
    assert.equal(batch.length, 5);

    const validSlugs = new Set(LEETCODE_PROBLEMS.map((p) => p.slug));
    const aiDsa = pickRelatedDsaForAiTopics({
      dsaTopics: ['Hash Map', 'NotARealTopic', 'Two Pointers'],
      language: 'javascript',
      topicName: 'Streams API',
      score: 4,
      difficultyMode: 'mixed',
      userQuestions: [],
    });
    assert.ok(aiDsa.orderedProblems.length > 0);
    for (const p of aiDsa.orderedProblems) {
      assert.ok(validSlugs.has(p.slug));
      assert.ok(
        p.topics.some((t) => t === 'Hash Map' || t === 'Two Pointers'),
        `Unexpected DSA topic ${p.topics.join(',')} leaked past allowlist`
      );
    }
  });
});
