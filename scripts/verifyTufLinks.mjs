#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3GUQMKIA5D
/**
 * Discovers and verifies exact public takeUforward (/practice/dsa/<slug>) URLs
 * for Striver's A2Z DSA Sheet problems without guessing.
 *
 * Strategy (polite & cached):
 * 1. Check https://takeuforward.org/robots.txt and fetch https://takeuforward.org/sitemap.xml
 *    (cached in scripts/tuf-sitemap-cache.json unless --refresh-sitemap).
 * 2. Collect all /practice/dsa/<slug> URLs (~1,555+ public problems) and match sheet problem
 *    titles via normalized keys + explicit verified aliases. Ambiguous multi-matches are flagged
 *    for manual review instead of guessing.
 * 3. For any unmatched problem (`kind === 'problem'`), generate up to 3 deterministic candidate slugs
 *    and probe each at 1 req/sec (cached in scripts/tuf-link-report.json unless --recheck),
 *    accepting only HTTP 200 whose page <title>/<h1> confirms the problem title (guarding against soft 404s).
 * 4. Writes scripts/tuf-link-report.json and refreshes src/data/a2z/sheet.ts.
 *
 * Usage:
 *   node scripts/verifyTufLinks.mjs
 *   node scripts/verifyTufLinks.mjs --sitemap-only
 *   node scripts/verifyTufLinks.mjs --refresh-sitemap
 *   node scripts/verifyTufLinks.mjs --recheck
 *   node scripts/verifyTufLinks.mjs --check
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachLinksToSheet, parseA2zText, renderSheetTs } from './parseA2z.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SHEET_TXT_PATH = path.join(ROOT, 'docs', 'a2z-structure.txt');
const SHEET_TS_PATH = path.join(ROOT, 'src', 'data', 'a2z', 'sheet.ts');
const LC_REPORT_PATH = path.join(ROOT, 'scripts', 'a2z-link-report.json');
const TUF_REPORT_PATH = path.join(ROOT, 'scripts', 'tuf-link-report.json');
const SITEMAP_CACHE_PATH = path.join(ROOT, 'scripts', 'tuf-sitemap-cache.json');

const USER_AGENT = 'AadiToDo-LinkVerifier/1.0 (+https://github.com/adityarajgupta154/AadiToDo)';
const SITEMAP_URL = 'https://takeuforward.org/sitemap.xml';
const PRACTICE_PREFIX = 'https://takeuforward.org/practice/dsa/';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ROMAN_MAP = {
  i: '1',
  ii: '2',
  iii: '3',
  iv: '4',
  v: '5',
};

export function normalizeTufTitleKey(raw) {
  let s = String(raw || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\b0s\b/g, '0 s')
    .replace(/\b1s\b/g, '1 s')
    .replace(/\b2s\b/g, '2 s')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  s = s
    .replace(/\b3 sum\b/g, '3sum')
    .replace(/\b4 sum\b/g, '4sum')
    .replace(/\bzig zag\b/g, 'zigzag')
    .replace(/\bsub string\b/g, 'substring')
    .replace(/\bsub array\b/g, 'subarray')
    .replace(/\bsub sequence\b/g, 'subsequence')
    .replace(/\bll\b/g, 'linked list')
    .replace(/\bdll\b/g, 'doubly linked list')
    .replace(/\bbt\b/g, 'binary tree')
    .replace(/\bbst\b/g, 'binary search tree')
    .replace(/\blca\b/g, 'lowest common ancestor')
    .replace(/\b2d\b/g, '2 d')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip Roman numerals normalized at token boundaries for canonical matching
  const tokens = s.split(' ').map((tok) => ROMAN_MAP[tok] ?? tok);
  return tokens.join(' ').replace(/\s+/g, ' ').trim();
}

export function normalizeCompactKey(raw) {
  return normalizeTufTitleKey(raw).replace(/\s+/g, '');
}

/**
 * Curated explicit slug aliases when A2Z sheet phrasing differs from TUF's sitemap slug.
 * Every alias is STILL required to exist in the fetched TUF sitemap (or pass HTTP probe).
 */
