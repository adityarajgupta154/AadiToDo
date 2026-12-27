// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-X6RYTPFMJ6
import fs from 'node:fs';
import path from 'node:path';

/**
 * Merges a JSON map `{ "<lectureNo>": "<11-char-videoId>" }` into docs/codehelp-playlist.txt
 * and reminds you to rerun `node scripts/parsePlaylist.mjs`.
 *
 * Usage: node scripts/importPlaylistIds.mjs path/to/ids.json
 */
const idsFile = process.argv[2];
if (!idsFile) {
  console.error('Usage: node scripts/importPlaylistIds.mjs <ids.json>');
  process.exit(1);
}

const rawJson = JSON.parse(fs.readFileSync(path.resolve(idsFile), 'utf8'));
if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
  console.error('Error: JSON must be an object mapping lectureNo -> 11-char YouTube videoId.');
  process.exit(1);
}

const updates = new Map();
for (const [k, v] of Object.entries(rawJson)) {
  const lecNo = Number(k);
  if (!Number.isInteger(lecNo) || lecNo < 0) {
    console.error(`Invalid lecture number: ${k}`);
    process.exit(1);
  }
  if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(v.trim())) {
    console.error(`Invalid 11-char YouTube videoId for lecture ${lecNo}: ${String(v)}`);
    process.exit(1);
  }
  updates.set(lecNo, v.trim());
}

const playlistPath = path.resolve(process.cwd(), 'docs/codehelp-playlist.txt');
const lines = fs.readFileSync(playlistPath, 'utf8').split(/\r?\n/);
let mergedCount = 0;

const nextLines = lines.map((line) => {
  const cols = line.split('|').map((c) => c.trim());
  if (cols.length < 5) return line;
  const idx = Number(cols[0]);
  const lecNo = Number(cols[1]);
  if (!Number.isFinite(idx) || !Number.isFinite(lecNo)) return line;
  if (!updates.has(lecNo)) return line;
  const newId = updates.get(lecNo);
  mergedCount += 1;
  return `${cols[0]} | ${cols[1]} | ${cols[2]} | ${newId} | ${cols.slice(4).join(' | ')}`;
});

fs.writeFileSync(playlistPath, nextLines.join('\n'), 'utf8');
console.log(
  `[importPlaylistIds] Merged ${mergedCount}/${updates.size} videoId(s) into docs/codehelp-playlist.txt. Run: node scripts/parsePlaylist.mjs`
);
