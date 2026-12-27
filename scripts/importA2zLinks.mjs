#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AFKY4II2ZZ
/**
 * Imports user-verified `{ [itemId]: { leetcode?, tuf? } }` JSON link overrides into
 * src/data/a2z/importedLinks.ts after validating item IDs and https URL host allowlists.
 *
 * Usage:
 *   node scripts/importA2zLinks.mjs <path-to-links.json>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseA2zText } from './parseA2z.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const ALLOWED_HOSTS = [
  'leetcode.com',
  'takeuforward.org',
  'geeksforgeeks.org',
  'codingninjas.com',
  'youtube.com',
  'github.com',
];

export function validateHttpsAllowedHost(rawUrl) {
  if (typeof rawUrl !== 'string') return { valid: false, reason: 'URL must be a string' };
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    return { valid: false, reason: 'URL must be 1..500 characters' };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid URL' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only https:// URLs are allowed' };
  }
  const lower = parsed.hostname.toLowerCase();
  const hostOk = ALLOWED_HOSTS.some(
    (h) => lower === h || lower === `www.${h}` || lower.endsWith(`.${h}`)
  );
  if (!hostOk) {
    return { valid: false, reason: `Disallowed host: ${parsed.hostname}` };
  }
  return { valid: true, normalized: parsed.toString() };
}

export function mergeImportedLinks(existingMap, incomingJson, validItemIds) {
  if (!incomingJson || typeof incomingJson !== 'object' || Array.isArray(incomingJson)) {
    throw new Error('Input JSON must be an object keyed by itemId.');
  }
  const merged = { ...existingMap };
  let addedOrUpdated = 0;

  for (const [itemId, links] of Object.entries(incomingJson)) {
    if (!validItemIds.has(itemId)) {
      throw new Error(`Unknown A2Z item ID: ${itemId}`);
    }
    if (!links || typeof links !== 'object' || Array.isArray(links)) {
      throw new Error(`Invalid entry for ${itemId}: expected { leetcode?, tuf? }`);
    }
    const clean = { ...(merged[itemId] ?? {}) };
    if (links.leetcode !== undefined) {
      const check = validateHttpsAllowedHost(links.leetcode);
      if (!check.valid) throw new Error(`${itemId}.leetcode: ${check.reason}`);
      clean.leetcode = check.normalized;
    }
    if (links.tuf !== undefined) {
      const check = validateHttpsAllowedHost(links.tuf);
      if (!check.valid) throw new Error(`${itemId}.tuf: ${check.reason}`);
      clean.tuf = check.normalized;
    }
    if (clean.leetcode || clean.tuf) {
      merged[itemId] = clean;
      addedOrUpdated += 1;
    }
  }

  return { merged, addedOrUpdated };
}

function readExistingImportedLinks(tsPath) {
  if (!fs.existsSync(tsPath)) return {};
  const src = fs.readFileSync(tsPath, 'utf8');
  const eqIdx = src.indexOf('= {');
  if (eqIdx === -1) return {};
  const jsonText = src.slice(eqIdx + 2).replace(/;\s*$/, '');
  return JSON.parse(jsonText);
}

function main() {
  const inputFile = process.argv[2];
  if (!inputFile) {
    console.error('Usage: node scripts/importA2zLinks.mjs <path-to-links.json>');
    process.exit(1);
  }
  const absInput = path.resolve(process.cwd(), inputFile);
  if (!fs.existsSync(absInput)) {
    console.error(`File not found: ${absInput}`);
    process.exit(1);
  }

  const sheetText = fs.readFileSync(path.join(ROOT, 'docs', 'a2z-structure.txt'), 'utf8');
  const parsedSheet = parseA2zText(sheetText);
  const validItemIds = new Set();
  for (const s of parsedSheet.sections) {
    for (const g of s.groups) {
      for (const i of g.items) validItemIds.add(i.id);
    }
    for (const i of s.directItems ?? []) validItemIds.add(i.id);
  }

  const incoming = JSON.parse(fs.readFileSync(absInput, 'utf8'));
  const targetTsPath = path.join(ROOT, 'src', 'data', 'a2z', 'importedLinks.ts');
  const existing = readExistingImportedLinks(targetTsPath);
  const { merged, addedOrUpdated } = mergeImportedLinks(existing, incoming, validItemIds);

  const outTs = `import type { A2zLinkOverride } from './types';\n\n// Auto-updated by scripts/importA2zLinks.mjs (or manually verified overrides).\nexport const IMPORTED_A2Z_LINKS: Record<string, A2zLinkOverride> = ${JSON.stringify(merged, null, 2)};\n`;
  fs.writeFileSync(targetTsPath, outTs, 'utf8');
  console.log(`Merged ${addedOrUpdated} item link override(s) into ${targetTsPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
