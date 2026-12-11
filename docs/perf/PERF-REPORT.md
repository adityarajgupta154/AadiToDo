# Performance Report — Task P3 (Before vs After)

Generated: `2026-12-11`  
Measurement methodology:
- **Production Bundle & Precache Audit:** `vite build` output (`dist/assets/`, `dist/sw.js`) + Rollup `bundle-before.html` / `bundle-after.html`.
- **Browser Load & Core Web Vitals (Mobile `390×844`, `4x` CPU slowdown, `Slow 4G` `1.6 Mbps / 150ms RTT`):** Playwright Chromium + CDP (`Emulation.setCPUThrottlingRate`, `Network.emulateNetworkConditions`, `Tracing.start`, `Profiler.start/stop`, `PerformanceObserver`). *(Standalone `lighthouse` CLI is not installed in this environment; Chromium CDP tracing + Web Vitals metrics provide direct LCP, TBT, CLS, Scripting/Rendering/Painting, and V8 CPU self-time breakdown against production `vite preview` and pre-warmed dev bundles.)*

---

## 1. Bundle & Precache Breakdown (Before)

- **SW Precache (`dist/sw.js`):** `112` entries, **`2,910.4 KB` (`2.84 MB`)** *(exceeds `1.5 MB` budget)*
- **Bundle Visualizer (Before):** [`docs/perf/bundle-before.html`](bundle-before.html)
- **Raw Snapshot Data (Before):** [`docs/perf/before-metrics.json`](before-metrics.json)

| Chunk | Role / Contents | Raw (KB) | Gzip (KB) |
| --- | --- | ---: | ---: |
| `three-vendor-DJ44C0Yz.js` | `three` + `@react-three/fiber` + `@react-three/drei` | 820.66 | 220.99 |
| `firebase-firestore-CafoCUmM.js` | `firebase/firestore` | 631.23 | 159.42 |
| `charts-DggsRUXu.js` | `recharts` + `d3-*` + `victory-vendor` | 425.32 | 113.90 |
| `react-vendor-ByTawkFp.js` | `react`, `react-dom`, `react-router`, `zustand` | 183.65 | 60.74 |
| `topicQuiz-CGT0mNho.js` | All 394 quiz bank Qs combined in one chunk | 158.73 | 52.35 |
| `gsap-1JRPuN9Y.js` | `gsap` + `ScrollTrigger` + `lenis` | 136.47 | 50.94 |
| `index-DfQ6MUpw.js` | App shell entry (`App.tsx`, `AuthContext`, `MotionProvider`, splash) | 150.16 | 48.24 |
| `motion-SUbIdaOQ.js` | Full `framer-motion` bundle | 116.54 | 38.86 |
| `firebase-auth-2j_4jhJz.js` | `firebase/auth` | 194.68 | 38.84 |
| `StreakContext-y28B0mTG.js` | Context + `confetti` + notification helpers | 128.54 | 38.15 |
| `firebase-core-BNCWnEcd.js` | `@firebase/app` & shared | 95.90 | 28.97 |
| `sheet-D0NcvtID.js` | Striver A2Z 499-item structured dataset | 233.41 | 25.54 |
| `index-Bl4B8UwQ.css` | Tailwind + `depth.css` bundle | 153.38 | 25.23 |
| `WeekPage-CN0zMOJC.js` | Weekly tasks route | 80.77 | 25.09 |
| `TopicQuizModal-Du4QQS9m.js` | Topic quiz modal UI | 65.37 | 17.99 |
| `DashboardPage-VJ5v2iOb.js` | Dashboard overview route | 62.32 | 17.77 |
| `A2zSheetPage-Sv_8Dl1i.js` | Striver A2Z Sheet UI route | 64.59 | 16.78 |
| `SettingsPage-B51BLl5t.js` | Settings route | 63.05 | 16.55 |
| `ProtectedRoute-Bq9NJd6j.js` | Guard + eager DailyBriefing / PracticeFinder / CommandPalette | 53.86 | 16.51 |
| `AppShell-Cy783xu9.js` | Nav, BottomTabBar, QuickAddFab, PushStackTransition | 48.59 | 12.49 |

---

## 2. Before Measurements — Route Performance (`390×844`, `4x` CPU)

