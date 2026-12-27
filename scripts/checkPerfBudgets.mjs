// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TAVKJBLUWT
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DIST = path.resolve(ROOT, 'dist');
const ASSETS_DIR = path.join(DIST, 'assets');

const BUDGETS = {
  loginMaxGzipKB: 150,
  appShellMaxGzipKB: 250,
  lazyChunkMaxGzipKB: 200,
  precacheMaxRawKB: 1500,
};

const LAZY_CHUNK_ALLOWLIST = [/^three-vendor-/];

function getGzipKB(filePath) {
  const buf = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(buf, { level: 9 });
  return gz.byteLength / 1024;
}

function getRawKB(filePath) {
  return fs.statSync(filePath).size / 1024;
}

if (!fs.existsSync(DIST) || !fs.existsSync(ASSETS_DIR)) {
  console.error('[checkPerfBudgets] dist/ folder not found. Run `npm run build` first.');
  process.exit(1);
}

const indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const assetFiles = fs.readdirSync(ASSETS_DIR);
const jsAssets = assetFiles.filter((f) => f.endsWith('.js'));

const chunkStats = new Map();
for (const file of jsAssets) {
  const abs = path.join(ASSETS_DIR, file);
  chunkStats.set(file, {
    file,
    rawKB: getRawKB(abs),
    gzipKB: getGzipKB(abs),
  });
}

// 1. Entry scripts + modulepreloads from dist/index.html
const entryMatch = [...indexHtml.matchAll(/assets\/([^"']+\.js)/g)].map((m) => m[1]);
const uniqueEntryJs = Array.from(new Set(entryMatch));

const findPrefixChunk = (prefix) => jsAssets.find((f) => f.startsWith(prefix));

// Inspect transitive static imports cleanly from Vite JS files
function collectStaticImports(entryFiles, seen = new Set()) {
  for (const file of entryFiles) {
    if (!file || seen.has(file)) continue;
    const abs = path.join(ASSETS_DIR, file);
    if (!fs.existsSync(abs)) continue;
    seen.add(file);
    const code = fs.readFileSync(abs, 'utf8');
    // Match ES static imports (`from"./chunk-xxxx.js"` or `import"./chunk-xxxx.js"`)
    const importMatches = code.matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g);
    for (const m of importMatches) {
      collectStaticImports([m[1]], seen);
    }
  }
  return Array.from(seen);
}

const loginChunk = findPrefixChunk('LoginPage-');
const loginCriticalFiles = collectStaticImports([...uniqueEntryJs, ...(loginChunk ? [loginChunk] : [])]);
const loginGzipKB = loginCriticalFiles.reduce(
  (sum, f) => sum + (chunkStats.get(f)?.gzipKB ?? 0),
  0
);

// App Shell + Dashboard core static JS (excluding heavy Firebase SDK backend chunk & lazy routes)
const appShellTargets = [
  ...uniqueEntryJs,
  findPrefixChunk('ProtectedRoute-'),
  findPrefixChunk('AppShell-'),
  findPrefixChunk('DashboardPage-'),
  findPrefixChunk('StreakContext-'),
].filter(Boolean);

const appShellFiles = collectStaticImports(appShellTargets).filter(
  (f) => !f.startsWith('firebase-firestore-') && !f.startsWith('firebase-core-') && !f.startsWith('firebase-auth-')
);
const appShellGzipKB = appShellFiles.reduce(
  (sum, f) => sum + (chunkStats.get(f)?.gzipKB ?? 0),
  0
);

// 2. Check every lazy JS chunk size <= 200 KB gzip unless explicitly allowlisted
const oversizedLazyChunks = [];
for (const info of chunkStats.values()) {
  const isAllowlisted = LAZY_CHUNK_ALLOWLIST.some((re) => re.test(info.file));
  if (!isAllowlisted && info.gzipKB > BUDGETS.lazyChunkMaxGzipKB) {
    oversizedLazyChunks.push(info);
  }
}

// 3. Parse Service Worker precache manifest sizes from dist/sw.js
const swPath = path.join(DIST, 'sw.js');
let precacheEntriesCount = 0;
let precacheRawKB = 0;
if (fs.existsSync(swPath)) {
  const swText = fs.readFileSync(swPath, 'utf8');
  const urlMatches = [...swText.matchAll(/url:\s*["']([^"']+)["']/g)].map((m) => m[1]);
  const seenUrls = new Set();
  for (const relUrl of urlMatches) {
    if (seenUrls.has(relUrl)) continue;
    seenUrls.add(relUrl);
    const localPath = path.join(DIST, relUrl.replace(/^\/+/, ''));
    if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
      precacheEntriesCount += 1;
      precacheRawKB += getRawKB(localPath);
    }
  }
}

console.log('=== Task P3 Build Budget Report ===');
console.log(
  `Login Critical JS : ${loginGzipKB.toFixed(2)} KB gzip (budget < ${BUDGETS.loginMaxGzipKB} KB) [${loginCriticalFiles.join(', ')}]`
);
console.log(
  `App Shell + Dash  : ${appShellGzipKB.toFixed(2)} KB gzip (budget < ${BUDGETS.appShellMaxGzipKB} KB) [${appShellFiles.length} chunks]`
);
console.log(
  `SW Precache Total : ${precacheRawKB.toFixed(2)} KB raw across ${precacheEntriesCount} files (budget < ${BUDGETS.precacheMaxRawKB} KB)`
);

const topChunks = Array.from(chunkStats.values())
  .sort((a, b) => b.gzipKB - a.gzipKB)
  .slice(0, 8)
  .map((c) => `${c.file}:${c.gzipKB.toFixed(1)}KB`)
  .join(', ');
console.log(`Largest JS Chunks : ${topChunks}`);

const failures = [];
if (loginGzipKB >= BUDGETS.loginMaxGzipKB) {
  failures.push(`Login critical JS (${loginGzipKB.toFixed(2)} KB) exceeds ${BUDGETS.loginMaxGzipKB} KB gzip`);
}
if (appShellGzipKB >= BUDGETS.appShellMaxGzipKB) {
  failures.push(`App shell + Dashboard JS (${appShellGzipKB.toFixed(2)} KB) exceeds ${BUDGETS.appShellMaxGzipKB} KB gzip`);
}
if (oversizedLazyChunks.length > 0) {
  failures.push(
    `Oversized chunks (> ${BUDGETS.lazyChunkMaxGzipKB} KB gzip): ${oversizedLazyChunks
      .map((c) => `${c.file} (${c.gzipKB.toFixed(2)} KB)`)
      .join(', ')}`
  );
}
if (precacheRawKB >= BUDGETS.precacheMaxRawKB) {
  failures.push(`SW precache (${precacheRawKB.toFixed(2)} KB) exceeds ${BUDGETS.precacheMaxRawKB} KB`);
}

if (failures.length > 0) {
  console.error('\nFAIL Performance Budget Check:');
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}

console.log('\nPASS: All Task P3 bundle and PWA precache budgets satisfied.');
