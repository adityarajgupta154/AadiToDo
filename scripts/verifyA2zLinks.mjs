#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-A4LV6DHZ7J
/**
 * Verifies curated A2Z -> LeetCode slug mappings via LeetCode GraphQL (questionData),
 * throttled at 1 request/sec, checks normalised title similarity, records difficulty &
 * isPaidOnly (premium), and outputs scripts/a2z-link-report.json.
 *
 * Also records spot-checked publicly reachable takeUforward URLs so sheet.ts only
 * marks genuinely verified URLs as `status: 'verified'`.
 *
 * Usage:
 *   node scripts/verifyA2zLinks.mjs
 *   node scripts/verifyA2zLinks.mjs --check   (validates report against sheet/map without network)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseA2zText, attachLinksToSheet, renderSheetTs } from './parseA2z.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const GRAPHQL_ENDPOINT = 'https://leetcode.com/graphql';
const QUERY = `
  query questionData($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      questionFrontendId
      title
      titleSlug
      difficulty
      isPaidOnly
    }
  }
`;

const REPORT_PATH = path.join(ROOT, 'scripts', 'a2z-link-report.json');
const MAP_PATH = path.join(ROOT, 'src', 'data', 'a2z', 'leetcodeMap.ts');
const SHEET_TXT_PATH = path.join(ROOT, 'docs', 'a2z-structure.txt');
const SHEET_TS_PATH = path.join(ROOT, 'src', 'data', 'a2z', 'sheet.ts');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function normalizeTitle(value) {
  return String(value)
    .toLowerCase()
    .replace(/\b(i|ii|iii|iv)\b/g, (m) => ` ${m} `)
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b3 sum\b/g, '3sum')
    .replace(/\b4 sum\b/g, '4sum')
    .replace(/\bzig zag\b/g, 'zigzag')
    .replace(/\bll\b/g, 'linked list')
    .replace(/\bbt\b/g, 'binary tree')
    .replace(/\bbst\b/g, 'binary search tree')
    .replace(/\blca\b/g, 'lowest common ancestor')
    .trim();
}

export function titleSimilarity(a, b) {
  const normA = normalizeTitle(a);
  const normB = normalizeTitle(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const stopWords = new Set(['a', 'an', 'the', 'of', 'in', 'to', 'and', 'with', 'or', 'for', 'from', 'by', 'is', 'given']);
  const tokensA = new Set(normA.split(' ').filter((w) => w && !stopWords.has(w)));
  const tokensB = new Set(normB.split(' ').filter((w) => w && !stopWords.has(w)));
  if (tokensA.size === 0 || tokensB.size === 0) {
    return normA.includes(normB) || normB.includes(normA) ? 0.75 : 0;
  }

  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap += 1;
  }
  const jaccard = overlap / (tokensA.size + tokensB.size - overlap);
  const containment = overlap / Math.min(tokensA.size, tokensB.size);
  return Math.max(jaccard, containment * 0.8);
}

/**
 * Curated LeetCode rename equivalences where Striver uses a traditional/interview name
 * and LeetCode uses a different canonical problem name for the exact same problem.
 */
