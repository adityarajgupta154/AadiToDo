#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LQBJTYZION
/**
 * Parses docs/a2z-structure.txt into src/data/a2z/sheet.ts (typed).
 * Preserves exact section/group/item order, generates stable slug path IDs,
 * detects Basic/Core/Pro levels, theory items, contest blocks, and produces
 * a full declared-vs-parsed reconciliation report.
 *
 * Usage:
 *   node scripts/parseA2z.mjs
 *   node scripts/parseA2z.mjs --check   (validates without writing)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

export const SHEET_VERSION = 1;
export const A2Z_ATTRIBUTION =
  'Sheet by takeUforward (Striver). This app is not affiliated with takeUforward or LeetCode.';

const DEFAULT_INPUT = path.join(ROOT, 'docs', 'a2z-structure.txt');
const DEFAULT_OUTPUT = path.join(ROOT, 'src', 'data', 'a2z', 'sheet.ts');
const REPORT_PATH = path.join(ROOT, 'scripts', 'a2z-link-report.json');
const TUF_REPORT_PATH = path.join(ROOT, 'scripts', 'tuf-link-report.json');
const OVERRIDES_JSON_PATH = path.join(ROOT, 'src', 'data', 'a2z', 'importedLinks.json');

const COUNT_LINE_RE = /^(\d+)\s*\/\s*(\d+)$/;
const LEVEL_SUFFIX_RE = /^(.*?)\s*(Basic|Core|Pro)\s*$/;
const CONTEST_META_RE = /^[•*]?\s*(\d+)\s+Problems\s*[•*]\s*(.+)$/i;

export function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/c\+\+/g, 'cpp')
    .replace(/\+\+/g, 'plus-plus')
    .replace(/['’`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function splitLevelTag(line) {
  const match = line.match(LEVEL_SUFFIX_RE);
  if (!match) {
    return { title: line.trim(), level: undefined };
  }
  return {
    title: match[1].trim(),
    level: match[2],
  };
}

function makeUniqueId(baseId, usedIds) {
  if (!usedIds.has(baseId)) {
    usedIds.add(baseId);
    return baseId;
  }
  let suffix = 2;
  while (usedIds.has(`${baseId}-${suffix}`)) {
    suffix += 1;
  }
  const unique = `${baseId}-${suffix}`;
  usedIds.add(unique);
  return unique;
}

/**
 * Pure parser: converts raw text of docs/a2z-structure.txt into structured A2zSheet.
 */