| Route | Mode / Throttling | Load (ms) | JS Transferred (KB) | LCP (ms) | TBT (ms) | CLS | Long Tasks (>50ms / >100ms, max ms) | Scripting / Render / Paint (ms) | Scroll Avg FPS (5s, dropped) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `/login` | Prod `4x CPU + Slow 4G` | 5,389 | 767.4 | 3,592 | 1,305.8 | 0.000 | 11 / 6 (max `621.0`) | 722.8 / 444.1 / 62.5 | — |
| `/` (Landing) | Prod `4x CPU + Slow 4G` | 2,922 | 534.7 | 1,700 | 230.4 | 0.000 | 3 / 2 (max `190.2`) | 901.7 / 311.5 / 72.4 | — |
| `/dashboard` | Auth `4x CPU` | 2,685 | 11,668.6 *(dev)* | 956 | 470.4 | 0.000 | 5 / 3 (max `269.1`) | 878.4 / 221.7 / 39.5 | — |
| `/roadmap` | Auth `4x CPU + 5s Scroll` | 3,474 | 18,388.6 *(dev)* | 4,528 | 2,072.5 | 0.010 | 22 / 7 (max `781.8`) | 4,460.4 / 1,147.2 / 332.2 | **21 FPS** (`48` dropped) |
| `/roadmap/a2z` | Auth `4x CPU + 5s Scroll` | 2,446 | 11,622.0 *(dev)* | 5,184 | 1,779.9 | 0.006 | 18 / 7 (max `874.3`) | 3,965.9 / 1,300.6 / 263.1 | **49 FPS** (`19` dropped) |

### Top CPU Bottlenecks Observed (Before)
- **`/login` (Prod):** Downloaded **`767.4 KB`** raw JS (`motion`, `firebase-core`, `firebase-auth`, Lucide chunks, `Badge`, `FooterBanner`, `EmblemA`) causing **`3,592 ms` LCP** and **`1,305.8 ms` TBT** (`vt @ index` `616.6 ms`).
- **`/roadmap` (`21 FPS` scroll!) & `/roadmap/a2z`:** **`measureScroll @ framer-motion.js`** consumed **`722.1 ms` (`7.9%`)** on `/roadmap` and **`800.1 ms` (`9.7%`)** on `/roadmap/a2z`, driving multi-hundred-ms long tasks (`781.8 ms` and `874.3 ms`).

---

## 3. Before Runtime Resource & 50-Navigation Leak Audit

