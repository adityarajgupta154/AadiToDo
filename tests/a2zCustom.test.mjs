// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JHI6EZ5HSA
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let vite;
let buildCustomProblemsCsv;
let computeEffectiveA2zProgress;
let computeSectionCustomCounts;
let customDifficultyToXp;
let findDuplicateCustomAndOfficial;
let getMyProblemsGroupId;
let sumCustomCountsMap;
let detectPlatformFromUrl;
let extractLeetCodeSlug;
let guessTitleFromUrl;
let MAX_BULK_ADD_ITEMS;
let normalizeAndValidateCustomUrl;
let parseBulkProblemLines;
let suggestTopicFromText;
let A2Z_SHEET;
let validateRoadmapBackup;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  const customHelpers = await vite.ssrLoadModule('/src/data/a2z/customHelpers.ts');
  const platforms = await vite.ssrLoadModule('/src/data/a2z/platforms.ts');
  const sheet = await vite.ssrLoadModule('/src/data/a2z/sheet.ts');
  const backupImport = await vite.ssrLoadModule('/src/lib/backupImport.ts');

  ({
    buildCustomProblemsCsv,
    computeEffectiveA2zProgress,
    computeSectionCustomCounts,
    customDifficultyToXp,
    findDuplicateCustomAndOfficial,
    getMyProblemsGroupId,
    sumCustomCountsMap,
  } = customHelpers);
  ({
    detectPlatformFromUrl,
    extractLeetCodeSlug,
    guessTitleFromUrl,
    MAX_BULK_ADD_ITEMS,
    normalizeAndValidateCustomUrl,
    parseBulkProblemLines,
    suggestTopicFromText,
  } = platforms);
  ({ A2Z_SHEET } = sheet);
  ({ validateRoadmapBackup } = backupImport);
});

after(async () => {
  await vite?.close();
});

describe('Task S5 — URL normalization, validation & safety', () => {
  it('accepts https URLs, strips tracking params & trailing slash, and lowercases host', () => {
    const res = normalizeAndValidateCustomUrl(
      '  https://Practice.GeeksForGeeks.org/problems/reverse-a-linked-list/1/?utm_source=x&fbclid=abc&ref=nav  '
    );
    assert.equal(res.valid, true);
    assert.equal(
      res.normalized,
      'https://practice.geeksforgeeks.org/problems/reverse-a-linked-list/1'
    );
    assert.equal(res.platform, 'gfg');
  });

  it('rejects javascript:, data:, file:, http:, and credentialed URLs', () => {
    const badUrls = [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'http://leetcode.com/problems/two-sum/',
      'https://user:pass@leetcode.com/problems/two-sum/',
      `https://example.com/${'a'.repeat(500)}`,
      'not a url',
    ];
    for (const bad of badUrls) {
      const res = normalizeAndValidateCustomUrl(bad);
      assert.equal(res.valid, false, `Expected invalid for ${bad}`);
    }
  });
});

describe('Task S5 — Platform detection & title guessing', () => {
  it('detects all major competitive programming and interview platforms', () => {
    assert.equal(detectPlatformFromUrl('https://leetcode.com/problems/two-sum/'), 'leetcode');
    assert.equal(
      detectPlatformFromUrl('https://practice.geeksforgeeks.org/problems/kadanes-algorithm/1'),
      'gfg'
    );
    assert.equal(
      detectPlatformFromUrl('https://www.geeksforgeeks.org/problems/missing-number-in-array/1'),
      'gfg'
    );
    assert.equal(
      detectPlatformFromUrl('https://www.naukri.com/code360/problems/two-sum_839653'),
      'codingninjas'
    );
    assert.equal(
      detectPlatformFromUrl('https://www.codingninjas.com/studio/problems/two-sum'),
      'codingninjas'
    );
    assert.equal(
      detectPlatformFromUrl('https://codeforces.com/problemset/problem/4/A'),
      'codeforces'
    );
    assert.equal(detectPlatformFromUrl('https://www.codechef.com/problems/FLOW001'), 'codechef');
    assert.equal(
      detectPlatformFromUrl('https://www.hackerrank.com/challenges/solve-me-first'),
      'hackerrank'
    );
    assert.equal(
      detectPlatformFromUrl('https://www.interviewbit.com/problems/merge-overlapping-intervals/'),
      'interviewbit'
    );
    assert.equal(detectPlatformFromUrl('https://cses.fi/problemset/task/1068'), 'cses');
    assert.equal(
      detectPlatformFromUrl('https://atcoder.jp/contests/abc300/tasks/abc300_a'),
      'atcoder'
    );
    assert.equal(detectPlatformFromUrl('https://takeuforward.org/practice/dsa/two-sum'), 'tuf');
    assert.equal(detectPlatformFromUrl('https://myblog.example.org/dsa/dp'), 'other');
  });

  it('guesses readable titles from problem URLs and extracts LeetCode slugs', () => {
    assert.equal(
      guessTitleFromUrl('https://leetcode.com/problems/longest-palindromic-substring/'),
      'Longest Palindromic Substring'
    );
    assert.equal(
      guessTitleFromUrl('https://www.geeksforgeeks.org/problems/reverse-a-linked-list-1587115620/1'),
      'Reverse a Linked List'
    );
    assert.equal(
      extractLeetCodeSlug('https://leetcode.com/problems/two-sum/description/'),
      'two-sum'
    );
  });

  it('suggests relevant A2Z sections from problem keywords', () => {
    const ll = suggestTopicFromText('Reverse a Linked List', [], A2Z_SHEET.sections);
    assert.equal(ll?.sectionId, 'linked-list');
    const dp = suggestTopicFromText('Longest Common Subsequence DP', ['DP'], A2Z_SHEET.sections);
    assert.equal(dp?.sectionId, 'dynamic-programming');
  });
});

