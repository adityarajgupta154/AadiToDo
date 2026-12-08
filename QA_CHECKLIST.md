# Manual QA & Test Checklist (PRD Section 6)

Verify each section below across **360px (mobile)**, **768px (tablet)**, and **1280px (desktop)** in both **Light** and **Dark** modes.

---

## 6.1 Authentication & First-Login Seeding
- [ ] Visiting `/` or any protected route while logged out immediately redirects to `/login`.
- [ ] On `/login`, Owner Email is locked/pre-filled to `adityarajguptacahs@gmail.com`; entering a wrong password shows an inline toast error.
- [ ] Signing in redirects to `/`, creates `users/{uid}` if missing, and seeds **24 weeks**, **144 tasks**, **3 projects**, and **12 resources** once.
- [ ] Refreshing or logging out and signing back in creates **zero duplicate** documents.
- [ ] Clicking **Logout** (desktop top bar or mobile **More → Logout**) signs out cleanly and redirects to `/login`.

## 6.2 Dashboard (`/`)
- [ ] Visual match to reference poster: handwritten `Caveat` quote, `B.TECH CSE • 6 MONTH CAREER ROADMAP` eyebrow with red dashes/dots, bold italic `AI Engineering & Applied AI` title (`AI` in red), `///` tagline marks, top-right armoured silhouette glow, 4-card Goal Strip, crimson `"A"` Ribbon Banner, and slanted Footer Banner.
- [ ] All 6 Month cards display distinct gradients, theme pills, coloured topic checkmarks, live task progress bars, `DSA X/30|65|120` pills, `Proj X/Y` pills, and directional arrows (`→`) on desktop (`1280px`).
- [ ] On `360px` mobile, the 6 Month cards snap-scroll horizontally without overflowing the viewport.
- [ ] **Overall Progress Ring**, **Current Week**, **Streak (`Best`)**, **DSA Solved**, and **Study Hours** cards reflect live Firestore data.
- [ ] Ticking any checkbox under **Today's Tasks** triggers the pop animation, updates the progress ring & Month card bar immediately, and persists after refresh.
- [ ] **Log Today** quick widget saves hours + note + auto-pulled topics, updating Streak and Study Hours immediately.
- [ ] Bottom 4 cards (**Weekly Study Timetable**, **Key Projects**, **Learning Resources**, **Important Rules**) render cleanly across `360px`, `768px`, and `1280px`.

## 6.3 & 6.4 Roadmap, Month & Week Pages (`/roadmap`, `/month/:n`, `/week/:n`)
- [ ] *(Pending Task 7)* Confirm `/week/:n` currently shows the live **DSA Questions Solved in Wn** panel wired in Task 8 (`WeekDsaPanel`).
- [ ] *(After Task 7 is completed)* Verify `/roadmap`, `/month/1`..`/month/6`, and full `/week/1`..`/week/24` checklist, notes, time spent, Late status logic, and week-completion confetti.

## 6.5 LeetCode / DSA Tracker (`/dsa`)
- [ ] **Month Target Counters** (`M1: 25–30`, `M2: 50–65`, `M4: 120+`) display `solved / target` progress bars.
- [ ] **Log Question** validates required title, optional URL, positive integers, multi-select topic tags, and warns on duplicate titles.
- [ ] Adding/editing a question marked `Solved` updates `/dsa`, Dashboard Month pills, Dashboard KPI, and `/week/:n`.
- [ ] Questions marked `Revisit` or `Stuck` appear in **Revisit Queue**, and 1-click **Mark Solved** moves them to `Solved`.
- [ ] Search, Difficulty, Status, Topic Tag, Month, Week filters, and Sorting work accurately; **Bulk Status** updates multiple selected rows; **Delete** prompts for confirmation.
- [ ] **Export CSV** downloads a valid `.csv` file; mobile view (`360px`) switches cleanly from table to cards.

## 6.6 Projects (`/projects`)
- [ ] All 3 seeded Key Projects (`AI Document Assistant`, `Intelligent Recommendation System`, `AI-Powered Dashboard`) render with numbered gold circles (`1`, `2`, `3`) plus Month 2–6 target cards.
- [ ] Ticking project milestones persists to Firestore, updates the card's progress bar and status (`Not Started` → `In Progress` → `Done`), and updates Dashboard Key Projects + Month cards.
- [ ] Add custom project, edit tech stack/links/milestones, quick-add inline milestone, filter by status, and delete project with confirmation.

## 6.7 Study Log, Streak & Heatmap (`/log`)
- [ ] Daily log form defaults **Focus Area** from the weekly timetable for the chosen date and auto-pulls **Topics Done** from tasks ticked on that date.
- [ ] Saving a study log updates **Current Streak**, **Longest Streak**, **Week Hours vs Target**, **Logged Days History**, and the **24-Week Activity Heatmap**.
- [ ] Clicking any square on the 24-week heatmap loads that date into the form and updates the inspect readout.

## 6.8 Analytics (`/analytics`)
- [ ] All 5 Recharts visualizations render cleanly with tooltips and responsive sizing (`360px`, `768px`, `1280px`):
  1. Weekly Study Hours vs Target bar chart
  2. DSA Solved Over Time line chart
  3. Difficulty Split donut chart
  4. Weak Topics horizontal stacked bar chart
  5. Month-Wise Completion bar chart (in 6 month colours)
- [ ] Empty states display friendly copy + CTA links when no logs/questions exist.

## 6.9, 6.10 & 6.11 Customisation, Resources, Dark Mode & Sunday Banner
- [ ] `/resources`: displays 6 grouped category cards + 5 Important Rules; adding, editing, and deleting custom resource links persists in Firestore.
- [ ] `/settings`: Start Date recalculates all 24 week ranges; Daily Hour Target updates `/log` & `/analytics`; **Customize Weeks & Tasks** supports editing week title/theme, adding/editing/deleting tasks, and reordering tasks with up/down arrows; **Reset Roadmap** restores defaults after confirmation.
- [ ] **Export JSON** & **Import JSON** export and restore full tracker state cleanly.
- [ ] **Dark Mode** toggle (in TopNav and `/settings`) preserves readable contrast on all cards, inputs, bright Month 2/3/5/6 headers, and gold badges.
- [ ] **Sunday Revision Banner** (`Preview on Home` toggle in `/settings` or on Sunday) displays `Revisit`/`Stuck` questions and pending tasks from the previous week on `/`.

## Cross-Cutting Quality (Accessibility, Offline, Responsive)
- [ ] Keyboard-only navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc` on modals) works across nav bars, checkboxes, forms, and modals with visible focus rings.
- [ ] **Offline persistence:** in DevTools → Network → Offline, tick a task on `/` and log hours — optimistic UI updates immediately and syncs cleanly once back online.
- [ ] Zero console errors or React warnings across all routes.
