import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Brain,
  Calendar,
  CheckSquare,
  Code2,
  Laptop,
  LineChart,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  AppShell,
  HeroQuote,
  RibbonBanner,
  TaglineMarks,
  TitleEyebrow,
} from '@/components/layout';
import {
  Badge,
  Bell3D,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  DifficultyIllustration,
  EmptyState,
  Mascot,
  Modal,
  MONTH_THEMES,
  MonthStickerIllustration,
  ProgressBar,
  ProgressRing,
  ProjectStickerIllustration,
  Skeleton,
  StreakFlame3D,
  Switch,
  TaskTypeIllustration,
  Trophy3D,
  useToast,
  type MascotMood,
  type MonthNumber,
} from '@/components/ui';
import { AchievementsSection } from '@/components/gamification/AchievementsSection';
import { XpLevelBar } from '@/components/gamification/XpLevelBar';
import { TOAST_COPY } from '@/data/copy';
import { buildDemoXpStats } from '@/utils/gamification';

const MONTH_PREVIEWS: Array<{
  month: MonthNumber;
  weeks: string;
  theme: string;
  sampleTasks: string[];
  target: string;
  Icon: typeof Laptop;
}> = [
  {
    month: 1,
    weeks: 'Weeks 1–4',
    theme: 'Programming Foundation',
    sampleTasks: ['Java Fundamentals & OOP', 'DSA Arrays & Strings'],
    target: '25–30 DSA Qs, 15–20 Java Programs',
    Icon: Laptop,
  },
  {
    month: 2,
    weeks: 'Weeks 5–8',
    theme: 'DSA + Web Dev + Python',
    sampleTasks: ['Linked List, Stack, Queue', 'React Components & Hooks'],
    target: '50–65 DSA Qs, 1 React Project',
    Icon: Code2,
  },
  {
    month: 3,
    weeks: 'Weeks 9–12',
    theme: 'AI & ML Foundation',
    sampleTasks: ['NumPy, Pandas & Stats', 'Supervised ML Basics'],
    target: '1 ML Project',
    Icon: Brain,
  },
  {
    month: 4,
    weeks: 'Weeks 13–16',
    theme: 'Practical Machine Learning',
    sampleTasks: ['Regression, Trees & KNN', 'Serve Model with FastAPI'],
    target: '2 ML Projects, 120+ DSA Qs',
    Icon: LineChart,
  },
  {
    month: 5,
    weeks: 'Weeks 17–20',
    theme: 'Generative AI & LLM',
    sampleTasks: ['Transformers & Embeddings', 'RAG Pipeline & Vector DB'],
    target: '1 RAG Project',
    Icon: Sparkles,
  },
  {
    month: 6,
    weeks: 'Weeks 21–24',
    theme: 'AI Agents + Deployment',
    sampleTasks: ['AI Agents & Tool Calling', 'Docker & Final Portfolio'],
    target: '1 Deployed AI App, Portfolio Ready',
    Icon: Bot,
  },
];

const TIMETABLE_PREVIEW = [
  { day: 'Mon', focus: 'Java + DSA + Web Dev', hours: '~3.5 hrs', pct: 88 },
  { day: 'Tue', focus: 'DSA + Python', hours: '~3.5 hrs', pct: 88 },
  { day: 'Wed', focus: 'React + Projects', hours: '~3.5 hrs', pct: 88 },
  { day: 'Sun', focus: 'Revision + Mock Test', hours: '~3 hrs', pct: 75 },
];

const MASCOT_MOODS: Array<{ mood: MascotMood; label: string; speech: string }> = [
  { mood: 'happy', label: 'Happy', speech: 'Chalo code karte hain!' },
  { mood: 'cheering', label: 'Cheering', speech: 'Shabash! Ekdum hero!' },
  { mood: 'celebrating', label: 'Celebrating', speech: 'Week Warrior 🏆' },
  { mood: 'focused', label: 'Focused', speech: 'Deep work ON! ⚡' },
  { mood: 'thinking', label: 'Thinking', speech: 'Hmm... logic check!' },
  { mood: 'worried', label: 'Worried', speech: 'Streak bachao!' },
  { mood: 'sleepy', label: 'Sleepy', speech: 'Arre bhai, kuch nahi!' },
];

