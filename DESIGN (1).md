# DESIGN.md: AI Engineering Roadmap Tracker, Notebook / Scrapbook UI

Status: FINAL design specification. Single source of truth for the visual redesign.
Product: AI Engineering Roadmap Tracker (React 18 + TypeScript + Vite + Tailwind + Firebase + Zustand + Framer Motion, PWA).
Design name: **Personal Engineering Notebook** (modern scrapbook + study journal + editorial workspace).

Reference images (save in `docs/design/`):
- `reference-desktop.png`: all 9 desktop sections in one sheet ("New UI Design - Scrapbook Edition").
- `reference-mobile.png`: PWA and mobile view of all 9 sections, bottom navigation, More menu, Add-to-Home-Screen flow.

---

## 0. How to read this document (hierarchy of truth)

1. **Functionality is frozen.** Nothing in this redesign may change logic, data, routes, Firestore schema, security rules, stores, services, hooks, business rules, quiz engine, XP/streak/quest calculations, migrations, PWA/service-worker behaviour, or API endpoints. This is a presentation-layer rewrite only.
2. **This file** defines tokens, dimensions, components and behaviour.
3. **The reference images** define composition, proportions, density, mood and personality. Match them as closely as practically possible on real screens. Pixel identity is impossible across screen sizes, but layout structure, proportions, colours, typography roles and decorative language must be recognisably the same.
4. If the images and this file disagree, use the images for composition and this file for exact values. If the images contain an obvious error, follow section 1.

## 1. Known flaws in the reference images (do NOT copy these)

The images are AI-generated mock-ups. Treat these as errors:
- Garbled text: for example "AI Roneering Roadmap Tracker" in the mobile sheet and "Install PWa App". The correct name is **AI Engineering Roadmap Tracker**; nav short brand is **AI Roadmap** with subtitle **My Engineering Journal**.
- All numbers are sample data (142 tasks, 273 problems, 8/44 tasks, "Coder 455 XP", Easy 33 / Medium 86 / Hard 17, resource counts, 2 Days Streak, 3.5 h, etc.). **Always render real data from the app.** Never hard-code a mock number.
- Tiny text in the mock is unreadable at actual size. Real body text must be at least 14px (mobile 15px) and inputs 16px.
- Caption tags under each panel ("1. Dashboard - Your Command Center"), the banner title, the mascot-with-book poster and the "Works like a native app" notes are presentation labels of the mock, not app UI. Do not render them inside the app (the mascot may be reused as illustration).
- Sample sentences such as "Curated learning perfsources" contain typos. Use correct copy from this file.

## 2. Non-negotiables

- Every existing feature stays reachable and working, including features NOT shown in the mock-ups: Today's Plan and Daily Briefing, Focus mode/timer, XP, ranks, badges, quests, streak and notifications (bell panel, sounds), Topic Quiz (offline Java bank + Gemini AI quiz), Practice Finder, A2Z Sheet tab (official 474 + custom problems), CodeHelp playlist lectures and Watch buttons, DSA tracker (CSV export, revision queue), command palette (Ctrl/Cmd+K), quick-add floating action, backup/restore, animation level setting, mascot and outfits, install-app card, landing and login pages, loading screens, 404, toasts, modals, sheets.
- Features not in the mock-ups are restyled in the same notebook language and placed where they naturally belong (section 10). Nothing may be deleted because it is absent from the images.
- Keep existing routes and URL paths. Only visible labels change (see section 5.2).
- Respect `prefers-reduced-motion` and the Full / Lite / Off animation setting. Keep performance budgets (section 13).

## 3. Design principles

- 75% clean notebook / editorial UI, 15% scrapbook details, 10% engineering doodles and mascot. Information is always more important than decoration.
- Hand-drawn elements are accents (titles, annotations, tabs, stamps). Data, tables, charts, forms and long text use clean sans-serif.
- Mature, warm, organised, not childish. No neon, glassmorphism, glow, big gradients, heavy 3D, thick black outlines or chunky pressable buttons (those belong to the old UI and are retired).
- One consistent language on all pages, including pages missing from the images.
- Light-first. Provide a coherent "night notebook" dark variant using the same structure.

