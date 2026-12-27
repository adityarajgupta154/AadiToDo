// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-7NCB6LPINU
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
import { parseA2zText, splitLevelTag } from '../scripts/parseA2z.mjs';
import { mergeImportedLinks, validateHttpsAllowedHost } from '../scripts/importA2zLinks.mjs';
import { validateA2zIntegrity } from '../scripts/checkA2zIntegrity.mjs';

let vite;
let A2Z_SHEET;
let A2Z_ITEMS;
let resolveA2zItemLinks;
let buildLeetCodeDirectUrl;
let buildLeetCodeSearchUrl;
let buildTufFallbackSearchUrl;
let TUF_CANONICAL_SHEET_URL;
let validateA2zOverrideUrl;
let computeGroupProgress;
let computeSectionProgress;
let computeOverallA2zProgress;
let computeLevelBreakdown;
let computeSolvedTodayCount;
let computeA2zPaceEstimate;
let findNextUpItem;
let findResumeItem;
let filterA2zSheet;
let computeA2zHeatmap12Weeks;
let parseA2zHash;
let buildA2zHash;
let matchA2zToLeetcodeQuestion;
let buildTrackerInputFromA2z;
let findSolvedTrackerMatchForA2zItem;
let shouldAutoLogOnA2zTick;
let DEFAULT_A2Z_WEEK_MAPPINGS;
let getWeekA2zSummary;
let validateRoadmapBackup;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  });
  ({ A2Z_SHEET, A2Z_ITEMS } = await vite.ssrLoadModule('/src/data/a2z/sheet.ts'));
  ({
    resolveA2zItemLinks,
    buildLeetCodeDirectUrl,
    buildLeetCodeSearchUrl,
    buildTufFallbackSearchUrl,
    TUF_CANONICAL_SHEET_URL,
  } = await vite.ssrLoadModule('/src/data/a2z/links.ts'));
  ({ validateA2zOverrideUrl } = await vite.ssrLoadModule('/src/data/a2z/linkOverrides.ts'));
  ({
    computeGroupProgress,
    computeSectionProgress,
    computeOverallA2zProgress,
  } = await vite.ssrLoadModule('/src/data/a2z/progress.ts'));
  ({
    computeLevelBreakdown,
    computeSolvedTodayCount,
    computeA2zPaceEstimate,
    findNextUpItem,
    findResumeItem,
    filterA2zSheet,
    computeA2zHeatmap12Weeks,
    parseA2zHash,
    buildA2zHash,
  } = await vite.ssrLoadModule('/src/data/a2z/selectors.ts'));
  ({
    matchA2zToLeetcodeQuestion,
    buildTrackerInputFromA2z,
    findSolvedTrackerMatchForA2zItem,
    shouldAutoLogOnA2zTick,
  } = await vite.ssrLoadModule('/src/data/a2z/trackerSync.ts'));
  ({
    DEFAULT_A2Z_WEEK_MAPPINGS,
    getWeekA2zSummary,
  } = await vite.ssrLoadModule('/src/data/a2z/weekMap.ts'));
  ({ validateRoadmapBackup } = await vite.ssrLoadModule('/src/lib/backupImport.ts'));
});

after(async () => {
  await vite?.close();
});

