# AI Engineering Roadmap Tracker — Manual QA & Verification Guide (`TESTING.md`)

Run through every section across **`360px` (mobile)**, **`768px` (tablet)**, and **`1280px` (desktop)** in both **Light** and **Dark** themes, plus **`prefers-reduced-motion: reduce`**.

---

## 1. Pre-Flight Build & Environment Checks
- [ ] `npm run typecheck` (`tsc --noEmit`) exits with `0` errors.
- [ ] `npm run build` (`tsc -b && vite build`) succeeds with zero warnings and emits `dist/sounds/cidabhi.mp3`.
- [ ] Audio file exists at `public/sounds/cidabhi.mp3` (renaming/removing it temporarily displays a non-crashing warning inside Settings & Notification Panel).
- [ ] Firestore Rules (`firestore.rules`) restrict all reads/writes under `users/{uid}` and `users/{uid}/{document=**}` to authenticated owner email only.
- [ ] Composite index (`firestore.indexes.json`: `leetcode` collection group -> `weekId ASC`, `solvedAt DESC`) is deployed.

---

## 2. Signed-Out Landing Page (`/`) & Login (`/login`)
- [ ] Visiting `/` while logged out loads the animated `LandingPage` (`Get Started` / `Sign In` CTAs point to `/login`) instead of redirecting straight to `/login`.
- [ ] **1280px Desktop:**
  - [ ] Top scroll progress bar scales smoothly while scrolling.
  - [ ] Hero title words stagger in; mouse movement subtly shifts hero parallax layers & cursor aura.
  - [ ] Push-reveal transitions scale outgoing Hero & Goals cards smoothly without clipping.
  - [ ] Pinned left column (`Learn / Build / Innovate / Get Placed`) swaps highlight state beside scrolling 6 Month cards.
  - [ ] Interactive Demo pins and steps `1 -> 4` (clicking step pills & ticking interactive checkboxes works immediately).
  - [ ] Horizontal 24-week track (`W1`–`W24`) scrolls horizontally while pinned.
  - [ ] Stats count up (`24`, `6`, `144+`, `120+`, `3`) and magnetic CTA button responds subtly on hover.
- [ ] **360px Mobile & `prefers-reduced-motion: reduce`:**
  - [ ] No Lenis smooth hijack, pinning glitches, or horizontal viewport overflow (`scrollWidth <= innerWidth`).
  - [ ] Horizontal `W1`–`W24` cards remain touch-scrollable.
  - [ ] Under `prefers-reduced-motion: reduce`, parallax/pinning are disabled and final stat counters display immediately.
- [ ] Clicking **Sign In** opens `/login`; clicking **Back to overview** returns cleanly to `/`.
- [ ] Entering an unauthorized email or wrong password shows an inline toast error without crashing.

---

## 3. Core Flow A: First-Day Login -> Daily Briefing -> Task Tick Rollup
- [ ] Signing in as the owner account automatically opens **Daily Briefing** (`Today's Briefing`) once per day (`lastBriefingDate` in `users/{uid}`).
- [ ] Greeting matches local time of day in Hinglish; date, weekly timetable focus, and target hours render accurately.
- [ ] Adjusting planned hours stepper (`-` / `+` `0.5h`) persists to `logs/{yyyy-MM-dd}.plannedHours` and updates the progress bar.
- [ ] Ticking a suggested task right inside Daily Briefing:
  - [ ] Checkbox pops with ripple + strike-through.
  - [ ] Closing Daily Briefing (`Skip for now` or `Start studying`) reflects the updated task immediately on Dashboard (`Overall ProgressRing`, `Today's Tasks`, matching `MonthCard` progress bar), `/roadmap`, `/month/:n`, and `/week/:n`.
  - [ ] Reloading the page persists `done: true` and `completedAt` from Firestore (and Daily Briefing does **not** auto-reopen again on the same day).
- [ ] Clicking **Today's Plan** button in the top bar (or `More -> Today's Plan` on `360px` mobile, or `Ctrl+K -> Open Today's Plan`) reopens Daily Briefing anytime.
- [ ] Toggling **Don't show automatically** persists `showDailyBriefing: false` in `users/{uid}` (reversible in `/settings`).

---

