# Changelog

All notable changes to the **AI Engineering Roadmap Tracker** are documented in this file.

## [Unreleased] — Performance Optimization, Code Splitting & Loading UX (Task P3) + Striver's A2Z Sheet (Tasks S1–S4)

### Task P3 — Code Splitting, Smooth Scroll Engine, Loading UX & Automated Budgets
- **Code Splitting & Bundle Slimming:**
  - Deferred `firebase/auth` initialization on unauthenticated `/login` until interaction or `2.4s` idle (`AuthContext.tsx`), lazy-loaded `ProtectedRoute` modals (`DailyBriefing`, `RoadmapMigrationModal`, `PracticeFinderModal`, `CommandPalette`, `NotificationPanel`, `StreakNotificationWatcher`, `BadgeSyncWatcher`, `GamificationEffectsLayer`) strictly when open, lazy-loaded `TopicQuizResultView`, `TodayA2zSuggestionCard`, and `AchievementsSection`.
  - Extracted tiny metadata/helpers (`src/data/roadmapMeta.ts`, `src/lib/roadmapMigrationCheck.ts`, `src/lib/backupImportService.ts`, `src/utils/dateYmd.ts` zero-dep `formatYmd`, `src/utils/notificationSettingsStorage.ts`), eliminated `@/utils` & `@/motion` barrel leaks, dynamically imported `canvas-confetti`, split the Quiz Bank into `38` per-topic lazy `.json` modules (`src/data/quizBank/loader.ts`), deferred secondary Firestore listeners (`450ms`), trimmed `index.html` Google Fonts to 2 families (`Baloo 2` + `Inter`), configured `Vite` prod console/debugger drop & `es2022` target, added connection-aware route prefetching (`src/utils/prefetchRoutes.ts`), and scoped Workbox SW precache to **`16` entries (`537.4 KB`)** with `StaleWhileRevalidate` route chunk caching.
- **Scroll, Paint, Scheduler & Adaptive FPS Engine:**
  - Eliminated Framer Motion `measureScroll` (`722–800 ms -> 0 ms`) by rewriting `Reveal.tsx` with a singleton pooled `IntersectionObserver` + GPU transitions, replacing `layoutId` nav pills (`TopNav`, `BottomTabBar`, `PracticeFinderContent`) with CSS pills, removing `domMax` drag overhead from `BottomSheet` (`motionFeatures` switched to `domAnimation`), and rAF-memoizing `useKeyboardViewport.ts` (`56.7 ms -> 0 ms` scroll cost).
  - Consolidated `1s` / `60s` timers onto one visibility-paused scheduler (`src/lib/scheduler.ts`), added `content-visibility: auto` + `memo` rows for lists `> 40` items, disabled costly mobile `< 768px` `backdrop-filter`, added **Adaptive FPS down-shifting (`Auto Full -> Lite`)** with user toast & Settings restore control (`MotionProvider.tsx`, `SettingsPage.tsx`), and extended DEV `FpsMeterOverlay.tsx` with timer/rAF/observer/ScrollTrigger counters.
- **Boot & Navigation Loading UX:**
  - Added `< 2 KB` dark/light inline HTML/CSS `#app-boot-splash` (`index.html`, `200ms` fade), rebuilt `AppSplashScreen.tsx` around a lightweight zero-store single-wave SVG `WaterfillLogo` + stage progress (`25%` / `60%` / `100%`) + rotating Hinglish lines + `> 3s` Retry UI, added slim `150ms`-delayed top `RouteProgressBar.tsx` and layout-matching `<SkeletonCard>/<SkeletonRow>/<SkeletonStats>/<SkeletonChart>/<RouteSkeletonFallback>` components.
- **Budgets, Verification & Report:**
  - Added [`docs/perf/BUDGETS.md`](docs/perf/BUDGETS.md), `scripts/checkPerfBudgets.mjs` (`npm run check:budgets` wired into `npm run check`), [`docs/perf/PERF-REPORT.md`](docs/perf/PERF-REPORT.md) (`bundle-before.html` -> `bundle-after.html`, `before-metrics.json` -> `after-metrics.json`), and `tests/perf-p3.spec.ts`.