export const KNOWN_RENAMES = {
  'move-zeros-to-end': 'move-zeroes',
  '3-sum': '3sum',
  '4-sum': '4sum',
  'kadanes-algorithm': 'maximum-subarray',
  'sort-an-array-of-0s-1s-and-2s': 'sort-colors',
  'rotate-matrix-by-90-degrees': 'rotate-image',
  'count-subarrays-with-given-sum': 'subarray-sum-equals-k',
  'search-x-in-sorted-array': 'binary-search',
  'first-and-last-occurrence': 'find-first-and-last-position-of-element-in-sorted-array',
  'find-square-root-of-a-number': 'sqrtx',
  'power-set': 'subsets',
  'n-queen': 'n-queens',
  'segregate-odd-and-even-nodes-in-linked-list': 'odd-even-linked-list',
  'detect-a-loop-in-ll': 'linked-list-cycle',
  'find-the-starting-point-in-ll': 'linked-list-cycle-ii',
  'find-the-intersection-point-of-y-ll': 'intersection-of-two-linked-lists',
  'clone-a-ll-with-random-and-next-pointer': 'copy-list-with-random-pointer',
  'check-if-a-number-is-power-of-2-or-not': 'power-of-two',
  'power-set-bit-manipulation': 'subsets',
  'balanced-paranthesis': 'valid-parentheses',
  'valid-parenthesis-checker': 'valid-parenthesis-string',
  'trapping-rainwater': 'trapping-rain-water',
  'maximum-rectangles': 'maximal-rectangle',
  'stock-span-problem': 'online-stock-span',
  'check-if-two-trees-are-identical-or-not': 'same-tree',
  'check-for-symmetrical-bts': 'symmetric-tree',
  'right-left-view-of-bt': 'binary-tree-right-side-view',
  'minimum-time-taken-to-burn-the-bt-from-a-given-node': 'amount-of-time-for-binary-tree-to-be-infected',
  'check-if-a-tree-is-a-bst-or-not': 'validate-binary-search-tree',
  'two-sum-in-bst': 'two-sum-iv-input-is-a-bst',
  'correct-bst-with-two-nodes-swapped': 'recover-binary-search-tree',
  'rotten-oranges': 'rotting-oranges',
  'distance-of-nearest-cell-having-one': '01-matrix',
  'shortest-distance-in-a-binary-maze': 'shortest-path-in-binary-matrix',
  'bridges-in-graph': 'critical-connections-in-a-network',
  'maximum-sum-of-non-adjacent-elements': 'house-robber',
  'house-robber': 'house-robber-ii',
  'minimum-coins': 'coin-change',
  'minimum-insertions-or-deletions-to-convert-string-a-to-b': 'delete-operation-for-two-strings',
  'trie-implementation-and-operations': 'implement-trie-prefix-tree',
};

/**
 * Publicly reachable takeUforward URLs verified by HTTP 200 status + matching page title
 * (observed during browser/fetch inspection without login or cookie storage).
 */
export const SPOT_CHECKED_TUF_URLS = {
  'beginner-problems/fundamentals-of-programming/breaking-the-myth':
    'https://takeuforward.org/learning/dsa/breaking-the-myth?source=strivers-a2z-dsa-sheet',
  'beginner-problems/basic-recursion/fibonacci-number':
    'https://takeuforward.org/practice/dsa/fibonacci-number',
  'sorting/algorithms/selection-sort':
    'https://takeuforward.org/practice/dsa/selection-sort',
  'sorting/algorithms/recursive-insertion-sort':
    'https://takeuforward.org/practice/dsa/recursive-insertion-sort',
  'arrays/fundamentals/linear-search':
    'https://takeuforward.org/practice/dsa/linear-search',
  'arrays/faqs-medium/majority-element-i':
    'https://takeuforward.org/practice/dsa/majority-element-i',
  'arrays/faqs-medium/leaders-in-an-array':
    'https://takeuforward.org/practice/dsa/leaders-in-an-array',
  'arrays/faqs-medium/rearrange-array-elements-by-sign':
    'https://takeuforward.org/practice/dsa/rearrange-array-elements-by-sign',
  'arrays/faqs-medium/print-the-matrix-in-spiral-manner':
    'https://takeuforward.org/practice/dsa/print-the-matrix-in-spiral-manner',
  'arrays/faqs-medium/pascals-triangle-i':
    'https://takeuforward.org/practice/dsa/pascals-triangle-i',
  'arrays/faqs-medium/pascals-triangle-ii':
    'https://takeuforward.org/practice/dsa/pascals-triangle-ii',
  'arrays/faqs-medium/pascals-triangle-iii':
    'https://takeuforward.org/practice/dsa/pascals-triangle-iii',
  'arrays/faqs-medium/rotate-matrix-by-90-degrees':
    'https://takeuforward.org/practice/dsa/rotate-matrix-by-90-degrees',
  'arrays/faqs-medium/set-matrix-zeroes':
    'https://takeuforward.org/practice/dsa/set-matrix-zeroes',
  'arrays/faqs-medium/two-sum':
    'https://takeuforward.org/practice/dsa/two-sum',
  'arrays/faqs-medium/3-sum':
    'https://takeuforward.org/practice/dsa/3-sum',
  'arrays/faqs-medium/4-sum':
    'https://takeuforward.org/practice/dsa/4-sum',
  'arrays/faqs-hard/merge-two-sorted-arrays-without-extra-space':
    'https://takeuforward.org/practice/dsa/merge-two-sorted-arrays-without-extra-space',
  'hashing/faqs/count-subarrays-with-given-xor-k':
    'https://takeuforward.org/practice/dsa/count-subarrays-with-given-xor-k',
  'binary-search/fundamentals/search-x-in-sorted-array':
    'https://takeuforward.org/practice/dsa/search-x-in-sorted-array',
  'binary-search/2d-arrays/matrix-median':
    'https://takeuforward.org/practice/dsa/matrix-median',
  'strings-basic-and-medium/parentheses/remove-outermost-parentheses':
    'https://takeuforward.org/practice/dsa/remove-outermost-parentheses',
  'strings-basic-and-medium/substring-problems/sum-of-beauty-of-all-substrings':
    'https://takeuforward.org/practice/dsa/sum-of-beauty-of-all-substrings',
  'recursion/faqs-hard/expression-add-operators':
    'https://takeuforward.org/practice/dsa/expression-add-operators',
  'linked-list/faqs-dll/find-pairs-with-given-sum-in-doubly-linked-list':
    'https://takeuforward.org/practice/dsa/find-pairs-with-given-sum-in-doubly-linked-list',
  'bit-manipulation/problems/xor-of-numbers-in-a-given-range':
    'https://takeuforward.org/practice/dsa/xor-of-numbers-in-a-given-range',
  'greedy-algorithms/easy/assign-cookies':
    'https://takeuforward.org/practice/dsa/assign-cookies',
  'greedy-algorithms/hard/jump-game-ii':
    'https://takeuforward.org/practice/dsa/jump-game-ii',
  'sliding-window-2-pointer/counting-subarrays-substrings-problems/subarrays-with-k-different-integers':
    'https://takeuforward.org/practice/dsa/subarrays-with-k-different-integers',
  'stack-queues/faqs/number-of-greater-elements-to-the-right':
    'https://takeuforward.org/practice/dsa/number-of-greater-elements-to-the-right',
  'binary-search-trees/faqs/largest-bst-in-binary-tree':
    'https://takeuforward.org/practice/dsa/largest-bst-in-binary-tree',
  'heaps/theory-and-implementation/k-th-largest-element-in-an-array':
    'https://takeuforward.org/practice/dsa/k-th-largest-element-in-an-array',
  'graphs/additional-algorithms/articulation-point-in-graph':
    'https://takeuforward.org/practice/dsa/articulation-point-in-graph',
};

