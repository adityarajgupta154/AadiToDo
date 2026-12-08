# AI Engineering Roadmap Tracker (24-Week)

A personal 6-month (24-week) career roadmap tracker for **AI Engineering & Applied AI**, styled around an Avengers / Iron Man-inspired pastel poster aesthetic and powered by React 18, TypeScript, Tailwind CSS, Firebase, and Recharts.

## Features

- **Poster Dashboard (`/`):** Hero header, 4-card Goal Strip, 6 themed Month cards with live progress bars, Overall Progress Ring, Current Week highlight, Streak & Study KPIs, **Today's Tasks** checklist, quick **Log Today** widget, Sunday Revision Banner, Weekly Timetable, Key Projects, Learning Resources, and Important Rules.
- **LeetCode / DSA Tracker (`/dsa`):** Filterable, searchable, sortable log table (mobile cards below `md`), Revisit Queue, Month target progress bars (`25–30`, `50–65`, `120+`), duplicate title warning, bulk status updates, and CSV export.
- **Projects Tracker (`/projects`):** 3 seeded Key Projects + custom projects with numbered gold circles, milestone checklists, GitHub/live URLs, and Month 2–6 project target tracking.
- **Study Log, Streaks & 24-Week Heatmap (`/log`):** Daily study log with weekday timetable focus defaults, auto-pulled completed topics, current/longest streak tracking, and a 24-week GitHub-style activity heatmap.
- **Analytics (`/analytics`):** Recharts dashboards for weekly hours vs target, DSA solved trend, difficulty donut, weak topic tags, and month-wise completion.
- **Resources & Customisation (`/resources`, `/settings`):** Grouped learning links + custom link CRUD, task/week editing & reordering, roadmap reset, Start Date recalculation, Dark/Light mode toggle, and JSON export/import backup.
- **Offline-Ready & Installable PWA:** Multi-tab Firestore local persistence plus `manifest.webmanifest` and service worker (`sw.js`) for phone & desktop installation.
- *(Note: `/roadmap`, `/month/:n`, and the task-checklist section of `/week/:n` currently display placeholders + live per-week DSA logs pending Task 7.)*

---

## Tech Stack

- **Frontend:** React 18, Vite 6, TypeScript (strict), Tailwind CSS v3, Framer Motion, Lucide React
- **Routing & State:** React Router v6, Zustand
- **Backend & Sync:** Firebase Auth (single-owner Email/Password), Cloud Firestore (multi-tab offline cache), Firebase Hosting
- **Charts & Dates:** Recharts, `date-fns`

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_ALLOWED_EMAIL=
```

| Variable | Description |
| --- | --- |
| `VITE_FIREBASE_*` | Web App SDK keys from Firebase Console → Project Settings → Your apps |
| `VITE_ALLOWED_EMAIL` | Single owner email allowed to sign in on `/login` |

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env`:**
   ```bash
   cp .env.example .env
   ```
3. **Start dev server:**
   ```bash
   npm run dev
   ```
4. **Type-check & production build:**
   ```bash
   npm run typecheck
   npm run build
   ```
5. **Manual QA Checklist:** Follow [QA_CHECKLIST.md](./QA_CHECKLIST.md).

---

## Deployment Guide

### Option A: Deploy to Vercel (Recommended)

`vercel.json` is pre-configured with Vite build settings, SPA route rewrites (so refreshing `/dsa`, `/projects`, etc. works cleanly), and PWA cache headers.

1. Push your repo to **GitHub** (`.env` is gitignored and will not be committed).
2. Open [Vercel](https://vercel.com/) → **Add New → Project** → import your GitHub repo (`Framework Preset: Vite`).
3. Under **Environment Variables**, add all 7 keys from your local `.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_ALLOWED_EMAIL`
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g. `https://your-app.vercel.app`), open **Firebase Console → Authentication → Settings → Authorized domains**, and add `your-app.vercel.app`.

### Option B: Deploy to Firebase Hosting

This repo already includes `firebase.json`, `.firebaserc` (`aaditodo`), `firestore.rules`, and `firestore.indexes.json` (including the composite `leetcode` index by `weekId` + `solvedAt`).

1. **Install Firebase CLI (if not installed):**
   ```bash
   npm install -g firebase-tools
   ```
2. **Sign in to Firebase:**
   ```bash
   firebase login
   ```
3. **Select or initialize project:**
   *(Already configured in `.firebaserc` & `firebase.json` — only run `firebase init` if switching projects.)*
   ```bash
   firebase use aaditodo
   ```
4. **Build the production bundle:**
   ```bash
   npm run typecheck
   npm run build
   ```
5. **Deploy Hosting, Firestore Rules, and Composite Indexes:**
   ```bash
   firebase deploy
   ```
   *(Or deploy separately: `firebase deploy --only firestore:rules,firestore:indexes` and `firebase deploy --only hosting`.)*

6. **Verify Authorized Domains:**
   - Firebase Hosting URLs (`https://aaditodo.web.app` and `https://aaditodo.firebaseapp.com`) are authorized by default.
   - If you attach a custom domain or enable Google Sign-In later, add your domain under **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Install as App on Phone (PWA)

1. Open your deployed URL (`https://aaditodo.web.app`) on Chrome (Android) or Safari (iOS).
2. Tap browser menu → **Add to Home Screen** / **Install App**.
3. Sign in with your owner credentials — all progress syncs in real time across phone and laptop.