export function parseA2zText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const sections = [];
  const usedItemIds = new Set();
  const usedSectionSlugs = new Set();
  const usedGroupIds = new Set();

  let currentSection = null;
  let currentGroup = null;
  let sectionDeclaredRemaining = 0;

  let globalOrderIndex = 0;

  function isHeadingAt(idx) {
    if (idx + 1 >= lines.length) return false;
    if (lines[idx] === 'Contest') return false;
    return COUNT_LINE_RE.test(lines[idx + 1]);
  }

  function nextLineIsContest(idx) {
    return idx < lines.length && lines[idx] === 'Contest';
  }

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Check for Contest block:
    // Contest
    // • 3 Problems • 2 hours
    // Start contest
    if (line === 'Contest' && currentSection) {
      let contestProblemsCount = 0;
      let contestDuration = '';
      if (i + 1 < lines.length) {
        const metaMatch = lines[i + 1].match(CONTEST_META_RE);
        if (metaMatch) {
          contestProblemsCount = Number(metaMatch[1]);
          contestDuration = metaMatch[2].trim();
          i += 1;
        }
      }
      if (i + 1 < lines.length && /^start contest$/i.test(lines[i + 1])) {
        i += 1;
      }

      // If currentGroup just finished without any items (e.g. Heaps -> FAQs 0/11), reconcile missingItems
      if (currentGroup && currentGroup.items.length === 0 && currentGroup.declaredCount > 0) {
        currentGroup.missingItems = currentGroup.declaredCount;
      }
      currentGroup = null;
      sectionDeclaredRemaining = 0;

      globalOrderIndex += 1;
      currentSection.contest = {
        id: makeUniqueId(`${currentSection.slug}/contest`, usedItemIds),
        title: `${currentSection.title} Contest`,
        kind: 'contest',
        orderIndex: globalOrderIndex,
        sectionId: currentSection.id,
        contestProblemsCount,
        contestDuration,
      };
      i += 1;
      continue;
    }

    // Check for Heading (`Title` followed by `0 / N`)
    if (isHeadingAt(i)) {
      const headingTitle = line;
      const countMatch = lines[i + 1].match(COUNT_LINE_RE);
      const declaredCount = Number(countMatch[2]);

      // Decide whether this heading opens a new Section or a Group inside currentSection.
      const startsNewSection =
        !currentSection ||
        sectionDeclaredRemaining <= 0;

      if (startsNewSection) {
        // Close out any empty trailing group on previous section
        if (currentGroup && currentGroup.items.length === 0 && currentGroup.declaredCount > 0) {
          currentGroup.missingItems = currentGroup.declaredCount;
        }
        const sectionSlug = makeUniqueId(slugify(headingTitle), usedSectionSlugs);
        currentSection = {
          id: sectionSlug,
          slug: sectionSlug,
          title: headingTitle,
          declaredCount,
          orderIndex: sections.length + 1,
          groups: [],
        };
        sections.push(currentSection);
        currentGroup = null;
        sectionDeclaredRemaining = declaredCount;
      } else {
        // Close out previous group if it had 0 items (gap in source file)
        if (currentGroup && currentGroup.items.length === 0 && currentGroup.declaredCount > 0) {
          currentGroup.missingItems = currentGroup.declaredCount;
        }
        const groupSlug = slugify(headingTitle);
        const groupId = makeUniqueId(`${currentSection.slug}/${groupSlug}`, usedGroupIds);
        currentGroup = {
          id: groupId,
          slug: groupSlug,
          title: headingTitle,
          declaredCount,
          items: [],
        };
        currentSection.groups.push(currentGroup);
        // Reserve this group's declaredCount from the section's remaining budget
        sectionDeclaredRemaining = Math.max(0, sectionDeclaredRemaining - declaredCount);
      }

      i += 2;
      continue;
    }

    // Otherwise it's an Item (problem with Basic/Core/Pro suffix, or untagged theory item)
    if (!currentSection) {
      throw new Error(`Unexpected item outside section at line "${line}"`);
    }

    const { title, level } = splitLevelTag(line);
    const kind = level ? 'problem' : 'theory';
    globalOrderIndex += 1;

    const itemSlug = slugify(title);
    const basePath = currentGroup
      ? `${currentSection.slug}/${currentGroup.slug}/${itemSlug}`
      : `${currentSection.slug}/${itemSlug}`;
    const itemId = makeUniqueId(basePath, usedItemIds);

    const item = {
      id: itemId,
      title,
      kind,
      ...(level ? { level } : {}),
      orderIndex: globalOrderIndex,
      sectionId: currentSection.id,
      ...(currentGroup ? { groupId: currentGroup.id } : {}),
    };

    if (currentGroup) {
      currentGroup.items.push(item);
    } else {
      if (!currentSection.directItems) currentSection.directItems = [];
      currentSection.directItems.push(item);
      sectionDeclaredRemaining = Math.max(0, sectionDeclaredRemaining - 1);
    }

    // If next line starts a heading/contest or EOF, check if currentGroup is complete
    if (currentGroup && (nextLineIsContest(i + 1) || isHeadingAt(i + 1) || i + 1 >= lines.length)) {
      if (currentGroup.items.length < currentGroup.declaredCount) {
        currentGroup.missingItems = currentGroup.declaredCount - currentGroup.items.length;
      }
    }

    i += 1;
  }

  // Final check on last group
  if (currentGroup && currentGroup.items.length < currentGroup.declaredCount) {
    currentGroup.missingItems = currentGroup.declaredCount - currentGroup.items.length;
  }

  // Build reconciliation table and summary
  const reconciliation = [];
  let totalGroups = 0;
  let totalProblems = 0;
  let totalTheory = 0;
  let totalContests = 0;
  let totalMissingPlaceholders = 0;
  let totalDeclared = 0;
  let totalParsedCounted = 0;

  for (const section of sections) {
    let sectionParsed = (section.directItems ?? []).length;
    for (const item of section.directItems ?? []) {
      if (item.kind === 'problem') totalProblems += 1;
      else if (item.kind === 'theory') totalTheory += 1;
    }

    for (const group of section.groups) {
      totalGroups += 1;
      const parsedCount = group.items.length;
      sectionParsed += parsedCount;
      for (const item of group.items) {
        if (item.kind === 'problem') totalProblems += 1;
        else if (item.kind === 'theory') totalTheory += 1;
      }
      if (group.missingItems) {
        totalMissingPlaceholders += group.missingItems;
      }
      reconciliation.push({
        scope: 'group',
        sectionTitle: section.title,
        groupTitle: group.title,
        declaredCount: group.declaredCount,
        parsedCount,
        status: parsedCount === group.declaredCount ? 'OK' : 'MISMATCH',
        ...(group.missingItems ? { missingItems: group.missingItems } : {}),
      });
    }

    if (section.contest) {
      totalContests += 1;
    }

    totalDeclared += section.declaredCount;
    totalParsedCounted += sectionParsed;

    reconciliation.push({
      scope: 'section',
      sectionTitle: section.title,
      declaredCount: section.declaredCount,
      parsedCount: sectionParsed,
      status: sectionParsed === section.declaredCount ? 'OK' : 'MISMATCH',
    });
  }

  return {
    sheetVersion: SHEET_VERSION,
    attribution: A2Z_ATTRIBUTION,
    sections,
    reconciliation,
    summary: {
      sheetVersion: SHEET_VERSION,
      attribution: A2Z_ATTRIBUTION,
      sourceFile: 'docs/a2z-structure.txt',
      totalSections: sections.length,
      totalGroups,
      totalProblems,
      totalTheory,
      totalContests,
      totalMissingPlaceholders,
      totalDeclared,
      totalParsedCounted,
    },
  };
}