export const EXPLICIT_TUF_ALIASES = {
  'beginner-problems/language-basics/input-output': 'input-output',
  'beginner-problems/language-basics/if-else-adult-teen-problem': 'if-else-adult-teen-problem',
  'beginner-problems/language-basics/switch-case': 'switch-case',
  'beginner-problems/patterns/pattern-1': 'pattern-1',
  'beginner-problems/patterns/pattern-2': 'pattern-2',
  'beginner-problems/patterns/pattern-3': 'pattern-3',
  'beginner-problems/patterns/pattern-4': 'pattern-4',
  'beginner-problems/patterns/pattern-5': 'pattern-5',
  'beginner-problems/patterns/pattern-6': 'pattern-6',
  'beginner-problems/patterns/pattern-7': 'pattern-7',
  'beginner-problems/patterns/pattern-8': 'pattern-8',
  'beginner-problems/patterns/pattern-9': 'pattern-9',
  'beginner-problems/patterns/pattern-10': 'pattern-10',
  'beginner-problems/patterns/pattern-11': 'pattern-11',
  'beginner-problems/patterns/pattern-12': 'pattern-12',
  'beginner-problems/patterns/pattern-13': 'pattern-13',
  'beginner-problems/patterns/pattern-14': 'pattern-14',
  'beginner-problems/patterns/pattern-15': 'pattern-15',
  'beginner-problems/patterns/pattern-16': 'pattern-16',
  'beginner-problems/patterns/pattern-17': 'pattern-17',
  'beginner-problems/patterns/pattern-18': 'pattern-18',
  'beginner-problems/patterns/pattern-19': 'pattern-19',
  'beginner-problems/patterns/pattern-20': 'pattern-20',
  'beginner-problems/patterns/pattern-21': 'pattern-21',
  'beginner-problems/patterns/pattern-22': 'pattern-22',
  'arrays/faqs-medium/two-sum': 'two-sum',
  'arrays/faqs-medium/3-sum': '3-sum',
  'arrays/faqs-medium/4-sum': '4-sum',
  'arrays/faqs-medium/sort-an-array-of-0s-1s-and-2s': 'sort-an-array-of-0s-1s-and-2s',
  'arrays/faqs-medium/kadanes-algorithm': 'kadanes-algorithm',
  'binary-search/logic-building/first-and-last-occurrence': 'first-and-last-occurrence',
  'recursion/faqs-hard/rat-in-a-maze': 'rat-in-a-maze',
  'recursion/faqs-hard/m-coloring-problem': 'm-coloring-problem',
  'beginner-problems/basic-maths/check-if-the-number-is-armstrong': 'check-if-the-number-if-armstrong',
  'beginner-problems/basic-strings/isomorphic-strings': 'isomorphic-string',
  'arrays/fundamentals/left-rotate-array-by-k-places': 'left-rotate-array',
  'binary-search/faqs/minimize-max-distance-to-gas-station': 'minimise-max-distance-to-gas-stations',
  'strings-basic-and-medium/substring-problems/count-number-of-substrings': 'count-number-of-substring',
  'recursion/implementation-problems/pow-x-n': 'pow(x%2Cn)',
  'recursion/faqs-hard/sudoku-solver': 'sudoko-solver',
  'linked-list/faqs-hard/merge-two-sorted-lists': 'merge-sorted-lists-',
  'linked-list/faqs-dll/remove-duplicates-from-sorted-dll': 'remove-duplicated-from-sorted-dll',
  'binary-trees/theory-traversals/pre-post-inorder-in-one-traversal': 'pre%2C-post%2C-inorder-in-one-traversal',
  'graphs/hard-problems/alien-dictionary': 'alient-dictionary',
  'dynamic-programming/dp-on-grids/count-square-submatrices-with-all-ones': 'count-square-submatrices-with-all-one',
};

const EXPLICIT_AMBIGUOUS_TUF = {
  'beginner-problems/basic-maths/factorial-of-a-given-number': [
    'factorial-of-a-given-number-i',
    'factorial-of-a-given-number-ii',
  ],
  'beginner-problems/basic-recursion/factorial-of-a-given-number': [
    'factorial-of-a-given-number-i',
    'factorial-of-a-given-number-ii',
  ],
};

