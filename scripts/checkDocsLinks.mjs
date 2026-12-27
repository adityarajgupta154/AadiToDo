#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XRDHEQR4SD
/**
 * Validates local markdown links, <img src="..."> paths, and Mermaid code fence
 * balance across README.md, CHANGELOG.md, and docs/*.md.
 *
 * Usage: node scripts/checkDocsLinks.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGETS = [
  'README.md',
  'CHANGELOG.md',
  'docs/ARCHITECTURE.md',
  'docs/MOTION.md',
  'docs/FIRESTORE_SCHEMA.md',
].filter((p) => fs.existsSync(path.join(ROOT, p)));

const broken = [];
let checked = 0;
let mermaidBlocks = 0;

for (const rel of TARGETS) {
  const full = path.join(ROOT, rel);
  const dir = path.dirname(full);
  const text = fs.readFileSync(full, 'utf8');

  // Mermaid fence balance check
  const openFences = (text.match(/```mermaid/g) || []).length;
  mermaidBlocks += openFences;
  const totalFences = (text.match(/```/g) || []).length;
  if (totalFences % 2 !== 0) {
    broken.push(`${rel}: unbalanced markdown code fences (${totalFences})`);
  }

  // Relative markdown links (ignore http/https/mailto/#/file://)
  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
  let m;
  while ((m = linkRe.exec(text)) !== null) {
    const raw = m[1].trim().split('#')[0];
    if (!raw || /^(https?:|mailto:|file:|#)/.test(raw)) continue;
    checked += 1;
    const resolved = path.resolve(dir, raw);
    if (!fs.existsSync(resolved)) {
      broken.push(`${rel}: broken link -> ${raw}`);
    }
  }

  // Local <img src="..."> tags
  const imgRe = /<img[^>]+src="([^"]+)"/g;
  while ((m = imgRe.exec(text)) !== null) {
    const raw = m[1].trim();
    if (!raw || /^https?:/.test(raw)) continue;
    checked += 1;
    const resolved = path.resolve(dir, raw);
    if (!fs.existsSync(resolved)) {
      broken.push(`${rel}: broken image -> ${raw}`);
    }
  }
}

console.log(`[checkDocsLinks] Checked ${checked} links/images and ${mermaidBlocks} Mermaid blocks across ${TARGETS.length} docs.`);
if (broken.length > 0) {
  console.error('[checkDocsLinks] Found broken references:');
  for (const b of broken) console.error('  -', b);
  process.exit(1);
}
console.log('[checkDocsLinks] PASS — all local doc links, images, and code fences valid.');
