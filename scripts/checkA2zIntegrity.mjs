#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4S2EGW2N4R
/**
 * Build integrity check for Striver's A2Z DSA Sheet data:
 * 1. Ensures src/data/a2z/sheet.ts has no duplicate item/section/group IDs.
 * 2. Ensures every item with leetcode.status === 'verified' or tuf.status === 'verified'
 *    is genuinely backed by scripts/a2z-link-report.json (no unverified/guessed links marked verified).
 * 3. Ensures URLs in importedLinks/static overrides strictly use https:// and allowed hosts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateHttpsAllowedHost } from './importA2zLinks.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function extractSheetJson(sheetTsPath) {
  const src = fs.readFileSync(sheetTsPath, 'utf8');
  const startMarker = 'export const A2Z_SHEET: A2zSheet = ';
  const endMarker = '\n\nexport const A2Z_ITEMS';
  const start = src.indexOf(startMarker);
  const end = src.indexOf(endMarker);
  if (start === -1 || end === -1) {
    throw new Error('Could not locate A2Z_SHEET JSON payload in src/data/a2z/sheet.ts');
  }
  return JSON.parse(src.slice(start + startMarker.length, end).replace(/;\s*$/, ''));
}

export function validateA2zIntegrity() {
  const sheetPath = path.join(ROOT, 'src', 'data', 'a2z', 'sheet.ts');
  const reportPath = path.join(ROOT, 'scripts', 'a2z-link-report.json');
  const tufReportPath = path.join(ROOT, 'scripts', 'tuf-link-report.json');
  const importedPath = path.join(ROOT, 'src', 'data', 'a2z', 'importedLinks.ts');

  if (!fs.existsSync(sheetPath)) {
    throw new Error('Missing src/data/a2z/sheet.ts (run npm run a2z:parse)');
  }

  const sheet = extractSheetJson(sheetPath);
  const report = fs.existsSync(reportPath)
    ? JSON.parse(fs.readFileSync(reportPath, 'utf8'))
    : null;
  const tufReport = fs.existsSync(tufReportPath)
    ? JSON.parse(fs.readFileSync(tufReportPath, 'utf8'))
    : null;

  const reportVerifiedSlugs = new Set(
    (report?.results ?? [])
      .filter((r) => r.status === 'verified' && r.slug)
      .map((r) => `${r.id}::${r.slug}`)
  );
  const reportVerifiedTuf = new Map(Object.entries(report?.tufVerifiedUrls ?? {}));
  if (tufReport?.tufVerifiedUrls) {
    for (const [id, entry] of Object.entries(tufReport.tufVerifiedUrls)) {
      if (entry && typeof entry.url === 'string') {
        reportVerifiedTuf.set(id, entry.url);
      }
    }
  }

  const seenSectionIds = new Set();
  const seenGroupIds = new Set();
  const seenItemIds = new Set();
  let verifiedLc = 0;
  let verifiedTuf = 0;

  for (const section of sheet.sections) {
    if (seenSectionIds.has(section.id)) {
      throw new Error(`Duplicate section ID: ${section.id}`);
    }
    seenSectionIds.add(section.id);

    const checkItem = (item) => {
      if (seenItemIds.has(item.id)) {
        throw new Error(`Duplicate item ID: ${item.id}`);
      }
      seenItemIds.add(item.id);

      const lc = item.links?.leetcode;
      if (lc?.status === 'verified') {
        if (!lc.slug || !reportVerifiedSlugs.has(`${item.id}::${lc.slug}`)) {
          throw new Error(
            `Unverified LeetCode link marked 'verified' without GraphQL verification report: ${item.id} (${lc.slug})`
          );
        }
        verifiedLc += 1;
      }

      const tuf = item.links?.tuf;
      if (tuf?.status === 'verified') {
        if (!reportVerifiedTuf.has(item.id) || reportVerifiedTuf.get(item.id) !== tuf.url) {
          throw new Error(
            `Unverified takeUforward link marked 'verified' without verification report: ${item.id} (${tuf.url})`
          );
        }
        verifiedTuf += 1;
      }
    };

    for (const group of section.groups) {
      if (seenGroupIds.has(group.id)) {
        throw new Error(`Duplicate group ID: ${group.id}`);
      }
      seenGroupIds.add(group.id);
      for (const item of group.items) checkItem(item);
    }

    for (const item of section.directItems ?? []) checkItem(item);
    if (section.contest) checkItem(section.contest);
  }

  // Validate imported links JSON block if any entries exist
  if (fs.existsSync(importedPath)) {
    const src = fs.readFileSync(importedPath, 'utf8');
    const eqIdx = src.indexOf('= {');
    if (eqIdx !== -1) {
      const imported = JSON.parse(src.slice(eqIdx + 2).replace(/;\s*$/, ''));
      for (const [id, entry] of Object.entries(imported)) {
        if (!seenItemIds.has(id)) {
          throw new Error(`Imported link references unknown item ID: ${id}`);
        }
        if (entry.leetcode) {
          const res = validateHttpsAllowedHost(entry.leetcode);
          if (!res.valid) throw new Error(`Invalid imported leetcode URL for ${id}: ${res.reason}`);
        }
        if (entry.tuf) {
          const res = validateHttpsAllowedHost(entry.tuf);
          if (!res.valid) throw new Error(`Invalid imported tuf URL for ${id}: ${res.reason}`);
        }
      }
    }
  }

  return {
    sections: seenSectionIds.size,
    groups: seenGroupIds.size,
    items: seenItemIds.size,
    verifiedLc,
    verifiedTuf,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stats = validateA2zIntegrity();
  console.log(
    `[checkA2zIntegrity] OK: ${stats.sections} sections, ${stats.groups} groups, ${stats.items} unique items, ${stats.verifiedLc} verified LC links, ${stats.verifiedTuf} verified TUF links.`
  );
}
