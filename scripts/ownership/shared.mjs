import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const OWNER_NAME = 'Aditya Raj';
export const PROJECT_NAME = 'AI Roadmap Tracker';
export const CANARY_PREFIX = 'AR-';
export const PLACEHOLDER_EMAIL_HASH = '{{OWNER_EMAIL_SHA256}}';
export const SECRET_FILE_NAME = '.ownership-secret';
export const LOCK_FILE_NAME = 'ownership.lock.json';
export const HEADER_MARKER =
  '(c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed';

export const NOTICE_FILES = [
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  '.cursorrules',
  '.windsurfrules',
  '.clinerules',
  '.github/copilot-instructions.md',
  '.agent/rules/ownership.md',
];

export const PROTECTED_FILES = [
  'LICENSE',
  'ownership.json',
  'public/humans.txt',
  'public/.well-known/ownership.txt',
  'src/features/developed/DevelopedPage.tsx',
  'src/data/ownershipQuotes.ts',
  ...NOTICE_FILES,
  'scripts/ownership/shared.mjs',
  'scripts/ownership/init.mjs',
  'scripts/ownership/headers.mjs',
  'scripts/ownership/token.mjs',
  'scripts/ownership/seal.mjs',
  'scripts/ownership/verify.mjs',
];

export const ROOT_CONFIG_FILES = [
  'vite.config.ts',
  'tailwind.config.ts',
  'playwright.config.ts',
  'postcss.config.js',
  'eslint.config.js',
  'index.html',
  'firestore.rules',
  '.github/workflows/ci.yml',
];

export const SCAN_DIRS = ['src', 'scripts', 'tests', 'api'];

export const ELIGIBLE_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
  '.html',
  '.md',
  '.yml',
  '.yaml',
  '.rules',
]);

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'dev-dist',
  '.git',
  'test-results',
  'playwright-report',
  '.firebase',
  '.vercel',
]);

const SKIP_FILES = new Set([
  'package-lock.json',
  'skills-lock.json',
  'ownership.lock.json',
  'ownership.json',
  'firestore.indexes.json',
  ...NOTICE_FILES.map((p) => p.replace(/\\/g, '/')),
]);

export function toPosixRel(root, absPath) {
  return path.relative(root, absPath).replace(/\\/g, '/');
}

export function normalizeContent(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/OWNER_EMAIL_SHA256:\s*(?:\{\{OWNER_EMAIL_SHA256\}\}|[a-f0-9]{64})/gi, 'OWNER_EMAIL_SHA256: <OWNER_EMAIL_SLOT>')
    .trimEnd();
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function toBase32(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function computeCanaryToken(salt, relPath) {
  const normalizedPath = relPath.replace(/\\/g, '/');
  const mac = crypto.createHmac('sha256', salt).update(normalizedPath, 'utf8').digest();
  return `${CANARY_PREFIX}${toBase32(mac).slice(0, 10)}`;
}

export function loadOrCreateSalt(root, { createIfMissing = false } = {}) {
  if (process.env.OWNERSHIP_SALT && process.env.OWNERSHIP_SALT.trim().length > 0) {
    return { salt: process.env.OWNERSHIP_SALT.trim(), source: 'env', created: false };
  }
  const secretPath = path.join(root, SECRET_FILE_NAME);
  if (fs.existsSync(secretPath)) {
    const salt = fs.readFileSync(secretPath, 'utf8').trim();
    if (salt.length > 0) {
      return { salt, source: 'file', created: false };
    }
  }
  if (!createIfMissing) {
    return { salt: null, source: 'missing', created: false };
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretPath, `${generated}\n`, { encoding: 'utf8', mode: 0o600 });
  return { salt: generated, source: 'file', created: true };
}

export function collectEligibleFiles(root) {
  const results = [];
  const seen = new Set();

  const addIfEligible = (absPath) => {
    if (!fs.existsSync(absPath)) return;
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return;
    const rel = toPosixRel(root, absPath);
    if (seen.has(rel)) return;
    if (SKIP_FILES.has(rel)) return;
    const base = path.basename(rel);
    if (base.startsWith('.env')) return;
    if (/^google[a-z0-9]+\.html$/i.test(base)) return;
    const ext = path.extname(rel).toLowerCase();
    if (!ELIGIBLE_EXTS.has(ext)) return;
    seen.add(rel);
    results.push(rel);
  };

  for (const cfg of ROOT_CONFIG_FILES) {
    addIfEligible(path.join(root, cfg));
  }

  const walk = (dirPath) => {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(dirPath, entry.name));
      } else if (entry.isFile()) {
        addIfEligible(path.join(dirPath, entry.name));
      }
    }
  };

  for (const dir of SCAN_DIRS) {
    walk(path.join(root, dir));
  }

  results.sort();
  return results;
}

export function fileHasHeader(content) {
  return content.includes(HEADER_MARKER) || content.includes('OWNERSHIP AND PERMISSION NOTICE.');
}

export function formatHeaderBlock(ext, token) {
  const line2 = `Ownership-Token: ${token}`;
  if (ext === '.css') {
    return `/* ${HEADER_MARKER} */\n/* ${line2} */\n`;
  }
  if (ext === '.html' || ext === '.md') {
    return `<!-- ${HEADER_MARKER} -->\n<!-- ${line2} -->\n`;
  }
  if (ext === '.yml' || ext === '.yaml') {
    return `# ${HEADER_MARKER}\n# ${line2}\n`;
  }
  return `// ${HEADER_MARKER}\n// ${line2}\n`;
}

export function insertHeaderSafely(content, relPath, token) {
  if (fileHasHeader(content)) {
    return { updated: content, changed: false };
  }
  const ext = path.extname(relPath).toLowerCase();
  const block = formatHeaderBlock(ext, token);
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const normalizedBlock = eol === '\r\n' ? block.replace(/\n/g, '\r\n') : block;

  // Preserve shebang line (`#!/...`) as line 1
  if (content.startsWith('#!')) {
    const nl = content.indexOf('\n');
    if (nl !== -1) {
      return {
        updated: content.slice(0, nl + 1) + normalizedBlock + content.slice(nl + 1),
        changed: true,
      };
    }
  }

  // Preserve `<!doctype html>` as line 1 (prevent browser quirks mode)
  if (ext === '.html') {
    const doctypeMatch = content.match(/^<!doctype\s+html[^>]*>\r?\n/i);
    if (doctypeMatch) {
      const idx = doctypeMatch[0].length;
      return {
        updated: content.slice(0, idx) + normalizedBlock + content.slice(idx),
        changed: true,
      };
    }
  }

  // Preserve leading `"use client"` / `'use strict'` directive ordering
  if (['.ts', '.tsx', '.js', '.mjs', '.cjs'].includes(ext)) {
    const dirMatch = content.match(/^(?:['"](?:use client|use server|use strict)['"];?\s*\r?\n)+/);
    if (dirMatch) {
      const idx = dirMatch[0].length;
      return {
        updated: content.slice(0, idx) + normalizedBlock + content.slice(idx),
        changed: true,
      };
    }
  }

  // Preserve YAML document start marker `---`
  if ((ext === '.yml' || ext === '.yaml') && /^---\r?\n/.test(content)) {
    const idx = content.indexOf('\n') + 1;
    return {
      updated: content.slice(0, idx) + normalizedBlock + content.slice(idx),
      changed: true,
    };
  }

  return { updated: normalizedBlock + content, changed: true };
}