## 4. Design tokens

### 4.1 Colour (sample exact hex values from the reference with a script, then record them here; the values below are the starting set)

| Token | Hex | Use |
|---|---|---|
| `--paper-desk` | `#F5F0E5` | App background |
| `--paper` | `#FFFDF7` | Main page sheets, cards |
| `--paper-2` | `#F9F4E9` | Secondary surfaces, inputs, table zebra |
| `--ink` | `#202B42` | Primary text, outlines, icons |
| `--ink-2` | `#77736C` | Secondary text |
| `--line` | `#E6DDD0` | Ruled lines, dividers |
| `--border` | `#DED5C8` | Card borders |
| `--marker-red` | `#D94A4A` | Primary action, danger, "Late" |
| `--highlighter` | `#F5D98A` | Yellow sticky notes, M1, warnings |
| `--sage` | `#A6C5A6` | Success, Easy, Done |
| `--sky` | `#A9C6E5` | Info, XP tiles, Current |
| `--rose` | `#E7B7B7` | Active nav marker, Hard, pink tiles |
| `--lavender` | `#C7B6DC` | M5/M6, Resources accents |

Tints for paper tiles: each accent at 35-45% over `--paper`. Month colours (sample from the image): M1 yellow, M2 salmon pink, M3 sage green, M4 amber, M5 periwinkle blue, M6 lavender. Difficulty: Easy = sage, Medium = highlighter yellow, Hard = rose. Status: Solved green stamp, Revisit yellow sticky, Stuck red bookmark. Week status chips: Done (sage), Late (rose/red text), Current (sky), Upcoming (neutral paper).

Dark variant ("night notebook"): desk `#171B2A`, paper `#20263A`, ink `#F2EEE4`, ink-2 `#A9A59C`, line `#343C55`; accents desaturated 15%. Same shapes and layout.

Contrast: body text >= 4.5:1 on its background in both modes. Handwriting font only for large (>= 22px) or decorative text, or bold 18px+.

### 4.2 Typography (self-host woff2, subset Latin, `font-display: swap`, max 4 families)

| Role | Font | Notes |
|---|---|---|
| Page titles, big numbers, sticky notes, annotations | **Caveat** (600-700) | Titles 36-48px desktop, 30-34px mobile |
| Section headings, card titles | **Nunito Sans** or Baloo 2 (700) | 18-22px |
| Body, tables, forms, buttons | **Inter** (400/500/600) | 14-15px, inputs 16px |
| Labels, counters, IDs, code-like tags | **JetBrains Mono** (500) | 11-12px uppercase tracking |

Setting "Handwritten Accents" (Settings > Appearance, toggle ON by default): when OFF, Caveat is replaced by Nunito Sans bold everywhere. Setting "Font style" keeps "Inter (Clean)" as the body default.

### 4.3 Shape, line, shadow, texture

- Radius: cards 10-12px, inputs and buttons 10px, pills/chips 999px, sticky notes 4px with slight rotation (-2deg to 2deg).
- Border: ink outline 1.25px at about 85% opacity for hero cards (stat tiles, mission card, sticky notes); 1px `--border` for list rows and ordinary cards.
- Shadow: `0 1px 0 rgba(32,43,66,.06), 0 8px 16px -10px rgba(32,43,66,.28)`; stacked-paper variant adds `3px 4px 0 -1px rgba(32,43,66,.07)`. No blur-heavy glows.
- Paper texture: warm desk background with an almost invisible grain and ruled/dotted pattern built with CSS gradients or a tiny (<= 4 KB) tiling image. No SVG turbulence filters, no large PNG textures.
- Ruled lines: 1px `--line` every 28-32px behind note areas; graph paper (24px grid) only behind charts and heatmap; dot grid optional on the desk background at 6% opacity.
- Decorations (always `aria-hidden`, `pointer-events: none`, never overlapping text): washi tape strips (semi-opaque pastel with zig-zag ends), paper clips, torn paper edge labels (clip-path), pencil underline (SVG path under titles), hand-drawn circle and arrow annotations, small stars, check marks, doodles (laptop, brackets, lightbulb). Maximum 3 decorative accents visible per viewport region.
- Spiral binding: reproduce as in the reference on the main content sheet of notebook-style panels (desktop >= 1024px): a left-edge strip of ring holes and dark rings built with CSS (repeating radial gradients), consistent spacing (about 28px), subtle shadow. Hidden on mobile. Never behind text, never on every card.

