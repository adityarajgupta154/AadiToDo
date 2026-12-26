# Unused Code, Assets & Clutter Audit — Task C1

Generated using multi-signal verification:
- `scripts/findUnusedAssets.mjs` (`public/`, `src/assets/`, `docs/screenshots/`)
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` (`0` errors)
- Full-repo reference cross-checks across `src/`, `tests/`, `scripts/`, `README.md`, `CHANGELOG.md`, `docs/*.md`, `index.html`, and configs.

---

## 1. CERTAIN — Safe to Remove

### A. Superseded Layout Components (zero runtime callers)
| File | Evidence | Action |
| :--- | :--- | :--- |
| `src/components/layout/BackToTopButton.tsx` | Superseded by `FloatingActions.tsx` (Task S5). Only exported from `src/components/layout/index.ts`; zero imports/renders anywhere. | **DELETE** + remove export from `src/components/layout/index.ts` |
| `src/components/layout/QuickAddFab.tsx` | Superseded by `FloatingActions.tsx` (Task S5). Only mentioned in a comment in `A2zSheetPage.tsx:1808`; zero imports/renders anywhere. | **DELETE** |

### B. Stale Docs Screenshots & Intermediate Compare Sets (`41.5 MB` total!)
| Path | Count | Size | Evidence | Action |
| :--- | ---: | ---: | :--- | :--- |
| `docs/screenshots/landing/` | `279` PNGs | `31.83 MB` | Old pre-redesign scroll-step captures. Zero refs in `README.md`, `CHANGELOG.md`, `docs/*.md`, or `src/`. Regenerated locally by `tests/landing-layout.spec.ts` when needed. | **DELETE** |
| `docs/design/compare/d1`..`d6` & `docs/design/compare/final/_raw/` | `83` PNGs | `9.66 MB` | Intermediate per-phase captures superseded completely by `docs/design/compare/final/` (`18` side-by-side PNGs + dark dashboard). Zero doc refs. | **DELETE** |

### C. Duplicate Root File
| File | Size | Evidence | Action |
| :--- | :--- | :--- | :--- |
| `a2z-structure.txt` (repo root) | Copy | Outdated root copy with different SHA-256 hash than canonical `docs/a2z-structure.txt` (which is used by `parseA2z.mjs`, `verifyA2zLinks.mjs`, `verifyTufLinks.mjs`, `importA2zLinks.mjs`, and `tests/a2zSheet.test.mjs`). | **DELETE** (keep `docs/a2z-structure.txt`) |

---

## 2. KEPT ON PURPOSE (Protected Safety Rules)
- **`public/` (all `25` files, `0` unused):** Every icon, splash screen, `hero-developer-3d*.webp`, all `8` `.mp3` sounds (`public/sounds/*`), `offline.html`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, `sw-notifications.js`, and `google294e532543741ef5.html` are verified active.
- **`src/components/layout/{HeaderDecorators,SundayRevisionBanner}.tsx`:** Still imported by `LoginPage.tsx` and `DashboardPage.tsx`.
- **`src/components/ui/{MotionPrimitives,ThemeIllustrations}.tsx`:** Still imported by `ProgressRing.tsx` and `NotificationBell.tsx`.
- **`docs/a2z-structure.txt`, `docs/codehelp-playlist.txt`, `DESIGN (1).md`, `docs/design/compare/final/`, `docs/design/compare/motion/`, `docs/screenshots/*` (top-level/feature sets referenced by README):** Kept intact.
- **`postcss` (`devDependency`):** Loaded implicitly by Vite/Tailwind via `postcss.config.js`.
- **All Firestore rules, rules tests, migrations, datasets, and `package.json` scripts:** Untouched per safety rules.

---

## 3. UNCERTAIN (Kept — For Your Decision)
| Item | Reason Kept |
| :--- | :--- |
| `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` | Already excluded from production builds (zero `three-vendor` chunk), still referenced by `src/three/*` and DEV-only `/motion-lab`. Removing them saves ~200 MB in `node_modules` if you want to retire `/motion-lab`'s 3D sandbox permanently. |
| `src/motion/{OrbitText,PourScroll,WaterfillLogo}.tsx` | Retired from production routes (except `MotionLabPage.tsx` DEV sandbox). Safe to delete if you want to retire those DEV demos. |
| `src/styles/depth.css` | Still supplies several active CSS utility tokens across older sub-views (`WeekPage`, `A2zSheetPage`, `LoginPage`). Safe to prune incrementally after full sub-view migration. |
| DEV-only pages (`src/features/dev/MotionLabPage.tsx`, `ResponsiveTestPage.tsx`, `src/features/styleguide/StyleGuidePage.tsx`, `src/features/debug/DebugPage.tsx`) | Gated by `import.meta.env.DEV` so excluded from production bundles; kept for local inspection. |
| `docs/screenshots/a2z-integration/navbar/*.png` (`6` files) & `docs/screenshots/a2z-custom/fab-open-*.png` (`2` files) | Zero markdown references found, small (`~0.5 MB`), kept for audit trail unless you want them deleted. |
| `skills-lock.json` | Tooling metadata at repo root; kept pending owner decision. |