| Snapshot | Active `setInterval` | Active `rAF` | Active `IntersectionObserver` | Event Listeners | `ScrollTrigger`s | DOM Nodes | Heap (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/login` (Prod) | 2 | 1 | 0 | 189 | 0 | 205 | 5.69 |
| `/` Landing (Prod) | 1 | 1 | 2 | 189 | 0 | 266 | 6.64 |
| `/dashboard` (Auth) | 2 | 0 | 1 | 304 | 0 | 112 | 26.81 |
| `/roadmap` (Auth) | 3 | 1 | 2 | 381 | 0 | 1,223 | 42.87 |
| `/roadmap/a2z` (Auth) | 3 | 1 | 2 | 401 | 0 | 2,897 | 31.51 |
| 50-Nav Before -> After | `2 -> 4` | — | `1 -> 9` | `307 -> 553` | `0 -> 0` | `112 -> 1,981` | `47.43 -> 44.32` |

### Firestore Subscriptions Inventory (Before)
- App Auth (`AuthContext.tsx` when signed in): `users/{uid}` (`onSnapshot`).
- Shared authenticated shell (`ProtectedRoute` -> `RoadmapMetricsProvider` -> `useRoadmapSync` + `useA2zSyncEffect`): `users/{uid}/weeks`, `tasks`, `leetcode`, `projects`, `logs`, `badges`, `rewards/summary`, `quizAttempts`, `quizStats`, `quests/{today}`, `focusSessions` + `users/{uid}/a2zProgress` collection + `users/{uid}/a2zSettings/main` (13 collection/doc snapshots opened upfront on ProtectedRoute even when visiting pages that do not render quiz/A2Z/focus/projects!).
- Timers active per shell/page: SW update check (`setInterval 15m` in `main.tsx`), `StreakNotificationWatcher` (`setInterval 60s`), `DailyBriefing` typewriter (`setInterval 22ms` when open), `TopNav` focus tick (`setInterval 1s` when running), `FocusModeModal` (`setInterval 250ms` when open), `useScrollProgress` / `framer-motion` `useScroll` polling (`measureScroll`).

---

## 4. After Measurements (Final Locked Code)

- **Bundle Visualizer (After):** [`docs/perf/bundle-after.html`](bundle-after.html)
- **Raw Snapshot Data (After):** [`docs/perf/after-metrics.json`](after-metrics.json)
- **Automated Budget Gate (`npm run check:budgets`):** [`docs/perf/BUDGETS.md`](BUDGETS.md) & `scripts/checkPerfBudgets.mjs` — **PASS**

### Bundle & Precache Comparison (Before -> After)

| Artifact / Metric | Before | After | Budget | Delta |
| --- | ---: | ---: | ---: | --- |
| Login Critical JS (static graph) | *(bundled full motion + auth + barrelling)* | **`97.64 KB` gzip** | `< 150 KB` gzip | **PASS (`-53.9%` raw transferred on `/login`)** |
| App Shell + Dashboard JS (static graph) | **`> 256 KB` gzip** (`A2Z sheet` + `motion` + `Trophy3D`) | **`220.69 KB` gzip** | `< 250 KB` gzip | **PASS** |
| `index` Entry JS (`dist/assets/index-*.js`) | `150.16 KB` raw (`48.24 KB` gzip) | **`72.28 KB` raw (`23.63 KB` gzip)** | — | **`-51.0%` gzip** |
| Motion Runtime Chunk | `116.54 KB` raw (`38.86 KB` gzip, sync) | **`53.09 KB` raw (`18.57 KB` gzip, lazy `domAnimation`)** | `<= 200 KB` gzip | **`-52.2%` gzip** |
| Quiz Bank | `158.73 KB` (`52.35 KB` gzip, single blob) | **Split into `38` lazy per-topic `.json` chunks (`~1-3 KB` each, warmed on modal open)** | `<= 200 KB` gzip | **Off all non-quiz initial routes** |
| Max Non-Three Lazy Chunk | `159.42 KB` gzip | **`157.90 KB` gzip (`firebase-firestore`, `zlib -9`)** | `<= 200 KB` gzip | **PASS** |
| SW Precache (`dist/sw.js`) | `112` entries / **`2,910.4 KB`** | **`16` entries / `537.4 KB` (`512.32 KB` across `13` matched manifest files)** | `< 1.5 MB` | **`-81.5%` precache size** |

### Route Runtime Comparison (`390×844`, `4x` CPU Slowdown)

| Route | Mode / Throttling | Metric | Before | After | Notes |
| --- | --- | --- | ---: | ---: | --- |
| `/login` | Prod `4x CPU + Slow 4G` | JS Transferred / LCP / CLS | `767.4 KB` / `3,592 ms` / `0` | **`353.9 KB` / `2,448 ms` / `0`** | Deferred `firebase/auth`, `< 2 KB` inline HTML splash, lazy `domAnimation` |
| `/` (Landing) | Prod `4x CPU + Slow 4G` | JS Transferred / LCP / TBT / CLS | `534.7 KB` / `1,700 ms` / `230.4 ms` / `0` | **`444.1 KB` / `872 ms` / `291.5 ms` / `0`** | **`-48.7%` LCP**, zero CLS, zero forced layouts |
| `/dashboard` | Auth `4x CPU` *(dev)* | TBT / Max Long Task / CLS | `470.4 ms` / `269.1 ms` / `0` | **`432.5 ms` / `234.2 ms` / `0`** | Deferred 6 secondary Firestore listeners + lazy A2Z/3D Achievements |
| `/roadmap` | Auth `4x CPU + 5s Scroll` *(dev)* | Scroll Avg FPS / `measureScroll` CPU | `21 FPS` (`48` dropped) / `722.1 ms` | **`45 FPS` (`21` dropped) / `0 ms`** (`131 FPS` settled Full, `135 FPS` Lite in `perf-p3`) | GPU `scaleY` `PourScroll`, deferred idle `detectWebGLSupport`, removed `whileInView` + `layoutId` |
| `/roadmap/a2z` | Auth `4x CPU + 5s Scroll` *(dev)* | Scroll Avg FPS / Dropped Frames / `measureScroll` CPU | `49 FPS` (`19` dropped) / `800.1 ms` | **`54 FPS` (`14` dropped) / `0 ms`** (`126 FPS` Full, `117 FPS` Lite, `28.4 ms` avg tick in `perf-p3`) | `useKeyboardViewport` rAF-memoized, deferred tick XP/undo side effects, `content-visibility: auto` |

### Key Bottlenecks Eliminated
1. **`measureScroll @ framer-motion.js` (`722.1 ms` & `800.1 ms`):** Eliminated (`0 ms`) by rewriting `Reveal.tsx` with pooled `IntersectionObserver` + GPU CSS transitions, replacing `layoutId` nav pills in `TopNav`/`BottomTabBar`/`PracticeFinderContent` with CSS keyframe pills, replacing `domMax` `drag="y"` in `BottomSheet` with passive touch gestures, and switching `motionFeatures` to `domAnimation`.
2. **`RoadmapTubePour` & `detectWebGLSupport` on `/roadmap` (`174.4 ms` sync WebGL check):** Replaced state-driven CSS `height` animation in `PourScroll.tsx` with direct rAF GPU `transform: scaleY(...)`, and deferred `detectWebGLSupport()` in `LazyThreeGate` (`webglSupport.tsx`) into the idle mount callback so initial mount never stalls on WebGL context probing.
3. **`useKeyboardViewport` Scroll Layout Invalidation (`56.7 ms`):** Eliminated (`0 ms` on scroll) via `requestAnimationFrame` coalescing + `{ passive: true }` + DOM style write memoization.
4. **Eager Initial Static Imports (`52.35 KB` Quiz Bank, `25.54 KB` A2Z Sheet, `33.6 KB` Roadmap Seed, `date-fns/format`, `canvas-confetti`):** Split into `38` per-topic quiz JSON chunks (`loadQuizQuestionsForTopic` + online modal preload via `preloadAllQuizTopics`), zero-dep `formatYmd`, `roadmapMeta.ts`, `roadmapMigrationCheck.ts`, `backupImportService.ts`, and lazy `TodayA2zSuggestionCard` / `AchievementsSection` / `ProtectedRoute` modals.
5. **PWA Precache Bloat (`2,910.4 KB -> 537.4 KB`):** Scoped Workbox precache (`16` entries) to core shell HTML/manifest/icon + critical shell JS/CSS with `StaleWhileRevalidate` runtime caching for route chunks and `CacheFirst` expiration for media/sounds.

### 50-Navigation Leak Audit (In-App SPA Transitions, Before -> After)
| Counter | Before (`50` navs) | After (`50` navs) | Status |
| --- | --- | --- | --- |
| Active `setInterval` | `2 -> 4` | **`4 -> 4`** (`scheduler: { activeIntervals: 1, subscribers: 1 }`) | **0 leaked timers** |
| Active `IntersectionObserver` | `1 -> 9` (`+8` leaked) | **`5 -> 5`** (`poolBuckets: 1, observedElements: 2`) | **0 leaked observers** |
| Active GSAP `ScrollTrigger`s | `0 -> 0` | **`0 -> 0`** | **Clean** |
| Active rAF Loops | `—` | **`0`** (`rafLoops: 0` at idle) | **Clean** |
| DOM Nodes | `112 -> 1,981` | **`1,984 -> 1,989`** (`+5` across 50 routes) | **Stable** |

---

## 5. Final Verification & Feature QA Matrix

All suites below executed cleanly **after the final code edit**:

| Suite / Gate | Scope & Result |
| --- | --- |
| `npm run check` (`lint`, `validate:quiz`, `check:a2z`, `typecheck`, `build`, `check:budgets`) | **PASS** — `0` ESLint errors; `394` Qs / `38` topics (`113` JS VM-verified, `76` Java snippets); `20` sections / `499` A2Z items (`232` LC, `437` TUF); TypeScript strict clean; `Login 97.64 KB`, `Shell+Dash 220.69 KB`, `Precache 537.4 KB` (`16` entries). |
| `12` Node unit/security test suites | **PASS (`61/61` tests)** — `test:a2z` (`13`), `test:audio` (`5`), `test:import` (`3`), `test:install` (`5`), `test:migration` (`5`), `test:metrics` (`3`), `test:motion` (`5`), `test:quiz` (`7`), `test:quiz-ai` (`6`), `gamification` (`2`), `gamificationU5` (`5`), `lazyWithRetry` (`2`). |
| Playwright Batch 1 (`9` specs) | **PASS (`15/15` tests)** — `a2z-icons-s4` (`1`), `a2z-integration-s3` (`1`), `a2z-sheet-s2` (`2`: workflows + `320..1440px` overflow/overlap), `navbar-layout` (`1`: `>= 8px` gaps at `1024..1920px`), `perf-p3` (`4`), `perf-smoke-s4` (`1`: A2Z `78 FPS`, Dash `35 FPS`, Week `74 FPS`, avg tick `31 ms`), `quiz-ai-q2` (`2`: `390x844` & `1280x800` incl. offline), `roadmap-migration-j1` (`1`), `topic-quiz-q1` (`2`: `390x844` & `1280x800`). |
| `tests/landing-layout.spec.ts` | **PASS (`15/15` tests)** — `1440x900`, `1024x768`, `768x1024`, `390x844`, `360x800` across `Fun=full`, `lite`, `off` (zero overlap, zero overflow, AA contrast). |

| Feature / Route | Desktop OK | Mobile OK | Lite OK | Measured FPS (`390×844`, `4x` CPU) | Bundle Impact / Lazy Status |
| --- | :---: | :---: | :---: | --- | --- |
| Landing (`/`) | Yes (`1440/1024`) | Yes (`390/360`) | Yes | CDP LCP `872 ms`, TBT `291.5 ms`, CLS `0` | Lazy route (`LandingPage 6.48 KB` + lazy `gsap 51.70 KB` / `PourScroll 5.11 KB`) |
| Login (`/login`) | Yes | Yes | Yes | CDP LCP `2,448 ms`, CLS `0` | `97.64 KB` gzip static graph; `firebase/auth` deferred on clean visit |
| Dashboard (`/dashboard`) | Yes | Yes | Yes | `35 FPS` (`perf-smoke-s4`), CDP TBT `432.5 ms` | `220.69 KB` gzip shell+dash; `TodayA2z`, `TrophyShelf3D`, modals lazy |
| 24-Week Roadmap (`/roadmap`) | Yes | Yes | Yes (`135 FPS`) | `45 FPS` CDP / `131 FPS` (`perf-p3`) | `RoadmapPage 4.27 KB` gzip; `three-vendor` lazy (`idle`) |
| Striver A2Z Sheet (`/roadmap/a2z`) | Yes (`1440px`) | Yes (`320..430px`) | Yes (`117 FPS`) | `54 FPS` CDP / `126 FPS` (`perf-p3`) / `28.4 ms` tick | `A2zSheetPage 16.76 KB` + `sheet 26.16 KB` gzip (never in `/login` or `/dashboard`) |
| Week View (`/week/1`) | Yes | Yes | Yes | `74 FPS` (`perf-smoke-s4`) | Lazy route (`25.68 KB` gzip) |
| Topic Quiz & AI Generator | Yes (`1280x800`) | Yes (`390x844`) | Yes | Modal overlays verified zero overflow/overlap; offline bank works | `TopicQuizModal 14.72 KB` gzip + `38` per-topic `.json` chunks |
| Navbar & Bottom Tab Bar | Yes (`1024..1920`) | Yes (`390x844`) | Yes | CSS-only pills (`0 ms` layout projection) | Part of `AppShell 15.30 KB` gzip |
| Boot Splash & Route Skeletons | Yes | Yes | Yes | Inline `< 2 KB` boot splash + `WaterfillLogo` + `RouteProgressBar` | Screenshots in `docs/screenshots/loading/` |

### Environment Caveats
- Standalone `lighthouse` CLI is not installed locally; Chromium CDP traces + V8 CPU profiles on production `vite preview` (`/`, `/login`) and mocked Vite dev (`/dashboard`, `/roadmap`, `/roadmap/a2z`, `50-nav`) were captured via `scripts/measurePerfCdp.mjs`. Compare dev routes carefully since unminified React dev checks add scripting overhead relative to deployed production bundles.
- `npm run test:rules` (`firebase emulators:exec`) requires a local Java JDK (`java` unavailable in this environment, so Firestore emulator rules tests and JDK compilation of `76` Java quiz snippets were not executed locally).
- `tests/mobile-screenshots.spec.ts` is the doc screenshot script and was not part of the headless regression run.