describe('Striver A2Z parser & structure', () => {
  it('splits glued and spaced Basic/Core/Pro tags cleanly', () => {
    assert.deepEqual(splitLevelTag('Pattern 1Basic'), { title: 'Pattern 1', level: 'Basic' });
    assert.deepEqual(splitLevelTag('Learn C++Basic'), { title: 'Learn C++', level: 'Basic' });
    assert.deepEqual(splitLevelTag('Lower Bound Core'), { title: 'Lower Bound', level: 'Core' });
    assert.deepEqual(splitLevelTag('Minimum Window SubstringPro'), {
      title: 'Minimum Window Substring',
      level: 'Pro',
    });
    assert.deepEqual(splitLevelTag('Breaking The Myth'), {
      title: 'Breaking The Myth',
      level: undefined,
    });
  });

  it('detects theory items, problems, contest markers, and Heaps -> FAQs missingItems gap', () => {
    const raw = fs.readFileSync('docs/a2z-structure.txt', 'utf8');
    const parsed = parseA2zText(raw);

    assert.equal(parsed.summary.totalSections, 20);
    assert.equal(parsed.summary.totalGroups, 84);
    assert.equal(parsed.summary.totalProblems, 474);
    assert.equal(parsed.summary.totalTheory, 10);
    assert.equal(parsed.summary.totalContests, 15);
    assert.equal(parsed.summary.totalMissingPlaceholders, 11);
    assert.equal(parsed.summary.totalDeclared, 495);

    const heaps = parsed.sections.find((s) => s.slug === 'heaps');
    assert.ok(heaps);
    const heapsFaqs = heaps.groups.find((g) => g.slug === 'faqs');
    assert.ok(heapsFaqs);
    assert.equal(heapsFaqs.items.length, 0);
    assert.equal(heapsFaqs.missingItems, 11);

    const arrays = parsed.sections.find((s) => s.slug === 'arrays');
    assert.equal(arrays?.contest?.kind, 'contest');
    assert.equal(arrays?.contest?.contestProblemsCount, 3);
    assert.equal(arrays?.contest?.contestDuration, '2 hours');
  });

  it('produces globally unique, stable slug path IDs even for repeated titles', () => {
    const ids = A2Z_ITEMS.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.includes('arrays/faqs-medium/two-sum'));
    assert.ok(ids.includes('beginner-problems/basic-arrays/reverse-an-array'));
    assert.ok(ids.includes('beginner-problems/basic-recursion/reverse-an-array-2'));
  });

  it('passes reconciliation on 19/20 sections with only Heaps -> FAQs flagged', () => {
    const mismatches = A2Z_SHEET.reconciliation.filter((r) => r.status === 'MISMATCH');
    assert.equal(mismatches.length, 2);
    assert.equal(mismatches[0].sectionTitle, 'Heaps');
    assert.equal(mismatches[0].groupTitle, 'FAQs');
    assert.equal(mismatches[0].missingItems, 11);
    assert.equal(mismatches[1].sectionTitle, 'Heaps');
    assert.equal(mismatches[1].scope, 'section');
  });
});

