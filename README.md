<div align="center">

# AI Engineering Roadmap Tracker (24-Week)

**Your warm, notebook-styled, offline-ready Engineering Journal to go from Java + DSA foundations to shipping Machine Learning, RAG, and AI Agent products in 6 months.**

[![CI](https://github.com/adityarajgupta154/AadiToDo/actions/workflows/ci.yml/badge.svg)](https://github.com/adityarajgupta154/AadiToDo/actions/workflows/ci.yml)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-13.4-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Gemini API](https://img.shields.io/badge/Gemini_API-Flash_Lite-4285F4?logo=googlegemini&logoColor=white)](https://ai.google.dev/gemini-api/docs)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-11.11-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-D7263D?logo=pwa&logoColor=white)](public/manifest.webmanifest)
[![License: All Rights Reserved](https://img.shields.io/badge/License-All_Rights_Reserved-red.svg)](LICENSE)

<br />

<img src="docs/design/compare/final/desktop-01-dashboard.png" alt="AI Engineering Roadmap Tracker — Notebook Redesign Side-by-Side" width="90%" />

</div>

> **Ownership and permission:** This project is proprietary software developed by **Aditya Raj**. All rights reserved. Copying, cloning for reuse, forking, modifying, rebranding, or redeploying requires prior written permission from Aditya Raj. Viewing for personal evaluation is allowed. See [LICENSE](LICENSE), [AGENTS.md](AGENTS.md), and [https://aadi-to-do.vercel.app/developed](https://aadi-to-do.vercel.app/developed).

---

### Why I Built This

Preparing for Software + AI Engineering roles across 6 months means juggling dozens of moving pieces: Java & Python fundamentals, 120+ DSA problems, React frontend builds, Machine Learning pipelines, RAG systems, and deployed AI Agents. Generic to-do lists quickly break down when you need week-by-week targets, streak accountability, spaced topic quizzes, weak-topic analytics, and instant practice problem suggestions—especially offline on your phone.

**AI Engineering Roadmap Tracker** features the **Personal Engineering Notebook** design system (`Caveat`, `Nunito Sans`, `Inter`, `JetBrains Mono` self-hosted fonts, warm cream desk paper, spiral binding on desktop, Night Notebook dark mode, and flat scrapbook tints), the `"Byte"` mascot, 12 achievement stickers, 7 XP ranks up to `Grandmaster`, an offline `182`-question Java quiz bank paired with a secure Gemini-powered custom topic quiz generator, real-time Firebase sync, and strict mobile usability.

### Design System (Personal Engineering Notebook)
- **Light & Night Notebook Modes:** Warm cream desk (`#F5F0E5`) and paper (`#FFFDF7`) with pastel paper tints (`--tint-rose`, `--tint-yellow`, `--tint-sage`, `--tint-sky`, `--tint-lavender`), plus a desaturated Night Notebook dark variant (`#171B2A` / `#20263A`).
- **Self-Hosted Typography & Handwritten Accents Toggle:** Subset WOFF2 fonts (`Caveat`, `Nunito Sans`, `Inter`, `JetBrains Mono`). Users can toggle **Handwritten Accents** in Settings → Appearance to swap `Caveat` titles/numbers for `Nunito Sans` bold.
- **Notebook Shell & Components (`src/components/notebook/`):** Desktop spiral-bound sidebar + header search/XP pill, mobile compact header + 5-tab bottom navigation (`Home`, `Roadmap`, `DSA`, `Practice`, `More`), and tree-shakeable primitives (`NotebookPage`, `PaperCard`, `StickyNote`, `WashiTape`, `StatTile`, `StickerBadge`, `InkRing`, `InkProgressBar`, `NotebookSheet`, `MarkerButton`, `HandDrawnUnderline`).
- **Side-by-Side Audit Gallery:** Desktop and mobile comparison PNGs (reference crop vs. live app) live under [`docs/design/compare/final/`](docs/design/compare/final/).

---

## Table of Contents

1. [Features](#features)
2. [Screenshots Showcase](#screenshots-showcase)
3. [Tech Stack](#tech-stack)
4. [System Architecture](#system-architecture)
5. [Frontend Architecture & Data Flow](#frontend-architecture--data-flow)
6. [Firestore Data Model](#firestore-data-model)
7. [Core Application Flowcharts](#core-application-flowcharts)
8. [Sequence Diagrams](#sequence-diagrams)
9. [Routes](#routes)
10. [6-Month / 24-Week Roadmap Overview](#6-month--24-week-roadmap-overview)
11. [Getting Started (Local + Vercel + Firebase)](#getting-started-local--vercel--firebase)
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

- **24-Week Roadmap (`/roadmap`, `/month/:n`, `/week/:n`):**
  - 6 color-coded themed months spanning 24 weeks and `142` curated tasks across `study`, `practice`, `build`, and `revise` types.
  - Focuses on Java, DSA, Python, React, ML, RAG, AI Agents & DevOps, with per-track chips (`All`, `Java`, `DSA`), per-track mini progress counters, and a safe resumable **v3 roadmap migration** (`removeJavaScriptContent`) with one-click JSON backup and streak/XP preservation.
- **Task Checklist, Audio Feedback & Drag/Swipe Gestures:**
  - Optimistic completion with animated progress bar, XP bursts (`+25 XP`), study notes, resource URLs, time-spent tracking, drag-and-drop reordering (`@dnd-kit`), swipe-to-complete / swipe-to-edit gestures, and custom audio playback (`public/sounds/shabas-beta.mp3`) on task & week completion ticks.
- **Topic Quiz Engine (`"Aaj ka topic test karo"` — Offline Bank + Gemini AI):**
  - **Offline Bank (`src/data/quizBank/`):** `18` structured Java topics and `182` MCQs, fuzzy topic search, smart suggestions from today's pending tasks, randomized options/order avoiding recent repeats, keyboard `1–4` / `Enter` shortcuts, pause/resume draft persistence, wrong-answer spaced revision (`1 → 3 → 7 → 14` days), topic mastery analytics, and linked LeetCode `"Practice this now"` recommendations (`src/data/topicToDsa.ts`).
  - **AI Custom Topic Generator (`api/generate-quiz.ts`):** For Java topics outside the bank (e.g. `"Streams API"`, `"Reflection API"`) or via the `"Fresh AI questions"` toggle on bank topics. Calls Google Gemini (`gemini-3.5-flash-lite` default via server-only `GEMINI_MODEL`, `x-goog-api-key` header, `responseJsonSchema`, `thinkingLevel: LOW`) through a Vercel Node serverless endpoint protected by Firebase Admin ID token verification, `OWNER_EMAIL` allowlist, strict CORS, `<topic_data>` prompt-injection isolation, transactional Firestore rate limits (`20/day`, `5/min` per user; `100/day` global), 14-day `quizCache` (capped at 20 per user), `quizReports` issue reporting, Hinglish/English explanations setting, lower daily AI XP cap (`30 XP/day`), and one-tap fallback to nearest offline bank topics.
- **Daily Briefing & Smart Today (`DailyBriefing`, `SmartTodaySection`):** Auto-opens once daily (`lastBriefingDate`) with Hinglish copy, planned hours stepper, **Next Best Action** prioritization (`overdue` → `today_task` → `revisit` → `dsa`), Topic Quiz card, and one-tap **Start Focus**.
- **Focus Mode (Pomodoro):** Lazy-loaded timer (`25/5`, `50/10`, `custom`) with `focused` Mascot mood, draining waterfill timer, Web Audio ambient noise (`Rain`, `Lo-Fi`, `Warm Noise`), Screen Wake Lock API, reload survival via `endTimestamp`, and automatic task time + study log + XP updates.
- **Daily Quests & Bonus Chest:** 3 daily quests resetting at local midnight (including rotating `"Solve 2 A2Z problems"` quest option + `"Quiz done"` optional tick) with an animated `+75 XP` Bonus Chest reward.
- **Striver's A2Z DSA Sheet Tracker (`/roadmap/a2z`, Week/Today/Analytics Integration):**
  - Full structured tracker across all `20` A2Z sections (`84` groups, `474` problems, `10` optional theory items, `15` contest markers), Basic/Core/Pro stickers, `437` verified exact takeUforward `/practice/dsa/<slug>` links + `232` verified direct LeetCode links (main LeetCode icon hidden unless verified/overridden; `"Search on LeetCode (may not match exactly)"` in the `"..."` menu), notes, bookmarks, custom link overrides, alternative solution links (`extraLinks`, up to 5 per official item), 12-week activity heatmap, and 14-day pace estimator.
  - **Custom Problems ("Add my problem"):** Add your own problems from LeetCode, GeeksforGeeks, Coding Ninjas / Code360, Codeforces, CodeChef, HackerRank, HackerEarth, InterviewBit, AtCoder, CSES, SPOJ, Project Euler, NeetCode, GitHub, TUF, or any safe `https://` URL under any A2Z topic (or custom group). Supports single add, bulk paste (`url` or `title | url`, max 30/batch), official & custom duplicate detection, `Mine`/`Official` + platform filters, CSV export, optional progress inclusion (`includeExtrasInProgress`, default OFF: `"13 / 474 + X extra"`), analytics charts, and lazy per-section Firestore sync (`users/{uid}/a2zCustom/{sectionId}`).
  - Optimized for mobile responsiveness (`React.memo` section/row isolation, lazy group mounting, coalesced Firestore writes, unified non-overlapping `FloatingActions` dock) and shared DSA Tracker sync (`Ask` / `Always` / `Never` auto-log modes, duplicate detection by ID/slug/title, safe untick confirmation modal, `"Mark as Stuck"` `[1, 3, 7, 14]`-day spaced revision, reverse tracker sync, `"A2Z This Week"` cards paired with Topic Quiz suggestions, A2Z streak & XP accounting without double counting, and validated JSON backup export/restore).
  - Attribution: *Sheet by takeUforward (Striver). This app is not affiliated with takeUforward or LeetCode.*
- **DSA / LeetCode Tracker (`/dsa`), Practice Finder (`/practice`) & Spaced Revision:** Searchable tracker table (responsive cards on mobile), `[1, 3, 7, 14]`-day **Revise Today** 3D flip-card flashcard deck, autocomplete topic finder over `273+` curated LeetCode problems, `"Next Recommended"` pick, one-tap **Mark Solved** with stamp slam feedback, and CSV export.
- **Streaks & Voice Notifications:** Flame animation scaling with streak length, daily `safe` / `at_risk` / `broken` checks after configurable `warnAfterTime`, worried mascot alerts, 1-hour snooze, Streak Freeze protection (1 token/week), and cached `.mp3` alert playback (`src/lib/audio.ts`).
- **Portfolio Projects (`/projects`), Study Log (`/log`) & Analytics (`/analytics`):** 3 seeded flagship projects + custom CRUD, daily study logger + 24-week GitHub-style activity heatmap, and lazy-loaded Recharts analytics (weekly hours vs target, DSA difficulty split, weak tags, and quiz topic mastery).
- **XP Ranks, Sticker Badges, Stories & Share Cards:** Weighted XP across 7 ranks (`Rookie` → `Grandmaster`), `12` starburst achievement badges (including `Perfect 5` and `Quiz Master`), a 5-slide Sunday **Weekly Wrap-Up Story** deck, and `1080×1350` PNG Share Card export.
- **3D UI, Motion Engine & Real 3D Scenes:** Chunky 3D keycap aesthetic, Light + Neon-Navy Dark themes, 4 Accent Themes (`Hero Red`, `Ocean Blue`, `Forest Green`, `Purple Galaxy`), 4 level-unlocked Byte Mascot outfits, `Fun Level` (`Full` / `Lite` / `Off` with auto hardware + FPS detection), lazy `@react-three/fiber` 3D Hero Emblem, Month Journey Tower, and Trophy Shelf with WebGL error boundary + static SVG fallbacks, plus isolated CSS `sticky` landing sections audited for zero text overlap.
- **Offline-First PWA:** Workbox service worker, `NetworkOnly` `/api/*` bypass, runtime audio/media caching, custom `offline.html`, Android/iOS install prompts, `44×44px` tap targets, and `0px` horizontal overflow from `320px` to `1440px+`.

---

## Screenshots Showcase

> Regenerate app screenshots with `npm run screenshots`, landing QA shots via `npx playwright test tests/landing-layout.spec.ts`, and quiz QA shots via `npx playwright test tests/topic-quiz-q1.spec.ts tests/quiz-ai-q2.spec.ts`.

### Desktop Showcase (`1280 × 800`)

| Landing Page | Dashboard | 24-Week Roadmap |
| :---: | :---: | :---: |
| <img src="docs/screenshots/landing-1280x800.png" alt="Landing Page Desktop" width="280" /> | <img src="docs/screenshots/dashboard-1280x800.png" alt="Dashboard Desktop" width="280" /> | <img src="docs/screenshots/roadmap-1280x800.png" alt="Roadmap Desktop" width="280" /> |
| **DSA Tracker** | **Practice Finder** | **Analytics** |
| <img src="docs/screenshots/dsa-1280x800.png" alt="DSA Tracker Desktop" width="280" /> | <img src="docs/screenshots/practice-1280x800.png" alt="Practice Finder Desktop" width="280" /> | <img src="docs/screenshots/analytics-1280x800.png" alt="Analytics Desktop" width="280" /> |

### Topic Quiz & AI Quiz Generator (`1280 × 800` & `390 × 844`)

| Offline Bank Quiz Result & DSA (`1280×800`) | Custom Topic -> Gemini AI (`1280×800`) | AI Quiz 5/5 Result & DSA (`1280×800`) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/quiz/1280x800/05-result-and-dsa.png" alt="Offline Topic Quiz Result" width="280" /> | <img src="docs/screenshots/quiz-ai/1280x800/01-ai-custom-topic.png" alt="AI Custom Topic Picker" width="280" /> | <img src="docs/screenshots/quiz-ai/1280x800/04-ai-result-and-dsa.png" alt="AI Quiz Result and Linked DSA" width="280" /> |

| Custom Topic AI (`390×844`) | AI Question + Report (`390×844`) | AI 5/5 Result & DSA (`390×844`) | Offline Fallback (`390×844`) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/quiz-ai/390x844/01-ai-custom-topic.png" alt="AI Custom Topic Mobile" width="180" /> | <img src="docs/screenshots/quiz-ai/390x844/03-ai-question-and-report.png" alt="AI Question and Report Mobile" width="180" /> | <img src="docs/screenshots/quiz-ai/390x844/04-ai-result-and-dsa.png" alt="AI Quiz Result Mobile" width="180" /> | <img src="docs/screenshots/quiz-ai/390x844/06-ai-offline-bank-ok.png" alt="Offline AI Fallback Mobile" width="180" /> |

### Mobile App Showcase (`390 × 844`)

| Dashboard | DSA Cards | Practice Finder | Week Checklist |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/dashboard-390x844.png" alt="Dashboard Mobile" width="190" /> | <img src="docs/screenshots/dsa-390x844.png" alt="DSA Mobile" width="190" /> | <img src="docs/screenshots/practice-390x844.png" alt="Practice Finder Mobile" width="190" /> | <img src="docs/screenshots/week-390x844.png" alt="Week Mobile" width="190" /> |

<details>
<summary>View remaining mobile screenshots (Landing, Login, Roadmap, Month, Study Log, Analytics, Resources, Settings)</summary>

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

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| UI Framework | React 18.3 + TypeScript 5.6 (strict) | Component-driven UI with strict type safety |
| Build & Bundling | Vite 6 + `vite-plugin-pwa` (Workbox 2) | Fast HMR, manual chunk splitting, precaching, and service worker |
| Styling & 3D CSS | Tailwind CSS v3.4 + `src/styles/depth.css` | Chunky 3D keycap surfaces, Light/Neon-Navy Dark themes, accent themes |
| Animations & 3D | Framer Motion 11, GSAP 3, Lenis, Three.js / R3F, `canvas-confetti` | Shared Motion Engine (`Full`/`Lite`/`Off`), sticky scroll scenes, lazy 3D Canvas |
| Serverless AI API | Vercel Functions (`@vercel/node`), Google Gemini REST API, `zod` 4, `firebase-admin` 14 | Authenticated AI quiz generation, structured JSON schema, Node `vm` snippet verification |
| State & Data | Zustand 5 + React Contexts | Single-source Firestore store and memoized metric selectors |
| Auth & Database | Firebase 13 (Email/Password Auth + Cloud Firestore) | Owner-restricted auth with multi-tab IndexedDB offline persistence |
| Data Visualization | Recharts 2 + `date-fns` 4 + `@dnd-kit` | Analytics charts, 24-week heatmap, spaced repetition & drag-and-drop |
| Testing & QA | Node `--test`, Playwright, `axe-core`, ESLint 10 (React Compiler) | Unit/security tests, VM snippet verification, overlap & WCAG contrast checks |

---

## System Architecture

> Deeper architectural notes live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  subgraph Browser["Browser or Installed PWA"]
    SW["Workbox Service Worker + Cache Storage"]
    App["React 18 SPA (Pages, Quiz, Motion, 3D)"]
    IDB["Firestore Multi-Tab IndexedDB Cache"]
  end

  subgraph Edge["Vercel Edge + Node Serverless"]
    Host["Static App Hosting (dist/)"]
    Api["/api/generate-quiz (Node Function + VM Sandbox)"]
  end

  subgraph Google["Firebase & Gemini APIs"]
    Auth["Firebase Auth (ID Tokens)"]
    FS["Cloud Firestore (Strict Rules + Admin SDK)"]
    Gemini["Gemini REST API (gemini-3.5-flash-lite)"]
  end

  Host -->|Serves App Shell & Assets| SW
  SW <-->|Offline Shell & Cached MP3s| App
  App -->|POST + Bearer ID Token| Api
  Api -->|Verify Token & Check Quota Transaction| Auth
  Api <-->|Quota Counter users/uid/meta/quizUsage| FS
  Api -->|x-goog-api-key + JSON Schema| Gemini
  App <-->|Real-Time Listeners & Writes| IDB
  IDB <-->|Cloud Sync when Online| FS
```

---

## Frontend Architecture & Data Flow

### Component Hierarchy

```mermaid
flowchart TD
  App["App (ErrorBoundary + MotionProvider + BrowserRouter)"]
  App --> Public["Public Routes (LandingPage, LoginPage, NotFoundPage)"]
  App --> Dev["DEV-Only Routes (StyleGuidePage, MotionLabPage, DebugPage, ResponsiveTestPage)"]
  App --> Protected["ProtectedRoute (Auth Gate + Metrics + Streak + Migration Check)"]

  Protected --> Overlays["Global Overlays (DailyBriefing, TopicQuizModal, FocusModeModal, PracticeFinderModal, WeeklyWrapUpModal, CommandPalette, NotificationPanel, GamificationEffectsLayer, BadgeSyncWatcher)"]
  Protected --> Shell["AppShell (TopNav + QuickAddFab + StreakAlertBanners + Content + BottomTabBar + ToastContainer)"]
  Shell --> Pages["DashboardPage, RoadmapPage, MonthPage, WeekPage, DsaPage, PracticePage, ProjectsPage, LogPage, AnalyticsPage, ResourcesPage, SettingsPage"]
```

### State & Data Flow

```mermaid
flowchart LR
  FS["Firestore Subcollections (weeks, tasks, leetcode, projects, logs, resources, badges, quests, focusSessions, rewards, settings, quizAttempts, quizStats, quizCache, quizReports, meta/quizUsage)"]
  Sync["useRoadmapSync (onSnapshot listeners)"]
  Store["Zustand Store (useRoadmapStore)"]
  Metrics["RoadmapMetricsContext + StreakContext"]
  UI["React Pages & Quiz / Task Components"]
  Writes["Optimistic Hooks (useToggleTask + Audio, useRecordCompletedQuiz, BadgeSyncWatcher)"]

  FS -->|Real-time snapshot| Sync
  Sync -->|Hydrate state| Store
  Store -->|Derived progress, XP & streak stats| Metrics
  Metrics -->|Render UI| UI
  UI -->|User interaction| Writes
  Writes -->|Immediate local update + sound + rollback guard| Store
  Writes -->|Persist mutation| FS
```

---

## Firestore Data Model

> Full field constraints and validation helpers live in [firestore.rules](firestore.rules) and [docs/FIRESTORE_SCHEMA.md](docs/FIRESTORE_SCHEMA.md).

```mermaid
erDiagram
  USERS ||--o{ WEEKS : owns
  USERS ||--o{ TASKS : owns
  USERS ||--o{ LEETCODE : logs
  USERS ||--o{ PROJECTS : tracks
  USERS ||--o{ LOGS : records
  USERS ||--o{ RESOURCES : saves
  USERS ||--o{ BADGES : unlocks
  USERS ||--o{ QUESTS : tracks
  USERS ||--o{ FOCUS_SESSIONS : records
  USERS ||--o{ REWARDS : earns
  USERS ||--o{ SETTINGS : configures
  USERS ||--o{ QUIZ_ATTEMPTS : solves
  USERS ||--o{ QUIZ_STATS : masters
  USERS ||--o{ QUIZ_CACHE : caches_ai
  USERS ||--o{ QUIZ_REPORTS : flags_ai
  USERS ||--o{ META : tracks_migration_and_quota
  WEEKS ||--o{ TASKS : groups

  USERS {
    string uid PK
    string displayName
    string email
    number roadmapVersion
    string startDate
    number dailyTargetHours
    string theme
    string lastBriefingDate
  }
  TASKS {
    string id PK
    string weekId FK
    string title
    string type
    string track
    number estMinutes
    boolean done
    boolean legacy
  }
  QUIZ_ATTEMPTS {
    string id PK
    string language
    string topicId
    number score
    number xpEarned
    string source
  }
  QUIZ_STATS {
    string topicId PK
    number bestScore
    number attempts
    string masteryLevel
    list recentQuestionIds
    list wrongQuestionIds
  }
  QUIZ_CACHE {
    string cacheKey PK
    string language
    string topic
    string difficulty
    list questions
    list dsaTopics
    string expiresAt
  }
  QUIZ_REPORTS {
    string id PK
    string questionHash
    string language
    string reason
    string createdAt
  }
  META {
    string id PK
    string dateKey
    number dailyCount
    number dailyLimit
    string status
  }
```

---

## Core Application Flowcharts

### (a) Topic Quiz (Offline Bank + Gemini AI) Flow

```mermaid
flowchart TD
  Open["Open Topic Quiz (Today Card / Daily Briefing)"] --> Topic["Search Java Topic or Toggle Fresh AI"]
  Topic -->|"Strong Bank Match (Fresh OFF)"| BankPick["Select Difficulty -> 5 Offline MCQs"]
  Topic -->|"Custom / Unlisted Topic or Fresh ON"| CacheCheck{"14-Day QuizCache Hit (Fresh OFF)?"}
  CacheCheck -->|Yes| RunQuiz["Launch 5 MCQs Immediately (0 API calls)"]
  CacheCheck -->|No| ApiCall["POST /api/generate-quiz (Firebase ID Token)"]
  ApiCall -->|"401 / 429 / 503 / Offline"| Fallback["Show Friendly Error + One-Tap Nearest Bank Fallback"]
  ApiCall -->|"200 Verified"| CacheWrite["Write quizCache (max 20) + Run 5 MCQs"]
  BankPick --> RunQuiz
  CacheWrite --> RunQuiz
  RunQuiz --> Answer["Answer 1-5 (Shortcuts, Report AI Q, Pause Draft)"]
  Answer --> Result["Score + XP (30 AI Cap / 60 Bank Cap) + Linked LeetCode DSA Cards"]
```

### (b) Login, First-Time Seeding & v3 Cleanup Migration Flow

```mermaid
flowchart TD
  Open["User Opens /login"] --> Submit["Submit Email & Password"]
  Submit --> AuthCheck{"Firebase Auth Valid?"}
  AuthCheck -->|No| ErrorAudio["Play Wrong-Password Sound + Toast Error"]
  AuthCheck -->|Yes| ProfileCheck{"users/uid Profile Exists?"}
  ProfileCheck -->|No| CreateProfile["Create Default UserProfile (roadmapVersion: 3)"]
  ProfileCheck -->|Yes| VersionCheck{"roadmapVersion < 3?"}
  CreateProfile --> SeedBatch["Batch Seed 24 Weeks, 142 Tasks (v3), Projects, Resources"]
  VersionCheck -->|Yes| MigrationModal["Show Update Modal + JSON Backup + Safe Remove JS"]
  VersionCheck -->|No| Subscribe["Attach Real-Time Listeners"]
  SeedBatch --> Subscribe
  MigrationModal --> Subscribe
  Subscribe --> Dashboard["Navigate to Dashboard"]
```

### (c) Task Completion → Audio Feedback → Progress → XP & Badges

```mermaid
flowchart TD
  Tick["User Checks Roadmap Task"] --> Sound["Play nuagghhhh-scream_H3TDo14.mp3 (AudioBuffer / HTMLAudio)"]
  Sound --> Optimistic["Update Zustand Task Immediately + +25 XP Burst"]
  Optimistic --> Rollup["RoadmapMetricsContext Recalculates Track, Week & Overall %"]
  Rollup --> Milestone{"Week or Month 100% Done?"}
  Milestone -->|Week Complete| WeekConfetti["Trigger Week Confetti + Milestone Haptic"]
  Milestone -->|Month Complete| MonthFireworks["Trigger Fireworks + Mascot Celebration"]
  Milestone -->|Single Task| SaveDoc["Persist done & completedAt to Firestore"]
  WeekConfetti --> SaveDoc
  MonthFireworks --> SaveDoc
  SaveDoc --> Badges["BadgeSyncWatcher Evaluates 12 Badges -> Write users/uid/badges"]
```

---

## Sequence Diagrams

### AI Quiz Generation Security & Sandbox Flow

```mermaid
sequenceDiagram
  actor User
  participant Modal as TopicQuizModal
  participant Client as aiQuizClient.ts
  participant API as /api/generate-quiz
  participant Admin as Firebase Admin SDK
  participant Gemini as Gemini 3.5 Flash Lite
  participant VM as Node vm Sandbox

  User->>Modal: Type "Streams API" -> Generate with AI
  Modal->>Client: fetchGeneratedAiQuiz({ language, topic, difficulty })
  Client->>API: POST Authorization: Bearer <Firebase ID Token>
  API->>Admin: verifyIdToken(token) + check OWNER_EMAIL
  API->>Admin: Firestore transaction consumeQuizQuota(uid)
  API->>Gemini: generateContent (x-goog-api-key, responseJsonSchema, thinkingLevel: LOW)
  Gemini-->>API: Structured JSON (5 questions + dsaTopics)
  API->>API: Validate Zod schema & snippet safety
  API-->>Client: Verified questions + allowlisted dsaTopics + usage
  Client-->>Modal: Cache 14d in users/{uid}/quizCache & start quiz
```

---

## Routes

| Path | Component | Description | Auth Required |
| --- | --- | --- | --- |
| `/` | `HomeGate` | Public `LandingPage` when signed out; `DashboardPage` when signed in or installed PWA | Adaptive |
| `/app`, `/dashboard` | `HomeGate` (`appEntry`) | Standalone PWA entry route redirecting to Dashboard or Login | Adaptive |
| `/login` | `LoginPage` | Email/Password sign-in, password reset, and auth audio feedback | Public |
| `/roadmap` | `RoadmapPage` | 6-month, 24-week roadmap overview, 3D Month Tower, and Pour Tube | Protected |
| `/month/:n` | `MonthPage` | Month `1–6` summary, highlights, and 4-week breakdown | Protected |
| `/week/:n` | `WeekPage` | Week `1–24` checklist, track filters (`All/Java/DSA`), notes, and Week Cup | Protected |
| `/dsa` | `DsaPage` | Full LeetCode/DSA tracker, **Revise Today** flashcards, Revisit queue, CSV export | Protected |
| `/practice` | `PracticePage` | Curated topic-based LeetCode Practice Finder | Protected |
| `/projects` | `ProjectsPage` | Portfolio projects & milestone tracker | Protected |
| `/log` | `LogPage` | Daily study logger, streaks, and 24-week heatmap | Protected |
| `/analytics` | `AnalyticsPage` | Interactive Recharts analytics, Trophy Shelf, and Topic Quiz mastery | Protected |
| `/resources` | `ResourcesPage` | Categorized learning links & custom resource manager | Protected |
| `/settings` | `SettingsPage` | Theme, Accent Theme, Mascot Outfit, Fun Level, AI Explanation Tone, SFX & Backup | Protected |
| `/styleguide`, `/motion-lab`, `/debug`, `/responsive-test` | DEV-only tools | Living 3D styleguide, animation/FPS lab, seed inspector, viewport tester (`import.meta.env.DEV` only) | DEV Only |
| `*` | `NotFoundPage` | Custom 404 screen with `"Byte"` mascot and return CTA | Public |

---

## 6-Month / 24-Week Roadmap Overview

| Month | Weeks | Theme | Key Focus Areas | Target Milestones |
| :---: | :---: | --- | --- | --- |
| **Month 1** | W1–W4 | Programming Foundation | Java OOP, Big-O, Arrays & Strings | 25–30 DSA Qs, 15–20 Java programs |
| **Month 2** | W5–W8 | DSA + React + Python | Linked List, Stack/Queue, Binary Search, Trees, React, Python | 50–65 DSA Qs, 1 React project |
| **Month 3** | W9–W12 | AI & ML Foundation | NumPy, Pandas, Statistics, Supervised/Unsupervised ML | 1 ML project |
| **Month 4** | W13–W16 | Practical Machine Learning | Regression, Trees/RF, Clustering, KNN, FastAPI | 2 ML projects, 120+ DSA Qs |
| **Month 5** | W17–W20 | Generative AI & LLM | Transformers, LLMs, Embeddings, Vector DB, RAG, Prompting | 1 RAG project |
| **Month 6** | W21–W24 | AI Agents + Deployment | AI Agents, Tool Calling, Multi-Step Workflows, Docker | 1 deployed AI app, portfolio ready |

---

## Getting Started (Local + Vercel + Firebase)

### Prerequisites

- **Node.js** `>= 20` (`22` recommended) and `npm`
- A **Firebase Project** (Spark free tier works cleanly)
- **Vercel CLI** (`npm i -g vercel`) if running `/api/generate-quiz` locally with `vercel dev`
- **Google AI Studio API Key** ([create at AI Studio](https://aistudio.google.com/apikey)) for live AI topic quizzes (offline bank quizzes work with zero API key!)
- Optional: **Firebase CLI** (`npm i -g firebase-tools`) + JDK for running `npm run test:rules` and deploying `firestore.rules`

### 1. Clone & Install

```bash
git clone https://github.com/adityarajgupta154/AadiToDo.git
cd AadiToDo
npm install
```

### 2. Firebase Project & Security Rules Setup

1. Create a project in [Firebase Console](https://console.firebase.google.com/), enable **Email/Password Authentication**, and add your user account.
2. Under **Authentication → Settings → Authorized domains**, whitelist `localhost`, `127.0.0.1`, and your Vercel production domain.
3. Create **Cloud Firestore** (production mode) and verify `ownerEmail()` inside [firestore.rules](firestore.rules) matches your account email.
4. **Deploy Firestore rules BEFORE publishing app updates** so clients can write `quizCache`, `quizReports`, `quests`, `focusSessions`, `rewards`, and `settings`:
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```

### 3. Configure Environment Variables

Copy [.env.example](.env.example) into `.env` (for Vite client config) and `.env.local` (for `vercel dev` server-only secrets — both are gitignored):

| Variable | Scope | Description |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Client (`.env`) | Public Firebase Web SDK config |
| `VITE_ALLOWED_EMAIL` | Client (`.env`) | Optional sign-in email allowlist hint |
| `GEMINI_API_KEY` | **Server only** (`.env.local` / Vercel) | Google AI Studio Gemini API key — **never prefix `VITE_`** |
| `GEMINI_MODEL` | Server only | Model ID override (defaults to `gemini-3.5-flash-lite`) |
| `OWNER_EMAIL` | Server only | Firebase Auth owner email allowed to call `/api/generate-quiz` |
| `ALLOWED_ORIGIN` | Server only | Comma-separated production CORS origins (e.g. `https://your-app.vercel.app`) |
| `FIREBASE_SERVICE_ACCOUNT` or (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) | **Server only** | Firebase Admin credentials for verifying ID tokens & Firestore quota transactions |
| `QUIZ_USER_DAILY_LIMIT`, `QUIZ_USER_MINUTE_LIMIT`, `QUIZ_GLOBAL_DAILY_LIMIT` | Server only | Optional quota caps (defaults: `20`, `5`, `100`) |

### 4. Run Locally, Build & Deploy

```bash
npm run dev       # Frontend only (offline quiz bank + Firebase)
vercel dev        # Full stack locally (Vite frontend + /api/generate-quiz serverless function)
npm run check     # ESLint + Quiz Bank Validator + tsc + Production Build
vercel --prod     # Deploy frontend + /api serverless function to Vercel
```

---

## PWA & Mobile Installation

- **Android (Chrome / Edge):** Tap the in-app **Install App** prompt (`beforeinstallprompt`) or browser menu → **Install app**.
- **iPhone / iPad (Safari):** Tap **Share** (`↑`) → **Add to Home Screen**. Standalone mode (`display: standalone`) skips the marketing landing page via `HomeGate` / `useAppMode()`, disables automatic scroll-hijacking inside overlays, and caches core shell assets + `/sounds/*.mp3` + offline quiz bank seamlessly.

---

## Project Structure

```text
├── .github/workflows/ci.yml      # GitHub Actions CI (lint, validate:quiz, typecheck, build, unit & security tests)
├── api/
│   ├── _lib/                     # firebaseAdmin.ts, rateLimiter.ts, sandboxVerify.ts, quizGenerator.ts
│   └── generate-quiz.ts          # Vercel Node serverless endpoint for Gemini AI MCQs
├── docs/
│   ├── ARCHITECTURE.md           # System, state-sync, motion, and PWA architecture notes
│   ├── FIRESTORE_SCHEMA.md       # Complete Firestore collections, fields, and rules constraints
│   └── screenshots/              # Desktop, mobile, landing QA, quiz & AI quiz screenshots
├── public/
│   ├── icons/, splash/, images/  # PWA icons, iOS splash PNGs, 3D hero artwork
│   ├── sounds/                   # Alert, praise, auth, and task-tick MP3 clips (incl. nuagghhhh-scream_H3TDo14.mp3)
│   ├── manifest.webmanifest      # Web App Manifest
│   └── offline.html              # Offline navigation fallback
├── scripts/
│   ├── validateProblems.mjs      # Verifies curated LeetCode dataset integrity
│   └── validateQuizBank.mjs      # Validates all 182 Java quiz MCQs & DSA mappings
├── src/
│   ├── components/               # UI primitives (3D keys, Mascot, PourScroll, 3D scenes, charts, quests)
│   ├── contexts/                 # RoadmapMetricsContext and StreakContext
│   ├── data/                     # 24-week roadmap seed, v1 migration map, quizBank/ (38 topics), topicToDsa.ts, 273+ DSA Qs
│   ├── features/                 # Feature-sliced routes & modals (quiz, focus, briefing, migration, analytics, etc.)
│   ├── hooks/                    # Auth, Firestore sync, task completion audio, AI quiz storage, PWA install
│   ├── lib/                      # Firebase init, Firestore service, audio engine, soundPack, aiQuizClient, shareCardPng
│   ├── motion/                   # MotionProvider (Fun Level), variants, Reveal/Stagger/PushStack/PourScroll/WaterfillLogo
│   ├── store/                    # Zustand stores (useRoadmapStore, useGamificationFeedbackStore)
│   ├── styles/                   # Tailwind CSS + depth.css 3D toy surface tokens
│   ├── types/                    # Strict TypeScript document & quiz schemas
│   └── utils/                    # Progress math, gamification, streaks, aiQuizShared, topicQuiz
├── tests/                        # Node unit & security tests + Playwright layout, migration & quiz E2E suites
├── firestore.rules               # Strict owner-only Firestore rules (+ read-only meta/quizUsage)
├── vercel.json                   # Vercel SPA rewrites excluding /api/* + serverless timeout
└── vite.config.ts                # Vite + Workbox PWA precache (NetworkOnly /api/*) & chunk splitting
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with local `/sounds/*.mp3` support |
| `npm run build` | Compile TypeScript (`tsc -b`) and build production `dist/` + service worker |
| `npm run lint` | Run ESLint (React Hooks Compiler, TypeScript, and `api/` Node rules) |
| `npm run typecheck` | Run `tsc --noEmit` strict type check |
| `npm run validate:quiz` | Validate Java quiz schema, topic counts & DSA mappings (`scripts/validateQuizBank.mjs`) |
| `npm run a2z:parse` | Parse `docs/a2z-structure.txt` into `src/data/a2z/sheet.ts` (`scripts/parseA2z.mjs`) |
| `npm run a2z:verify` | Verify mapped LeetCode slugs via GraphQL & update `scripts/a2z-link-report.json` (`scripts/verifyA2zLinks.mjs`) |
| `npm run a2z:tuf` | Discover & verify exact `takeuforward.org/practice/dsa/<slug>` links via sitemap + throttled checks (`scripts/verifyTufLinks.mjs`) |
| `npm run check:a2z` | Verify A2Z dataset integrity & host-allowlist safety (`scripts/checkA2zIntegrity.mjs`) |
| `npm run test:a2z` | Unit test A2Z progress, pace, filters, week mapping quotas & tracker sync dedupe (`tests/a2zSheet.test.mjs`) |
| `npm run check` | Run `lint`, `validate:quiz`, `check:a2z`, `typecheck`, `build`, and `check:budgets` sequentially |
| `npm run check:budgets` | Verify gzipped login/app-shell/lazy chunk budgets and SW precache `< 1.5 MB` (`scripts/checkPerfBudgets.mjs`) |
| `npm run test:audio` | Unit test auth audio mapping, config, and `nuagghhhh-scream_H3TDo14.mp3` task sound wiring |
| `npm run test:import` | Unit test resumable JSON backup validation & chunked import plan |
| `npm run test:install` | Unit test PWA install prompt state & 3-day dismiss TTL |
| `npm run test:migration` | Unit test safe v3 JavaScript-removal migration, streak preservation & resume |
| `npm run test:metrics` | Unit test `RoadmapMetricsProvider` & `StreakProvider` |
| `npm run test:motion` | Unit test Motion Engine Fun Level detection & static fallbacks |
| `npm run test:quiz` | Unit test quiz fuzzy search, selection, XP caps (`60` bank / `30` AI), cache keys & DSA links |
| `npm run test:quiz-ai` | Unit & security test `/api/generate-quiz`, Node `vm` sandbox, quota limiter, AND scan `dist/` for leaked API keys |
| `node --experimental-strip-types --test tests/gamification.test.mjs` | Unit test 7 XP level tiers (`Rookie` → `Grandmaster`) & 12 badges |
| `node --test tests/gamificationU5.test.mjs` | Unit test weighted DSA XP, quests, streak freeze & spaced revision |
| `npm run validate:problems` | Live-check LeetCode problem slugs (`scripts/validateProblems.mjs`) |
| `npm run test:rules` | Run `tests/firestore.rules.test.mjs` in Firebase Firestore Emulator (requires JDK) |
| `npm run test:mobile` / `npm run screenshots` | Run Playwright overflow/contrast/leak checks & regenerate `docs/screenshots/` |

---

## Security Notes

- **Zero Server Secrets in Client or Repo:** `GEMINI_API_KEY` and Firebase Admin service-account credentials are strictly server-only (`process.env`). `.env`, `.env.local`, `.vercel/`, and `*service-account*.json` are git-ignored; `tests/aiQuizServer.test.mjs` scans every built file in `dist/` to fail builds if `GEMINI_API_KEY`, `AQ.*`, unexpected `AIza*`, or private keys appear.
- **Authenticated AI Access + Safety:** `/api/generate-quiz` verifies Firebase ID tokens, enforces `OWNER_EMAIL`, caps request bodies (`16 KB`), restricts CORS origins, wraps untrusted topics inside `<topic_data>`, validates responses with Zod, and blocks unsafe code snippets.
- **Database Enforcement:** [firestore.rules](firestore.rules) enforces `isOwner(uid)` and strict field schemas across all user subcollections while keeping `users/{uid}/meta/quizUsage` read-only from clients (only the Firebase Admin SDK writes quota counters).

---

## Performance & Accessibility

- **Bundle Splitting, Smart Prefetching & PWA Precache Hygiene (Task P3):**
  - Enforced automated build budgets (`npm run check:budgets`): `/login` critical JS **`97.64 KB` gzip** (`< 150 KB`), App Shell + Dashboard **`220.69 KB` gzip** (`< 250 KB`), lazy chunks `<= 200 KB` gzip (explicit `three-vendor` allowlist), and Workbox precache **`16` entries / `537.4 KB`** (`512.32 KB` across `13` matched manifest files, `< 1.5 MB`) with `StaleWhileRevalidate` runtime caching for route chunks and connection-aware idle/hover prefetching (`src/utils/prefetchRoutes.ts`).
  - Split the `394`-question Quiz Bank into `38` lazy per-topic `.json` chunks (`src/data/quizBank/loader.ts` with `preloadAllQuizTopics` on modal open), deferred secondary Firestore listeners (`450ms` post-paint), replaced `framer-motion` `whileInView` / `layoutId` / `domMax` scroll projection overhead (`0 ms` `measureScroll`) with pooled `IntersectionObserver` + `domAnimation`, deferred `detectWebGLSupport()` into idle mount (`LazyThreeGate`), rewrote `RoadmapTubePour` to GPU `scaleY`, consolidated periodic intervals onto a single visibility-paused `1 Hz` scheduler (`src/lib/scheduler.ts`), added an Adaptive FPS monitor (`MotionProvider` auto-tunes `Auto Full -> Lite` if sustained scroll drops below `40 FPS`), and added an inline `< 2 KB` HTML splash + stage-driven `WaterfillLogo` boot screen + slim `150ms`-delayed top `RouteProgressBar` + layout-preserving route skeletons (`RouteSkeletonFallback`). See [`docs/perf/PERF-REPORT.md`](docs/perf/PERF-REPORT.md) and [`docs/perf/BUDGETS.md`](docs/perf/BUDGETS.md).
- **Mobile & Motion Ergonomics:** `44×44px`+ touch targets (`52px` quiz option rows), `16px+` mobile inputs, safe-area padding, `content-visibility: auto` on long lists (`> 40` rows), WCAG AA contrast checks (`axe-core`), `aria-live` quiz & boot announcements, and clean static fallbacks under `prefers-reduced-motion` or `Lite` / `Off` Animation Levels.

---

## Future Roadmap

- [x] Spaced-repetition (`[1, 3, 7, 14]`-day flip cards) for **Revisit** DSA problems & wrong quiz answers
- [x] Built-in Topic Quiz Bank (`394` MCQs) + secure Gemini AI Custom Topic Quiz Generator
- [ ] WhatsApp / Telegram daily streak reminders (Firebase Cloud Functions + webhook scheduler)
- [ ] Optional Android native wrapper (`Capacitor`) for native alarm scheduling & home-screen widgets

---

## Contributing, License & Acknowledgements

- **Contributing:** Proprietary project — no external contributions or forks for reuse without prior written permission. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.
- **License:** Proprietary — All Rights Reserved. Copyright (c) 2026 Aditya Raj. See [LICENSE](LICENSE) and [https://aadi-to-do.vercel.app/developed](https://aadi-to-do.vercel.app/developed).
- **Acknowledgements:** Inspired by **Striver**, **NeetCode**, and **LeetCode**; icons by [Lucide](https://lucide.dev/); typography by Google Fonts (`Baloo 2`, `Bangers`, `Caveat`, `Inter`); AI topic quiz generation powered by Google Gemini (`gemini-3.5-flash-lite`).
- **Disclaimer:** Sheet by takeUforward (Striver). Independent educational study tracker — not affiliated with, endorsed by, or sponsored by takeUforward, LeetCode, Google, Marvel Entertainment, or The Walt Disney Company.

---

## Author

**Aditya Raj Gupta**

- GitHub: [@adityarajgupta154](https://github.com/adityarajgupta154)
- Repository: [AadiToDo](https://github.com/adityarajgupta154/AadiToDo)

<!-- (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed | Ownership-Token: AR-P3CKTZAXLT -->