## 4. Dashboard Alignment, Cards & Footer (`/`)
- [ ] **6 Month Cards (`1280px`):** All 6 cards have equal height; directional arrows (`→`) align vertically; all 6 progress bars AND `Target` boxes sit on identical horizontal baselines.
- [ ] Hovering a Month card lifts smoothly with a month-colored glow + subtle 3D tilt (desktop fine pointer only).
- [ ] **Streak Flame** pulses gently when `currentStreak > 0`; `Overall ProgressRing` and KPI counts (`Streak`, `DSA Solved`, `Study Hours`) animate from `0` on mount.
- [ ] Completing the final task of a week triggers single-burst confetti; completing the final task of an entire month triggers dual-burst confetti + celebration toast.
- [ ] **Sticky Full-Width Footer Banner** sits centered across the full container width at the bottom of Dashboard and every inner page without floating on the right.
- [ ] **No developer quick-link chips** (`Style Guide` / `Debug`) appear on any production page — only on `/styleguide` and `/debug`.

---

## 5. Roadmap, Month & Week Pages (`/roadmap`, `/month/:n`, `/week/:n`)
- [ ] **`/roadmap`:**
  - [ ] Overall ProgressRing + `Current week: W{n}` chip render cleanly and auto-scroll to the active week.
  - [ ] Sticky month filter bar (`All`, `M1`–`M6`, `Timeline / Grid` toggle) clears both mobile (`360px`) and desktop (`1280px`) headers without overlapping when scrolling.
  - [ ] Active week card shows `"Current"` badge & red glow; clicking any week opens `/week/:n`.
- [ ] **`/month/:n`:**
  - [ ] Breadcrumbs + `M1`–`M6` quick switcher work cleanly.
  - [ ] Week accordions expand/collapse smoothly and inline checkboxes sync live with Firestore.
- [ ] **`/week/:n`:**
  - [ ] Shows countdown badge, progress ring, tasks with type/duration pills, and expandable **Notes / Time Spent / Resource Link** drawer per task.
  - [ ] Inline **Add custom task**, Edit task modal, Delete task confirmation, **Mark week complete** confirmation, and debounced **Week Reflection** auto-save work properly.
  - [ ] On `360px` mobile touch viewports, swiping left/right switches between `W{n+1}` / `W{n-1}`; on desktop, keyboard `←` / `→` switches weeks when outside form inputs.

---

## 6. Core Flow B: Practice Finder -> Add to Tracker -> DSA Rollup (`/practice`, Modal & `/dsa`)
- [ ] Opening Practice Finder via `/practice`, TopNav/More menu, Dashboard link, Week DSA panel, Daily Briefing **Find questions**, or `Ctrl+K`:
  - [ ] Autocomplete search (`"Array"`, `"dp"`, `"ll"`, `"bs"`, `"Graph"`) + quick topic chips + **Recent** chips filter curated Easy/Medium/Hard columns cleanly (desktop 3 columns, mobile tabbed at `360px`).
  - [ ] External `"Open on LeetCode"` links point to `https://leetcode.com/problems/{slug}/` plus topic fallback URLs.
  - [ ] **Pick for Me** highlights an unsolved curated problem with reasoning.
- [ ] Clicking **Add to tracker** (or **Mark solved**):
  - [ ] Creates/updates the problem in `users/{uid}/leetcode`.
  - [ ] Opening nested `DsaFormModal` inside `PracticeFinderModal` and pressing `Esc` closes only the top-most form modal (`PracticeFinderModal` remains open underneath).
  - [ ] `/dsa` table (desktop) and card view (`360px` mobile), **Revisit Queue**, **Month 1/2/4 cumulative target bars**, Dashboard `DSA Solved` KPI & Month badges, Week DSA panel, and Analytics charts all update immediately.

---

## 7. Projects, Study Log, Analytics & Resources
- [ ] **`/projects`:** Tick milestones, quick-add inline milestones, add/edit/delete project, filter by status; Month project badges update on Dashboard & `/month/:n`.
- [ ] **`/log`:** Form pre-fills focus from daily timetable & auto-pulls tasks done on selected date; saving updates Streak KPIs, Weekly Hours progress bar, **24-Week Activity Heatmap**, and History list.
- [ ] **`/analytics`:** All 5 responsive Recharts graphs (Weekly Hours vs Target, DSA Over Time, Difficulty Split donut, Weak Topics stacked bars, Month-Wise Completion bars) show real data or illustrated empty states cleanly at `360px`, `768px`, and `1280px`.
- [ ] **`/resources`:** Add, edit, and delete custom links across grouped categories; verify 5 Important Rules render cleanly.