describe('A2Z link builders & override validation', () => {
  it('builds direct links for verified items and honest search/fallback links for others', () => {
    const twoSum = A2Z_ITEMS.find((i) => i.id === 'arrays/faqs-medium/two-sum');
    assert.ok(twoSum);
    const resolvedVerified = resolveA2zItemLinks(twoSum);
    assert.equal(resolvedVerified.leetcode.mode, 'verified');
    assert.equal(resolvedVerified.leetcode.showLeetCodeIcon, true);
    assert.equal(resolvedVerified.leetcode.href, 'https://leetcode.com/problems/two-sum/');
    assert.equal(resolvedVerified.tuf.mode, 'verified');
    assert.equal(resolvedVerified.tuf.isExactProblem, true);
    assert.equal(resolvedVerified.tuf.href, 'https://takeuforward.org/practice/dsa/two-sum');
    assert.equal(resolvedVerified.tuf.label, 'Solve on takeUforward: Two Sum');
    assert.equal(resolvedVerified.tuf.fallbackSearchHref, buildTufFallbackSearchUrl('Two Sum'));

    const pattern1 = A2Z_ITEMS.find((i) => i.id === 'beginner-problems/patterns/pattern-1');
    assert.ok(pattern1);
    const resolvedPattern = resolveA2zItemLinks(pattern1);
    assert.equal(resolvedPattern.leetcode.mode, 'search');
    assert.equal(resolvedPattern.leetcode.showLeetCodeIcon, false);
    assert.equal(resolvedPattern.leetcode.searchHref, buildLeetCodeSearchUrl('Pattern 1'));
    assert.equal(resolvedPattern.leetcode.label, 'Search on LeetCode (may not match exactly)');
    assert.equal(resolvedPattern.tuf.mode, 'verified');
    assert.equal(resolvedPattern.tuf.isExactProblem, true);
    assert.equal(resolvedPattern.tuf.href, 'https://takeuforward.org/practice/dsa/pattern-1');
    assert.equal(resolvedPattern.otherPlatform, 'none');

    // Fallback problem without verified TUF page stays on sheet fallback with LeetCode hidden
    const fallbackItem = A2Z_ITEMS.find(
      (i) => i.kind === 'problem' && i.links?.tuf?.status === 'sheet-fallback'
    );
    assert.ok(fallbackItem);
    const resolvedFallback = resolveA2zItemLinks(fallbackItem);
    assert.equal(resolvedFallback.tuf.mode, 'sheet-fallback');
    assert.equal(resolvedFallback.tuf.isExactProblem, false);
    assert.equal(resolvedFallback.tuf.href, TUF_CANONICAL_SHEET_URL);

    // Override wins for both TUF & LeetCode and enables LeetCode icon
    const resolvedOverride = resolveA2zItemLinks(pattern1, {
      leetcode: 'https://leetcode.com/problems/two-sum/',
      tuf: 'https://takeuforward.org/practice/dsa/pattern-1',
    });
    assert.equal(resolvedOverride.leetcode.mode, 'override');
    assert.equal(resolvedOverride.leetcode.showLeetCodeIcon, true);
    assert.equal(resolvedOverride.leetcode.href, 'https://leetcode.com/problems/two-sum/');
    assert.equal(resolvedOverride.tuf.mode, 'override');
    assert.equal(resolvedOverride.tuf.isExactProblem, true);
    assert.equal(resolvedOverride.tuf.href, 'https://takeuforward.org/practice/dsa/pattern-1');

    // Theory item always resolves to sheet fallback
    const theoryItem = A2Z_ITEMS.find((i) => i.kind === 'theory');
    if (theoryItem) {
      const resolvedTheory = resolveA2zItemLinks(theoryItem);
      assert.equal(resolvedTheory.tuf.mode, 'sheet-fallback');
      assert.equal(resolvedTheory.tuf.isExactProblem, false);
      assert.equal(resolvedTheory.tuf.label, 'Open sheet');
    }

    // Simulate unverified item never showing verified badge or LeetCode icon
    const unverifiedItem = {
      ...pattern1,
      links: {
        leetcode: { slug: 'two-sum', status: 'unverified' },
        tuf: { url: TUF_CANONICAL_SHEET_URL, status: 'sheet-fallback' },
        otherPlatform: 'none',
      },
    };
    const resolvedUnverified = resolveA2zItemLinks(unverifiedItem);
    assert.equal(resolvedUnverified.leetcode.mode, 'search');
    assert.equal(resolvedUnverified.leetcode.showLeetCodeIcon, false);
    assert.equal(buildLeetCodeDirectUrl('two-sum'), 'https://leetcode.com/problems/two-sum/');
  });

  it('validates https-only allowlisted hosts for user and imported overrides', () => {
    assert.equal(validateA2zOverrideUrl('https://leetcode.com/problems/two-sum/').valid, true);
    assert.equal(
      validateA2zOverrideUrl('https://takeuforward.org/practice/dsa/two-sum').valid,
      true
    );
    assert.equal(
      validateA2zOverrideUrl('https://www.geeksforgeeks.org/problems/leaders-in-an-array/').valid,
      true
    );
    assert.equal(
      validateA2zOverrideUrl('http://leetcode.com/problems/two-sum/').valid,
      false
    );
    assert.equal(
      validateA2zOverrideUrl('https://evil.com/leetcode.com').valid,
      false
    );
    assert.equal(
      validateHttpsAllowedHost('https://github.com/striver/solutions').valid,
      true
    );

    const twoSum = A2Z_ITEMS.find((i) => i.id === 'arrays/faqs-medium/two-sum');
    const overridden = resolveA2zItemLinks(twoSum, {
      leetcode: 'https://www.geeksforgeeks.org/problems/key-pair/',
    });
    assert.equal(overridden.leetcode.mode, 'override');
    assert.equal(overridden.otherPlatform, 'gfg');

    const validIds = new Set(A2Z_ITEMS.map((i) => i.id));
    assert.throws(() =>
      mergeImportedLinks({}, { 'does/not/exist': { leetcode: 'https://leetcode.com/x' } }, validIds)
    );
    assert.throws(() =>
      mergeImportedLinks(
        {},
        { 'arrays/faqs-medium/two-sum': { leetcode: 'https://bad-host.org/x' } },
        validIds
      )
    );
  });

  it('passes build integrity check (unique IDs + no unverified links marked verified)', () => {
    const stats = validateA2zIntegrity();
    assert.equal(stats.sections, 20);
    assert.equal(stats.groups, 84);
  });
});

