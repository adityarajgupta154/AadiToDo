<div align="center">

# AI Engineering Roadmap Tracker (24-Week)

**Your comic-hero-inspired, offline-ready Mission Control to go from Java/DSA foundations to shipping Machine Learning, RAG, and AI Agent products in 6 months.**

[![CI](https://github.com/adityarajgupta154/AadiToDo/actions/workflows/ci.yml/badge.svg)](https://github.com/adityarajgupta154/AadiToDo/actions/workflows/ci.yml)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-13.4-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-11.11-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-D7263D?logo=pwa&logoColor=white)](public/manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<br />

<img src="docs/screenshots/dashboard-1280x800.png" alt="AI Engineering Roadmap Tracker Desktop Dashboard" width="90%" />

</div>

---

### Why I Built This

Preparing for Software + AI Engineering roles across 6 months means juggling dozens of moving pieces: Java & Python fundamentals, 120+ DSA problems, React frontend projects, Machine Learning pipelines, RAG systems, and deployed AI Agents. Generic to-do lists quickly break down when you need week-by-week targets, streak accountability, weak-topic analytics, and instant practice problem suggestions—especially on your phone without internet.

I built **AI Engineering Roadmap Tracker** as a focused, offline-first PWA that combines a playful comic-book hero interface (`"Byte"` mascot, sticker achievements, XP ranks) with real-time Firebase cloud sync, voice/streak alerts, and strict mobile usability.

---

## Table of Contents

1. [Features](#features)
2. [Screenshots & Demo Placeholders](#screenshots--demo-placeholders)
3. [Tech Stack](#tech-stack)
4. [System Architecture](#system-architecture)
5. [Frontend Architecture & Data Flow](#frontend-architecture--data-flow)
6. [Firestore Data Model](#firestore-data-model)
7. [Core Application Flowcharts](#core-application-flowcharts)
8. [Sequence Diagrams](#sequence-diagrams)
9. [Routes](#routes)
10. [6-Month / 24-Week Roadmap Overview](#6-month--24-week-roadmap-overview)
11. [Getting Started](#getting-started)
12. [PWA & Mobile Installation](#pwa--mobile-installation)
13. [Project Structure](#project-structure)
14. [Scripts](#scripts)
15. [Testing & QA](#testing--qa)
16. [Security Notes](#security-notes)
17. [Performance & Accessibility](#performance--accessibility)
18. [Future Roadmap](#future-roadmap)
19. [Contributing, License & Acknowledgements](#contributing-license--acknowledgements)
20. [Author](#author)

---

## Features

- **24-Week Roadmap & Month Tracking (`/roadmap`, `/month/:n`, `/week/:n`):** 6 color-coded themed months spanning 24 weeks and `144+` curated tasks across `study`, `practice`, `build`, and `revise` tracks.
- **Task Tracking & Notes:** Optimistic task completion with ripple/sparkle checkboxes, strike-through row transitions, study notes, resource URLs, time-spent tracking, custom tasks, and drag-and-drop/edit controls.
- **Daily Briefing (`DailyBriefing`) & Smart Today (`SmartTodaySection`):** Auto-opens once per day on first login (`lastBriefingDate`), featuring a Hinglish greeting, planned hours stepper, pinned daily tasks, Next-Best-Action resolver (`overdue` → `today_task` → `revisit` → `dsa`), and one-tap **Start Focus**.
- **Focus Mode (Pomodoro):** Lazy-loaded full-screen focus timer (`25/5`, `50/10`, `custom`) with `focused` Mascot mood, live session progress bar, Web Audio ambient sounds (`Rain`, `Lo-Fi`, `Warm Noise`), Screen Wake Lock API, reload survival via `endTimestamp`, and automatic task/log/XP updates.
- **Daily Quests & Bonus Chest:** 3 midnight-resetting quests/day tailored to your active roadmap progress with an animated `+75 XP` Bonus Chest reward.
- **DSA / LeetCode Tracker (`/dsa`) & Spaced Revision:** Filterable, searchable log table (auto-converts to stacked cards on mobile), `[1, 3, 7, 14]`-day **Revise Today** 3D flip-card spaced-repetition deck, Month target progress, and CSV export.
- **Practice Finder (`/practice`):** Topic autocomplete over `273+` curated problems grouped by `Easy` / `Medium` / `Hard`, difficulty tab underline animation, shuffle button, `"Next Recommended"` pick, and one-tap **Mark Solved** with stamp slam feedback.
- **Streaks & Voice Notifications:** Continuous flame scaling with streak length, daily `safe` / `at_risk` / `broken` status detection after configurable `warnAfterTime` (`21:00` default), worried mascot alerts, snooze for 1 hour, and cached `.mp3` audio notifications (`src/lib/audio.ts`).
- **Portfolio Projects (`/projects`):** 3 seeded flagship projects + custom project CRUD, milestone checklists (`Not Started` / `In Progress` / `Done` auto-derivation), GitHub/live demo links, and month targets.
- **Study Log & 24-Week Heatmap (`/log`):** Daily study log with weekday timetable focus defaults, automatic pull of tasks completed today, streak stats, and an interactive 24-week GitHub-style activity heatmap with wave reveal.
- **Analytics Dashboard (`/analytics`):** Lazy-loaded Recharts visualizations for weekly hours vs. target, DSA solved trend, difficulty donut, weak-topic bars, and month-by-month completion.
- **XP Ranks, Sticker Achievements, Streak Freeze & Weekly Stories:** Weighted DSA + task + focus XP across 7 ranks (`Rookie` → `Grandmaster`), 1 weekly Streak Freeze token protecting missed days, 10 starburst badges, a 5-slide Sunday **Weekly Wrap-Up Story** deck, and offscreen **1080×1350 PNG Share Card** export.
- **Chunky 3D UI, Motion Engine, Accent Themes & Outfits:** Playful 3D keycap UI, 4 Accent Themes (`Hero Red`, `Ocean Blue`, `Forest Green`, `Purple Galaxy`), 4 level-unlocked Byte Mascot outfits, procedural Web Audio UI SFX, `PushStack`/`PourScroll` + CSS `sticky` signature scroll choreography (`Full` / `Lite` / `Off`), lazy Three.js 3D tower/trophy scenes with static fallbacks, and `+` Quick Add FAB + swipe/drag gestures.
- **Zero-Overlap Landing & Automated Accessibility QA:** Normal-flow landing layout with isolated CSS `sticky` sections verified by `tests/landing-layout.spec.ts` (25% scroll-step overlap, overflow, and `axe-core` WCAG AA contrast checks across 5 viewports).
- **Offline-First PWA & Mobile Design:** Workbox service worker, custom `offline.html` fallback, update toast, Android/iOS install prompts, `44×44px` minimum tap targets, `16px+` mobile inputs, `0px` horizontal overflow across `320px–1024px`, plus Light & Neon-Navy Dark modes.

---

## Screenshots & Demo Placeholders

> Regenerate all screenshots anytime with `npm run screenshots`.

### Desktop Showcase (`1280 × 800`)

| Landing Page | Dashboard | 24-Week Roadmap |
| :---: | :---: | :---: |
| <img src="docs/screenshots/landing-1280x800.png" alt="Landing Page Desktop" width="280" /> | <img src="docs/screenshots/dashboard-1280x800.png" alt="Dashboard Desktop" width="280" /> | <img src="docs/screenshots/roadmap-1280x800.png" alt="Roadmap Desktop" width="280" /> |
| **DSA Tracker** | **Practice Finder** | **Analytics** |
| <img src="docs/screenshots/dsa-1280x800.png" alt="DSA Tracker Desktop" width="280" /> | <img src="docs/screenshots/practice-1280x800.png" alt="Practice Finder Desktop" width="280" /> | <img src="docs/screenshots/analytics-1280x800.png" alt="Analytics Desktop" width="280" /> |

### Mobile Showcase (`390 × 844`)

| Dashboard | DSA Cards | Practice Finder |
| :---: | :---: | :---: |
| <img src="docs/screenshots/dashboard-390x844.png" alt="Dashboard Mobile" width="200" /> | <img src="docs/screenshots/dsa-390x844.png" alt="DSA Mobile" width="200" /> | <img src="docs/screenshots/practice-390x844.png" alt="Practice Finder Mobile" width="200" /> |
| **Week Checklist** | **Projects** | **Login** |
| <img src="docs/screenshots/week-390x844.png" alt="Week Mobile" width="200" /> | <img src="docs/screenshots/projects-390x844.png" alt="Projects Mobile" width="200" /> | <img src="docs/screenshots/login-390x844.png" alt="Login Mobile" width="200" /> |

<details>
<summary>View remaining mobile screenshots (Landing, Roadmap, Month, Study Log, Analytics, Resources, Settings at 360×800 and 390×844)</summary>

| Route | `360 × 800` | `390 × 844` |
| --- | --- | --- |
| Landing | `docs/screenshots/landing-360x800.png` | `docs/screenshots/landing-390x844.png` |
| Login | `docs/screenshots/login-360x800.png` | `docs/screenshots/login-390x844.png` |
| Roadmap | `docs/screenshots/roadmap-360x800.png` | `docs/screenshots/roadmap-390x844.png` |
| Month 1 | `docs/screenshots/month-360x800.png` | `docs/screenshots/month-390x844.png` |
| Study Log | `docs/screenshots/log-360x800.png` | `docs/screenshots/log-390x844.png` |
| Analytics | `docs/screenshots/analytics-360x800.png` | `docs/screenshots/analytics-390x844.png` |
| Resources | `docs/screenshots/resources-360x800.png` | `docs/screenshots/resources-390x844.png` |
| Settings | `docs/screenshots/settings-360x800.png` | `docs/screenshots/settings-390x844.png` |

</details>

### Demo GIFs (To Add)

- `<!-- TODO: Add docs/screenshots/demo-daily-briefing.gif showing Daily Briefing + task tick XP burst -->`
- `<!-- TODO: Add docs/screenshots/demo-practice-finder.gif showing Practice Finder topic search & Solved stamp -->`

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| UI Framework | React 18 + TypeScript 5.6 (strict) | Component-driven UI with strict type safety |
| Build & Bundling | Vite 6 + `vite-plugin-pwa` (Workbox) | Fast HMR, chunk splitting, precaching, and service worker |
| Styling | Tailwind CSS v3 + Custom Comic CSS | Light/Dark comic-hero theme, responsive utilities, safe-area insets |
| Animations | Framer Motion 11, GSAP 3, Lenis, `canvas-confetti` | UI springs/gestures + lazy scroll storytelling on landing |
| State & Data | Zustand 5 + React Contexts | Single-source Firestore store and memoized metric selectors |
| Auth & Database | Firebase 13 (Email/Password Auth + Cloud Firestore) | Owner-restricted auth with multi-tab IndexedDB offline persistence |
| Data Visualization | Recharts 2 + `date-fns` 4 | Weekly hours, DSA trends, difficulty donut, and heatmap math |
| Testing & QA | Node `--test`, Playwright, ESLint 10 (React Compiler) | Unit tests, visual overflow checks, and static code enforcement |

---

## System Architecture

> Deeper architectural rationale is documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  subgraph Browser["Browser or Installed PWA"]
    SW["Workbox Service Worker + Cache Storage"]
    App["React 18 SPA (Pages, Features, Hooks, Stores)"]
    IDB["Firestore Multi-Tab IndexedDB Cache"]
  end

  subgraph Firebase["Firebase Services"]
    Auth["Firebase Auth (Email / Password)"]
    FS["Cloud Firestore (Strict Security Rules)"]
    Host["Firebase Hosting / Vercel Edge"]
  end

  Host -->|Serves App Shell & Assets| SW
  SW <-->|Offline Shell & Cached MP3s| App
  App <-->|Session & Token| Auth
  App <-->|Real-Time Listeners & Writes| IDB
  IDB <-->|Cloud Sync when Online| FS
```

---

## Frontend Architecture & Data Flow

### Component Hierarchy

```mermaid
flowchart TD
  App["App (ErrorBoundary + MotionConfig + BrowserRouter)"]
  App --> Public["Public Routes (LandingPage, LoginPage, NotFoundPage)"]
  App --> Dev["DEV-Only Routes (StyleGuidePage, DebugPage, ResponsiveTestPage)"]
  App --> Protected["ProtectedRoute (Auth Gate + Metrics + Streak Providers)"]

  Protected --> Overlays["Global Overlays (DailyBriefing, PracticeFinderModal, CommandPalette, NotificationPanel, GamificationEffectsLayer, BadgeSyncWatcher)"]
  Protected --> Shell["AppShell (TopNav + StreakAlertBanners + Page Content + BottomTabBar + ToastContainer)"]
  Shell --> Pages["DashboardPage, RoadmapPage, MonthPage, WeekPage, DsaPage, PracticePage, ProjectsPage, LogPage, AnalyticsPage, ResourcesPage, SettingsPage"]
```

### State & Data Flow

```mermaid
flowchart LR
  FS["Firestore Subcollections (weeks, tasks, leetcode, projects, logs, resources, badges)"]
  Sync["useRoadmapSync (onSnapshot listeners)"]
  Store["Zustand Store (useRoadmapStore)"]
  Metrics["RoadmapMetricsContext + StreakContext"]
  UI["React Pages & Components"]
  Writes["Optimistic Action Hooks (useToggleTask, useSaveStudyLog, BadgeSyncWatcher)"]

  FS -->|Real-time snapshot| Sync
  Sync -->|Hydrate state| Store
  Store -->|Derived progress & streak stats| Metrics
  Metrics -->|Render UI| UI
  UI -->|User interaction| Writes
  Writes -->|Immediate local update + rollback guard| Store
  Writes -->|Persist mutation| FS
```

---

## Firestore Data Model

> Full field constraints and indexes live in [docs/FIRESTORE_SCHEMA.md](docs/FIRESTORE_SCHEMA.md).

```mermaid
erDiagram
  USERS ||--o{ WEEKS : owns
  USERS ||--o{ TASKS : owns
  USERS ||--o{ LEETCODE : logs
  USERS ||--o{ PROJECTS : tracks
  USERS ||--o{ LOGS : records
  USERS ||--o{ RESOURCES : saves
  USERS ||--o{ BADGES : unlocks
  USERS ||--o{ META : tracks_import
  WEEKS ||--o{ TASKS : groups

  USERS {
    string uid PK
    string displayName
    string email
    string startDate
    number dailyTargetHours
    string theme
    string lastBriefingDate
    boolean showDailyBriefing
    map notificationSettings
  }
  WEEKS {
    string id PK
    int index
    int month
    string title
    string status
    string startDate
    string endDate
    string reflection
  }
  TASKS {
    string id PK
    string weekId FK
    string title
    string type
    number estMinutes
    boolean done
    string completedAt
    string plannedForDate
  }
  LEETCODE {
    string id PK
    string title
    string difficulty
    string status
    string weekId FK
    string solvedAt
    number timeTakenMin
  }
  PROJECTS {
    string id PK
    string name
    string status
    int month
    list milestones
    list techUsed
  }
  LOGS {
    string date PK
    number hoursStudied
    number plannedHours
    string focusArea
    list topicsDone
  }
  RESOURCES {
    string id PK
    string category
    string title
    string url
  }
  BADGES {
    string badgeId PK
    string title
    string unlockedAt
  }
  META {
    string id PK
    string status
    int totalDocs
    int writtenDocs
    int deletedDocs
  }
```

---

## Core Application Flowcharts

### (a) Login & First-Time Seeding Flow

```mermaid
flowchart TD
  Open["User Opens /login"] --> Submit["Submit Email & Password"]
  Submit --> AuthCheck{"Firebase Auth Valid?"}
  AuthCheck -->|No| ErrorAudio["Play Wrong-Password Sound + Toast Error"]
  AuthCheck -->|Yes| ProfileCheck{"users/uid Profile Exists?"}
  ProfileCheck -->|No| CreateProfile["Create Default UserProfile in Firestore"]
  ProfileCheck -->|Yes| LoadProfile["Subscribe UserProfile & Theme"]
  CreateProfile --> SeedCheck
  LoadProfile --> SeedCheck{"weeks / projects / resources Empty?"}
  SeedCheck -->|Yes| SeedBatch["Batch Seed 24 Weeks, 144 Tasks, 3 Projects, Resources"]
  SeedCheck -->|No| Subscribe["Attach 7 Real-Time Listeners"]
  SeedBatch --> Subscribe
  Subscribe --> Dashboard["Navigate to Dashboard"]
```

### (b) Daily Briefing Auto-Open Logic

```mermaid
flowchart TD
  Enter["ProtectedRoute Authenticated & Ready"] --> Shortcut{"URL has ?action=briefing?"}
  Shortcut -->|Yes| OpenNow["Open DailyBriefing + Clean URL"]
  Shortcut -->|No| Pref{"showDailyBriefing !== false?"}
  Pref -->|No| Stay["Keep Briefing Closed"]
  Pref -->|Yes| DateMatch{"lastBriefingDate === Today?"}
  DateMatch -->|Yes| Stay
  DateMatch -->|No| OpenAuto["Open DailyBriefing Modal"]
  OpenAuto --> CloseAction["User Closes / Starts Studying -> Save lastBriefingDate"]
```

### (c) Task Completion → Progress → Streak → XP & Badge Flow

```mermaid
flowchart TD
  Tick["User Checks Roadmap Task"] --> Optimistic["Update Zustand Task Immediately"]
  Optimistic --> Burst["Spawn +25 XP Floating Burst + Haptic Tap"]
  Burst --> Rollup["RoadmapMetricsContext Recalculates Week, Month, Overall %"]
  Rollup --> Milestone{"Week or Month 100% Done?"}
  Milestone -->|Week Complete| WeekConfetti["Trigger Week Confetti + Praise Sound"]
  Milestone -->|Month Complete| MonthFireworks["Trigger Fireworks + Mascot Celebration"]
  Milestone -->|Single Task| SaveDoc["Persist done & completedAt to Firestore"]
  WeekConfetti --> SaveDoc
  MonthFireworks --> SaveDoc
  SaveDoc --> Badges["BadgeSyncWatcher Evaluates Unlocks -> Write users/uid/badges"]
```

### (d) Streak-Risk Detection & Notification Flow

```mermaid
flowchart TD
  Tick["StreakContext Evaluates Today Activity"] --> AnyHistory{"Any Prior Active Days?"}
  AnyHistory -->|No| NoneState["Status: none (Prompt First Session)"]
  AnyHistory -->|Yes| ActiveToday{"Activity Logged Today?"}
  ActiveToday -->|Yes| SafeState["Status: safe (Celebrating Mascot)"]
  ActiveToday -->|No| YesterdayActive{"Active Yesterday?"}
  YesterdayActive -->|No| BrokenState["Status: broken (Worried Mascot + Audio Alert)"]
  YesterdayActive -->|Yes| PastWarn{"Local Time >= warnAfterTime (21:00)?"}
  PastWarn -->|No| Quiet["Before Warning Window (No Urgent Alert)"]
  PastWarn -->|Yes| AtRisk["Status: at_risk (Bell Wiggle + StreakAlertBanner)"]
```

### (e) Practice Finder Flow

```mermaid
flowchart TD
  Search["User Picks or Searches DSA Topic"] --> Filter["Match Curated Dataset (273+ Problems)"]
  Filter --> Bucket["Group into Easy / Medium / Hard + Exclude/Flag Tracked Status"]
  Bucket --> Pick["Highlight Next Recommended Problem"]
  Pick --> Action{"User Action"}
  Action -->|Solve on LeetCode| External["Open Problem URL in New Tab"]
  Action -->|Quick Mark Solved| OptimisticDsa["Write to users/uid/leetcode + Stamp Slam + XP/Streak Update"]
  Action -->|Open Full Logger| ModalForm["Prefill DsaFormModal Notes & Complexity"]
```

### (f) PWA Install & Offline Flow

```mermaid
flowchart TD
  Visit["User Visits App"] --> Precache["Workbox SW Precaches App Shell & Key Audio"]
  Precache --> Standalone{"Running in Standalone Mode?"}
  Standalone -->|Yes| SkipLanding["HomeGate Skips Marketing Landing -> Dashboard / Login"]
  Standalone -->|No| Prompt{"Mobile Browser & Not Installed?"}
  Prompt -->|Android| NativePrompt["Show InstallPwaBanner using beforeinstallprompt"]
  Prompt -->|iOS Safari| IosHint["Show Share -> Add to Home Screen Guide"]
  Offline["Device Goes Offline"] --> NetworkHook["useNetworkStatus Updates Offline Pill"]
  NetworkHook --> LocalCache["Firestore IndexedDB Serves Data & Queues Writes"]
  LocalCache -->|Uncached Nav Request| Fallback["Service Worker Serves offline.html"]
```

---

## Sequence Diagrams

### Email/Password Sign-In with Firebase Auth

```mermaid
sequenceDiagram
  actor User
  participant LP as LoginPage
  participant AuthCtx as AuthContext
  participant FB as Firebase Auth
  participant FS as Cloud Firestore

  User->>LP: Enter email & password, click Sign In
  LP->>AuthCtx: signInWithEmail(email, password)
  AuthCtx->>FB: setPersistence(browserLocalPersistence)
  AuthCtx->>FB: signInWithEmailAndPassword(email, password)
  alt Invalid credentials / rate limit
    FB-->>AuthCtx: FirebaseAuthError
    AuthCtx-->>LP: Play wrong-password audio + show toast error
  else Authenticated
    FB-->>AuthCtx: User credential + ID token
    AuthCtx->>FS: onSnapshot(users/{uid})
    FS-->>AuthCtx: UserProfile loaded (theme, startDate, notificationSettings)
    AuthCtx-->>LP: Redirect to Dashboard (/app)
  end
```

### Ticking a Task with Optimistic Update & Rollback Guard

```mermaid
sequenceDiagram
  actor User
  participant Row as WeekTaskRow
  participant Hook as useToggleTask
  participant Store as useRoadmapStore
  participant FS as Firestore
  participant Watcher as BadgeSyncWatcher

  User->>Row: Tap task checkbox (done = true)
  Row->>Hook: toggleTask(taskId, true)
  Hook->>Store: Optimistically set done = true + spawn +25 XP burst
  Store-->>Watcher: Recompute stats & XP
  Hook->>FS: updateDoc(users/{uid}/tasks/{taskId})
  alt Firestore write fails
    FS-->>Hook: Error
    Hook->>Store: Restore previous tasks + toast error
  else Firestore write succeeds
    FS-->>Hook: Confirmed
    Watcher->>FS: setDoc(users/{uid}/badges/{badgeId}) if new badge earned
  end
```

### Adding a DSA Question from Practice Finder

```mermaid
sequenceDiagram
  actor User
  participant PF as PracticeFinderContent
  participant FS as Firestore
  participant Store as useRoadmapStore

  User->>PF: Click "Mark Solved" on curated problem
  PF->>FS: addLeetCodeQuestion(uid, { title, difficulty, topicTags, status: "Solved", weekId })
  FS-->>Store: onSnapshot(users/{uid}/leetcode) updates question list
  Store-->>PF: Problem card updates with Stamp Slam "Already solved" badge + streak/XP update
```

---

## Routes

| Path | Component | Description | Auth Required |
| --- | --- | --- | --- |
| `/` | `HomeGate` | Public `LandingPage` when signed out in browser; `DashboardPage` when signed in or installed PWA | Adaptive |
| `/app`, `/dashboard` | `HomeGate` (`appEntry`) | Standalone PWA entry route redirecting to Dashboard or Login | Adaptive |
| `/login` | `LoginPage` | Email/Password sign-in and password reset flow | Public |
| `/roadmap` | `RoadmapPage` | 6-month, 24-week roadmap overview and status filters | Protected |
| `/month/:n` | `MonthPage` | Month `1–6` summary, highlights, and 4-week breakdown | Protected |
| `/week/:n` | `WeekPage` | Week `1–24` task checklist, notes, reflections, and week DSA panel | Protected |
| `/dsa` | `DsaPage` | Full LeetCode/DSA tracker, Revisit Queue, and CSV export | Protected |
| `/practice` | `PracticePage` | Curated topic-based Practice Finder | Protected |
| `/projects` | `ProjectsPage` | Portfolio projects & milestone tracker | Protected |
| `/log` | `LogPage` | Daily study logger, streaks, and 24-week heatmap | Protected |
| `/analytics` | `AnalyticsPage` | Interactive Recharts progress & topic analytics | Protected |
| `/resources` | `ResourcesPage` | Categorized learning links & custom resource manager | Protected |
| `/settings` | `SettingsPage` | Theme, Reduce Animations, haptics, voice alerts, roadmap customizer & JSON backup | Protected |
| `/styleguide`, `/debug`, `/responsive-test` | DEV-only tools | Component showcase, seed inspector, viewport tester (`import.meta.env.DEV` only) | DEV Only |
| `*` | `NotFoundPage` | Custom 404 screen with `"Byte"` mascot and return CTA | Public |

---

## 6-Month / 24-Week Roadmap Overview

| Month | Weeks | Theme | Key Focus Areas | Target Milestones |
| :---: | :---: | --- | --- | --- |
| **Month 1** | W1–W4 | Programming Foundation | Java OOP, Big-O, Arrays & Strings, JS ES6/DOM | 25–30 DSA Qs, 15–20 Java programs |
| **Month 2** | W5–W8 | DSA + Web Dev + Python | Linked List, Stack/Queue, Binary Search, Trees, React, Python | 50–65 DSA Qs, 1 React project |
| **Month 3** | W9–W12 | AI & ML Foundation | NumPy, Pandas, Statistics, Supervised/Unsupervised ML | 1 ML project |
| **Month 4** | W13–W16 | Practical Machine Learning | Regression, Trees/RF, Clustering, KNN, FastAPI | 2 ML projects, 120+ DSA Qs |
| **Month 5** | W17–W20 | Generative AI & LLM | Transformers, LLMs, Embeddings, Vector DB, RAG, Prompting | 1 RAG project |
| **Month 6** | W21–W24 | AI Agents + Deployment | AI Agents, Tool Calling, Multi-Step Workflows, Docker | 1 deployed AI app, portfolio ready |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (`22` recommended) and `npm`
- A **Firebase Project** (Spark free tier works cleanly)
- Optional: **Firebase CLI** (`npm i -g firebase-tools`) for deploying Firestore rules and Hosting

### 1. Clone & Install

```bash
git clone https://github.com/adityarajgupta154/AadiToDo.git
cd AadiToDo
npm install
```

### 2. Firebase Project Setup (Step by Step)

1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Create a project**.
2. Open **Authentication → Sign-in method**, enable **Email/Password**, and create your account under **Users**.
3. Under **Authentication → Settings → Authorized domains**, verify `localhost` and your deployed domain (e.g. `your-app.vercel.app` or `your-app.web.app`) are listed.
4. Open **Firestore Database → Create database** (production mode).
5. Edit `ownerEmail()` inside [firestore.rules](firestore.rules) to match your Firebase Auth email, then deploy rules & indexes:
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```
6. Open **Project Settings → Your apps → Add web app (`</>`)** and copy the Firebase SDK config into `.env`.

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key | `AIzaSy...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain (`<project>.firebaseapp.com`) | `aaditodo.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID | `aaditodo` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket | `aaditodo.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Cloud Messaging sender ID | `332952313057` |
| `VITE_FIREBASE_APP_ID` | Firebase Web App ID | `1:332952313057:web:...` |
| `VITE_ALLOWED_EMAIL` | Optional client-side login allowlist hint | `you@example.com` |

### 4. Run Locally, Build & Deploy

```bash
npm run dev      # Start local dev server
npm run check    # Run ESLint + TypeScript check + production build
npm run preview  # Preview production dist/ bundle locally
firebase deploy  # Deploy dist/ to Firebase Hosting
```

---

## PWA & Mobile Installation

- **Android (Chrome / Edge):** Visit the app, tap the in-app **Install App** prompt (powered by `beforeinstallprompt`) or use browser menu → **Install app**.
- **iPhone / iPad (Safari):** Tap **Share** (`↑`) → **Add to Home Screen**. The app opens in standalone mode (`display: standalone`), skips the marketing landing page via `useAppMode()`, shows no white flash (`AppSplashScreen`), and caches the UI shell + `offline.html` + core audio.

---

## Project Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions pipeline (lint, typecheck, build, unit tests)
├── docs/
│   ├── ARCHITECTURE.md        # System, state-sync, motion, and PWA architecture notes
│   ├── FIRESTORE_SCHEMA.md    # Complete Firestore collections, fields, and constraints
│   └── screenshots/           # Desktop & mobile screenshots generated by Playwright
├── public/
│   ├── icons/                 # 192px, 512px, and maskable PWA icons
│   ├── images/                # 3D hero artwork (WebP)
│   ├── sounds/                # Streak alert & feedback MP3 clips
│   ├── splash/                # iOS standalone launch splash screens
│   ├── manifest.webmanifest   # Web App Manifest (shortcuts, standalone config)
│   ├── offline.html           # Offline navigation fallback page
│   └── sw-notifications.js    # Service worker notification click handler
├── scripts/
│   └── validateProblems.mjs   # Validates curated LeetCode problem dataset integrity
├── src/
│   ├── components/            # Shared UI, layout chrome, charts, gamification, notifications
│   ├── contexts/              # RoadmapMetricsContext and StreakContext providers
│   ├── data/                  # 24-week seed roadmap, 273+ DSA problems, Hinglish copy
│   ├── features/              # Feature-sliced pages & modals (dashboard, week, dsa, etc.)
│   ├── hooks/                 # Auth, roadmap sync, PWA install, daily plan, responsive hooks
│   ├── lib/                   # Firebase lazy init, Firestore service, backup import, audio engine
│   ├── store/                 # Zustand stores for roadmap docs and floating XP feedback
│   ├── styles/                # Tailwind entry, dark mode overrides, comic utilities
│   ├── types/                 # Strict TypeScript document & UI types
│   └── utils/                 # Progress rollup, streaks, gamification, confetti, motion presets
├── tests/                     # Unit tests (audio, backup import, metrics, gamification, rules) & Playwright suite
├── firestore.rules            # Owner-restricted Firestore schema validation rules
├── firestore.indexes.json     # Composite index for LeetCode week queries
└── vite.config.ts             # Vite + Workbox PWA precache & chunk splitting config
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with local `/sounds/*.mp3` dev middleware |
| `npm run build` | Compile TypeScript (`tsc -b`) and build optimized production `dist/` + service worker |
| `npm run preview` | Serve production `dist/` locally for testing |
| `npm run lint` | Run ESLint (React Hooks Compiler rules, React Refresh, TypeScript rules) |
| `npm run typecheck` | Run `tsc --noEmit` strict type check |
| `npm run check` | Run `lint`, `typecheck`, and `build` sequentially |
| `npm run test:audio` | Unit test auth error-code to sound mapping and audio preferences |
| `npm run test:import` | Unit test resumable JSON backup validation & chunked import plan |
| `npm run test:install` | Unit test PWA install prompt state & 3-day dismiss TTL |
| `npm run test:metrics` | Unit test `RoadmapMetricsProvider` memoization & `StreakProvider` |
| `npm run test:motion` | Unit test Motion Engine Fun Level detection & static fallbacks |
| `node --test tests/gamificationU5.test.mjs` | Unit test weighted XP, Daily Quests, Streak Freeze, Spaced Revision & Smart Today |
| `npm run test:mobile` / `npm run screenshots` | Run Playwright overflow/input/leak/CPU-4x checks across `320px–1280px` & update `docs/screenshots/` |
| `npm run validate:problems` | Validate curated LeetCode dataset (`scripts/validateProblems.mjs`) |
| `npm run test:rules` | Run `tests/firestore.rules.test.mjs` inside Firebase Firestore Emulator |

---

## Testing & QA

- **Manual & Responsive QA Guides:** See [TESTING.md](TESTING.md), [MOBILE-TESTING.md](MOBILE-TESTING.md), and [QA_CHECKLIST.md](QA_CHECKLIST.md).
- **Automated Playwright Verification (`npm run screenshots`):** Verifies `scrollWidth <= innerWidth` (zero horizontal overflow), `< 16px` mobile input audit, card height parity, dark mode contrast, bottom-bar clearance, modal bounds, and regenerates desktop + mobile screenshots in `docs/screenshots/`.

---

## Security Notes

- **Zero Secrets Committed:** `.env` and native service-account files (`*.jks`, `*.keystore`, `google-services*.json`, `*service-account*.json`) are git-ignored; [.env.example](.env.example) contains empty keys only.
- **Database Enforcement:** `VITE_*` variables are bundled into client JS by Vite, so true access control is enforced server-side in [firestore.rules](firestore.rules) via `isOwner(uid)` and schema validators.
- **Production Isolation:** `/debug`, `/styleguide`, `/responsive-test`, and streak simulation buttons are gated behind `import.meta.env.DEV` and tree-shaken from production builds.

---

## Performance & Accessibility

- **Code Splitting & Precache Hygiene:** Heavy modules (`firebase/auth`, `firebase/firestore`, `gsap`, `lenis`, `recharts`) are dynamically imported; landing/chart/FIRESTORE bundles are excluded from critical precache so the initial PWA precache stays lightweight (`1530.30 KiB` across `91` Workbox entries).
- **Mobile & Motion Ergonomics:** Minimum `44×44px` tap targets on mobile buttons/tabs, `>= 16px` inputs to prevent iOS Safari auto-zoom, safe-area padding (`env(safe-area-inset-*)`), keyboard focus rings, WCAG AA contrast in Light & Dark modes, and instant static fallbacks under `prefers-reduced-motion` or Settings → **Reduce Animations**.
- *(Note: Run Chrome DevTools Lighthouse on `npm run preview` to capture scores for your live hosting environment.)*

---

## Future Roadmap

- [ ] WhatsApp / Telegram daily streak reminders (Firebase Cloud Functions + webhook scheduler)
- [ ] Optional Android native wrapper (`Capacitor`) for native alarm scheduling & home-screen widgets
- [ ] Spaced-repetition (`SM-2`) scheduling for DSA problems marked **Revisit** or **Stuck**
- [ ] Built-in AI Study Coach for summarizing weekly reflections and suggesting weak-topic drills

---

## Contributing, License & Acknowledgements

- **Contributing:** Pull requests are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.
- **License:** Released under the [MIT License](LICENSE).
- **Acknowledgements:** Inspired by the structured learning paths of **Striver**, **NeetCode**, and **LeetCode**; icons by [Lucide](https://lucide.dev/); typography by Google Fonts (`Baloo 2`, `Bangers`, `Caveat`, `Inter`).
- **Disclaimer:** This project is an independent educational study tracker and is **not affiliated with, endorsed by, or sponsored by LeetCode, Marvel Entertainment, or The Walt Disney Company**.

---

## Author

**Aditya Raj Gupta** *(Placeholder — update your bio & social links below)*

- GitHub: [@adityarajgupta154](https://github.com/adityarajgupta154)
- Repository: [AadiToDo](https://github.com/adityarajgupta154/AadiToDo)
- LinkedIn: `[Add your LinkedIn URL here]`
