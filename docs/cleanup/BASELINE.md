# Cleanup Baseline — Task C1

Recorded before any deletions on `main`.

## Repository & Working Tree
- **Git objects (`git count-objects -vH`):** `3,258` loose objects (`253.15 MiB`, `0` packs)
- **Uncommitted working-tree paths prior to C1:** `100` (from D1–N2 redesign & motion work)
- **`node_modules` size:** `713.8 MB`
- **Dependencies:** `24` runtime, `21` devDependencies (`package.json`)
- **File counts by extension (excluding `node_modules`, `.git`, `dist`):**
  - `.png`: `531`
  - `.tsx`: `146`
  - `.ts`: `139`
  - `.json`: `36`
  - `.mjs`: `29`
  - `.md`: `18`
  - `.gitkeep`: `10`
  - `.mp3`: `8`
  - `.html`: `6`
  - `.txt`: `4`
  - `.js`: `3`
  - `.css`: `3`

## Production Build & Budgets (pre-cleanup, post-N2)
- **Build time:** `11.70s` (`tsc -b && vite build`)
- **Login Critical JS:** `101.34 KB gzip` (budget `< 150 KB`)
- **App Shell + Dash:** `207.19 KB gzip` across `73` chunks (budget `< 250 KB`)
- **SW Precache Total:** `551.17 KB raw` across `13` files (`16` Workbox entries, budget `< 1500 KB`)
- **Largest JS Chunks:** `firebase-firestore` (`157.5 KB` gzip), `charts` (`113.5 KB` gzip), `react-vendor` (`59.9 KB` gzip), `gsap` (`50.3 KB` gzip), `firebase-auth` (`38.0 KB` gzip), `firebase-core` (`28.7 KB` gzip), `index` (`28.6 KB` gzip), `WeekPage` (`25.9 KB` gzip)

## Baseline Checks
- `tsc --noEmit --noUnusedLocals --noUnusedParameters`: **0 errors**
- `npm run check:no-js`: **PASS**
- `npm run check:a2z`: **PASS** (`20` sections, `84` groups, `499` unique items)
- `npm run validate:quiz`: **PASS** (`18` topics, `182` Qs)
- Unit test suites (9/9): **PASS** (`a2z`, `audio`, `import`, `install`, `migration`, `metrics`, `motion`, `quiz`, `quiz-ai`)
- `test:rules`: Not executed locally (Java JDK not installed on machine).
- `lighthouse` CLI: Not installed locally.
