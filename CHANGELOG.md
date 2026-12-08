# Changelog

All notable changes to the **AI Engineering Roadmap Tracker** are documented in this file.

## [Unreleased] — U1–U6 Visual, Motion, Game & QA Release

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
