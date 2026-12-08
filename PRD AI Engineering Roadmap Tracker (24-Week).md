# PRD: AI Engineering Roadmap Tracker

**Product:** 24-Week Career Roadmap Tracker (web app) **Owner:** Solo developer (B.Tech CSE student) **Build tool:** Antigravity AI agent, executed task by task (see Section 14) **Version:** 1.0

---

## 1. Overview

A personal web app that turns a 6-month, 24-week career roadmap ("AI Engineering & Applied AI") into an interactive progress tracker. The user ticks off topics as they finish them, logs LeetCode questions with details, tracks projects, logs study hours, and sees progress, streaks and weak areas. Data is stored in Firebase. The visual theme must closely match the reference roadmap image (Avengers / Iron Man inspired, red-gold-blue colourful cards, rounded pastel UI).

**Reference image:** The user attaches the roadmap image to the agent. The agent MUST study it and replicate its layout language, colours, card style, icons and tone (see Section 8).

## 2. Goals and Non-Goals

**Goals**

- Make the 24-week plan actionable: every topic is a tickable task with deadline and status.
- Track LeetCode/DSA practice in detail (which question, difficulty, tag, attempts, notes, status).
- Show motivating progress: bars, streaks, heatmap, month targets.
- Persist everything in Firebase so progress syncs across devices.
- Look polished and match the reference image theme.

**Non-Goals (v1)**

- No multi-user social features, leaderboards or sharing.
- No native mobile app (responsive web only; installable PWA is a stretch).
- No automatic LeetCode API sync (manual entry in v1).
- No AI chat features in v1.

## 3. Target User

Single primary user: a B.Tech CSE student targeting a high-package AI Engineer / Software Engineer role. Studies 3-4 hours daily using Java, Python, JavaScript, React, DSA, ML, LLM, RAG, FastAPI. Needs consistency, accountability and revision reminders. Uses both phone and laptop.

## 4. Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS (custom theme tokens from Section 8) |
| Routing | React Router |
| State | Zustand (or React Context) + Firestore real-time listeners |
| Backend | Firebase Auth (Google sign-in), Firestore, Hosting |
| Charts | Recharts |
| Animation | Framer Motion (subtle) |
| Icons | lucide-react (+ emoji for month icons) |
| Dates | date-fns |

Secrets must live in `.env` (VITE\_FIREBASE\_\*). Provide `.env.example`. Never commit real keys.

## 5. Roadmap Content (Seed Data)

Store as `src/data/roadmap.ts`. Six months, four weeks each. Each week has a theme, task list, and optional DSA question target. The user can edit/add/delete tasks later (Section 6.9).

### Month 1: Programming Foundation (Weeks 1-4) | Colour: Red

Target: 25-30 DSA Qs, 15-20 Java programs

- **W1:** Java basics (variables, data types, operators), conditionals, loops, 5 Java programs
- **W2:** Java methods, arrays, strings; DSA arrays basics; 5 Java programs
- **W3:** Java OOP (classes, objects, inheritance, polymorphism, encapsulation, abstraction), 5 programs; DSA strings
- **W4:** Time and space complexity (Big-O); JavaScript basics (ES6, DOM); revision + mock test

### Month 2: DSA + Web Dev + Python (Weeks 5-8) | Colour: Gold/Orange

Target: 50-65 DSA Qs, 1 React project

- **W5:** Linked List; Python basics (syntax, data structures)
- **W6:** Stack, Queue; React components and props
- **W7:** Binary Search; Python functions, OOP, file handling; React state
- **W8:** Trees (traversals, BST); React hooks (useState, useEffect); build 1 React project

### Month 3: AI & ML Foundation (Weeks 9-12) | Colour: Blue

Target: 1 ML project

- **W9:** NumPy
- **W10:** Pandas
- **W11:** Statistics and ML basics
- **W12:** Supervised vs unsupervised learning; data visualization; build 1 ML project

### Month 4: Practical Machine Learning (Weeks 13-16) | Colour: Purple

