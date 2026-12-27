#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-HKK6Z2EL63
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  collectEligibleFiles,
  computeCanaryToken,
  insertHeaderSafely,
  loadOrCreateSalt,
} from './shared.mjs';

export function applyOwnershipHeaders(root, { dryRun = false } = {}) {
  const { salt, source, created } = loadOrCreateSalt(root, { createIfMissing: !dryRun });
  if (!salt) {
    throw new Error('No ownership salt available. Run without --dry-run or set OWNERSHIP_SALT.');
  }
  const files = collectEligibleFiles(root);
  let added = 0;
  let skipped = 0;
  const sampleTokens = [];

  for (const rel of files) {
    const abs = path.join(root, rel);
    const raw = fs.readFileSync(abs, 'utf8');
    const token = computeCanaryToken(salt, rel);
    const { updated, changed } = insertHeaderSafely(raw, rel, token);
    if (!changed) {
      skipped += 1;
      continue;
    }
    if (!dryRun) {
      fs.writeFileSync(abs, updated, 'utf8');
    }
    added += 1;
    if (sampleTokens.length < 10) {
      sampleTokens.push({ file: rel, token });
    }
  }

  return { total: files.length, added, skipped, saltSource: source, saltCreated: created, sampleTokens };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dryRun = process.argv.includes('--dry-run');
  const res = applyOwnershipHeaders(process.cwd(), { dryRun });
  if (res.saltCreated) {
    console.log('[ownership:headers] Generated new .ownership-secret (gitignored). BACK IT UP PRIVATELY in your password manager to prove token origin later.');
  }
  console.log(
    `[ownership:headers] Scanned ${res.total} eligible files — added: ${res.added}, skipped (already headed): ${res.skipped} (dryRun=${dryRun}).`
  );
  if (res.sampleTokens.length > 0) {
    console.log('[ownership:headers] Sample tokens:');
    for (const s of res.sampleTokens) {
      console.log(`  - ${s.token}  ${s.file}`);
    }
  }
}
