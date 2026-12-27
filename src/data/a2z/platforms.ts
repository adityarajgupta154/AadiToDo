// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6GN2KQS7RW
export type A2zPlatformId =
  | 'leetcode'
  | 'gfg'
  | 'codingninjas'
  | 'tuf'
  | 'codeforces'
  | 'codechef'
  | 'hackerrank'
  | 'hackerearth'
  | 'interviewbit'
  | 'atcoder'
  | 'cses'
  | 'spoj'
  | 'projecteuler'
  | 'leetcode-cn'
  | 'github'
  | 'neetcode'
  | 'other';

export interface A2zPlatformMeta {
  id: A2zPlatformId;
  label: string;
  shortLabel: string;
  badgeClass: string;
  accentHex: string;
  hosts: string[];
  pathPrefixes?: string[];
}

export const A2Z_PLATFORMS: A2zPlatformMeta[] = [
  {
    id: 'leetcode',
    label: 'LeetCode',
    shortLabel: 'LC',
    badgeClass:
      'border-amber-500/45 bg-amber-50 text-amber-900 dark:border-amber-400/45 dark:bg-amber-950/70 dark:text-amber-200',
    accentHex: '#FFA116',
    hosts: ['leetcode.com'],
  },
  {
    id: 'gfg',
    label: 'GeeksforGeeks',
    shortLabel: 'GFG',
    badgeClass:
      'border-emerald-600/40 bg-emerald-50 text-emerald-900 dark:border-emerald-400/45 dark:bg-emerald-950/70 dark:text-emerald-200',
    accentHex: '#2F8D46',
    hosts: ['geeksforgeeks.org', 'practice.geeksforgeeks.org'],
  },
  {
    id: 'codingninjas',
    label: 'Coding Ninjas / Code360',
    shortLabel: 'CN',
    badgeClass:
      'border-orange-500/45 bg-orange-50 text-orange-900 dark:border-orange-400/45 dark:bg-orange-950/70 dark:text-orange-200',
    accentHex: '#F97316',
    hosts: ['codingninjas.com', 'naukri.com'],
    pathPrefixes: ['/code360'],
  },
  {
    id: 'tuf',
    label: 'takeUforward',
    shortLabel: 'TUF',
    badgeClass:
      'border-rose-500/40 bg-rose-50 text-rose-900 dark:border-rose-400/45 dark:bg-rose-950/70 dark:text-rose-200',
    accentHex: '#EE4B2B',
    hosts: ['takeuforward.org'],
  },
  {
    id: 'codeforces',
    label: 'Codeforces',
    shortLabel: 'CF',
    badgeClass:
      'border-sky-500/45 bg-sky-50 text-sky-900 dark:border-sky-400/45 dark:bg-sky-950/70 dark:text-sky-200',
    accentHex: '#1F8ACB',
    hosts: ['codeforces.com'],
  },
  {
    id: 'codechef',
    label: 'CodeChef',
    shortLabel: 'CC',
    badgeClass:
      'border-amber-700/40 bg-amber-100/70 text-amber-950 dark:border-amber-500/45 dark:bg-amber-950/60 dark:text-amber-200',
    accentHex: '#5B4638',
    hosts: ['codechef.com'],
  },
  {
    id: 'hackerrank',
    label: 'HackerRank',
    shortLabel: 'HR',
    badgeClass:
      'border-green-600/40 bg-green-50 text-green-900 dark:border-green-400/45 dark:bg-green-950/70 dark:text-green-200',
    accentHex: '#00EA64',
    hosts: ['hackerrank.com'],
  },
  {
    id: 'hackerearth',
    label: 'HackerEarth',
    shortLabel: 'HE',
    badgeClass:
      'border-indigo-500/40 bg-indigo-50 text-indigo-900 dark:border-indigo-400/45 dark:bg-indigo-950/70 dark:text-indigo-200',
    accentHex: '#323754',
    hosts: ['hackerearth.com'],
  },
  {
    id: 'interviewbit',
    label: 'InterviewBit',
    shortLabel: 'IB',
    badgeClass:
      'border-cyan-500/45 bg-cyan-50 text-cyan-900 dark:border-cyan-400/45 dark:bg-cyan-950/70 dark:text-cyan-200',
    accentHex: '#0EA5E9',
    hosts: ['interviewbit.com'],
  },
  {
    id: 'atcoder',
    label: 'AtCoder',
    shortLabel: 'AC',
    badgeClass:
      'border-slate-500/40 bg-slate-100 text-slate-900 dark:border-slate-400/45 dark:bg-slate-800 dark:text-slate-200',
    accentHex: '#475569',
    hosts: ['atcoder.jp'],
  },
  {
    id: 'cses',
    label: 'CSES',
    shortLabel: 'CSES',
    badgeClass:
      'border-violet-500/40 bg-violet-50 text-violet-900 dark:border-violet-400/45 dark:bg-violet-950/70 dark:text-violet-200',
    accentHex: '#7C3AED',
    hosts: ['cses.fi'],
  },
  {
    id: 'spoj',
    label: 'SPOJ',
    shortLabel: 'SPOJ',
    badgeClass:
      'border-blue-500/40 bg-blue-50 text-blue-900 dark:border-blue-400/45 dark:bg-blue-950/70 dark:text-blue-200',
    accentHex: '#2563EB',
    hosts: ['spoj.com'],
  },
  {
    id: 'projecteuler',
    label: 'Project Euler',
    shortLabel: 'PE',
    badgeClass:
      'border-teal-500/40 bg-teal-50 text-teal-900 dark:border-teal-400/45 dark:bg-teal-950/70 dark:text-teal-200',
    accentHex: '#0D9488',
    hosts: ['projecteuler.net'],
  },
  {
    id: 'leetcode-cn',
    label: 'LeetCode CN',
    shortLabel: 'LCCN',
    badgeClass:
      'border-yellow-600/45 bg-yellow-50 text-yellow-900 dark:border-yellow-400/45 dark:bg-yellow-950/70 dark:text-yellow-200',
    accentHex: '#CA8A04',
    hosts: ['leetcode.cn'],
  },
  {
    id: 'github',
    label: 'GitHub',
    shortLabel: 'GH',
    badgeClass:
      'border-zinc-500/40 bg-zinc-100 text-zinc-900 dark:border-zinc-400/45 dark:bg-zinc-800 dark:text-zinc-200',
    accentHex: '#18181B',
    hosts: ['github.com'],
  },
  {
    id: 'neetcode',
    label: 'NeetCode',
    shortLabel: 'NC',
    badgeClass:
      'border-purple-500/45 bg-purple-50 text-purple-900 dark:border-purple-400/45 dark:bg-purple-950/70 dark:text-purple-200',
    accentHex: '#9333EA',
    hosts: ['neetcode.io'],
  },
  {
    id: 'other',
    label: 'Other Website',
    shortLabel: 'WEB',
    badgeClass:
      'border-[#1F2430]/25 bg-black/[0.04] text-ink dark:border-white/20 dark:bg-white/[0.08] dark:text-slate-200',
    accentHex: '#64748B',
    hosts: [],
  },
];