export function StyleGuidePage() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [switchChecked, setSwitchChecked] = useState(true);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({
    '1-0': true,
    '2-0': true,
    '3-0': true,
    '4-0': true,
    '5-0': true,
    '6-0': true,
  });

  const toggleTask = (key: string, next: boolean) => {
    setCheckedTasks((prev) => ({ ...prev, [key]: next }));
  };

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="gold">Dev Route</Badge>
          <Link
            to="/styleguide"
            className="rounded-full bg-ribbon-red px-3 py-1 font-bold text-white"
          >
            /styleguide
          </Link>
          <Link
            to="/debug"
            className="rounded-full border border-poster-border bg-white px-3 py-1 font-bold text-ink hover:bg-month-1-tint hover:text-brand-red-deep"
          >
            /debug
          </Link>
          <Link
            to="/"
            className="rounded-full border border-poster-border bg-white px-3 py-1 font-bold text-ink hover:bg-month-1-tint hover:text-brand-red-deep"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {/* Hero Poster Header Showcase */}
      <section className="relative mb-8 pt-2">
        <div className="relative flex flex-col items-center text-center md:px-48">
          <div className="mb-3 self-start md:absolute md:left-0 md:top-1 md:mb-0">
            <HeroQuote />
          </div>

          <TitleEyebrow>B.TECH CSE • 6 MONTH CAREER ROADMAP</TitleEyebrow>

          <h1 className="mt-2 font-display text-3xl font-black italic tracking-tight text-ink sm:text-5xl">
            <span className="text-brand-red">AI</span> Engineering &amp; Applied AI
          </h1>

          <TaglineMarks className="mt-2.5">
            Learn • Build • Innovate • Get Placed
          </TaglineMarks>
        </div>
      </section>

      {/* Ribbon Banner + 6 Month Colour Themes */}
      <section className="relative mt-10 rounded-poster-lg border border-poster-border bg-white/80 px-4 pb-6 pt-8 shadow-poster sm:px-6">
        <div className="-mt-12 mb-6">
          <RibbonBanner />
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">
              6 Month Colour Themes &amp; Animated Checkboxes
            </h3>
            <p className="text-xs text-ink-muted">
              Tick any item to preview the pop-tick animation in each month&apos;s theme colour.
            </p>
          </div>
          <Badge variant="red">Style Guide • Task 2</Badge>
        </div>

        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-3 lg:overflow-visible xl:grid-cols-6">
          {MONTH_PREVIEWS.map(({ month, weeks, theme, sampleTasks, target, Icon }) => {
            const mt = MONTH_THEMES[month];
            return (
              <Card
                key={month}
                padding="none"
                radius="md"
                accent={`month${month}`}
                tinted
                hoverable
                className="flex min-w-[240px] snap-start flex-col overflow-hidden lg:min-w-0"
              >
                <div className={`${mt.gradientClass} px-3.5 py-3 ${mt.headerTextClass}`}>
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/25 backdrop-blur-sm">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-extrabold leading-tight">
                        Month {month}
                      </div>
                      <div className="text-[11px] font-semibold opacity-90">({weeks})</div>
                    </div>
                  </div>
                  <div
                    className={`mt-2.5 rounded-full px-2.5 py-0.5 text-center text-[11px] font-bold ${mt.pillBgClass}`}
                  >
                    {theme}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div className="space-y-2.5">
                    {sampleTasks.map((taskLabel, idx) => {
                      const key = `${month}-${idx}`;
                      return (
                        <Checkbox
                          key={key}
                          month={month}
                          checked={Boolean(checkedTasks[key])}
                          onChange={(val) => toggleTask(key, val)}
                          label={taskLabel}
                        />
                      );
                    })}
                  </div>

                  <div
                    className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold text-ink ${mt.targetBgClass}`}
                  >
                    <Target
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      style={{ color: mt.accentHex }}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="block text-[10px] uppercase tracking-wider opacity-75">
                        Target:
                      </strong>
                      {target}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Buttons & Badges */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card accent="red" radius="md">
          <h3 className="font-display text-base font-extrabold text-ink">
            Button Variants &amp; States
          </h3>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary Red</Button>
            <Button variant="gold">Gold Accent</Button>
            <Button variant="outline">Outline Red</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button size="sm" variant="primary">
              Small
            </Button>
            <Button size="md" variant="gold">
              Medium
            </Button>
            <Button size="lg" variant="outline">
              Large
            </Button>
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button variant="outline" disabled>
              Disabled
            </Button>
          </div>
        </Card>

        <Card accent="red" radius="md">
          <h3 className="font-display text-base font-extrabold text-ink">Badges &amp; Pills</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="default">Default</Badge>
            <Badge variant="red">Late / Urgent</Badge>
            <Badge variant="gold">Gold Milestone</Badge>
            <Badge variant="success">Done</Badge>
            <Badge variant="warning">Revisit</Badge>
            <Badge variant="danger">Stuck</Badge>
            <Badge variant="info">In Progress</Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {([1, 2, 3, 4, 5, 6] as MonthNumber[]).map((m) => (
              <Badge key={m} month={m}>
                Month {m} ({MONTH_THEMES[m].name})
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* ProgressBars & ProgressRings */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card accent="red" radius="md">
          <div className="mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand-red" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold text-ink">
              ProgressBar (Timetable Gradient &amp; Month Variants)
            </h3>
          </div>
          <div className="space-y-3">
            {TIMETABLE_PREVIEW.map((row) => (
              <div key={row.day} className="grid grid-cols-[1fr_auto_84px] items-center gap-2.5 sm:grid-cols-[1fr_auto_120px] sm:gap-3">
                <div className="truncate text-xs font-semibold text-ink">
                  {row.day} – <span className="font-normal text-ink-muted">{row.focus}</span>
                </div>
                <span className="text-xs font-medium tabular-nums text-ink-muted">
                  {row.hours}
                </span>
                <ProgressBar value={row.pct} variant="timetable" size="md" />
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {([1, 2, 3, 4, 5, 6] as MonthNumber[]).map((m) => (
              <ProgressBar
                key={m}
                value={m * 15}
                variant="month"
                month={m}
                size="sm"
                showLabel
                label={`Month ${m}`}
              />
            ))}
          </div>
        </Card>

        <Card accent="red" radius="md">
          <div className="mb-4 flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-[#34A853]" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold text-ink">
              ProgressRing &amp; Card Radii
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <ProgressRing value={68} size={108} strokeWidth={9} sublabel="Overall" />
            <ProgressRing value={100} size={82} strokeWidth={7} month={1} sublabel="M1" />
            <ProgressRing value={75} size={82} strokeWidth={7} month={2} sublabel="M2" />
            <ProgressRing value={45} size={82} strokeWidth={7} month={3} sublabel="M3" />
            <ProgressRing value={30} size={82} strokeWidth={7} month={4} sublabel="M4" />
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs font-semibold">
            <Card radius="sm" padding="sm" accent="gold" tinted>
              16px (sm)
            </Card>
            <Card radius="md" padding="sm" accent="month3" tinted>
              22px (md)
            </Card>
            <Card radius="lg" padding="sm" accent="month5" variant="sticker" tinted>
              28px (sticker)
            </Card>
          </div>
        </Card>
      </div>

      {/* Comic-Book Hero Mascot, Illustrations, XP Bar & Sticker Achievements */}
      <div className="mt-6 space-y-6">
        <XpLevelBar demoXpStats={buildDemoXpStats(32, 34, 7)} />

        <Card accent="red" radius="lg" variant="sticker" className="comic-halftone">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-ink">
                AI Buddy Mascot (&ldquo;Byte&rdquo;) — 6 Expressions
              </h3>
              <p className="text-xs text-ink-muted">
                Friendly hero robot with red cape, idle blink/bob animations, and comic speech bubbles.
              </p>
            </div>
            <Badge variant="red" sticker>
              Original SVG
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {MASCOT_MOODS.map((item) => (
              <div
                key={item.mood}
                className="flex flex-col items-center justify-between gap-2 rounded-2xl border-2 border-[#1F2430]/15 bg-white/95 p-3 text-center dark:border-white/15 dark:bg-[#151a26]"
              >
                <Mascot mood={item.mood} size="md" speech={item.speech} speechPlacement="top" />
                <Badge variant="default" sticker>
                  {item.label}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card accent="gold" radius="md">
          <h3 className="font-display text-base font-extrabold text-ink">
            Custom Comic SVG Illustrations (Task Types, Difficulty, Months &amp; Projects)
          </h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-2xl border-2 border-[#1F2430]/15 bg-poster-pink/40 p-3.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Task Types &amp; DSA Difficulty
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['study', 'practice', 'build', 'revise'] as const).map((t) => (
                  <Badge key={t} variant="default" sticker>
                    <TaskTypeIllustration type={t} size={18} />
                    {t}
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(['Easy', 'Medium', 'Hard'] as const).map((d) => (
                  <Badge
                    key={d}
                    variant={d === 'Easy' ? 'success' : d === 'Medium' ? 'warning' : 'danger'}
                    sticker
                  >
                    <DifficultyIllustration difficulty={d} size={18} />
                    {d}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border-2 border-[#1F2430]/15 bg-month-2-tint/50 p-3.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Month, Project &amp; Hero 3D Tiles
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {([1, 2, 3, 4, 5, 6] as MonthNumber[]).map((m) => (
                  <MonthStickerIllustration key={m} month={m} size={36} />
                ))}
                <ProjectStickerIllustration size={36} />
                <StreakFlame3D size={36} active />
                <Trophy3D size={36} />
                <Bell3D size={32} urgent />
              </div>
            </div>
          </div>
        </Card>

        <AchievementsSection
          demoUnlockedIds={['first-tick', 'momentum-10', 'week-warrior', 'dsa-30', 'streak-7']}
        />
      </div>

      {/* Task U1: Elevation 0..5, 3D Controls, Typography & Empty State */}
      <div className="mt-6 space-y-6">
        <Card accent="gold" radius="md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-ink">
                3D Toy Depth System (Elevation 0–5, Typography &amp; Form Controls)
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Tokens in tailwind.config.ts + src/styles/depth.css (light + neon-navy dark mode).
              </p>
            </div>
            <span className="toy-stat-number-stroked text-3xl tabular-nums">144+ XP</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(['shadow-elev-0', 'shadow-elev-1', 'shadow-elev-2', 'shadow-elev-3', 'shadow-elev-4', 'shadow-elev-5'] as const).map(
              (shadowCls, idx) => (
                <div
                  key={shadowCls}
                  className={`flex h-16 flex-col items-center justify-center rounded-2xl border-2 border-[#1F2430]/25 bg-white text-center dark:border-navy-border dark:bg-navy-elevated ${shadowCls}`}
                >
                  <span className="font-display text-sm font-extrabold text-ink">Elev {idx}</span>
                  <span className="text-[10px] font-semibold text-ink-muted">{shadowCls}</span>
                </div>
              )
            )}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Inset 3D Input
              </label>
              <input
                type="text"
                defaultValue="Binary Search on Answer"
                className="toy-input w-full rounded-xl border-[#1F2430]/25 bg-white px-3 py-2 text-sm font-semibold text-ink dark:border-navy-border dark:bg-navy-base"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Inset 3D Select
              </label>
              <select
                defaultValue="Month 2"
                className="toy-input w-full rounded-xl border-[#1F2430]/25 bg-white px-3 py-2 text-sm font-semibold text-ink dark:border-navy-border dark:bg-navy-base"
              >
                <option>Month 1 · Foundation</option>
                <option>Month 2</option>
                <option>Month 5 · RAG &amp; LLMs</option>
              </select>
            </div>

            <div className="flex items-center justify-between rounded-2xl border-2 border-[#1F2430]/15 bg-poster-pink/50 px-4 py-3 dark:border-navy-border dark:bg-navy-elevated">
              <div>
                <div className="text-xs font-extrabold text-ink">Chunky 3D Switch</div>
                <div className="text-[11px] font-semibold text-ink-muted">
                  {switchChecked ? 'Active ON' : 'Muted OFF'}
                </div>
              </div>
              <Switch
                checked={switchChecked}
                onChange={setSwitchChecked}
                label="Chunky 3D Switch"
              />
            </div>
          </div>
        </Card>

        <EmptyState
          illustration="search"
          title="No Matching Hero Missions"
          description="Try clearing your topic filter or ask Byte to suggest a fresh DSA warm-up!"
          actionLabel="Reset Filters"
          onAction={() => toast.info('Empty state action clicked!')}
        />
      </div>

      {/* Modal, BottomSheet, Toasts & Skeletons */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card accent="red" radius="md">
          <h3 className="font-display text-base font-extrabold text-ink">
            Modal, BottomSheet &amp; Speech-Bubble Toasts
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            Click below to test overlay modal accessibility (Escape / backdrop) and live toast queue.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              Open Sample Modal
            </Button>
            <Button variant="outline" onClick={() => setSheetOpen(true)}>
              Open Bottom Sheet
            </Button>
            <Button
              variant="gold"
              onClick={() => toast.success(TOAST_COPY.taskDone)}
            >
              Success Toast
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.error('Offline: changes queued for sync.')}
            >
              Error Toast
            </Button>
            <Button
              variant="ghost"
              onClick={() => toast.info('Sunday Revision Day reminder ready.')}
            >
              Info Toast
            </Button>
          </div>
        </Card>

        <Card accent="red" radius="md">
          <h3 className="font-display text-base font-extrabold text-ink">Skeleton Loaders</h3>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" />
              <div className="flex-1 space-y-2">
                <Skeleton variant="text" className="w-1/2" />
                <Skeleton variant="text" className="w-4/5" />
              </div>
            </div>
            <Skeleton variant="rect" className="h-14" />
          </div>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Poster Modal"
        description="Reusable accessible dialog for adding LeetCode logs, task notes, or project milestones."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                toast.success('Modal action confirmed!');
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Modals lock background scroll, close on <kbd className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">Esc</kbd> or backdrop click, and share the rounded crimson poster styling.
        </p>
      </Modal>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sticker Bottom Sheet"
        description="Mobile drag-to-close sheet with 3D comic outline & glossy header."
      >
        <p className="text-sm text-ink-muted">
          Everything inside sheets stays scroll-contained (`overscroll-sheet`) and adapts smoothly from bottom sheet on phones to centered dialog on desktop.
        </p>
      </BottomSheet>
    </AppShell>
  );
}