---

## 8. Streak Notification System & `cidabhi.mp3` Audio
- [ ] **Settings (`/settings -> Streak Notifications`):**
  - [ ] Toggle master switch, `Play sound (cidabhi.mp3)`, `Show report with alert`, optional background `Browser notifications` (permission requested only when enabled), local `"Warn me after"` time picker (`21:00` default), and Volume slider persist to Firestore (`users/{uid}.notificationSettings`) and load instantly from the local settings cache after reload.
  - [ ] Inspect `localStorage` in DevTools -> Application -> Storage: verify no extra `localStorage` keys were introduced for snooze, simulator, or audio unlock (only `ai-roadmap-notification-settings` for the settings cache, alongside existing theme/practice history).
- [ ] **Post-login Enable Sound Prompt:** Appears once after login until clicked or dismissed; clicking **Enable sound** unlocks automatic audio playback.
- [ ] **State Simulation & Report Testing (`/settings` debug strip):**
  1. Click **Simulate At Risk**:
     - [ ] Red badge dot appears on navbar Bell (both desktop and `360px` mobile bar) + top warning banner appears with `"Bhai, teri X din ki streak tut rahi hai!..."`.
     - [ ] Clicking the Bell opens the Notification Panel (right dropdown on desktop, slide-up bottom sheet on `360px` mobile) and plays `/sounds/cidabhi.mp3` once (not looped).
     - [ ] Report Card displays current/longest streak, today's done/pending counts + pending task names, Week progress bar, DSA vs target, Hours vs target, and **"Complete a task now"** button (`/week/{n}`).
     - [ ] Click **Stop sound** while playing -> stops immediately.
     - [ ] Click **Snooze 1 hour** -> hides badge dot, banner, and auto-play for 1 hour (click **Unsnooze** to clear).
  2. Click **Simulate Broken**: verifies `"Streak tut gayi bhai! X din ki streak khatam..."` and Bell red dot + single sound on open.
  3. Click **Simulate Safe**: verifies `"Mast chal raha hai!..."` and sound does **NOT** play when opening the panel.
  4. Click **Reset Live** when finished.
- [ ] **Live Timer Test (Optional):** With activity logged yesterday and none today, set `"Warn me after"` 1 minute ahead and wait 60s (or switch away and back to the tab) -> status auto-transitions to `at_risk`.

---

## 9. Keyboard Navigation, Accessibility & Offline Persistence
- [ ] **Command Palette & Shortcuts:**
  - [ ] `Ctrl+K` (or `⌘K`) opens Command Palette; typing `w12`, `m3`, `Practice`, `Add DSA` filters results; `ArrowUp` / `ArrowDown` scrolls list; `Enter` executes; `Esc` closes.
  - [ ] Pressing `?` outside text inputs opens Keyboard Shortcuts modal.
  - [ ] `"Add DSA Question"` navigates to `/dsa?new=1` and auto-opens the Log Question modal.
- [ ] **Keyboard-Only Tab Navigation:** Tabbing across Nav links, Theme toggle, Bell, Checkboxes, Buttons, Heatmap cells, and Modals reveals crisp `#D7263D` focus-visible rings with no keyboard traps.
- [ ] **Screen Reader / HTML Structure:** Every route has one top-level `<h1>`, breadcrumbs (`nav[aria-label="Breadcrumb"]`), and icon buttons have descriptive `aria-label`s.
- [ ] **Dark Mode Contrast:** Verify Badges, Toasts, Daily Briefing alerts, Progress tracks, Heatmap 0-cells, Month 2/3/5/6 gradients, and Charts remain sharp in Dark Mode.
- [ ] **Back-to-Top & Service Worker:** Scrolling past `360px` reveals the floating `44x44px` Back-to-Top button above mobile BottomTabBar; playing `cidabhi.mp3` while Service Worker (`sw.js`) is active produces zero `206 Partial response` cache errors in Console.
- [ ] **Listener Efficiency (Network / Firestore Tab):** Navigating across Dashboard -> Roadmap -> Month -> Week -> DSA -> Analytics -> Settings does **not** attach extra `Listen/channel` Firestore streams beyond the single user doc + synced subcollections.

---

## 10. Tasks U1–U6: 3D Design, Motion Engine, Focus Mode, Quests & Final QA

