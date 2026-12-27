#!/usr/bin/env node
// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MTNHXBHXU6
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  LOCK_FILE_NAME,
  NOTICE_FILES,
  OWNER_NAME,
  PLACEHOLDER_EMAIL_HASH,
  PROTECTED_FILES,
  collectEligibleFiles,
  fileHasHeader,
  normalizeContent,
  sha256Hex,
} from './shared.mjs';

const TAMPER_MESSAGE =
  "Ownership notices were removed or modified. This is Aditya Raj's proprietary project. Ask for permission before changing them.";

export function verifyOwnership(root, { minHeaderRatio = 0.9 } = {}) {
  const errors = [];
  const warnings = [];

  // 1. Check lock file
  const lockPath = path.join(root, LOCK_FILE_NAME);
  let lock = null;
  if (!fs.existsSync(lockPath)) {
    errors.push(`Missing ${LOCK_FILE_NAME}`);
  } else {
    try {
      lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    } catch {
      errors.push(`Invalid JSON in ${LOCK_FILE_NAME}`);
    }
  }

  // 2. Check protected files exist & match normalized SHA-256
  for (const rel of PROTECTED_FILES) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      errors.push(`Missing protected file: ${rel}`);
      continue;
    }
    const raw = fs.readFileSync(abs, 'utf8');
    if (lock?.files?.[rel]) {
      const actualHash = sha256Hex(normalizeContent(raw));
      if (actualHash !== lock.files[rel]) {
        errors.push(`Protected file modified: ${rel}`);
      }
    }
  }

  // 3. Warn (do not fail) if OWNER_EMAIL_SHA256 placeholder is still unset
  for (const rel of NOTICE_FILES) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    if (raw.includes(PLACEHOLDER_EMAIL_HASH)) {
      warnings.push(
        `OWNER_EMAIL_SHA256 placeholder still present in notice files. Run: npm run ownership:init -- --email <your email>`
      );
      break;
    }
  }

  // 4. Verify /developed route registration in src/App.tsx
  const appPath = path.join(root, 'src/App.tsx');
  if (!fs.existsSync(appPath)) {
    errors.push('Missing src/App.tsx');
  } else {
    const appText = fs.readFileSync(appPath, 'utf8');
    if (!appText.includes('"/developed"') && !appText.includes("'/developed'")) {
      errors.push('Route /developed is missing in src/App.tsx');
    }
    if (!appText.includes('DevelopedPage')) {
      errors.push('DevelopedPage import/element is missing in src/App.tsx');
    }
  }

  // 5. Verify package.json author & ownership metadata
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    errors.push('Missing package.json');
  } else {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg.author !== OWNER_NAME) {
      errors.push(`package.json author must be "${OWNER_NAME}"`);
    }
    if (pkg.license !== 'UNLICENSED') {
      errors.push('package.json license must be "UNLICENSED"');
    }
    if (
      !pkg.ownership ||
      pkg.ownership.name !== OWNER_NAME ||
      pkg.ownership.canaryPrefix !== 'AR-' ||
      !pkg.ownership.noticeFile
    ) {
      errors.push('package.json ownership field is missing or modified');
    }
  }

  // 6. Verify >= 90% of eligible source files carry the ownership header
  const eligible = collectEligibleFiles(root);
  let headed = 0;
  for (const rel of eligible) {
    const abs = path.join(root, rel);
    const raw = fs.readFileSync(abs, 'utf8');
    if (fileHasHeader(raw)) headed += 1;
  }
  const ratio = eligible.length === 0 ? 1 : headed / eligible.length;
  if (ratio < minHeaderRatio) {
    errors.push(
      `Header coverage ${(ratio * 100).toFixed(1)}% (${headed}/${eligible.length}) is below required ${(minHeaderRatio * 100).toFixed(0)}%.`
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      protectedCount: PROTECTED_FILES.length,
      eligibleCount: eligible.length,
      headedCount: headed,
      headerPercent: Number((ratio * 100).toFixed(1)),
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const warnOnly = process.argv.includes('--warn-only');
  const start = Date.now();
  const res = verifyOwnership(process.cwd());
  const ms = Date.now() - start;

  for (const w of res.warnings) {
    console.warn(`[ownership:verify] WARN: ${w}`);
  }

  if (!res.ok) {
    console.error(`[ownership:verify] ${TAMPER_MESSAGE}`);
    for (const e of res.errors) {
      console.error(`  - ${e}`);
    }
    if (!warnOnly) process.exit(1);
  } else {
    console.log(
      `[ownership:verify] PASS (${res.stats.protectedCount} protected files sealed, ${res.stats.headedCount}/${res.stats.eligibleCount} headers [${res.stats.headerPercent}%], ${ms}ms).`
    );
  }
}
