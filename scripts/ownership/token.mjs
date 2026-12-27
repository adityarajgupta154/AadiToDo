#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TF25E2AB3T
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  collectEligibleFiles,
  computeCanaryToken,
  loadOrCreateSalt,
} from './shared.mjs';

export function verifyOrLookupToken(root, arg, explicitSalt) {
  const trimmed = String(arg ?? '').trim();
  if (!trimmed) {
    throw new Error('Usage: npm run ownership:token -- <relative/path or AR-XXXXXXXXXX>');
  }
  const salt = explicitSalt ?? loadOrCreateSalt(root, { createIfMissing: false }).salt;
  if (!salt) {
    throw new Error('No ownership salt found. Set OWNERSHIP_SALT or restore .ownership-secret.');
  }

  if (/^AR-[A-Z2-7]{10}$/i.test(trimmed)) {
    const upper = trimmed.toUpperCase();
    const files = collectEligibleFiles(root);
    for (const rel of files) {
      if (computeCanaryToken(salt, rel) === upper) {
        return { mode: 'token', matched: true, token: upper, file: rel };
      }
    }
    return { mode: 'token', matched: false, token: upper, file: null };
  }

  const rel = trimmed.replace(/\\/g, '/').replace(/^\.\//, '');
  const expected = computeCanaryToken(salt, rel);
  const abs = path.join(root, rel);
  const fileExists = fs.existsSync(abs);
  const foundInFile = fileExists ? fs.readFileSync(abs, 'utf8').includes(expected) : false;
  return { mode: 'path', file: rel, token: expected, fileExists, foundInFile };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
  try {
    const res = verifyOrLookupToken(process.cwd(), arg);
    if (res.mode === 'token') {
      if (res.matched) {
        console.log(`[ownership:token] MATCH: ${res.token} was generated for ${res.file}`);
      } else {
        console.log(`[ownership:token] NO MATCH: ${res.token} does not match any eligible file for this salt.`);
        process.exit(1);
      }
    } else {
      console.log(`[ownership:token] ${res.file} -> ${res.token} (present in file: ${res.foundInFile})`);
    }
  } catch (err) {
    console.error(`[ownership:token] ${err.message}`);
    process.exit(1);
  }
}