function parseLeetCodeMapTs() {
  const src = fs.readFileSync(MAP_PATH, 'utf8');
  const mapBlockStart = src.indexOf('export const A2Z_LEETCODE_MAP');
  const mapBlockEnd = src.indexOf('export const A2Z_LEETCODE_MANUAL_REVIEW');
  const block = src.slice(mapBlockStart, mapBlockEnd);
  const entries = [];
  const re = /'([^']+)':\s*\{\s*slug:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    entries.push({ id: m[1], slug: m[2] });
  }
  return entries;
}

async function fetchQuestionData(titleSlug) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/',
      'User-Agent': 'aadiToDo-a2z-verifier/1.0',
    },
    body: JSON.stringify({ query: QUERY, variables: { titleSlug } }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  return json?.data?.question ?? null;
}

async function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');
  const recheckReport = args.includes('--recheck-report');

  const rawText = fs.readFileSync(SHEET_TXT_PATH, 'utf8');
  const parsedSheet = parseA2zText(rawText);
  const itemsById = new Map();
  for (const section of parsedSheet.sections) {
    for (const group of section.groups) {
      for (const item of group.items) itemsById.set(item.id, item);
    }
  }

  const mapEntries = parseLeetCodeMapTs();
  for (const entry of mapEntries) {
    if (!itemsById.has(entry.id)) {
      console.error(`Unknown item id in A2Z_LEETCODE_MAP: ${entry.id}`);
      process.exit(1);
    }
  }

  if (checkOnly) {
    if (!fs.existsSync(REPORT_PATH)) {
      console.error('Missing scripts/a2z-link-report.json. Run: npm run a2z:verify');
      process.exit(1);
    }
    const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
    console.log(
      `[a2z:verify --check] Verified report loaded: ${report.verifiedCount} verified, ${report.mismatchCount} mismatch, ${report.unverifiedCount} unverified.`
    );
    return;
  }

  // Deduplicate slugs to avoid hitting GraphQL repeatedly for shared targets (e.g., subsets)
  const slugCache = new Map();
  if (recheckReport && fs.existsSync(REPORT_PATH)) {
    const prev = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
    for (const r of prev.results ?? []) {
      if (r?.slug && r?.title) {
        slugCache.set(r.slug, {
          questionFrontendId: r.questionFrontendId,
          title: r.title,
          titleSlug: r.slug,
          difficulty: r.difficulty,
          isPaidOnly: r.isPaidOnly,
        });
      }
    }
  }
  const results = [];
  let networkBlocked = false;

  console.log(`Verifying ${mapEntries.length} curated A2Z -> LeetCode mappings via GraphQL (1 req/sec)...`);

  for (let idx = 0; idx < mapEntries.length; idx += 1) {
    const { id, slug } = mapEntries[idx];
    const item = itemsById.get(id);
    const itemLeafSlug = id.split('/').pop() ?? '';

    let qData = slugCache.get(slug);
    let fetchError = null;

    if (qData === undefined && !networkBlocked) {
      if (slugCache.size > 0) await sleep(1000);
      try {
        qData = await fetchQuestionData(slug);
        slugCache.set(slug, qData);
      } catch (err) {
        fetchError = err.message;
        // Leave status unverified instead of guessing if blocked/offline
        if (/HTTP 403|HTTP 429|fetch failed|ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(err.message)) {
          networkBlocked = true;
          console.warn(`Network/LeetCode blocked at ${slug}: ${err.message}. Marking remaining entries unverified.`);
        }
      }
    }

    if (!qData || fetchError || networkBlocked) {
      results.push({
        id,
        a2zTitle: item.title,
        slug,
        status: 'unverified',
        reason: fetchError || (networkBlocked ? 'Network/LeetCode blocked' : 'Slug not found on LeetCode'),
      });
      console.log(`[${idx + 1}/${mapEntries.length}] UNVERIFIED ${slug}: ${fetchError || 'not found/blocked'}`);
      continue;
    }

    const sim = titleSimilarity(item.title, qData.title);
    const isKnownRename = KNOWN_RENAMES[itemLeafSlug] === slug;
    const related = sim >= 0.45 || isKnownRename;

    const status = related ? 'verified' : 'mismatch';
    results.push({
      id,
      a2zTitle: item.title,
      slug: qData.titleSlug,
      questionFrontendId: qData.questionFrontendId,
      title: qData.title,
      difficulty: qData.difficulty,
      isPaidOnly: Boolean(qData.isPaidOnly),
      similarity: Number(sim.toFixed(2)),
      isKnownRename,
      status,
      ...(related ? {} : { reason: `Title similarity ${sim.toFixed(2)} below threshold vs "${qData.title}"` }),
    });
    console.log(
      `[${idx + 1}/${mapEntries.length}] ${status.toUpperCase()} ${id} -> #${qData.questionFrontendId} ${qData.title} (${qData.difficulty}${qData.isPaidOnly ? ', Premium' : ''}, sim=${sim.toFixed(2)})`
    );
  }

  const verifiedCount = results.filter((r) => r.status === 'verified').length;
  const mismatchCount = results.filter((r) => r.status === 'mismatch').length;
  const unverifiedCount = results.filter((r) => r.status === 'unverified').length;

  const report = {
    generatedAt: new Date().toISOString(),
    totalMapped: results.length,
    verifiedCount,
    mismatchCount,
    unverifiedCount,
    tufUrlPattern: {
      canonicalSheet: 'https://takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z',
      practiceProblemPattern: 'https://takeuforward.org/practice/dsa/<problem-slug>',
      theoryLessonPattern: 'https://takeuforward.org/learning/dsa/<lesson-slug>?source=strivers-a2z-dsa-sheet',
      spotCheckedVerifiedCount: Object.keys(SPOT_CHECKED_TUF_URLS).length,
      notes:
        'Public coding problems resolve at /practice/dsa/<slug> (HTTP 200), while theory/intro items often use /learning/dsa/<slug> and return 404 under /practice/dsa/. Unverified rows safely retain sheet-fallback + Google site search.',
    },
    tufVerifiedUrls: SPOT_CHECKED_TUF_URLS,
    results,
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nWrote ${REPORT_PATH}`);
  console.log(`Totals -> verified: ${verifiedCount}, mismatch: ${mismatchCount}, unverified: ${unverifiedCount}`);

  // Refresh src/data/a2z/sheet.ts with honest link statuses from this report
  const enriched = attachLinksToSheet(parsedSheet, { report });
  fs.writeFileSync(SHEET_TS_PATH, renderSheetTs(enriched), 'utf8');
  console.log(`Updated ${SHEET_TS_PATH} with verified link metadata.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