function loadVerificationReport() {
  if (!fs.existsSync(REPORT_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function loadTufVerificationReport() {
  if (!fs.existsSync(TUF_REPORT_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(TUF_REPORT_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function loadImportedLinks() {
  if (!fs.existsSync(OVERRIDES_JSON_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(OVERRIDES_JSON_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function loadCuratedLeetCodeMap() {
  const mapPath = path.join(ROOT, 'src', 'data', 'a2z', 'leetcodeMap.ts');
  if (!fs.existsSync(mapPath)) return {};
  const src = fs.readFileSync(mapPath, 'utf8');
  const map = {};
  const entryRe = /'([^']+)':\s*\{\s*slug:\s*'([^']+)'/g;
  let m;
  while ((m = entryRe.exec(src)) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

export function buildLeetCodeSearchUrl(title) {
  return `https://leetcode.com/problemset/?search=${encodeURIComponent(title)}`;
}

export function buildTufFallbackSearchUrl(title) {
  return `https://www.google.com/search?q=${encodeURIComponent(`site:takeuforward.org ${title}`)}`;
}

export const TUF_CANONICAL_SHEET_URL =
  'https://takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z';

/**
 * Attaches honest link statuses from verified report + curated map + TUF verification.
 * Never marks a link 'verified' unless verified in a2z-link-report.json.
 */
export function attachLinksToSheet(sheet, options = {}) {
  const report = options.report ?? loadVerificationReport();
  const tufReport = options.tufReport ?? loadTufVerificationReport();
  const curatedMap = options.curatedMap ?? loadCuratedLeetCodeMap();
  const importedLinks = options.importedLinks ?? loadImportedLinks();

  const verifiedSlugs = new Map();
  if (report && Array.isArray(report.results)) {
    for (const r of report.results) {
      if (r && r.status === 'verified' && r.slug) {
        verifiedSlugs.set(r.slug, r);
      }
    }
  }

  const verifiedTufMap = new Map();
  if (report && report.tufVerifiedUrls && typeof report.tufVerifiedUrls === 'object') {
    for (const [id, url] of Object.entries(report.tufVerifiedUrls)) {
      if (typeof url === 'string' && url.startsWith('https://')) {
        const slugMatch = url.match(/\/practice\/dsa\/([^/?#]+)/);
        verifiedTufMap.set(id, {
          url,
          ...(slugMatch ? { slug: slugMatch[1] } : {}),
        });
      }
    }
  }
  if (tufReport && tufReport.tufVerifiedUrls && typeof tufReport.tufVerifiedUrls === 'object') {
    for (const [id, entry] of Object.entries(tufReport.tufVerifiedUrls)) {
      if (entry && typeof entry.url === 'string' && entry.url.startsWith('https://')) {
        verifiedTufMap.set(id, {
          url: entry.url,
          ...(entry.slug ? { slug: entry.slug } : {}),
        });
      }
    }
  }

  function enrichItem(item) {
    if (item.kind !== 'problem') return item;

    const mappedSlug = curatedMap[item.id] ?? curatedMap[item.title];
    const verifiedLc = mappedSlug ? verifiedSlugs.get(mappedSlug) : undefined;
    const imported = importedLinks[item.id];

    let leetcode;
    if (verifiedLc) {
      leetcode = {
        slug: verifiedLc.slug,
        status: 'verified',
        ...(verifiedLc.title ? { verifiedTitle: verifiedLc.title } : {}),
        ...(verifiedLc.difficulty ? { difficulty: verifiedLc.difficulty } : {}),
        ...(typeof verifiedLc.isPaidOnly === 'boolean'
          ? { isPaidOnly: verifiedLc.isPaidOnly }
          : {}),
      };
    } else if (mappedSlug) {
      leetcode = {
        slug: mappedSlug,
        status: 'unverified',
        note: 'Mapped slug pending GraphQL verification (run npm run a2z:verify)',
      };
    } else {
      leetcode = {
        status: 'search',
      };
    }

    let tuf;
    const tufVerified = verifiedTufMap.get(item.id);
    if (tufVerified) {
      tuf = {
        ...(tufVerified.slug ? { slug: tufVerified.slug } : {}),
        url: tufVerified.url,
        status: 'verified',
      };
    } else if (imported && imported.tuf && imported.tufStatus === 'verified') {
      tuf = {
        url: imported.tuf,
        status: 'verified',
      };
    } else {
      tuf = {
        url: TUF_CANONICAL_SHEET_URL,
        searchUrl: buildTufFallbackSearchUrl(item.title),
        status: 'sheet-fallback',
      };
    }

    return {
      ...item,
      links: {
        leetcode,
        tuf,
        otherPlatform: 'none',
      },
    };
  }

  return {
    ...sheet,
    sections: sheet.sections.map((section) => ({
      ...section,
      groups: section.groups.map((group) => ({
        ...group,
        items: group.items.map(enrichItem),
      })),
      ...(section.directItems
        ? { directItems: section.directItems.map(enrichItem) }
        : {}),
    })),
  };
}

export function renderSheetTs(sheet) {
  return `// AUTO-GENERATED by scripts/parseA2z.mjs from docs/a2z-structure.txt
// Do not edit manually; re-run: npm run a2z:parse
import type { A2zSheet } from './types';

export const A2Z_SHEET_VERSION = ${sheet.sheetVersion};
export const A2Z_ATTRIBUTION = ${JSON.stringify(sheet.attribution)};
export const TUF_CANONICAL_SHEET_URL = ${JSON.stringify(TUF_CANONICAL_SHEET_URL)};

export const A2Z_SHEET: A2zSheet = ${JSON.stringify(sheet, null, 2)};

export const A2Z_ITEMS = A2Z_SHEET.sections.flatMap((section) => [
  ...section.groups.flatMap((group) => group.items),
  ...(section.directItems ?? []),
  ...(section.contest ? [section.contest] : []),
]);

export const A2Z_ITEMS_BY_ID = Object.fromEntries(
  A2Z_ITEMS.map((item) => [item.id, item])
);
`;
}

export function printReconciliationReport(sheet) {
  console.log('\n=== A2Z Sheet Reconciliation Table (Section Totals) ===');
  const sectionRows = sheet.reconciliation.filter((r) => r.scope === 'section');
  for (const row of sectionRows) {
    const padTitle = row.sectionTitle.padEnd(28, ' ');
    console.log(
      `${padTitle} | declared: ${String(row.declaredCount).padStart(3, ' ')} | parsed: ${String(row.parsedCount).padStart(3, ' ')} | ${row.status}`
    );
  }

  const mismatches = sheet.reconciliation.filter((r) => r.status !== 'OK');
  console.log('\n=== Mismatches / Gaps ===');
  if (mismatches.length === 0) {
    console.log('None! Every section and group matches.');
  } else {
    for (const m of mismatches) {
      const label =
        m.scope === 'group' ? `${m.sectionTitle} -> ${m.groupTitle}` : m.sectionTitle;
      console.log(
        `- [${m.scope}] ${label}: declared ${m.declaredCount}, parsed ${m.parsedCount}` +
          (m.missingItems ? ` (missingItems: ${m.missingItems})` : '')
      );
    }
  }

  console.log('\n=== Summary Totals ===');
  console.log(JSON.stringify(sheet.summary, null, 2));
}

function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');

  if (!fs.existsSync(DEFAULT_INPUT)) {
    console.error(`Source file not found: ${DEFAULT_INPUT}`);
    process.exit(1);
  }

  const rawText = fs.readFileSync(DEFAULT_INPUT, 'utf8');
  const parsed = parseA2zText(rawText);
  const enriched = attachLinksToSheet(parsed);

  printReconciliationReport(enriched);

  // Guard against duplicate IDs
  const ids = new Set();
  for (const s of enriched.sections) {
    for (const g of s.groups) {
      for (const item of g.items) {
        if (ids.has(item.id)) {
          console.error(`Duplicate item ID detected: ${item.id}`);
          process.exit(1);
        }
        ids.add(item.id);
      }
    }
  }

  if (!checkOnly) {
    fs.mkdirSync(path.dirname(DEFAULT_OUTPUT), { recursive: true });
    fs.writeFileSync(DEFAULT_OUTPUT, renderSheetTs(enriched), 'utf8');
    console.log(`\nWrote ${DEFAULT_OUTPUT}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
