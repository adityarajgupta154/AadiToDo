#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-USB6U2GQCJ
/**
 * Scans public/, src/assets/, and docs/screenshots* for images, sounds, fonts,
 * and icons, checking every reference across source, HTML, manifest, CSS,
 * config, markdown, and tests.
 *
 * Usage: node scripts/findUnusedAssets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ASSET_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico',
  '.mp3', '.wav', '.ogg', '.m4a',
  '.woff', '.woff2', '.ttf', '.otf',
]);

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.vercel', 'playwright-report', 'test-results']);
const SEARCH_EXT = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css',
  '.html', '.md', '.webmanifest', '.yml', '.yaml',
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const allFiles = walk(ROOT);
const searchable = allFiles
  .filter((f) => SEARCH_EXT.has(path.extname(f).toLowerCase()))
  .map((f) => ({
    rel: path.relative(ROOT, f).replace(/\\/g, '/'),
    text: fs.readFileSync(f, 'utf8'),
  }));

const assetRoots = [
  path.join(ROOT, 'public'),
  path.join(ROOT, 'src', 'assets'),
  path.join(ROOT, 'docs', 'screenshots'),
];

const assets = [];
for (const ar of assetRoots) {
  for (const f of walk(ar)) {
    if (ASSET_EXT.has(path.extname(f).toLowerCase())) assets.push(f);
  }
}

let unusedCount = 0;
console.log('| File | Size (KB) | References | Verdict |');
console.log('| :--- | ---: | ---: | :--- |');

for (const asset of assets.sort()) {
  const rel = path.relative(ROOT, asset).replace(/\\/g, '/');
  const base = path.basename(asset);
  const stem = path.basename(asset, path.extname(asset));
  const kb = (fs.statSync(asset).size / 1024).toFixed(1);

  // Never mark icons/sounds/manifest/splash/OG assets unsafe if matched by folder pattern
  const refs = searchable.filter((s) => s.rel !== rel && (s.text.includes(base) || (stem.length > 6 && s.text.includes(stem))));
  let verdict = 'USED';
  if (refs.length === 0) {
    if (rel.startsWith('public/sounds/') || rel.startsWith('public/splash/') || rel.startsWith('public/icons/')) {
      verdict = 'UNCERTAIN';
    } else {
      verdict = 'UNUSED';
      unusedCount += 1;
    }
  }
  console.log(`| \`${rel}\` | ${kb} | ${refs.length} | **${verdict}** |`);
}

console.log(`\nSummary: ${assets.length} assets scanned, ${unusedCount} UNUSED.`);