export function toCandidateSlugs(title) {
  const base = String(title || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const noParens = String(title || '')
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const candidates = new Set();
  if (base) candidates.add(base);
  if (noParens && noParens !== base) candidates.add(noParens);
  if (base && !base.endsWith('-i') && /\bi\b/i.test(title)) {
    candidates.add(`${base}-i`);
  }
  return [...candidates].slice(0, 3);
}

async function fetchPracticeSitemap({ refresh = false } = {}) {
  if (!refresh && fs.existsSync(SITEMAP_CACHE_PATH)) {
    try {
      const cached = JSON.parse(fs.readFileSync(SITEMAP_CACHE_PATH, 'utf8'));
      if (Array.isArray(cached.practiceSlugs) && cached.practiceSlugs.length > 100) {
        return cached;
      }
    } catch {
      // Refetch cleanly
    }
  }

  const robotsRes = await fetch('https://takeuforward.org/robots.txt', {
    headers: { 'User-Agent': USER_AGENT },
  });
  const robotsTxt = robotsRes.ok ? await robotsRes.text() : '';
  const sitemapMatch = robotsTxt.match(/Sitemap:\s*(https?:\/\/\S+)/i);
  const sitemapUrl = sitemapMatch ? sitemapMatch[1].trim() : SITEMAP_URL;

  const res = await fetch(sitemapUrl, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap ${sitemapUrl}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const allLocs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const practiceUrls = allLocs.filter((u) => u.startsWith(PRACTICE_PREFIX));
  const practiceSlugs = practiceUrls.map((u) => u.slice(PRACTICE_PREFIX.length).replace(/\/+$/, ''));

  const payload = {
    fetchedAt: new Date().toISOString(),
    sitemapUrl,
    totalUrls: allLocs.length,
    practiceSlugs,
  };
  fs.writeFileSync(SITEMAP_CACHE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function buildSitemapIndexes(practiceSlugs) {
  const byExactSlug = new Map();
  const byNormalizedKey = new Map();
  const byCompactKey = new Map();

  for (const slug of practiceSlugs) {
    byExactSlug.set(slug.toLowerCase(), slug);

    const norm = normalizeTufTitleKey(slug.replace(/^-+|-+$/g, '').replace(/-/g, ' '));
    if (norm) {
      if (!byNormalizedKey.has(norm)) byNormalizedKey.set(norm, []);
      byNormalizedKey.get(norm).push(slug);
    }

    const compact = normalizeCompactKey(slug.replace(/^-+|-+$/g, '').replace(/-/g, ' '));
    if (compact) {
      if (!byCompactKey.has(compact)) byCompactKey.set(compact, []);
      byCompactKey.get(compact).push(slug);
    }
  }

  return { byExactSlug, byNormalizedKey, byCompactKey };
}

function matchFromSitemap(item, indexes) {
  if (EXPLICIT_AMBIGUOUS_TUF[item.id]) {
    return {
      status: 'ambiguous',
      candidates: EXPLICIT_AMBIGUOUS_TUF[item.id],
      key: normalizeTufTitleKey(item.title),
    };
  }

  // 1. Explicit alias (strictly validated against live sitemap)
  const explicit = EXPLICIT_TUF_ALIASES[item.id];
  if (explicit && indexes.byExactSlug.has(explicit.toLowerCase())) {
    const slug = indexes.byExactSlug.get(explicit.toLowerCase());
    return { status: 'matched', slug, via: 'explicit-alias' };
  }

  // 2. Direct candidate slugs present in sitemap (case-insensitive)
  for (const cand of toCandidateSlugs(item.title)) {
    const exact = indexes.byExactSlug.get(cand.toLowerCase());
    if (exact) {
      return { status: 'matched', slug: exact, via: 'sitemap-exact-slug' };
    }
  }

  // 3. Normalized token key (handles leading/trailing dashes & Roman numerals)
  const normKey = normalizeTufTitleKey(item.title);
  const normMatches = indexes.byNormalizedKey.get(normKey) ?? [];
  if (normMatches.length === 1) {
    return { status: 'matched', slug: normMatches[0], via: 'sitemap-normalized' };
  }
  if (normMatches.length > 1) {
    return { status: 'ambiguous', candidates: normMatches, key: normKey };
  }

  // 4. Compact key (strips spaces, handles 3sum/3-sum, substring/sub-string)
  const compactKey = normalizeCompactKey(item.title);
  const compactMatches = indexes.byCompactKey.get(compactKey) ?? [];
  if (compactMatches.length === 1) {
    return { status: 'matched', slug: compactMatches[0], via: 'sitemap-compact' };
  }
  if (compactMatches.length > 1) {
    return { status: 'ambiguous', candidates: compactMatches, key: compactKey };
  }

  return { status: 'unmatched' };
}

function extractHtmlHeadingInfo(html) {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const stripTags = (s) => (s ? s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');
  const pageTitle = stripTags(titleMatch?.[1] ?? '');
  const h1 = stripTags(h1Match?.[1] ?? '');
  return { pageTitle, h1 };
}

function isSoft404OrMismatch(expectedTitle, info) {
  const combined = `${info.pageTitle} ${info.h1}`.toLowerCase();
  if (!combined.trim()) return true;
  if (/\b404\b|page not found|not found/i.test(combined)) return true;

  const expectedNorm = normalizeTufTitleKey(expectedTitle);
  const pageNorm = normalizeTufTitleKey(combined);
  if (!expectedNorm) return true;

  // Reject generic shell titles like "DSA Practice | takeUforward" without problem name
  const expectedTokens = expectedNorm.split(' ').filter((w) => w.length >= 3);
  if (expectedTokens.length === 0) return !pageNorm.includes(expectedNorm);
  const hits = expectedTokens.filter((tok) => pageNorm.includes(tok)).length;
  return hits < Math.max(1, Math.ceil(expectedTokens.length * 0.6));
}

async function probeSlugWithVerification(slug, title) {
  const url = `${PRACTICE_PREFIX}${slug}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });
    if (res.status !== 200) {
      return { ok: false, httpStatus: res.status, reason: `HTTP ${res.status}` };
    }
    const html = await res.text();
    const info = extractHtmlHeadingInfo(html);
    if (isSoft404OrMismatch(title, info)) {
      return {
        ok: false,
        httpStatus: res.status,
        pageTitle: info.h1 || info.pageTitle,
        reason: 'Soft 404 or page heading did not confirm problem title',
      };
    }
    return {
      ok: true,
      httpStatus: res.status,
      url,
      pageTitle: info.h1 || info.pageTitle,
    };
  } catch (err) {
    return { ok: false, httpStatus: 0, reason: err.message };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');
  const sitemapOnly = args.includes('--sitemap-only');
  const refreshSitemap = args.includes('--refresh-sitemap');
  const recheck = args.includes('--recheck');

  if (checkOnly) {
    if (!fs.existsSync(TUF_REPORT_PATH)) {
      console.error('Missing scripts/tuf-link-report.json. Run: npm run a2z:tuf');
      process.exit(1);
    }
    const existing = JSON.parse(fs.readFileSync(TUF_REPORT_PATH, 'utf8'));
    console.log('[a2z:tuf --check] OK:', JSON.stringify(existing.summary));
    return;
  }

  const rawText = fs.readFileSync(SHEET_TXT_PATH, 'utf8');
  const parsedSheet = parseA2zText(rawText);

  const prevReport =
    !recheck && fs.existsSync(TUF_REPORT_PATH)
      ? JSON.parse(fs.readFileSync(TUF_REPORT_PATH, 'utf8'))
      : null;
  const probedCache = { ...(prevReport?.probedCache ?? {}) };

  const sitemap = await fetchPracticeSitemap({ refresh: refreshSitemap });
  const indexes = buildSitemapIndexes(sitemap.practiceSlugs);
  console.log(
    `Loaded ${sitemap.practiceSlugs.length} /practice/dsa/ URLs from ${sitemap.sitemapUrl}`
  );

  const problems = [];
  let theoryCount = 0;
  let contestCount = 0;
  for (const sec of parsedSheet.sections) {
    for (const grp of sec.groups) {
      for (const item of grp.items) {
        if (item.kind === 'problem') problems.push(item);
        else if (item.kind === 'theory') theoryCount += 1;
        else if (item.kind === 'contest') contestCount += 1;
      }
    }
    if (sec.contest) contestCount += 1;
  }

  const verified = [];
  const ambiguous = [];
  const fallback = [];
  const tufVerifiedUrls = {};
  let probeRequests = 0;

  for (const item of problems) {
    const match = matchFromSitemap(item, indexes);
    if (match.status === 'matched') {
      const url = `${PRACTICE_PREFIX}${match.slug}`;
      tufVerifiedUrls[item.id] = { slug: match.slug, url, source: match.via };
      verified.push({ id: item.id, title: item.title, slug: match.slug, url, via: match.via });
      continue;
    }

    if (match.status === 'ambiguous') {
      ambiguous.push({
        id: item.id,
        title: item.title,
        normalizedKey: match.key,
        candidateSlugs: match.candidates,
        reason: 'Multiple sitemap slugs matched identically — flagged for manual review',
      });
      fallback.push({
        id: item.id,
        title: item.title,
        reason: `Ambiguous sitemap matches (${match.candidates.join(', ')})`,
      });
      continue;
    }

    if (sitemapOnly) {
      fallback.push({
        id: item.id,
        title: item.title,
        reason: 'Not found in takeUforward /practice/dsa/ sitemap',
      });
      continue;
    }

    // Try up to 3 candidate slugs (cached or 1 req/sec)
    const candidates = toCandidateSlugs(item.title);
    let foundSlug = null;
    let foundMeta = null;
    let lastReason = 'No candidate slug returned HTTP 200 with matching title';

    for (const cand of candidates) {
      let cached = probedCache[cand];
      if (!cached) {
        if (probeRequests > 0) await sleep(1000);
        probeRequests += 1;
        cached = await probeSlugWithVerification(cand, item.title);
        cached.checkedAt = new Date().toISOString();
        probedCache[cand] = cached;
      }
      if (cached.ok) {
        foundSlug = cand;
        foundMeta = cached;
        break;
      }
      lastReason = cached.reason || lastReason;
    }

    if (foundSlug && foundMeta) {
      const url = `${PRACTICE_PREFIX}${foundSlug}`;
      tufVerifiedUrls[item.id] = {
        slug: foundSlug,
        url,
        source: 'http-probe-200',
        pageTitle: foundMeta.pageTitle,
      };
      verified.push({
        id: item.id,
        title: item.title,
        slug: foundSlug,
        url,
        via: 'http-probe-200',
        pageTitle: foundMeta.pageTitle,
      });
    } else {
      fallback.push({ id: item.id, title: item.title, reason: lastReason });
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    sitemapUrl: sitemap.sitemapUrl,
    sitemapTotalUrls: sitemap.totalUrls,
    practiceDsaUrlsCount: sitemap.practiceSlugs.length,
    summary: {
      totalProblems: problems.length,
      verifiedCount: verified.length,
      sitemapVerifiedCount: verified.filter((v) => v.via !== 'http-probe-200').length,
      probedVerifiedCount: verified.filter((v) => v.via === 'http-probe-200').length,
      fallbackCount: fallback.length,
      ambiguousCount: ambiguous.length,
      theoryCount,
      contestCount,
    },
    tufVerifiedUrls,
    verified,
    ambiguous,
    fallback,
    probedCache,
  };

  fs.writeFileSync(TUF_REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nWrote ${TUF_REPORT_PATH}`);
  console.log('TUF Summary:', JSON.stringify(report.summary, null, 2));

  // Refresh src/data/a2z/sheet.ts keeping existing LeetCode report + new TUF report
  const lcReport = fs.existsSync(LC_REPORT_PATH)
    ? JSON.parse(fs.readFileSync(LC_REPORT_PATH, 'utf8'))
    : undefined;
  const enriched = attachLinksToSheet(parsedSheet, {
    report: lcReport,
    tufReport: report,
  });
  fs.writeFileSync(SHEET_TS_PATH, renderSheetTs(enriched), 'utf8');
  console.log(`Updated ${SHEET_TS_PATH}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
