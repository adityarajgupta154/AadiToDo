# Removed Items Log — Task C1

Every removal below was backed by multi-signal verification (static reference search + `tsc --noUnusedLocals --noUnusedParameters` + manual confirmation) and verified cleanly with typecheck, lint, build, budgets, all 9 unit test suites, and Playwright zero-404 smoke test.

> **Git Commit Note:** Because the working tree on `main` already contained uncommitted D1–N2 redesign & motion changes prior to C1, deletions were performed cleanly on disk without running blind `git add .` or mixing unrelated changes into a cleanup commit. You can commit each category separately once you review and commit D1–N2.

| Item | Category | Reason & Evidence | Space / Count |
| :--- | :--- | :--- | :--- |
| `src/components/layout/BackToTopButton.tsx` | Unused Component | Superseded by `FloatingActions.tsx` (Task S5). Zero runtime imports/renders; dead export removed from `src/components/layout/index.ts`. | 1 file |
| `src/components/layout/QuickAddFab.tsx` | Unused Component | Superseded by `FloatingActions.tsx` (Task S5). Only referenced in a code comment inside `A2zSheetPage.tsx:1808`. | 1 file |
| `a2z-structure.txt` (repo root) | Root Clutter | Outdated duplicate copy with different SHA-256 hash than canonical `docs/a2z-structure.txt` (used by all A2Z scripts & tests). | 1 file |
| `docs/screenshots/landing/` | Stale Screenshots | Pre-redesign scroll-step captures; zero references in `README.md`, `CHANGELOG.md`, `docs/*.md`, or `src/`. Regenerated locally by `tests/landing-layout.spec.ts` when run. | 279 PNGs (`31.83 MB`) |
| `docs/design/compare/d1`..`d6` & `docs/design/compare/final/_raw/` | Intermediate Screenshots | Per-phase redesign captures superseded by `docs/design/compare/final/` (`18` side-by-side PNGs + dark dashboard). Zero doc references. | 83 PNGs (`9.66 MB`) |

**Total Removed:** `365` files (`~41.5 MB` freed from working tree).
- PNG count dropped from **`531` → `169`** (`-362` PNGs).
- `public/` files removed: **`0`** (all `25` files verified active).
- `package.json` dependencies removed: **`0`** (all runtime/dev deps referenced or listed in `UNCERTAIN` for owner decision).