- [ ] **Fun Level & Reduced Motion (`Full` / `Lite` / `Off` / `Auto`):** Switching presets in `/settings` updates animations live (`MotionProvider`); enabling OS `prefers-reduced-motion: reduce` switches 3D scenes & animated widgets cleanly to static equivalents (`0` `<canvas>` elements).
- [ ] **Focus Mode (`FocusModeModal`):** Launch from Smart Today, Weekly task row, or Daily Briefing; switch `25/5`, `50/10`, or `custom`; test ambient `Rain`/`Lo-Fi`/`Warm Noise`; verify `endTimestamp` survives page reload (`ai-roadmap-pomodoro-v1`); click `Finish & Log` to log task `timeSpentMin`, daily study log hours, and Focus XP.
- [ ] **Daily Quests, Weighted XP & Streak Freeze:** Verify 3 daily quests reset by local `dateKey` on Dashboard, claim `+75 XP` Bonus Chest when all 3 hit target, confirm weighted Easy (`+20`)/Medium (`+40`)/Hard (`+65`) DSA XP, and test **Freeze Yesterday** on missed previous days (`rewards/summary`).
- [ ] **Weekly Wrap-Up Stories & Share Card PNG:** Open 5-slide story deck from Dashboard or Settings (`ArrowRight` / swipe), trigger **Share Progress PNG**, and verify offscreen 1080×1350 PNG download/Web Share.
- [ ] **DSA Spaced Revision & Week Gestures:** Tap `"Revise Today"` `FlipCard3D` cards on `/dsa` to flip front/back and schedule `[1, 3, 7, 14]`-day intervals; on `/week/:n`, test drag-to-reorder handle (`reorderWeekTasks`), swipe-right complete, swipe-left edit, and `"Focus"` launcher.
- [ ] **Quick Add FAB, Themes & Outfits:** Test `+` FAB menu (`Start Focus`, `Add Task`, `Log DSA`, `Log Hours`); switch all 4 Accent Themes and level-unlocked Mascot outfits in `/settings`.
- [ ] **PWA, Offline & Performance Matrix:** Verify `npm run check`, `npm run test:mobile` (passing `320px..1280px` + Dark mode + 50-navigation zero-leak check), offline navigation fallback, and Lighthouse Mobile Performance/Accessibility audits.

---

## 11. Task P3: Performance Budgets, Smooth Scroll & Loading UX

- [ ] **Chunk & Precache Budgets (`npm run check:budgets`):**
  - [ ] `/login` initial static + login JS stays `< 150 KB` gzip and fetches zero dashboard, analytics, A2Z sheet, quiz topics, 3D, or GSAP chunks.
  - [ ] App shell + Dashboard static JS stays `< 250 KB` gzip; every lazy chunk (except allowlisted `three-vendor`) stays `<= 200 KB` gzip.
  - [ ] Workbox precache (`dist/sw.js`) stays `< 1.5 MB` raw with runtime `StaleWhileRevalidate` for `/assets/*.js|css` chunks and `CacheFirst` expiration for images/sounds.
- [ ] **Smooth Scroll, Adaptive FPS & Leak Audits (`npx playwright test tests/perf-p3.spec.ts`):**
  - [ ] Verify `/roadmap` and `/roadmap/a2z` scroll smoothly on `390×844` under `4x` CPU slowdown in `Full` and `Lite`, `10x` A2Z checkbox ticks average `< 100ms`, and navigating 50 times does not leak intervals, pooled observers, or GSAP `ScrollTrigger`s.
  - [ ] Verify sustained slow frames (`< 40 FPS` over `2.2s+` scroll burst) under `Auto` switch gracefully to `Lite` (`"Smooth mode turned on"` toast + Settings `"Restore Full"` control).
- [ ] **Boot Splash, Progress Bar & Route Skeletons (`docs/screenshots/loading/`):**
  - [ ] Verify `< 2 KB` HTML/CSS boot splash renders before JS execution and fades smoothly (`200ms`) on mount.
  - [ ] Verify `AppSplashScreen` shows single-wave SVG `WaterfillLogo`, stage progress, rotating Hinglish lines, and `> 3s` **Retry** button on slow loads.
  - [ ] Verify delayed route transitions (`>= 150ms`) display top `RouteProgressBar` + layout-matching `<RouteSkeletonFallback>` without flashing full-screen spinners.
