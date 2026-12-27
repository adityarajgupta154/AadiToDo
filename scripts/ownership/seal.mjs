#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-F5HBW46IDO
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  LOCK_FILE_NAME,
  OWNER_NAME,
  PROTECTED_FILES,
  normalizeContent,
  sha256Hex,
} from './shared.mjs';

export function sealOwnership(root) {
  const hashes = {};
  for (const rel of PROTECTED_FILES) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(`Cannot seal: missing protected file ${rel}`);
    }
    const raw = fs.readFileSync(abs, 'utf8');
    hashes[rel] = sha256Hex(normalizeContent(raw));
  }

  const lockData = {
    version: 1,
    owner: OWNER_NAME,
    algorithm: 'sha256-normalized',
    sealedAt: new Date().toISOString(),
    files: hashes,
  };

  const lockPath = path.join(root, LOCK_FILE_NAME);
  fs.writeFileSync(lockPath, `${JSON.stringify(lockData, null, 2)}\n`, 'utf8');
  return { count: Object.keys(hashes).length, lockPath };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const res = sealOwnership(process.cwd());
    console.log(`[ownership:seal] Sealed ${res.count} protected files into ${LOCK_FILE_NAME}.`);
  } catch (err) {
    console.error(`[ownership:seal] ${err.message}`);
    process.exit(1);
  }
}
