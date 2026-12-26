# Architecture — AI Engineering Roadmap Tracker

This document explains the system design, state/data flow, code-splitting strategy, animation architecture, and key trade-offs in **AI Engineering Roadmap Tracker**.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["Client (Browser / Installed PWA)"]
    UI["React 18 + Tailwind + Framer Motion"]
    LP["LandingPage (Lazy GSAP + Lenis)"]
    Hooks["Hooks & Contexts (useAuth, RoadmapMetrics, StreakContext)"]
    Store["Zustand Stores (useRoadmapStore, useGamificationFeedbackStore)"]
    SW["Workbox Service Worker (sw.js + sw-notifications.js)"]
  end

  subgraph Firebase["Firebase Backend"]
    Auth["Firebase Auth (Email/Password + Persistence)"]
    DB["Cloud Firestore (Multi-Tab Offline IndexedDB Cache)"]
    Hosting["Firebase Hosting / Vercel"]
  end

  UI <--> Hooks
  UI --> LP
  Hooks <--> Store
  Hooks <--> Auth
  Hooks <--> DB
  SW --> UI
  Hosting --> Client
```

---

## 2. Frontend Module & Feature Organization

Features live under `src/features/<domain>/` so pages, feature-specific modals/components, and domain logic stay colocated, while reusable primitives live in `src/components/`:

- **`src/features/`**: Domain screens (`landing`, `auth`, `dashboard`, `roadmap`, `week`, `briefing`, `dsa`, `practice`, `projects`, `log`, `analytics`, `resources`, `settings`, `notfound`, plus `DEV`-only `debug`, `styleguide`, `dev`).
- **`src/components/notebook/`**: **Personal Engineering Notebook** UI library (`NotebookPage`, `SpiralBinding`, `PaperCard`, `StickyNote`, `WashiTape`, `StatTile`, `StickerBadge`, `InkRing`, `InkProgressBar`, `NotebookSheet`, `MarkerButton`, `HandDrawnUnderline`, `Doodle`), styled via `src/styles/notebook.css` tokens (Light `#F5F0E5`/`#FFFDF7` and Night Notebook `#171B2A`/`#20263A`) and self-hosted `@fontsource` WOFF2 fonts (`Caveat`, `Nunito Sans`, `Inter`, `JetBrains Mono`).
- **Retired Production 3D/Cartoon Chrome:** `TrophyShelf3D`, `MonthTower3D`, `OrbitText`, `WaterfillLogo` flame/drop, and `PourScroll` glass tubes are no longer mounted in production routes (keeping the `three-vendor` chunk out of production builds). The DEV-only `/motion-lab` playground remains available during development.
- **`src/components/`**: Shared UI primitives (`ui/`), app chrome (`layout/`), streak/PWA notifications (`notifications/`), responsive helpers (`responsive/`), charts (`charts/`), and XP/achievements (`gamification/`).
- **`src/contexts/`**:
  - `RoadmapMetricsContext`: Memoizes derived metrics (`weekProgress`, `monthProgress`, `weekStatus`, `activityMap`, `streaks`, `hoursSummary`, `dsaSummary`) **once** per state update and shares them across all consumers.
  - `StreakContext`: Computes live/simulated streak status (`safe` / `at_risk` / `broken` / `none`), coordinates audio alerts (`src/lib/audio.ts`), snooze timers, and optional Web Notifications.
- **`src/store/`**:
  - `useRoadmapStore`: Central Zustand state synced via real-time `onSnapshot` listeners (`weeks`, `tasks`, `leetcode`, `projects`, `logs`, `resources`, `badges`) plus UI modal toggles.
  - `useGamificationFeedbackStore`: Ephemeral queue for floating `+XP` bursts and badge/month celebrations.

---

## 3. State & Data Flow

1. **Auth Hydration (`AuthProvider`):** Uses deferred Firebase Auth import on the public browser landing page (`/`), or eager auth resolution in standalone PWA / protected routes.
2. **First-Login Seeding (`seedUserRoadmapIfEmpty`) & Migration (`removeJavaScriptContent` / `migrateRoadmap`):** Checks whether `weeks`, `projects`, or `resources` subcollections are empty and writes the 24-week roadmap (`142` starter tasks with `track` tags across Java, DSA, Python, React, ML, AI & DevOps), 3 flagship projects, and grouped learning resources in batched `writeBatch` chunks (`<= 400` ops/batch). Existing v1/v2 users are prompted via a non-destructive resumable migration modal with backup export and streak-activity protection.
3. **Real-Time Sync (`useRoadmapSync`):** Registers 7 Firestore `onSnapshot` listeners (`weeks`, `tasks`, `leetcode`, `projects`, `logs`, `resources`, `badges`) inside `ProtectedRoute`, tearing down every listener cleanly on unmount or sign-out.
4. **Optimistic Writes (`useRoadmapData`):** Task checkboxes, project milestones, and daily study logs update Zustand immediately, trigger audio/haptics/XP/confetti feedback, and roll back cleanly with a toast error if Firestore rejects the write.
5. **Badge Sync (`BadgeSyncWatcher`):** Evaluates unlocked sticker achievements against `BADGE_CATALOG` and idempotently persists newly earned badges to `users/{uid}/badges`.

---

## 4. Performance & Bundle Decisions

- **Lazy Route Splitting:** Every feature page (`DashboardPage`, `RoadmapPage`, `AnalyticsPage`, etc.) and DEV-only route (`/debug`, `/styleguide`, `/responsive-test`) uses `React.lazy`. Production builds strip DEV routes cleanly via `import.meta.env.DEV`.
- **On-Demand Heavy Libraries:** `gsap`, `lenis`, `recharts`, and Firebase sub-SDKs (`firebase/auth`, `firebase/firestore`) load lazily only when required (`LandingPage`, `AnalyticsPage`, authenticated sessions).
- **Audio Caching (`src/lib/audio.ts`):** Preloads `.mp3` alert/feedback audio into a module-level cache outside React lifecycle so route transitions never abort preloading, and respects browser autoplay policies gracefully.
- **Motion Budget (`src/utils/motion.ts`):** Animations use GPU-composited `transform`/`opacity` only, shrink on mobile viewports, and honor both OS `prefers-reduced-motion` and the in-app **Reduce Animations** toggle (`<MotionConfig reducedMotion="always">`).

---

## 5. PWA & Offline Strategy

- **Workbox Precaching (`vite.config.ts`):** Precaches the core app shell, `offline.html`, manifest icons, and primary alert audio (`cidabhi.mp3`, `nikal-lavde.mp3`), while caching lazy chunks, additional audio files, and Google Fonts via runtime caching strategies (`StaleWhileRevalidate` / `CacheFirst`).
- **Firestore Persistence (`src/lib/firebaseDb.ts`):** Configured with `persistentLocalCache` + `persistentMultipleTabManager` so offline reads and writes queue automatically and sync when reconnected.
