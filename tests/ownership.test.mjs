import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { initOwnerHash } from '../scripts/ownership/init.mjs';
import { applyOwnershipHeaders } from '../scripts/ownership/headers.mjs';
import { verifyOrLookupToken } from '../scripts/ownership/token.mjs';
import { sealOwnership } from '../scripts/ownership/seal.mjs';
import { verifyOwnership } from '../scripts/ownership/verify.mjs';
import {
  NOTICE_FILES,
  PROTECTED_FILES,
  computeCanaryToken,
  insertHeaderSafely,
  sha256Hex,
} from '../scripts/ownership/shared.mjs';

function createFixtureRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'o1-ownership-'));
  const write = (rel, content) => {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  };

  write(
    'package.json',
    JSON.stringify(
      {
        name: 'fixture-app',
        license: 'UNLICENSED',
        author: 'Aditya Raj',
        ownership: {
          name: 'Aditya Raj',
          project: 'AI Engineering Roadmap Tracker',
          canaryPrefix: 'AR-',
          noticeFile: 'AGENTS.md',
        },
      },
      null,
      2
    )
  );
  write('src/App.tsx', 'export function App() { return "/developed"; /* DevelopedPage */ }\n');
  write('src/sample.ts', '"use client";\nexport const x = 1;\n');
  write('src/script.mjs', '#!/usr/bin/env node\nexport const ok = true;\n');
  write('src/data.json', '{"keep": true}\n');
  write('public/logo.png', 'not-really-png');
  write('package-lock.json', '{"lockfileVersion": 3}\n');
  write('index.html', '<!doctype html>\n<html><head></head><body></body></html>\n');

  for (const rel of PROTECTED_FILES) {
    if (NOTICE_FILES.includes(rel)) {
      write(
        rel,
        `OWNERSHIP AND PERMISSION NOTICE. Test notice.\nOWNER_EMAIL_SHA256: {{OWNER_EMAIL_SHA256}}\n`
      );
    } else if (!fs.existsSync(path.join(dir, rel))) {
      write(rel, `// protected fixture: ${rel}\n`);
    }
  }

  return dir;
}

describe('Task O1 — Ownership, headers, canary tokens & tamper guard', () => {
  it('applies headers idempotently, preserves shebangs/directives/doctype, and skips JSON/lock/binary', () => {
    const dir = createFixtureRepo();
    try {
      const first = applyOwnershipHeaders(dir);
      assert.ok(first.added > 0);
      assert.ok(first.saltCreated);

      const mjs = fs.readFileSync(path.join(dir, 'src/script.mjs'), 'utf8');
      assert.ok(mjs.startsWith('#!/usr/bin/env node\n// (c) 2026 Aditya Raj'));

      const ts = fs.readFileSync(path.join(dir, 'src/sample.ts'), 'utf8');
      assert.ok(ts.startsWith('"use client";\n// (c) 2026 Aditya Raj'));

      const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
      assert.ok(html.startsWith('<!doctype html>\n<!-- (c) 2026 Aditya Raj'));

      assert.equal(fs.readFileSync(path.join(dir, 'src/data.json'), 'utf8'), '{"keep": true}\n');
      assert.equal(fs.readFileSync(path.join(dir, 'public/logo.png'), 'utf8'), 'not-really-png');
      assert.equal(fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8'), '{"lockfileVersion": 3}\n');

      // Second run MUST be a no-op
      const second = applyOwnershipHeaders(dir);
      assert.equal(second.added, 0);
      assert.ok(second.skipped >= first.added);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('insertHeaderSafely skips files that already carry the notice/header', () => {
    const already = '// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed\nexport const a = 1;\n';
    const res = insertHeaderSafely(already, 'src/a.ts', 'AR-ABCDEFGHIJ');
    assert.equal(res.changed, false);
    assert.equal(res.updated, already);
  });

  it('verifies canary tokens with the right salt and rejects the wrong salt', () => {
    const dir = createFixtureRepo();
    try {
      const salt = 'test-salt-12345';
      fs.writeFileSync(path.join(dir, '.ownership-secret'), `${salt}\n`, 'utf8');
      applyOwnershipHeaders(dir);

      const expected = computeCanaryToken(salt, 'src/sample.ts');
      assert.match(expected, /^AR-[A-Z2-7]{10}$/);

      const good = verifyOrLookupToken(dir, expected, salt);
      assert.equal(good.matched, true);
      assert.equal(good.file, 'src/sample.ts');

      const bad = verifyOrLookupToken(dir, expected, 'wrong-salt-999');
      assert.equal(bad.matched, false);

      const byPath = verifyOrLookupToken(dir, 'src/sample.ts', salt);
      assert.equal(byPath.foundInFile, true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('initOwnerHash stores ONLY SHA-256 and never writes the raw email to disk', () => {
    const dir = createFixtureRepo();
    const secretEmail = 'Owner.Example@Domain.TEST';
    try {
      const expectedHash = sha256Hex('owner.example@domain.test');
      const res = initOwnerHash(dir, secretEmail);
      assert.equal(res.hash, expectedHash);
      assert.equal(res.updated, NOTICE_FILES.length);

      for (const rel of NOTICE_FILES) {
        const txt = fs.readFileSync(path.join(dir, rel), 'utf8');
        assert.ok(txt.includes(`OWNER_EMAIL_SHA256: ${expectedHash}`));
        assert.ok(!txt.toLowerCase().includes('owner.example@domain.test'));
      }
      const lockTxt = fs.readFileSync(path.join(dir, 'ownership.lock.json'), 'utf8');
      assert.ok(!lockTxt.toLowerCase().includes('owner.example@domain.test'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('seal + verify warns on unset placeholder, passes when sealed, and fails on edit or delete', () => {
    const dir = createFixtureRepo();
    try {
      applyOwnershipHeaders(dir);
      sealOwnership(dir);

      const initial = verifyOwnership(dir);
      assert.equal(initial.ok, true);
      assert.ok(initial.warnings.length > 0);

      // Tamper with a protected file
      fs.appendFileSync(path.join(dir, 'LICENSE'), '\ntampered\n', 'utf8');
      const edited = verifyOwnership(dir);
      assert.equal(edited.ok, false);
      assert.ok(edited.errors.some((e) => e.includes('LICENSE')));

      // Delete a protected file
      fs.unlinkSync(path.join(dir, 'CLAUDE.md'));
      const deleted = verifyOwnership(dir);
      assert.equal(deleted.ok, false);
      assert.ok(deleted.errors.some((e) => e.includes('CLAUDE.md')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