export const A2Z_PLATFORM_IDS: readonly A2zPlatformId[] = A2Z_PLATFORMS.map((p) => p.id);

export const A2Z_PLATFORM_BY_ID: Record<A2zPlatformId, A2zPlatformMeta> = A2Z_PLATFORMS.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<A2zPlatformId, A2zPlatformMeta>
);

const TRACKING_QUERY_PARAMS = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'si',
  'ref',
  'ref_src',
  'source',
  'src',
  'envtype',
  'envid',
  'from',
]);

export interface CustomUrlValidationResult {
  valid: boolean;
  normalized: string;
  host: string;
  platform: A2zPlatformId;
  reason?: string;
}

export function detectPlatformFromHostAndPath(hostname: string, pathname = ''): A2zPlatformId {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  const path = pathname.toLowerCase();

  if (host === 'naukri.com' || host.endsWith('.naukri.com')) {
    return path.startsWith('/code360') ? 'codingninjas' : 'other';
  }

  for (const meta of A2Z_PLATFORMS) {
    if (meta.id === 'other' || meta.hosts.length === 0) continue;
    for (const h of meta.hosts) {
      if (host === h || host.endsWith(`.${h}`)) {
        return meta.id;
      }
    }
  }
  return 'other';
}

export function detectPlatformFromUrl(rawUrl: string | undefined | null): A2zPlatformId {
  if (!rawUrl || !rawUrl.trim()) return 'other';
  try {
    const parsed = new URL(rawUrl.trim());
    return detectPlatformFromHostAndPath(parsed.hostname, parsed.pathname);
  } catch {
    return 'other';
  }
}

