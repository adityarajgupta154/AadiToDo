#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OOHFCG5OVQ
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { NOTICE_FILES, sha256Hex } from './shared.mjs';
import { sealOwnership } from './seal.mjs';

export function initOwnerHash(root, email) {
  const cleaned = String(email ?? '').trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@')) {
    throw new Error('Provide a valid email via --email <owner email>.');
  }
  const hash = sha256Hex(cleaned);
  let updated = 0;

  for (const rel of NOTICE_FILES) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    const next = raw.replace(
      /OWNER_EMAIL_SHA256:\s*(?:\{\{OWNER_EMAIL_SHA256\}\}|[a-f0-9]{64})/gi,
      `OWNER_EMAIL_SHA256: ${hash}`
    );
    if (next !== raw) {
      fs.writeFileSync(abs, next, 'utf8');
      updated += 1;
    }
  }

  sealOwnership(root);
  return { hash, updated };
}

function parseEmailArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--email' && argv[i + 1]) return argv[i + 1];
    if (argv[i].startsWith('--email=')) return argv[i].slice('--email='.length);
  }
  return '';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const email = parseEmailArg(process.argv.slice(2));
  try {
    const res = initOwnerHash(process.cwd(), email);
    console.log(`[ownership:init] Updated ${res.updated} notice file(s) with SHA-256 hash: ${res.hash}`);
    console.log('[ownership:init] Raw email was NOT written anywhere. Commit the updated notice files and ownership.lock.json.');
  } catch (err) {
    console.error(`[ownership:init] ${err.message}`);
    process.exit(1);
  }
}
