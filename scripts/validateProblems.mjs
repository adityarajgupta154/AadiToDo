// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZYGRXROD35
/**
 * Local validation script for src/data/leetcodeProblems.ts against LeetCode GraphQL.
 * Usage:
 *   node scripts/validateProblems.mjs
 *   node scripts/validateProblems.mjs --fix
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DATASET_PATH = path.join(ROOT, 'src', 'data', 'leetcodeProblems.ts');
const REPORT_PATH = path.join(ROOT, 'scripts', 'validation-report.json');
const AUTO_FIX = process.argv.includes('--fix');
const ENDPOINT = 'https://leetcode.com/graphql';

const QUERY = `
  query questionTitle($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      questionFrontendId
      title
      titleSlug
      difficulty
      isPaidOnly
    }
  }
`;

async function fetchQuestion(slug) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/',
      'User-Agent': 'Mozilla/5.0 (compatible; RoadmapValidator/1.0)',
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { titleSlug: slug },
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  return json?.data?.question ?? null;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const mod = await import(pathToFileURL(DATASET_PATH).href);
  const problems = mod.LEETCODE_PROBLEMS;
  console.log(`Validating ${problems.length} problems against ${ENDPOINT}...`);

  let rawSource = fs.readFileSync(DATASET_PATH, 'utf8');
  const mismatches = [];
  const missing = [];
  const errors = [];
  let fixedCount = 0;

  for (let i = 0; i < problems.length; i++) {
    const item = problems[i];
    try {
      const remote = await fetchQuestion(item.slug);
      if (!remote) {
        missing.push({ number: item.number, title: item.title, slug: item.slug });
        console.warn(`[MISSING] #${item.number} ${item.title} (${item.slug})`);
        continue;
      }

      const remoteNum = Number(remote.questionFrontendId);
      const diffMismatch = remote.difficulty !== item.difficulty;
      const titleMismatch = remote.title.trim() !== item.title.trim();
      const numMismatch = remoteNum !== item.number;
      const paidMismatch = Boolean(remote.isPaidOnly) !== Boolean(item.premium);

      if (diffMismatch || titleMismatch || numMismatch || paidMismatch) {
        const entry = {
          slug: item.slug,
          local: {
            number: item.number,
            title: item.title,
            difficulty: item.difficulty,
            premium: item.premium,
          },
          remote: {
            number: remoteNum,
            title: remote.title,
            difficulty: remote.difficulty,
            premium: Boolean(remote.isPaidOnly),
          },
        };
        mismatches.push(entry);
        console.warn(`[MISMATCH] ${item.slug}:`, JSON.stringify(entry));

        if (AUTO_FIX && (diffMismatch || titleMismatch)) {
          const escapedSlug = item.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const lineRegex = new RegExp(
            `p\\(${item.number},\\s*(['"\`]).*?\\1,\\s*'${escapedSlug}',\\s*'(Easy|Medium|Hard)'`
          );
          if (lineRegex.test(rawSource)) {
            const safeTitle = remote.title.includes("'")
              ? `"${remote.title}"`
              : `'${remote.title}'`;
            rawSource = rawSource.replace(
              lineRegex,
              `p(${item.number}, ${safeTitle}, '${item.slug}', '${remote.difficulty}'`
            );
            fixedCount += 1;
          }
        }
      }
    } catch (err) {
      errors.push({ slug: item.slug, error: err.message });
      console.error(`[ERROR] ${item.slug}: ${err.message}`);
    }

    if ((i + 1) % 25 === 0) {
      console.log(`Progress: ${i + 1}/${problems.length}`);
    }
    await sleep(120);
  }

  if (AUTO_FIX && fixedCount > 0) {
    fs.writeFileSync(DATASET_PATH, rawSource, 'utf8');
    console.log(`Auto-fixed ${fixedCount} difficulty/title entries in leetcodeProblems.ts.`);
  }

  const report = {
    checkedAt: new Date().toISOString(),
    total: problems.length,
    missingCount: missing.length,
    mismatchCount: mismatches.length,
    errorCount: errors.length,
    fixedCount,
    missing,
    mismatches,
    errors,
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(
    `Done. Checked: ${problems.length}, Missing: ${missing.length}, Mismatches: ${mismatches.length}, Errors: ${errors.length}. Report: scripts/validation-report.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