### 4.4 Spacing and sizing

- 4px base grid. Page padding: desktop 24-32px, tablet 20px, mobile 16px.
- Sidebar width about 232px at 1440px (about 18% of the frame in the reference), collapsible to 72px icon rail between 1024 and 1279px. Header height 56-60px. Content max width 1200-1280px.
- Tap targets >= 44x44px. Row min-height 48-52px.

## 5. Application shell

### 5.1 Desktop (>= 1024px)

- Left **notebook sidebar** on paper: logo (red circle "A" mark) + "AI Roadmap" + "My Engineering Journal" (mono 11px). Nine items with 20px line icons (Lucide): Dashboard, Roadmap, DSA Journal, Practice Library, Projects, Study Log, Analytics, Resources, Settings. Active item = dusty-pink (`--rose`) marker-style pill with ink text and a hand-drawn underline; hover = soft paper tint. Bottom of sidebar: small "Today's note" sticky quote and the mascot peeking (optional, hidden below 1280px height).
- **Top header** (inside content area): search field "Search anything..." (opens the command palette, Ctrl/Cmd+K hint), notification bell (existing panel, badge dot), **"Coder 455 XP"-style rank pill** (real rank + XP, yellow outline, tiny level badge), avatar (mascot or user photo) with menu (Install app, Today's Plan, Logout). Existing quick actions (Plan, theme toggle) move into the avatar menu or the header as icon buttons; nothing removed.
- Main content sits on a paper sheet with the spiral binding strip and soft outline over the desk background.

### 5.2 Navigation labels (route paths unchanged)

| Label | Existing feature |
|---|---|
| Dashboard | Dashboard / Today |
| Roadmap | 24-week plan, month, week pages and the **A2Z Sheet** tab (segmented tabs "24-Week Plan / A2Z Sheet") |
| DSA Journal | DSA tracker (formerly "DSA") |
| Practice Library | Practice Finder (formerly "Practice") + Topic Quiz entry |
| Projects | Projects |
| Study Log | Study log + heatmap |
| Analytics | Analytics |
| Resources | Resources |
| Settings | Settings (+ notification, install, backup, animation level) |

### 5.3 Mobile and PWA (< 1024px)

- Header (56px + safe area): hamburger (opens the full nav drawer with all sections and extras), brand "AI Roadmap / My Engineering Journal", bell, avatar. Compact.
- **Bottom navigation** (64px + safe area, paper with top ink hairline): Home, Roadmap, DSA, Practice, More. Active = pink marker pill + red icon. "More" opens a bottom sheet "More Menu" listing Projects, Study Log, Analytics, Resources, Settings, plus Today's Plan, Topic Quiz, Install app, Notifications, Logout.
- Page content never hides behind the bar (bottom padding), floating add button sits above it, overlay layers follow a z-index scale, no horizontal overflow at 320px.
- Standalone PWA: `theme_color` and `background_color` = `#F5F0E5`, status bar style matches paper, icon = existing "A" mark on cream, maskable. Splash: cream paper with the logo and a thin **ink progress line** (replaces the old waterfill splash) and a short Hinglish line. Add-to-Home-Screen guidance (Settings > PWA, iOS Safari steps, Android prompt) is a notebook-style card/sheet.

## 6. Component library (create under `src/components/notebook/`, reuse existing logic)

Shared, token-driven, documented in a DEV-only `/styleguide`:

`NotebookPage`, `SpiralBinding`, `PaperSurface`, `PaperCard`, `PaperTab` (month/section divider tabs), `NotebookTabs`, `StickyNote` (colour, tilt, tape, optional pin), `WashiTape`, `PaperClip`, `TornLabel`, `HandDrawnUnderline`, `HandDrawnCircle`, `HandDrawnArrow`, `Doodle` (icon set), `RuledPaper`, `GraphPaper`, `InkProgressBar` (flat bar, ink-filled, optional hand-drawn wobble edge), `InkRing` (circular progress), `CheckStamp` (hand-drawn tick), `StatTile` (big Caveat number + label), `StickerBadge` (difficulty, status, tags), `PaperBookmark`, `NotebookSectionHeading` (Caveat title + pencil underline + subtitle), `MarkerButton` (primary red, secondary outline, yellow "Pick for Me" highlighter), `PaperInput/Select/Toggle/Checkbox/Radio` (flat, 1px border, hand-drawn check on tick), `PaperChip`, `PaperTable` (ruled rows, mono header), `NotebookSheet` (bottom sheet/modal as a paper page with torn top edge), `Toast` (sticky-note style), `MascotNote` (mascot + speech bubble), `EmptyState` (doodle + handwritten line).

Rules: no page may define its own one-off paper/card styling; pages compose these components. Old components (3D pressable buttons, chunky cards, orbit text, waterfill, pour-scroll, 3D tower, glossy bars) are retired from the UI. Their data, hooks and state stay; the same information is shown with the new components.

## 7. Desktop sections (compose with real data)

Common page frame: handwritten title (Caveat) with pencil underline, one-line subtitle, actions on the right, content grid below.

1. **Dashboard** ("Let's build something."): date line (real), subtitle "Your AI Engineering journey is on track" (state-aware wording), yellow tilted **StickyNote "N Days Streak" + flame**, mascot with laptop at the right. Row of three **StatTiles**: Roadmap % (pink), Total XP (blue), Study time (yellow); real values. **Today's Mission** paper card (pink tint): next best action title, "x / y tasks", ink progress bar, "Start" action. **Daily Quests** paper card with check list and counts (real quests, XP rewards on hover). Below (fold): focus timer card, weekly activity mini-calendar, upcoming deadlines, recent DSA activity, A2Z "Next up", playlist "Watch next", weekly story/share card, "Today's note" sticky. Empty states use doodles.
2. **Roadmap** ("The Road to AI Engineer"): subtitle "6 Months - 24 Weeks - N Tasks" (real count), overall **InkRing**. **Six divider tabs** M1-M6 with name and sub-label (Programming, DSA + React, AI + ML, Applied ML, GenAI, AI Agents; use the real month names). Selected month = paper sheet with month header (e.g. "Month 1 (Weeks 1-4)", theme, "8/44 tasks - 18%", ink bar), then **week rows** "W1 Java Basics and Control Flow [Done] 7/7 100%" with status chips (Done, Late, Current, Upcoming) and progress. Opening a week shows the checklist page (ruled paper, hand-drawn check stamps, track filter chips, type chips, estimated time, Watch button, Focus, Notes, edit/delete, drag handle) and the week header with "Mark week complete". Current week has a bookmark ribbon. The A2Z Sheet tab uses the same journal layout (section tree as a table of contents on the left, ruled problem rows, level stickers, link icons, "Mine" sticker for custom problems).
3. **DSA Journal** ("DSA Journal"): subtitle "Track, solve and revise DSA problems systematically." Three sticky notes **Solved (green) / Revisit (yellow) / Stuck (pink)** with real counts, month target bars below. Search + Topics filter + Difficulty filter. Left **topic index** card (All Topics count, per-topic counts), centre **PaperTable** (# / Problem / Topic / Diff sticker / Status with "Mark Solved" and external-link icon). Revisit queue, spaced-revision flashcards, CSV export, Log Question button and all existing filters stay.
4. **Practice Library** ("Practice Library"): subtitle names the real sets (Blind 75, NeetCode 150, Striver...). Yellow highlighter **"Pick for Me"** button. Topic chips row (All, Array, String, Hash Map, Two Pointers, Sliding Window, ...; real list, horizontally scrollable). Three paper columns **Easy (sage), Medium (yellow), Hard (rose)** with counts and entries (checkbox, title, platform link icon, "Notes / Flip", "Mark Solved"). Quiz entry card and fallback LeetCode topic links stay.
5. **Projects** ("Projects Workshop"): subtitle "Build, track and ship real-world projects for your portfolio." **Add Project** red marker button. Project **scrapbook sheets** (each with a slightly different paper tint and tape): cover illustration (laptop, dashboard, robot doodles per project type), title, tech stickers, milestone counter and ink bar, **Code** and **Live** buttons, edit menu, milestone checklist in an expandable area. Real projects only.
6. **Study Log** ("Study Log"): subtitle "Your daily study diary and habit tracker." Month selector. Left **lined notebook page** for the selected date: study hours stepper (large Caveat number), focus area select, mood stickers, energy, notes on ruled lines, save. Right: weekly hours bar chart, **sticky "Current Streak"** (and longest), 24-week activity heatmap on graph paper (ink-stamp squares), totals.
7. **Analytics** ("Analytics"): subtitle "Your learning performance, progress and insights." Range select (Last 4 weeks...). Four tinted **StatTiles** (Roadmap %, Study/Week, DSA Solved, Quiz Mastery). Weekly study hours bar chart, DSA-by-difficulty donut, topic mastery, weak topics list, A2Z progress, quiz mastery, "Top Focus Area" sticky note. Charts (Recharts) stay interactive and responsive, styled as printed graphs on graph paper: ink axes, pastel fills, mono tick labels, handwritten annotation on the key insight.
8. **Resources** ("Resources Library"): subtitle "Curated learning resources for your AI Engineering journey." Search. **Category index cards** (Java, DSA, Python, React, Machine Learning, Generative AI, AI Agents, DevOps; real counts, pastel tints, doodle icons); opening a category lists resources (title, URL, notes, bookmark) and custom resources (add/edit/delete).
9. **Settings** ("Settings"): subtitle "Customize your workspace and experience." Left list of notebook divider sections: Appearance, Motion and Animations, Mascot and Sounds, Quiz Preferences, PWA (Install App), Notifications, A2Z and Roadmap preferences, Backup and Restore, Account. Right panel for the selected section (e.g. Appearance: Theme Light / System / Custom, accent colour dots (red, yellow, green, blue, purple), font style select, Handwritten Accents toggle). All existing controls stay functional.

## 8. Mobile sections (reference-mobile.png)

Same sections, same components, single column, notebook feel kept (ruled paper, tabs, stickers), no spiral on mobile.
1. Dashboard: date + "Let's build something." + streak sticky (top right) + mascot, three StatTiles in one row, Today's Mission, Daily Quests; below: focus, weekly activity, etc.
2. Roadmap: title + overall ring, month tabs M1-M3... as a horizontally scrollable divider row, month sheet, week rows with status chips and percentages; week page checklist.
3. DSA Journal: three sticky counters, search, two filter selects, compact table (# / Problem / Diff + link), tap row to expand.
4. Practice Library: topic chips, Easy / Medium / Hard as stacked collapsible paper sections.
5. Projects: Add button, full-width project sheets with cover, tech stickers, milestone bar, Code/Live.
6. Study Log: date select, hours stepper, focus area, mood stickers, notes, weekly chart below.
7. Analytics: StatTile grid 2x2, weekly chart.
8. Resources: search, 2-column category tiles, extra categories as a horizontal row.
9. Settings: list rows with icon, title, subtitle, chevron (Appearance, Motion and Animations, Mascot and Sounds, Quiz Preferences, PWA (Install App), Backup and Restore), each opening a sub-page or sheet.

## 9. Interactions and motion

- Durations 150-250ms, easing ease-out; springs only for small stamps. Animate transform/opacity only.
- Nav active pill slides between items; card hover = 2px lift + shadow (pointer devices only); task tick = hand-drawn check stamp draws in (stroke-dashoffset, 200ms) + strike-through fade; XP gain = small handwritten "+10 XP" floats up; progress = ink fill from left; week complete = page-turn style transition and sticker added to the achievements journal; notes open = notebook page reveal; sticky notes pop in with slight rotation; route change = fast fade.
- Full / Lite / Off: Full = all of the above; Lite = fades and fills only, no tilt/parallax; Off = instant state changes. `prefers-reduced-motion` behaves like Off. Looping animations (mascot idle, flame) pause off-screen and when the tab is hidden.
- Retired: orbiting text, waterfill logo, pour scroll, 3D tower/trophy shelf, glossy 3D buttons, heavy parallax. The landing page keeps a simple scroll-reveal and a pinned heading only if readable.

## 10. Screens not in the mock-ups (extend the same language)

| Screen | Treatment |
|---|---|
| Today's Plan / Daily Briefing | Notebook "morning page": date, today's focus, time goal stepper, tasks on ruled lines, DSA/A2Z/playlist suggestions as sticky notes, streak sticky; bottom sheet on mobile |
| Topic Quiz | Quiz as a paper test sheet: question on lined paper, code in a mono block on graph paper, options as stamped answer boxes, result as a graded report with red-pen annotations, related DSA links as index cards |
| Focus mode | "Distraction-free writing desk": cream page, big Caveat timer, ink progress line |
| Notification panel | Sticky-note stack with the streak report as a small printed card; sound behaviour unchanged |
| Command palette | Paper card centred, mono shortcuts |
| Quick-add FAB | Round marker-red pencil button (+), speed-dial items as small paper tags; never overlaps the back-to-top button |
| Achievements / badges | Sticker collection page (locked = outline, unlocked = colour sticker) |
| Weekly story / share card | Polaroid-style progress card |
| Landing page | Same notebook look: hero with handwritten headline and mascot, sticky-note feature cards, month tabs preview, install CTA; keep content and CTAs; no heavy effects |
| Login | One notebook page with form on ruled paper |
| Loading / splash / skeletons | Cream paper skeletons with a gentle ink shimmer, ink-line progress, short Hinglish lines |
| 404 / offline | Mascot with crumpled paper doodle |
| Modals, sheets, toasts, dropdowns | `NotebookSheet`, sticky-note toasts, paper menus |
| Install-app prompts | Notebook cards in Settings and the More menu |

## 11. Mascot

Keep the existing original robot mascot (not a Marvel character), redrawn flat with ink outline and pastel fills to match the reference (headphones, holding a book or laptop). Moods: happy, cheering, worried, sleepy, thinking, focused, celebrating. Use sparingly (dashboard greeting, empty states, streak, loading, 404). Size and animation lightweight.

## 12. Accessibility

AA contrast, visible focus rings (2px ink + paper offset), keyboard navigation for tabs, tables, sheets and palette, aria labels for icon buttons and decorative elements hidden, semantic headings (handwritten font does not change heading levels), screen-reader text for progress values, motion setting respected, forms with labels and error text, minimum 44px touch targets, text scalable to 200% without overlap.

## 13. Performance and PWA budgets (keep earlier targets)

- No regression in bundle sizes: route-level lazy loading stays; notebook component library is tree-shakeable; fonts self-hosted, subset, preloaded for Caveat + Inter only; textures under 4 KB each; SVG doodles inlined or sprite sheet under 30 KB total.
- Lighthouse mobile: Performance 85+, Accessibility 95+, Best Practices 95+. Scroll stays near 60fps (30+ in Lite). Virtualised lists stay virtualised.
- Service worker precache stays app-shell only; new fonts/images are runtime cached. Update the manifest colours and icons.

## 14. Fidelity checklist (use for the audit, section by section)

For each of the 9 desktop panels and 9 mobile screens, confirm against the reference:
1. Overall composition and column structure.
2. Sidebar, header and bottom-nav proportions and content.
3. Title style (handwritten, size, underline) and subtitle.
4. Card shapes, borders, paper tints, tape and sticky notes.
5. Chips, stickers, status labels and colours.
6. Charts and heatmap style.
7. Spacing rhythm and density.
8. Decorative elements present but not overlapping content.
9. Real data and real behaviour (no mock numbers).
10. Light and dark variant, 1440/1280/1024/768/390/360 widths.

Acceptance: side-by-side screenshots (reference crop vs app) for all 18 views saved in `docs/design/compare/`, no overlap or horizontal overflow, all existing tests green, no console errors.

## 15. Do-not list

No neon or cyberpunk, glass blur, big gradient banners, red 3D cards, thick black outlines everywhere, over-rotated elements, handwriting for paragraphs/tables/controls, decorative images that carry no meaning, dummy data, new dependencies for decoration, changes to business logic, Firebase rules, API keys or services.