### Task S4 — Exact takeUforward Links, Icon Clarity & Performance Overhaul
- **Exact takeUforward Problem Discovery (`scripts/verifyTufLinks.mjs`, `npm run a2z:tuf`):** Discovered official `/practice/dsa/<slug>` URLs politely via `robots.txt` + `takeuforward.org/sitemap.xml` (`1,554` problem URLs cached locally) + normalized/alias matching. Verified `437 / 474` A2Z problems against exact TUF pages; kept `37` fallbacks (`32` conceptual/overview lessons, `3` 404 coded problems, `2` flagged ambiguous `"Factorial of a given number"` entries) safely on canonical sheet fallback.
- **Unambiguous A2Z Link Icons (`src/features/a2z/A2zRow.tsx`, `src/data/a2z/links.ts`):** Replaced ambiguous `</>` / `Q` badges with a distinct **takeUforward** monogram tile (`Solve on takeUforward: <title>` or dimmed sheet fallback for unverified/theory items) and a **LeetCode** icon shown **only** when `mode === 'verified' | 'override'`. Moved LeetCode search links into the `"..."` menu as `"Search on LeetCode (may not match exactly)"`, added `Escape`-key menu dismissal, `44×44` tap targets, and `tests/a2z-icons-s4.spec.ts` popup URL verification.
- **Performance Overhaul (`A2zSheetPage.tsx`, `A2zSectionCard.tsx`, `A2zRow.tsx`, `useA2zStore.ts`, `RoadmapMetricsContext.tsx`, `Mascot.tsx`, `TopNav.tsx`):**
  - Defaulted closed groups so only active/initial groups mount (`484 -> 7` initial DOM rows), removed Framer Motion `<AnimatePresence>`/`<Checkbox>` overhead per row, added memoized section/row cards with granular Zustand selectors, deferred overview analytics updates, and added `80ms` coalesced tick persistence + `1200ms` debounced `lastOpenedItemId`.
  - Decoupled `RoadmapMetricsProvider` A2Z subscription via `260ms` transition debounce, paused off-screen/hidden `Mascot` animations & coarse-pointer tracking, removed costly mobile `<header>` `backdrop-blur-*`, and added listener/metrics counters to the DEV-only `FpsMeterOverlay` (`Shift+F`).
  - Measured 4x CPU mobile (`390×844`) improvement: average tick duration dropped `2,686 ms -> 69 ms` (`38.9x` faster), `/roadmap/a2z` scroll FPS improved `23 -> 41 FPS`, and dashboard scroll FPS improved `28 -> 40 FPS`.

### Task S3 — A2Z Integration & Top Navbar Fix
- **Navbar Priority Collapse (`src/components/layout/TopNav.tsx`):** Eliminated horizontal link/chip collisions across desktop widths (`1024px–1920px`). Added a `"More"` dropdown between `lg` and `xl` (`Projects`, `Study Log`, `Analytics`, `Resources`) while preserving the shared Framer Motion active pill, compact icon-only utilities below `2xl`, and automated bounding-box / `>= 8px` gap Playwright assertions (`tests/navbar-layout.spec.ts`).
- **Shared DSA Tracker Sync (`src/data/a2z/trackerSync.ts`, `useA2zStore.ts`, `A2zSheetPage.tsx`):** Added `autoLogMode` (`ask` / `always` / `never`), duplicate-free matching by linked ID / verified LeetCode slug / normalized title, non-destructive untick confirmation modal (`Keep` / `Mark as Revisit` / `Delete`), one-tap `"Mark as Stuck"` `[1, 3, 7, 14]`-day spaced revision scheduling, and optional reverse sync from solved DSA Tracker items (`syncFromTracker`). Month DSA targets (`30 / 65 / 120`) avoid double counting.
- **24-Week Mapping, Today's Plan, Quests, XP, Streak & Analytics:** Added `src/data/a2z/weekMap.ts` mapping W1–W24 to A2Z groups & quotas; added `WeekA2zCard` on `/week/:n`, `TodayA2zSuggestionCard` (`DSA from A2Z` + `"Take a quick quiz first"`) in `SmartTodaySection` & `DailyBriefing`, `"Solve 2 A2Z problems"` quest option, tiered A2Z XP (`Basic 5 / Core 10 / Pro 20`, capped at `120 XP/day`), streak activity accounting, and A2Z Analytics + Pace card on `/analytics`.
- **Settings, Backup & Docs:** Added `A2zSettingsCard` on `/settings` (pace target, auto-log mode, reverse sync switch, editable week mapping, reset confirmation), included `a2zProgress` & `a2zSettings` in validated non-destructive JSON export/import (`backupExport.ts` / `backupImport.ts`), updated `firestore.rules` + `tests/firestore.rules.test.mjs`, Landing features grid, `docs/FIRESTORE_SCHEMA.md`, and `README.md`.

### Tasks S1–S2 — Striver's A2Z Data Layer, Link Verification & Sheet UI
- Added `scripts/parseA2z.mjs`, `scripts/verifyA2zLinks.mjs`, `scripts/checkA2zIntegrity.mjs`, `src/data/a2z/sheet.ts` (`20` sections, `438` problems, `22` theory items, `7` contests), `src/data/a2z/linkOverrides.ts`, `/roadmap/a2z` accordion tree / compact / focus views, `A2zDashboardCard`, and Playwright/unit coverage.

