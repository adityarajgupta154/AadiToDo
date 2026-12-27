// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4F2IPX7FWR
import {
  DEFAULT_A2Z_LINK_OVERRIDES,
  detectOtherPlatformFromUrl,
  validateA2zOverrideUrl,
} from './linkOverrides';
import type {
  A2zItem,
  A2zLinkOverride,
  A2zOtherPlatform,
} from './types';

export const TUF_CANONICAL_SHEET_URL =
  'https://takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z';

export const A2Z_TUF_URL_FINDINGS = {
  canonicalSheetUrl: TUF_CANONICAL_SHEET_URL,
  legacyRedirectPath: '/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2',
  practiceProblemPattern: 'https://takeuforward.org/practice/dsa/<problem-slug>',
  theoryLessonPattern:
    'https://takeuforward.org/learning/dsa/<lesson-slug>?source=strivers-a2z-dsa-sheet',
  editorialPattern:
    'https://takeuforward.org/blogs/data-structure-and-algorithm/<category>/<slug>?source=strivers-a2z-dsa-sheet',
  requiresLoginToViewLinks: false,
  notes:
    'Coding practice problems on takeUforward resolve publicly at /practice/dsa/<slug>, whereas conceptual/theory rows use /learning/dsa/<slug> and 404 under /practice/dsa/. Unverified rows use the canonical sheet fallback plus Google site search.',
} as const;

export function buildLeetCodeDirectUrl(slug: string): string {
  return `https://leetcode.com/problems/${slug}/`;
}

export function buildLeetCodeSearchUrl(title: string): string {
  return `https://leetcode.com/problemset/?search=${encodeURIComponent(title)}`;
}

export function buildTufFallbackSearchUrl(title: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`site:takeuforward.org ${title}`)}`;
}

export interface ResolvedLeetCodeLink {
  href: string;
  searchHref: string;
  mode: 'verified' | 'search' | 'override';
  label: string;
  slug?: string;
  verifiedTitle?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  isPaidOnly?: boolean;
  /** Icon should be shown ONLY for verified / override direct links, never for unmapped search fallback. */
  showLeetCodeIcon: boolean;
}

export interface ResolvedTufLink {
  href: string;
  fallbackSearchHref: string;
  mode: 'verified' | 'sheet-fallback' | 'override';
  isExactProblem: boolean;
  label: string;
}

export interface ResolvedA2zItemLinks {
  leetcode: ResolvedLeetCodeLink;
  tuf: ResolvedTufLink;
  otherPlatform: A2zOtherPlatform;
}

export function resolveA2zItemLinks(
  item: A2zItem,
  userOverride?: A2zLinkOverride
): ResolvedA2zItemLinks {
  const staticOverride = DEFAULT_A2Z_LINK_OVERRIDES[item.id];
  const mergedOverrideLeetCode = userOverride?.leetcode ?? staticOverride?.leetcode;
  const mergedOverrideTuf = userOverride?.tuf ?? staticOverride?.tuf;
  const searchHref = buildLeetCodeSearchUrl(item.title);

  // 1. Resolve LeetCode link (NEVER show main LeetCode icon for unverified/search items)
  let leetcode: ResolvedLeetCodeLink;
  const overrideLcCheck = mergedOverrideLeetCode
    ? validateA2zOverrideUrl(mergedOverrideLeetCode)
    : null;

  if (overrideLcCheck?.valid && overrideLcCheck.normalized) {
    leetcode = {
      href: overrideLcCheck.normalized,
      searchHref,
      mode: 'override',
      label: `Custom LeetCode link: ${item.title}`,
      showLeetCodeIcon: overrideLcCheck.host === 'leetcode.com',
    };
  } else if (item.links?.leetcode?.status === 'verified' && item.links.leetcode.slug) {
    leetcode = {
      href: buildLeetCodeDirectUrl(item.links.leetcode.slug),
      searchHref,
      mode: 'verified',
      label: `Solve on LeetCode: ${item.links.leetcode.verifiedTitle || item.title}`,
      slug: item.links.leetcode.slug,
      verifiedTitle: item.links.leetcode.verifiedTitle,
      difficulty: item.links.leetcode.difficulty,
      isPaidOnly: item.links.leetcode.isPaidOnly,
      showLeetCodeIcon: true,
    };
  } else {
    leetcode = {
      href: searchHref,
      searchHref,
      mode: 'search',
      label: 'Search on LeetCode (may not match exactly)',
      showLeetCodeIcon: false,
    };
  }

  // 2. Resolve takeUforward link (overrides win; theory/unmatched stays on sheet fallback)
  let tuf: ResolvedTufLink;
  const fallbackSearchHref =
    item.links?.tuf?.searchUrl || buildTufFallbackSearchUrl(item.title);
  const overrideTufCheck = mergedOverrideTuf
    ? validateA2zOverrideUrl(mergedOverrideTuf)
    : null;

  if (overrideTufCheck?.valid && overrideTufCheck.normalized) {
    tuf = {
      href: overrideTufCheck.normalized,
      fallbackSearchHref,
      mode: 'override',
      isExactProblem: true,
      label: `Solve on takeUforward (Custom): ${item.title}`,
    };
  } else if (
    item.kind === 'problem' &&
    item.links?.tuf?.status === 'verified' &&
    item.links.tuf.url
  ) {
    tuf = {
      href: item.links.tuf.url,
      fallbackSearchHref,
      mode: 'verified',
      isExactProblem: true,
      label: `Solve on takeUforward: ${item.title}`,
    };
  } else {
    tuf = {
      href: item.links?.tuf?.url || TUF_CANONICAL_SHEET_URL,
      fallbackSearchHref,
      mode: 'sheet-fallback',
      isExactProblem: false,
      label:
        item.kind === 'theory'
          ? 'Open sheet'
          : 'Opens the sheet page (exact problem page not found)',
    };
  }

  // 3. Other platform (never fabricated; derived from verified metadata or valid override)
  const otherPlatform: A2zOtherPlatform =
    detectOtherPlatformFromUrl(mergedOverrideLeetCode) !== 'none'
      ? detectOtherPlatformFromUrl(mergedOverrideLeetCode)
      : detectOtherPlatformFromUrl(mergedOverrideTuf) !== 'none'
        ? detectOtherPlatformFromUrl(mergedOverrideTuf)
        : (item.links?.otherPlatform ?? 'none');

  return { leetcode, tuf, otherPlatform };
}