Target: 2 ML projects, 120+ DSA Qs (cumulative)

- **W13:** Regression
- **W14:** Classification; Decision Trees
- **W15:** Random Forest; Clustering; KNN
- **W16:** FastAPI; build 2nd ML project (serve model via API)

### Month 5: Generative AI & LLM (Weeks 17-20) | Colour: Green

Target: 1 RAG project

- **W17:** Transformers, LLMs
- **W18:** Embeddings, Vector DB
- **W19:** RAG pipeline
- **W20:** Prompt engineering; build RAG project

### Month 6: AI Agents + Deployment (Weeks 21-24) | Colour: Cyan

Target: 1 deployed AI app, portfolio ready

- **W21:** AI agents, tool calling
- **W22:** Multi-step workflows
- **W23:** Docker and deployment
- **W24:** Final project, portfolio polish

Every week also gets recurring DSA practice tasks following the weekly timetable (Section 5.1). Generate 5-10 concrete tasks per week (topic to study, practice items, mini-build, revision). Each task: `id, weekId, title, type (study | practice | build | revise), estMinutes`.

### 5.1 Weekly Timetable (3-4 hrs/day)

| Day | Focus | Hours |
| --- | --- | --- |
| Mon | Java + DSA + Web Dev | 3.5 |
| Tue | DSA + Python | 3.5 |
| Wed | React + Projects | 3.5 |
| Thu | DSA + ML | 3.5 |
| Fri | AI / LLM + Dev | 3.5 |
| Sat | Practice + Project | 3.5 |
| Sun | Revision + Mock Test | 3 |

### 5.2 Static Content Blocks (from image)

- **Key Projects:** (1) AI Document Assistant (RAG + LLM), (2) Intelligent Recommendation System, (3) AI-Powered Dashboard (Full Stack + AI)
- **Learning Resources:** Java + DSA: Striver A2Z, LeetCode. Web Dev: MDN, React Docs. Python + ML: Kaggle, Google ML. Generative AI: Hugging Face, LangChain. DevOps: Docker, AWS. System Design: Scaler, GFG.
- **Important Rules:** 1. Consistency > Everything 2. Practice, don't just watch 3. Build real projects 4. Revise regularly 5. Learn with AI, not copy
- **Header texts:** "Dream Big... Build Better... Achieve More...", "Learn · Build · Innovate · Get Placed", footer banner "Consistent Effort Today = A Dream Career Tomorrow"
- **Goal strip:** Goal: High-Package Job (Top Product Company). Direction: AI Engineer + Software Engineer (with DSA strong). Tech stack: Java, Python, JavaScript, React, DSA, ML, LLM, RAG, FastAPI. Long-term vision: Work on cutting-edge AI products.

## 6. Functional Requirements

### 6.1 Authentication

- Google sign-in via Firebase Auth. Protected routes. Logout.
- On first login, seed the user's roadmap tasks into Firestore (idempotent, only if empty).

### 6.2 Dashboard (Home)