## [Previous] — U1–U6 Visual, Motion, Game & QA Release

### Task U6 — Final Polish, Performance Budget & Device QA
- Slimmed Workbox SW precache to core shell assets (`90` entries), keeping 3D scenes, Focus Mode, Weekly Stories, Share PNG, GSAP, Recharts, and Firebase chunks strictly runtime-cached/lazy-loaded (`~149.73 KB` initial gzipped shell JS).
- Added tab-visibility suspension for idle Web Audio contexts (`src/lib/soundPack.ts`), `aria-live="polite"` status announcements on `DailyQuestsCard`, and explicit `%` load telemetry labels on `AppSplashScreen` `WaterfillLogo`.
- Added 50-navigation leak audit (`getActiveRoadmapListenerCount() === 0`, `ScrollTrigger.getAll().length === 0`), CPU 4x slowdown Lite/Full FPS & long-task assertions, Dark mode mobile screenshots, and `1024x768` coverage in `tests/mobile-screenshots.spec.ts`.
- Added `CHANGELOG.md` and updated `docs/MOTION.md`, `README.md`, and `TESTING.md`.

### Task U5 — Interactive Game Features
- **Focus Mode (Pomodoro):** Added lazy-loaded full-screen timer (`FocusModeModal.tsx`) with `25/5`, `50/10`, and custom timers, draining `WaterfillLogo` hourglass, `focused` Mascot mood, procedural Web Audio ambient loops (`rain`, `lofi`, `white-noise`), Screen Wake Lock API support, `localStorage` reload survival, and batched completion logging (`recordFocusSessionBatch`).
- **Daily Quests & Bonus Chest:** Added `dailyQuests.ts` & `DailyQuestsCard.tsx` generating 3 midnight-resetting daily quests backed by `users/{uid}/quests/{dateKey}` with an animated `+75 XP` Bonus Chest reward.
- **Weighted XP, 7-Level Tiers & Streak Freeze:** Extended `gamification.ts` (`Rookie` → `Grandmaster` across 7 tiers with Easy/Medium/Hard DSA weighting and `bonusXp`), plus weekly 1-token Streak Freeze replenishment & missed-day bridging (`users/{uid}/rewards/summary`, `computeStreaks`).
- **Weekly Wrap-Up Stories & Share Card PNG:** Added 5-slide swipeable Sunday/on-demand `WeeklyWrapUpModal.tsx` and 1080×1350 offscreen Canvas PNG generator (`shareCardPng.ts`) with Web Share API / download fallback.
- **Spaced Revision Deck:** Added `[1, 3, 7, 14]`-day recall scheduling (`spacedRepetition.ts`) and 3D `FlipCard3D` `"Revise Today"` deck (`ReviseTodayDeck.tsx`) on `/dsa`.
- **Smart Today Command Center, Quick Add FAB, Gestures & Themes:** Added `SmartTodaySection.tsx` with strict Next-Best-Action priority, `QuickAddFab.tsx` speed-dial menu, touch pull-to-refresh in `AppShell`, `@dnd-kit` drag-to-reorder & left/right task swipe gestures on `/week/:n`, procedural Web Audio SFX (`soundPack.ts`), 4 Accent Themes (`hero-red`, `ocean-blue`, `forest-green`, `purple-galaxy`), and 4 level-unlocked Mascot outfits in Settings.

### Task U1–U4 — 3D Toy Design System, Motion Engine & Real 3D Scenes
- Upgraded UI design tokens (`src/styles/depth.css`), `Baloo 2` / `Bangers` / `Inter` typography, Neon-Navy Dark Mode, pressable 3D keycaps, and inflated SVG tiles.
- Built shared Motion Engine (`src/motion/`) with `FunLevel` (`Full` / `Lite` / `Off` / `Auto`), `PushStack`, `OrbitText`, `WaterfillLogo`, `PourScroll`, lazy Three.js scenes (`HeroLogo3D`, `MonthTower3D`, `TrophyShelf3D`), and CSS `FlipCard3D` / `TiltCard`.

### Task X0–X1 — Mobile Layout & PWA Fixes
- Fixed mobile two-line responsive Schedule rows on Settings at `320px–360px` (`0` right-edge chip clipping) and hid floating Back-to-Top behind active modals.
- Fixed PWA install banner state (`usePwaInstall.ts`): derives install state strictly from live runtime context (`display-mode: standalone`, `navigator.standalone`, Android referrer) with 3-day dismiss TTL and reversible opt-out.