/**
 * Validates and normalises a custom problem URL:
 * - https:// only (rejects http:, javascript:, data:, file:, etc.)
 * - Rejects embedded username/password credentials
 * - Max 500 characters
 * - Lowercases host, strips tracking query params (utm_*, fbclid, etc.), removes trailing slash
 */
export function normalizeAndValidateCustomUrl(rawUrl: string): CustomUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'Link khali hai.',
    };
  }
  if (trimmed.length > 500) {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'URL 500 characters se chhota hona chahiye.',
    };
  }
  if (/^(javascript|data|file|vbscript|blob):/i.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'Sirf safe https:// links allowed hain.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'Valid https:// link daalo (jaise https://leetcode.com/problems/two-sum).',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'Sirf https:// URLs allowed hain (http ya script links nahi).',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'URL me username/password allowed nahi hai.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  // Strip tracking params
  for (const key of Array.from(parsed.searchParams.keys())) {
    const lk = key.toLowerCase();
    if (lk.startsWith('utm_') || TRACKING_QUERY_PARAMS.has(lk)) {
      parsed.searchParams.delete(key);
    }
  }
  parsed.hash = '';
  parsed.hostname = host;

  // Build normalized string with trailing slash stripped on non-root paths
  let normalized = parsed.toString();
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    parsed.pathname = cleanPath || '/';
    normalized = parsed.toString();
  } else if (parsed.pathname === '/' && !parsed.search && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }

  if (normalized.length > 500) {
    return {
      valid: false,
      normalized: '',
      host: '',
      platform: 'other',
      reason: 'Normalised URL 500 characters se bada hai.',
    };
  }

  return {
    valid: true,
    normalized,
    host: host.replace(/^www\./, ''),
    platform: detectPlatformFromHostAndPath(host, parsed.pathname),
  };
}