- Hero header styled like the image (title, tagline, quote).
- Goal strip with 4 cards (Goal, Career Direction, Tech Stack, Vision).
- Overall progress ring (% tasks done), current week highlight (computed from the user's start date), today's timetable focus, streak counter, total study hours, DSA solved count.
- Six month cards in a row (scrollable on mobile), each with colour theme, icon, weeks, theme, progress bar, and target text. Clicking opens that month.
- "Today's tasks" quick list with tick boxes.
- Footer motivational banner.

### 6.3 Roadmap / Month View

- Lists 4 weeks of the month as expandable cards with week progress bar, date range, status chip (Upcoming / In Progress / Done / Late).
- Month target tracker (e.g. "DSA: 18/30", "Projects: 0/1").

### 6.4 Week Detail Page

- Week title, date range (derived from start date + week index), deadline, status.
- Task list with checkbox, type badge, estimated time, notes icon.
- Ticking sets `done=true` and `completedAt=serverTimestamp`; unticking clears it. Optimistic UI, with Firestore sync.
- Per-task: note ("What I studied"), time spent (minutes), resource link.
- Week-level: LeetCode questions solved this week (linked list), week reflection note, "Mark week complete" action (only enabled when all tasks are done, or with confirm).
- Late rule: if today > week end date and tasks pending, show red "Late" tag.

### 6.5 LeetCode / DSA Tracker

Page with table + add/edit modal. Fields:

| Field | Type |
| --- | --- |
| title | string (required) |
| link | URL (LeetCode link) |
| number | optional LeetCode number |
| difficulty | Easy / Medium / Hard |
| topicTags | multi-select (Array, String, Hash Map, Linked List, Stack, Queue, Binary Search, Tree, Graph, DP, Recursion, Greedy, Heap, etc.) |
| status | Solved / Revisit / Stuck |
| attempts | number |
| timeTakenMin | number |
| approachNotes | text (markdown allowed) |
| complexity | time/space string |
| weekId | link to roadmap week (default current week) |
| solvedAt | date (default today) |

Features: filters (difficulty, tag, status, week, month), search, sort, bulk status change, "Revisit" queue, counters vs month targets (25-30, 50-65, 120+), duplicate title warning, CSV export.

### 6.6 Projects Section

- Three predefined key projects plus custom ones. Fields: name, description, tech used, GitHub link, live link, status (Not Started / In Progress / Done), milestones (checklist), related month.
- Progress bar from milestones; cards styled in the image's numbered gold-circle style.

### 6.7 Study Log and Streaks

- Daily log: date, hours studied, focus area (default from timetable), topics done (auto-pulled from tasks ticked that day), mood/energy (optional), note.
- Quick "Log today" widget on dashboard.
- Streak: consecutive days with at least one task ticked, question logged or hours logged. Show current and longest streak.
- GitHub-style heatmap of activity for 24 weeks.

### 6.8 Analytics Page

- Weekly study hours bar chart vs 3.5 hr/day target.
- DSA solved over time (line), difficulty split (donut), tag-wise strength and weak topics (tags with most Stuck/Revisit).
- Month-wise completion bars.

### 6.9 Customisation

- Add, edit, delete, reorder tasks and weeks. Reset-to-default option.
- Settings: roadmap start date (drives all deadlines), daily hour target, theme (light default, dark optional), export/import all data as JSON.

### 6.10 Resources and Rules

- Resources page with grouped cards (from 5.2), add custom links.
- "Important Rules" card and weekly timetable card on dashboard or sidebar.

### 6.11 Revision Reminders (v1 in-app)

- Sunday banner: "Revision day" listing Revisit/Stuck questions and last week's weak tasks.
- Optional browser notification permission (stretch).

## 7. Pages and Navigation

`/login`, `/` (Dashboard), `/roadmap`, `/month/:n`, `/week/:n`, `/dsa`, `/projects`, `/log`, `/analytics`, `/resources`, `/settings`.

Desktop: top bar with logo + horizontal nav (like a poster header). Mobile: bottom tab bar (Home, Roadmap, DSA, Projects, More).

## 8. Design System (must match reference image)

The agent must visually analyse the attached image and mirror it.

**Overall feel:** Avengers / Iron Man poster. Light pinkish-white background with soft red diagonal streaks in corners and a faint Iron Man silhouette in the top-right hero area. Clean, colourful, rounded cards with soft shadows.

**Colour tokens**

- Primary red `#D7263D` (deep red `#B3122A`), used for title "AI", ribbons, month 1
- Gold `#F5B301` accents, trophy/number circles
- Month 1 Red gradient: `#E53950 to #B3122A`, tint `#FDECEE`
- Month 2 Gold: `#FFC83D to #F59E0B`, tint `#FFF6DD`
- Month 3 Blue: `#6EA8FE to #3B82F6`, tint `#E6F0FF`
- Month 4 Purple: `#A78BFA to #7C3AED`, tint `#F0EBFF`
- Month 5 Green: `#86D18B to #34A853`, tint `#E8F7E9`
- Month 6 Cyan: `#7DD3E8 to #22B8CF`, tint `#E3F8FC`
- Background: `#FFF5F5` to `#FFFFFF` gradient; text `#1F2430`; muted `#6B7280`

**Typography:** Bold italic heavy display font for the title (e.g. Poppins/Montserrat ExtraBold Italic), "AI" in red. Handwritten script font (e.g. Caveat) for "Dream Big... Build Better... Achieve More...". Inter/Poppins for body.

**Components**

- Month cards: gradient header with icon, "Month N (Weeks a-b)", theme label pill, white-tinted body with coloured checkmark circles, bottom "Target" box with target icon. Arrows between cards on desktop.
- Red ribbon banner with Avengers-style "A" badge: "6 Months Roadmap (24 Weeks) - Step by Step Plan".
- Bottom info cards with icon headers (calendar, checklist, book, bulb), thin red border, rounded 16-20px.
- Progress bars: gradient (yellow to blue/green) with grey track.
- Numbered gold circles for projects. Slanted red `///` decorators beside the tagline. Header dashes with red dots flanking the title.
- Footer: red slanted banner "Consistent Effort Today = A Dream Career Tomorrow" with Avengers logo mark.
- Border radius 16-24px, soft shadow `0 6px 20px rgba(0,0,0,0.08)`, subtle hover lift, tick animation (pop + confetti on week completion).

**Assets:** Use SVG/emoji placeholders for icons (laptop, Python snake, brain, chart, AI swirl, robot) and note where the user can drop real images in `/src/assets`. Do not copy copyrighted Marvel logos directly; use a stylised generic "A" badge.

**Responsive:** mobile first; month cards become horizontal snap-scroll; tables become cards on small screens.

## 9. Data Model (Firestore)

```
users/{uid}
  displayName, email, startDate, dailyTargetHours, createdAt, theme
users/{uid}/weeks/{weekId}        // w1..w24
  index, month, title, theme, startDate, endDate, status, reflection
users/{uid}/tasks/{taskId}
  weekId, title, type, estMinutes, order, done, completedAt,
  notes, timeSpentMin, resourceLink
users/{uid}/leetcode/{qId}
  title, link, number, difficulty, topicTags[], status, attempts,
  timeTakenMin, approachNotes, complexity, weekId, solvedAt, createdAt
users/{uid}/projects/{pId}
  name, description, techUsed[], githubLink, liveLink, status,
  milestones[{id,title,done}], month
users/{uid}/logs/{yyyy-MM-dd}
  hoursStudied, focusArea, topicsDone[], mood, note
users/{uid}/resources/{rId}
  category, title, url
```

Security rules: a user can read/write only documents under `users/{request.auth.uid}/**`. Add composite indexes where needed (leetcode by weekId + solvedAt). Use batched writes for seeding.

## 10. Business Logic

- Week dates = `startDate + (index-1)*7 days`. Current week derived from today.
- Week progress = done tasks / total tasks. Month progress = average over weeks (task-weighted). Overall = all tasks.
- Status: Done (100%), Late (past end date and <100%), In Progress (current week or any task done), Upcoming otherwise.
- DSA targets: M1 25-30, M2 cumulative 50-65, M4 cumulative 120+. Show "solved / target" using Solved status count.
- Streak counts a day active if any of: task completedAt that day, question solvedAt that day, log hours > 0.

## 11. Non-Functional Requirements

- Performance: Lighthouse performance 90+, first load under 3 s on 4G.
- Offline-friendly: enable Firestore persistence so ticks work offline and sync later.
- Accessibility: keyboard navigable, ARIA labels on checkboxes, contrast AA.
- Code quality: strict TypeScript, feature-based folders, reusable components, no hard-coded secrets, README with setup.
- Error handling: toasts for failures, loading skeletons, empty states with friendly copy.

## 12. Folder Structure

```
src/
  assets/  components/ (ui, layout, charts)  features/ (dashboard, roadmap,
  week, dsa, projects, log, analytics, resources, settings)
  data/roadmap.ts  lib/firebase.ts  hooks/  store/  utils/  types/  styles/
```

## 13. Success Metrics

- All 24 weeks viewable and tickable with data persisted after refresh and across devices.
- LeetCode entries counted automatically against month targets.
- UI judged visually consistent with the reference image.
- User actually uses it daily for 30+ days (streak metric).

## 14. Task Breakdown for Antigravity (send one by one)

**Instruction to agent before Task 1:** "Read the full PRD. Study the attached image carefully. Work only on the task I give you, keep the code clean, and tell me what to test after each task. Do not move ahead until I say."

### Task 1: Project setup

Scaffold Vite + React + TypeScript, Tailwind with theme tokens from Section 8, React Router, folder structure (Section 12), fonts, `.env.example`, README. **Done when:** app runs, routes render placeholders, Tailwind theme colours work.

### Task 2: Design system and layout shell

Build reusable UI: Button, Card, Badge, ProgressBar, ProgressRing, Checkbox (animated), Modal, Toast, Skeleton. Build top nav (desktop) and bottom tab bar (mobile), page background with red diagonal streaks, ribbon banner component, footer banner. **Done when:** a style-guide page shows all components matching the image look.

### Task 3: Roadmap seed data

Create `roadmap.ts` with 6 months, 24 weeks, 5-10 tasks per week (Section 5), month colours/icons/targets, timetable, projects, resources, rules, header texts. Add TypeScript types. **Done when:** data is typed and a debug page prints every week and task.

### Task 4: Firebase setup and auth

Initialise Firebase, Google sign-in, auth context, protected routes, login page (themed), user doc creation, Firestore security rules file, offline persistence. **Done when:** login/logout works and rules are provided.

### Task 5: Seeding and data layer

On first login seed weeks and tasks via batched write. Create hooks/services with real-time listeners for weeks, tasks, leetcode, projects, logs. Settings: start date picker. **Done when:** Firestore shows seeded data and re-login does not duplicate it.

### Task 6: Dashboard

Build Section 6.2: hero, goal strip, 6 month cards with live progress, overall ring, today's tasks, timetable card, rules card, footer banner. Responsive. **Done when:** dashboard closely resembles the reference image and shows live progress.

### Task 7: Roadmap, Month and Week pages

Build Sections 6.3 and 6.4: month view, week detail, task ticking with `completedAt`, notes, time spent, status and Late logic, week completion confetti. **Done when:** ticking persists, progress updates everywhere instantly.

### Task 8: LeetCode / DSA tracker

Build Section 6.5: table, add/edit modal, filters, search, sort, Revisit queue, target counters, CSV export, link to weeks. **Done when:** adding a question updates month target counts on dashboard.

### Task 9: Projects section

Build Section 6.6 with predefined projects, milestones, links, progress.

### Task 10: Study log, streak and heatmap

Build Section 6.7: daily log, auto topics done, streak calc, 24-week heatmap, dashboard widget.

### Task 11: Analytics

Build Section 6.8 with Recharts: hours chart, DSA trend, difficulty donut, weak tags, month completion.

### Task 12: Resources, Settings and customisation

Build Sections 6.9, 6.10, 6.11: resources page, task/week editing, reset, JSON export/import, daily target, dark mode toggle, Sunday revision banner.

### Task 13: Polish and QA

Animations, empty/loading/error states, accessibility pass, mobile pass at 360px, performance pass, fix console warnings, write test checklist.

### Task 14: Deployment

Firebase Hosting config, build, deploy instructions, environment setup guide, final README. Optional: PWA manifest + service worker. **Done when:** live URL works on phone and laptop with the same data.

## 15. Future Ideas (v2)

AI study assistant (explain topic, generate quiz), LeetCode auto-sync, spaced repetition scheduler for Revisit questions, email/push reminders, public portfolio page auto-generated from completed projects, pomodoro timer with study log integration, shareable progress card image.