describe('A2Z progress aggregation helpers', () => {
  it('excludes theory & contests from problem totals while counting lectures separately', () => {
    const beginner = A2Z_SHEET.sections.find((s) => s.id === 'beginner-problems');
    assert.ok(beginner);

    const progressDoc = {
      items: {
        'beginner-problems/fundamentals-of-programming/breaking-the-myth': { done: true, bookmarked: true },
        'beginner-problems/patterns/pattern-1': { done: true },
      },
    };

    const sectionStats = computeSectionProgress(beginner, progressDoc);
    assert.equal(sectionStats.problemsTotal, 76); // 83 declared - 7 untagged theory items
    assert.equal(sectionStats.problemsDone, 1);
    assert.equal(sectionStats.lecturesTotal, 7);
    assert.equal(sectionStats.lecturesDone, 1);
    assert.equal(sectionStats.bookmarkedCount, 1);

    const groupStats = computeGroupProgress(beginner.groups[0], progressDoc.items);
    assert.equal(groupStats.problemsTotal, 0);
    assert.equal(groupStats.lecturesTotal, 7);
    assert.equal(groupStats.lecturesDone, 1);

    const overall = computeOverallA2zProgress(A2Z_SHEET, { 'beginner-problems': progressDoc });
    assert.equal(overall.problemsTotal, 474);
    assert.equal(overall.lecturesTotal, 10);
    assert.equal(overall.missingItemsTotal, 11);
    assert.equal(overall.problemsDone, 1);
    assert.equal(overall.lecturesDone, 1);
  });

  it('computes level breakdown, today solved count, pace projection, and next/resume targets', () => {
    const now = new Date('2026-12-11T12:00:00.000Z');
    const progressBySection = {
      arrays: {
        items: {
          'arrays/fundamentals/linear-search': { done: true, doneAt: '2026-12-11T10:00:00.000Z' },
          'arrays/faqs-medium/two-sum': { done: true, doneAt: '2026-12-10T10:00:00.000Z' },
          'arrays/faqs-medium/4-sum': { done: true, doneAt: '2026-12-09T10:00:00.000Z' },
        },
      },
    };

    const levels = computeLevelBreakdown(A2Z_SHEET, progressBySection);
    assert.equal(levels.Basic.done, 2);
    assert.equal(levels.Pro.done, 1);
    assert.equal(levels.Basic.total + levels.Core.total + levels.Pro.total, 474);

    assert.equal(computeSolvedTodayCount(progressBySection, '2026-12-11'), 1);

    const pace = computeA2zPaceEstimate(A2Z_SHEET, progressBySection, 10, now);
    assert.equal(pace.solvedLast14Days, 3);
    assert.equal(pace.solvedThisWeek, 3);
    assert.equal(pace.behindTarget, true);
    assert.ok(pace.projectedDateLabel);

    const nextUp = findNextUpItem(A2Z_SHEET, progressBySection, 'arrays/fundamentals/linear-search');
    assert.equal(nextUp?.section.id, 'arrays');
    assert.equal(nextUp?.item.id, 'arrays/fundamentals/largest-element');

    const resume = findResumeItem(A2Z_SHEET, 'arrays/faqs-medium/two-sum');
    assert.equal(resume?.item.title, 'Two Sum');

    const heatmap = computeA2zHeatmap12Weeks(progressBySection, now);
    assert.equal(heatmap.length, 84);
    assert.equal(heatmap[heatmap.length - 1].count, 1);
  });

  it('filters by fuzzy search query, level, status, link type, and parses deep hashes', () => {
    const progressBySection = {
      arrays: {
        items: {
          'arrays/faqs-medium/two-sum': { done: true, bookmarked: true, note: 'Use HashMap' },
        },
      },
    };
    const settings = {
      linkOverrides: {
        'arrays/faqs-medium/leaders-in-an-array': {
          leetcode: 'https://leetcode.com/problems/buildings-with-an-ocean-view/',
        },
      },
    };

    const twoSumSearch = filterA2zSheet(A2Z_SHEET, progressBySection, settings, {
      query: 'two sum',
      levels: [],
      statuses: [],
      linkTypes: [],
      sectionId: 'all',
    });
    assert.ok(twoSumSearch.totalMatched >= 1);
    assert.ok(
      twoSumSearch.groups.some((g) => g.matches.some((m) => m.item.id === 'arrays/faqs-medium/two-sum'))
    );

    const bookmarkedPro = filterA2zSheet(A2Z_SHEET, progressBySection, settings, {
      query: '',
      levels: ['Basic'],
      statuses: ['bookmarked', 'has-note'],
      linkTypes: ['lc-direct'],
      sectionId: 'arrays',
    });
    assert.equal(bookmarkedPro.totalMatched, 1);
    assert.equal(bookmarkedPro.groups[0].matches[0].item.id, 'arrays/faqs-medium/two-sum');

    assert.deepEqual(parseA2zHash('#arrays/faqs-medium'), {
      sectionSlug: 'arrays',
      groupSlug: 'faqs-medium',
    });
    assert.equal(buildA2zHash('arrays', 'faqs-medium'), '#arrays/faqs-medium');
  });
});