export function extractHostnameDisplay(rawUrl: string | undefined): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function extractLeetCodeSlug(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/leetcode\.(?:com|cn)\/problems\/([^/?#]+)/i);
  return m ? m[1].toLowerCase() : null;
}

export function extractTufSlug(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/takeuforward\.org\/practice\/dsa\/([^/?#]+)/i);
  return m ? m[1].toLowerCase() : null;
}

const GENERIC_SEGMENTS = new Set([
  'problems',
  'problem',
  'problemset',
  'practice',
  'dsa',
  'description',
  'submissions',
  'solutions',
  'editorial',
  'discuss',
  'view',
  'submit',
  'status',
  'challenges',
  'task',
  'tasks',
  'questions',
  'question',
  'code360',
  'all',
  'en',
]);

const SMALL_WORDS = new Set(['of', 'in', 'to', 'for', 'and', 'or', 'the', 'a', 'an', 'on', 'with', 'by']);

export function prettifySlug(slug: string): string {
  const cleaned = decodeURIComponent(slug)
    .replace(/\.(html|php|aspx)$/i, '')
    .replace(/^\d+[-_]/, '')
    .replace(/[-_]+\d+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  if (!cleaned) return '';
  const words = cleaned.split(/\s+/);
  return words
    .map((w, idx) => {
      const lw = w.toLowerCase();
      if (lw === 'bst' || lw === 'dp' || lw === 'bfs' || lw === 'dfs' || lw === 'lru' || lw === 'lfu') {
        return lw.toUpperCase();
      }
      if (idx > 0 && SMALL_WORDS.has(lw)) return lw;
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    })
    .join(' ');
}

/**
 * Guesses a readable problem title from a URL slug without making any network requests.
 */
export function guessTitleFromUrl(rawUrl: string): string {
  if (!rawUrl.trim()) return '';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return '';
  }

  const lcSlug = extractLeetCodeSlug(rawUrl);
  if (lcSlug) return prettifySlug(lcSlug);

  const tufSlug = extractTufSlug(rawUrl);
  if (tufSlug) return prettifySlug(tufSlug);

  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  // Pick last meaningful non-generic, non-numeric-only segment
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const seg = segments[i];
    const lower = seg.toLowerCase();
    if (GENERIC_SEGMENTS.has(lower)) continue;
    if (/^\d+$/.test(seg)) continue;
    if (seg.length === 1 && /^[a-z]$/i.test(seg)) continue;
    const pretty = prettifySlug(seg);
    if (pretty.length >= 2) return pretty;
  }

  return '';
}

export interface BulkParsedLine {
  lineNumber: number;
  raw: string;
  title: string;
  url: string;
  platform: A2zPlatformId;
  valid: boolean;
  error?: string;
}

export const MAX_BULK_ADD_ITEMS = 30;

/**
 * Parses bulk input lines (`url` OR `title | url`, max 30 entries).
 */
export function parseBulkProblemLines(rawText: string): {
  entries: BulkParsedLine[];
  truncatedCount: number;
} {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const truncatedCount = Math.max(0, rawLines.length - MAX_BULK_ADD_ITEMS);
  const sliced = rawLines.slice(0, MAX_BULK_ADD_ITEMS);

  const entries: BulkParsedLine[] = sliced.map((raw, idx) => {
    const pipeIdx = raw.indexOf('|');
    let customTitle = '';
    let urlPart = raw;

    if (pipeIdx !== -1) {
      customTitle = raw.slice(0, pipeIdx).trim();
      urlPart = raw.slice(pipeIdx + 1).trim();
    }

    const urlCheck = normalizeAndValidateCustomUrl(urlPart);
    if (!urlCheck.valid) {
      // Allow title-only fallback ONLY if pipe wasn't used with an invalid URL
      return {
        lineNumber: idx + 1,
        raw,
        title: customTitle || guessTitleFromUrl(urlPart) || '',
        url: urlPart,
        platform: 'other',
        valid: false,
        error: urlCheck.reason || 'Invalid URL',
      };
    }

    const title = customTitle || guessTitleFromUrl(urlCheck.normalized) || urlCheck.host;
    return {
      lineNumber: idx + 1,
      raw,
      title: title.slice(0, 200),
      url: urlCheck.normalized,
      platform: urlCheck.platform,
      valid: title.trim().length > 0,
      error: title.trim().length > 0 ? undefined : 'Title missing hai.',
    };
  });

  return { entries, truncatedCount };
}

export interface TopicSuggestion {
  sectionId: string;
  sectionTitle: string;
  groupId?: string;
  groupTitle?: string;
  keyword: string;
}

const TOPIC_KEYWORD_RULES: Array<{ sectionSlug: string; keywords: string[] }> = [
  { sectionSlug: 'linked-list', keywords: ['linked list', 'linked-list', 'listnode', 'reverse list', 'cycle', 'doubly linked', 'lru cache'] },
  { sectionSlug: 'binary-search-trees', keywords: ['bst', 'binary search tree', 'inorder successor', 'kth smallest bst', 'validate bst'] },
  { sectionSlug: 'binary-trees', keywords: ['binary tree', 'tree', 'traversal', 'inorder', 'preorder', 'postorder', 'diameter', 'lca', 'level order'] },
  { sectionSlug: 'dynamic-programming', keywords: ['dp', 'dynamic programming', 'knapsack', 'lis', 'lcs', 'coin change', 'memoiz', 'tabulat', 'house robber', 'edit distance'] },
  { sectionSlug: 'graphs', keywords: ['graph', 'bfs', 'dfs', 'dijkstra', 'topo', 'topological', 'bellman', 'floyd', 'kruskal', 'prim', 'island', 'bipartite', 'mst', 'union find', 'dsu'] },
  { sectionSlug: 'binary-search', keywords: ['binary search', 'lower bound', 'upper bound', 'koko', 'rotated sorted', 'median of two sorted', 'peak element'] },
  { sectionSlug: 'sliding-window-2-pointer', keywords: ['sliding window', 'two pointer', '2 pointer', 'longest substring', 'subarray sum', 'container with most water', 'trapping rain'] },
  { sectionSlug: 'stack-queues', keywords: ['stack', 'queue', 'monotonic', 'next greater', 'valid parentheses', 'histogram', 'deque', 'asteroid'] },
  { sectionSlug: 'heaps', keywords: ['heap', 'priority queue', 'kth largest', 'top k', 'median from data stream'] },
  { sectionSlug: 'tries', keywords: ['trie', 'prefix tree', 'autocomplete', 'word search ii', 'xor max'] },
  { sectionSlug: 'bit-manipulation', keywords: ['bit', 'xor', 'bitmask', 'set bit', 'power of two', 'single number'] },
  { sectionSlug: 'greedy-algorithms', keywords: ['greedy', 'interval', 'activity selection', 'jump game', 'gas station', 'fractional knapsack'] },
  { sectionSlug: 'recursion', keywords: ['recursion', 'backtrack', 'n-queens', 'sudoku', 'subset', 'permutation', 'combination', 'rat in a maze'] },
  { sectionSlug: 'hashing', keywords: ['hash', 'hashmap', 'hashset', 'frequency', 'anagram', 'subarray with sum'] },
  { sectionSlug: 'sorting', keywords: ['sort', 'merge sort', 'quick sort', 'bubble sort', 'insertion sort', 'selection sort'] },
  { sectionSlug: 'strings-advanced', keywords: ['kmp', 'rabin karp', 'z function', 'z-algorithm', 'manacher', 'rolling hash'] },
  { sectionSlug: 'strings-basic-and-medium', keywords: ['string', 'palindrome', 'substring', 'prefix', 'reverse words', 'atoi', 'roman'] },
  { sectionSlug: 'arrays', keywords: ['two sum', '3sum', 'kadane', 'matrix', 'rotate image', 'pascal', 'majority element', 'array', 'prefix sum'] },
  { sectionSlug: 'maths', keywords: ['gcd', 'lcm', 'prime', 'sieve', 'modulo', 'modular', 'factorial', 'fibonacci'] },
  { sectionSlug: 'beginner-problems', keywords: ['pattern', 'loop', 'basics', 'swap', 'reverse number', 'armstrong'] },
];

export function suggestTopicFromText(
  text: string,
  tags: readonly string[],
  sections: ReadonlyArray<{ id: string; slug: string; title: string; groups: ReadonlyArray<{ id: string; title: string }> }>
): TopicSuggestion | null {
  const haystack = `${text} ${tags.join(' ')}`.toLowerCase().trim();
  if (haystack.length < 2) return null;

  for (const rule of TOPIC_KEYWORD_RULES) {
    const matched = rule.keywords.find((kw) => haystack.includes(kw));
    if (!matched) continue;
    const section = sections.find(
      (s) => s.slug === rule.sectionSlug || s.id === rule.sectionSlug || s.slug.includes(rule.sectionSlug)
    );
    if (section) {
      return {
        sectionId: section.id,
        sectionTitle: section.title,
        keyword: matched,
      };
    }
  }
  return null;
}
