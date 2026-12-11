# Performance Budgets (Task P3)

Automated build verification lives in `scripts/checkPerfBudgets.mjs` (`npm run check:budgets`) and runtime verification lives in `tests/perf-p3.spec.ts` + `scripts/measurePerfCdp.mjs`.

## Bundle & Cache Budgets

| Surface / Artifact | Budget (Max) | Notes |
| --- | --- | --- |
| `/login` entry + Login JS | **< 150 KB gzip** | `dist/index.html` module + modulepreload JS + `LoginPage-*.js` (defers Firebase Auth until user interaction / 2.4s idle; zero Firestore/GSAP/Three/charts/A2Z/quiz bank) |
| App shell + Dashboard route JS | **< 250 KB gzip** | Core `index` + `react-vendor` + `AppShell` + `DashboardPage` + `StreakContext` + shared app chunks (`firebase-firestore` and lazy features excluded from shell ceiling) |
| Individual lazy route / lib chunk | **<= 200 KB gzip** | Enforced on all chunks in `dist/assets/*.js` except explicit allowlist (`three-vendor-*.js`, lazy-loaded only in Full mode on visible 3D scenes) |
| PWA Service Worker Precache | **< 1.5 MB raw** | Workbox precache (`dist/sw.js`): HTML/manifest/small icon + core shell JS/CSS only; route/data/media/sounds use runtime cache |

## Runtime Budgets (390×844 Mobile, 4× CPU Slowdown, Slow 4G)

| Metric | Target |
| --- | --- |
| LCP (`/login`, `/`, `/dashboard`) | **< 2.5s** (`Slow 4G` warm/initial targets) |
| Total Blocking Time (TBT) | **< 200 ms** |
| Cumulative Layout Shift (CLS) | **< 0.1** |
| Scroll FPS (Full / Lite) | **Near 60 FPS** in Full (`>= 30 FPS` in Lite); sustained `< 40 FPS` triggers Auto -> Lite downgrade |
| Max Long Task during scroll | **<= 100 ms** |
| Checkbox / task tick interaction latency | **< 100 ms** |
| 50-navigation leak audit | Bounded listeners, 1 shared scheduler interval (`<= 1`), pooled IntersectionObservers (`<= 3`), `0` stale ScrollTriggers |
