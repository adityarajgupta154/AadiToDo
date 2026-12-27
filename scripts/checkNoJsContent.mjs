// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MTPVPBAMOU
import fs from 'node:fs';
import path from 'node:path';

/**
 * Task R1 guard: fails (exit 1) if any JavaScript LEARNING-CONTENT terms remain
 * in active roadmap, quiz, UI copy, Practice Finder, Resources, or API generator files.
 *
 * Explicitly allowlisted tooling / migration / historical files are documented below.
 */

const SCAN_ROOTS = ['src', 'api', 'scripts'];

const ALLOWED_FILES = new Set([
  // Guard script itself
  'scripts/checkNoJsContent.mjs',
  // Perf measurement helpers referencing browser JS heap / runtime bytes
  'scripts/checkPerfBudgets.mjs',
  'scripts/measurePerfCdp.mjs',
  // Immutable historical v1 snapshot & v3 cleanup migration logic
  'src/data/roadmapLegacyV1.ts',
  'src/lib/roadmapMigration.ts',
  'src/lib/roadmapMigrationCheck.ts',
  'src/features/migration/RoadmapMigrationModal.tsx',
  'src/features/dashboard/DashboardPage.tsx', // One-time "JavaScript Removed" What's New card
  // Backwards-compatible import validation for older JSON backups containing legacy 'js' track
  'src/lib/backupImport.ts',
  // Security XSS URL validator rejecting `javascript:` scheme
  'src/data/a2z/platforms.ts',
  // Dummy string key inside Java HashMap.getOrDefault quiz question
  'src/data/quizBank/javaAdvanced.ts',
  'src/data/quizBank/topics/java-collections.json',
  // Tooling / runtime notes (WebGL, MotionLab)
  'src/features/dev/MotionLabPage.tsx',
  'src/motion/Reveal.tsx',
  'src/three/webglSupport.tsx',
]);

const FORBIDDEN_PATTERNS = [
  { label: 'JS seed task id', regex: /\bw\d+-js-\d+\b/i },
  { label: 'javascript.info link', regex: /javascript\.info/i },
  { label: '30 Days of JavaScript', regex: /30[- ]days[- ]of[- ]javascript/i },
  { label: 'freeCodeCamp JS course', regex: /javascript-algorithms-and-data-structures/i },
  { label: 'MDN JavaScript Docs', regex: /developer\.mozilla\.org\/.*\/Web\/JavaScript/i },
  { label: 'JS track literal', regex: /['"]js['"]\s*[,)\]|]/ },
  { label: 'javascript language enum', regex: /['"]javascript['"]/i },
  { label: 'JS quiz topic id', regex: /\bjs-(?:variables|types-coercion|operators-equality|conditionals|loops|functions|scope-hoisting|array-methods|strings|objects|destructuring-spread|closures|classes|this|dom-events|promises|async-fetch|json|modules|event-loop)\b/ },
  { label: 'JavaScript learning label', regex: /\b(JavaScript from Week 1|Vanilla JS To-Do|Java vs JS|JS Event Loop|JavaScript Basics)\b/i },
];

const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.json', '.css', '.html']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (TEXT_EXTS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

const hits = [];
for (const root of SCAN_ROOTS) {
  for (const file of walk(root)) {
    const rel = path.relative(process.cwd(), file).replace(/\\/g, '/');
    if (ALLOWED_FILES.has(rel)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      for (const p of FORBIDDEN_PATTERNS) {
        if (p.regex.test(line)) {
          hits.push({ file: rel, line: idx + 1, label: p.label, text: line.trim().slice(0, 120) });
        }
      }
    });
  }
}

if (hits.length > 0) {
  console.error(`[checkNoJsContent] FAIL — ${hits.length} JS learning-content hit(s) remain:`);
  for (const h of hits) {
    console.error(`  ${h.file}:${h.line} [${h.label}] ${h.text}`);
  }
  process.exit(1);
}

console.log('[checkNoJsContent] PASS — 0 JavaScript learning-content references remain outside allowlist.');