describe('Task S3 — A2Z tracker sync, dedupe & 24-week mapping quotas', () => {
  it('matches existing tracker entries by ID, verified slug, or title without duplicating', () => {
    const twoSum = A2Z_ITEMS.find((i) => i.id === 'arrays/faqs-medium/two-sum');
    assert.ok(twoSum);
    const resolved = resolveA2zItemLinks(twoSum);

    const existingQuestions = [
      {
        id: 'lc-existing-1',
        title: 'Two Sum',
        link: 'https://leetcode.com/problems/two-sum/',
        number: 1,
        difficulty: 'Easy',
        topicTags: ['Array', 'Hash Table'],
        status: 'Solved',
        attempts: 1,
        timeTakenMin: 15,
        approachNotes: '',
        complexity: 'O(n)',
        weekId: 'w4',
        solvedAt: '2026-12-10',
      },
    ];

    const matchedBySlug = matchA2zToLeetcodeQuestion(twoSum, resolved, existingQuestions);
    assert.equal(matchedBySlug?.id, 'lc-existing-1');

    const reverseMatch = findSolvedTrackerMatchForA2zItem(twoSum, resolved, existingQuestions, {
      done: false,
    });
    assert.equal(reverseMatch?.id, 'lc-existing-1');

    assert.equal(shouldAutoLogOnA2zTick(twoSum, resolved, 'ask'), 'ask');
    assert.equal(shouldAutoLogOnA2zTick(twoSum, resolved, 'always'), 'always');
    assert.equal(shouldAutoLogOnA2zTick(twoSum, resolved, 'never'), 'skip');

    // Tier difficulty fallback & Stuck spaced revision scheduling
    const linearSearch = A2Z_ITEMS.find((i) => i.id === 'arrays/fundamentals/linear-search');
    assert.ok(linearSearch);
    const lsResolved = resolveA2zItemLinks(linearSearch);
    const stuckPayload = buildTrackerInputFromA2z({
      item: linearSearch,
      sectionTitle: 'Arrays',
      resolved: lsResolved,
      status: 'Stuck',
      weekId: 'w4',
      todayKey: '2026-12-11',
    });
    assert.equal(stuckPayload.difficulty, 'Easy');
    assert.equal(stuckPayload.estimatedDifficulty, true);
    assert.equal(stuckPayload.status, 'Stuck');
    assert.equal(stuckPayload.revisitIntervalDays, 1);
    assert.equal(stuckPayload.revisitNextAt, '2026-12-12');
    assert.ok(stuckPayload.topicTags.includes('Arrays'));
  });

  it('aligns 24-week A2Z mapping quotas with Month 1 (25-30), Month 2 (50-65), Month 4 (120+)', () => {
    assert.equal(DEFAULT_A2Z_WEEK_MAPPINGS.length, 24);
    const validGroupIds = new Set(A2Z_SHEET.sections.flatMap((s) => s.groups.map((g) => g.id)));

    for (const entry of DEFAULT_A2Z_WEEK_MAPPINGS) {
      assert.ok(entry.groupIds.length > 0, `${entry.weekId} must map >= 1 group`);
      for (const gid of entry.groupIds) {
        assert.ok(validGroupIds.has(gid), `Unknown A2Z group id "${gid}" in ${entry.weekId}`);
      }
    }

    const month1Quota = DEFAULT_A2Z_WEEK_MAPPINGS.slice(0, 4).reduce((s, m) => s + m.weeklyQuota, 0);
    const month2CumQuota = DEFAULT_A2Z_WEEK_MAPPINGS.slice(0, 8).reduce((s, m) => s + m.weeklyQuota, 0);
    const month4CumQuota = DEFAULT_A2Z_WEEK_MAPPINGS.slice(0, 16).reduce((s, m) => s + m.weeklyQuota, 0);

    assert.ok(month1Quota >= 25 && month1Quota <= 30, `Month 1 quota ${month1Quota} out of 25-30`);
    assert.ok(month2CumQuota >= 50 && month2CumQuota <= 65, `Month 2 cum quota ${month2CumQuota} out of 50-65`);
    assert.ok(month4CumQuota >= 120, `Month 4 cum quota ${month4CumQuota} < 120`);

    const w1Summary = getWeekA2zSummary(
      'w1',
      A2Z_SHEET,
      { 'beginner-problems': { items: { 'beginner-problems/language-basics/input-output': { done: true } } } },
      null,
      3
    );
    assert.equal(w1Summary.weeklyQuota, 7);
    assert.equal(w1Summary.nextUnsolved.length, 3);
    assert.equal(w1Summary.quizTopic?.topicId, 'java-loops');
  });

  it('validates a2zProgress and a2zSettings inside JSON backups and rejects invalid override hosts', () => {
    const basePayload = {
      version: 1,
      exportedAt: '2026-12-11T12:00:00.000Z',
      profile: { startDate: '2026-12-01', dailyTargetHours: 3.5, theme: 'light' },
      weeks: [],
      tasks: [],
      leetcode: [],
      projects: [],
      logs: [],
      resources: [],
      a2zProgress: {
        arrays: {
          updatedAt: '2026-12-11T12:00:00.000Z',
          items: { 'arrays/faqs-medium/two-sum': { done: true, loggedQuestionId: 'lc-1' } },
        },
      },
      a2zSettings: {
        paceTargetPerWeek: 12,
        autoLogMode: 'always',
        syncFromTracker: true,
        weekMapOverrides: { w1: ['beginner-problems/patterns'] },
      },
    };
    const parsed = validateRoadmapBackup(basePayload);
    assert.equal(parsed.a2zSettings?.autoLogMode, 'always');
    assert.equal(parsed.a2zProgress?.arrays?.items['arrays/faqs-medium/two-sum'].done, true);

    assert.throws(() =>
      validateRoadmapBackup({
        ...basePayload,
        a2zSettings: {
          linkOverrides: {
            'arrays/faqs-medium/two-sum': { leetcode: 'https://evil.example.com/phish' },
          },
        },
      })
    );
  });
});