describe('Task S5 — Bulk line parsing', () => {
  it('parses mixed bulk lines and enforces MAX_BULK_ADD_ITEMS = 30', () => {
    const lines = [
      'https://leetcode.com/problems/two-sum/',
      'My Custom Problem | https://www.geeksforgeeks.org/problems/abc/1',
      'javascript:alert(1)',
      '',
      ...Array.from(
        { length: 35 },
        (_, i) => `https://codeforces.com/problemset/problem/100/${i + 1}`
      ),
    ].join('\n');

    const { entries, truncatedCount } = parseBulkProblemLines(lines);
    assert.equal(entries.length, MAX_BULK_ADD_ITEMS);
    assert.equal(truncatedCount, 8);
    assert.equal(entries[0].valid, true);
    assert.equal(entries[0].platform, 'leetcode');
    assert.equal(entries[1].title, 'My Custom Problem');
    assert.equal(entries[1].platform, 'gfg');
    assert.equal(entries[2].valid, false);
  });
});

describe('Task S5 — Progress totals, XP, duplicate detection & CSV escaping', () => {
  it('keeps official 474 separate when includeExtras is OFF and combines when ON', () => {
    const customCounts = {
      arrays: { total: 3, solved: 2, todo: 1 },
      'linked-list': { total: 2, solved: 1, todo: 1 },
    };

    const off = computeEffectiveA2zProgress({
      officialDone: 13,
      officialTotal: 474,
      customCounts,
      includeExtras: false,
    });
    assert.equal(off.displayDone, 13);
    assert.equal(off.displayTotal, 474);
    assert.equal(off.extraTotal, 5);
    assert.equal(off.extraDone, 3);
    assert.equal(off.extraTodo, 2);

    const on = computeEffectiveA2zProgress({
      officialDone: 13,
      officialTotal: 474,
      customCounts,
      includeExtras: true,
    });
    assert.equal(on.displayDone, 16);
    assert.equal(on.displayTotal, 479);
  });

  it('prefers loaded section doc over stale customCounts summary', () => {
    const counts = sumCustomCountsMap(
      { arrays: { total: 1, solved: 0, todo: 1 } },
      {
        arrays: {
          items: {
            c1: {
              id: 'c1',
              title: 'Sample',
              url: 'https://leetcode.com/problems/sample/',
              platform: 'leetcode',
              level: 'Easy',
              groupId: getMyProblemsGroupId('arrays'),
              sectionId: 'arrays',
              status: 'solved',
              done: true,
              createdAt: '2026-12-25T00:00:00.000Z',
              updatedAt: '2026-12-25T00:00:00.000Z',
              attempts: 1,
              timeTakenMin: 15,
              tags: [],
              approach: '',
              timeComplexity: '',
              spaceComplexity: '',
              notes: '',
              bookmarked: false,
              order: 1,
            },
            c2: {
              id: 'c2',
              title: 'Sample 2',
              url: '',
              platform: 'other',
              level: 'Hard',
              groupId: getMyProblemsGroupId('arrays'),
              sectionId: 'arrays',
              status: 'todo',
              done: false,
              createdAt: '2026-12-25T00:00:00.000Z',
              updatedAt: '2026-12-25T00:00:00.000Z',
              attempts: 0,
              timeTakenMin: 0,
              tags: [],
              approach: '',
              timeComplexity: '',
              spaceComplexity: '',
              notes: '',
              bookmarked: false,
              order: 2,
            },
          },
        },
      }
    );
    assert.deepEqual(counts, { total: 2, solved: 1, todo: 1 });
    assert.equal(computeSectionCustomCounts(undefined).total, 0);
  });

  it('maps custom difficulty to XP consistently (Easy 5 / Medium 10 / Hard 20)', () => {
    assert.equal(customDifficultyToXp('Easy'), 5);
    assert.equal(customDifficultyToXp('Medium'), 10);
    assert.equal(customDifficultyToXp('Hard'), 20);
  });

  it('detects duplicates against official A2Z sheet AND existing custom items', () => {
    const officialHit = findDuplicateCustomAndOfficial(
      { url: 'https://leetcode.com/problems/two-sum/' },
      A2Z_SHEET,
      {}
    );
    assert.ok(officialHit.officialMatch);
    assert.equal(officialHit.officialMatch.item.title, 'Two Sum');

    const customHit = findDuplicateCustomAndOfficial(
      { url: 'https://www.geeksforgeeks.org/problems/my-unique-gfg/1?utm_source=copy' },
      A2Z_SHEET,
      {
        'linked-list': {
          items: {
            c1: {
              id: 'c1',
              title: 'My Unique GFG',
              url: 'https://www.geeksforgeeks.org/problems/my-unique-gfg/1',
              platform: 'gfg',
              level: 'Medium',
              groupId: getMyProblemsGroupId('linked-list'),
              sectionId: 'linked-list',
              status: 'solved',
              done: true,
              createdAt: '2026-12-25T00:00:00.000Z',
              updatedAt: '2026-12-25T00:00:00.000Z',
              attempts: 1,
              timeTakenMin: 20,
              tags: [],
              approach: '',
              timeComplexity: '',
              spaceComplexity: '',
              notes: '',
              bookmarked: false,
              order: 1,
            },
          },
        },
      }
    );
    assert.ok(customHit.customMatch);
    assert.equal(customHit.customMatch.id, 'c1');
  });

  it('escapes quotes and commas cleanly in CSV export', () => {
    const csv = buildCustomProblemsCsv(
      [
        {
          id: 'c1',
          title: 'Two Sum, "Variant"',
          url: 'https://leetcode.com/problems/two-sum/',
          platform: 'leetcode',
          level: 'Easy',
          groupId: 'arrays__my-problems',
          sectionId: 'arrays',
          status: 'solved',
          done: true,
          solvedOn: '2026-12-25',
          createdAt: '2026-12-25T00:00:00.000Z',
          updatedAt: '2026-12-25T00:00:00.000Z',
          attempts: 2,
          timeTakenMin: 25,
          tags: ['HashMap', 'Array'],
          approach: 'Use map',
          timeComplexity: 'O(n)',
          spaceComplexity: 'O(n)',
          notes: 'Check edge, case',
          bookmarked: false,
          order: 1,
        },
      ],
      new Map([['arrays', 'Arrays']])
    );
    assert.ok(csv.includes('"Two Sum, ""Variant"""'));
    assert.ok(csv.includes('"Check edge, case"'));
  });

  it('validates backup payloads containing a2zCustom & extraLinks round-trip', () => {
    const payload = {
      version: 1,
      exportedAt: '2026-12-25T00:00:00.000Z',
      profile: { startDate: '2026-01-01', dailyTargetHours: 3.5, theme: 'light' },
      weeks: [],
      tasks: [],
      leetcode: [],
      projects: [],
      logs: [],
      resources: [],
      a2zSettings: {
        includeExtrasInProgress: false,
        defaultCustomPlatform: 'gfg',
        defaultCustomDifficulty: 'Medium',
        extraLinks: {
          'arrays/faqs-medium/two-sum': [
            {
              url: 'https://www.geeksforgeeks.org/problems/key-pair5616/1',
              platform: 'gfg',
              label: 'My GFG sol',
            },
          ],
        },
      },
      a2zCustom: {
        'linked-list': {
          updatedAt: '2026-12-25T00:00:00.000Z',
          groups: {
            'grp-1': { id: 'grp-1', name: 'Contest Practice', order: 1 },
          },
          items: {
            'cust-1': {
              id: 'cust-1',
              title: 'Reverse Nodes in K Group',
              url: 'https://www.geeksforgeeks.org/problems/reverse-a-linked-list-in-groups-of-given-size/1',
              platform: 'gfg',
              level: 'Hard',
              groupId: 'grp-1',
              sectionId: 'linked-list',
              status: 'solved',
              done: true,
              createdAt: '2026-12-25T00:00:00.000Z',
              updatedAt: '2026-12-25T00:00:00.000Z',
              attempts: 2,
              timeTakenMin: 35,
              tags: ['LL'],
              approach: 'Iterative pointer swap',
              timeComplexity: 'O(n)',
              spaceComplexity: 'O(1)',
              notes: 'Good practice',
              bookmarked: true,
              order: 1,
            },
          },
        },
      },
    };

    const validated = validateRoadmapBackup(payload);
    assert.ok(validated.a2zCustom?.['linked-list']?.items?.['cust-1']);
    assert.equal(validated.a2zSettings?.defaultCustomPlatform, 'gfg');
    assert.equal(
      validated.a2zSettings?.extraLinks?.['arrays/faqs-medium/two-sum']?.[0]?.platform,
      'gfg'
    );
  });
});
