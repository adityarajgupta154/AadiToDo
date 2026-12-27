// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-J2BTIXVIYO
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';
import { CHART_TOOLTIP_STYLE, ChartCard } from '@/components/charts';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  HandDrawnUnderline,
  StatTile,
  StickyNote,
} from '@/components/notebook';
import { Badge, Button, Card, CountUp, ScrollRow, StaggerGrid, StaggerItem } from '@/components/ui';
import { computeA2zPaceEstimate } from '@/data/a2z/selectors';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import { A2zAnalyticsBlock } from '@/features/a2z/A2zAnalyticsBlock';
import { A2zCustomChartsCard } from '@/features/a2z/A2zCustomChartsCard';
import { useA2zSync } from '@/features/a2z/useA2zStore';
import { useIsMobile } from '@/hooks/useResponsive';
import {
  useLeetCode,
  useLogs,
  useQuizAttempts,
  useQuizStats,
  useRoadmapMetrics,
  useTasks,
  useWeeks,
} from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { getMasteryBadgeMeta } from '@/utils/topicQuiz';
import {
  buildDifficultySplitSeries,
  buildDsaOverTimeSeries,
  buildMonthCompletionSeries,
  buildTrackHoursSeries,
  buildWeakTopicsSeries,
  buildWeeklyHoursSeries,
} from '@/utils/analytics';

export function AnalyticsPage() {
  const isMobile = useIsMobile();
  const [mobileChartMode, setMobileChartMode] = useState<'stack' | 'swipe'>('stack');
  const { weeks, loading: weeksLoading } = useWeeks();
  const { tasks, loading: tasksLoading } = useTasks();
  const { questions, loading: dsaLoading } = useLeetCode();
  const { logs, loading: logsLoading } = useLogs();
  const quizStats = useQuizStats();
  const quizAttempts = useQuizAttempts();
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);
  const { progressBySection: a2zProgressBySection, settings: a2zSettings } = useA2zSync(0);
  const a2zPace = useMemo(
    () =>
      computeA2zPaceEstimate(
        A2Z_SHEET,
        a2zProgressBySection,
        a2zSettings?.paceTargetPerWeek ?? 15
      ),
    [a2zProgressBySection, a2zSettings?.paceTargetPerWeek]
  );
  const {
    dailyTargetHours,
    currentWeekIndex,
    overall,
    monthProgress,
    dsaSummary,
    hoursSummary,
  } = useRoadmapMetrics();

  const loading = weeksLoading || tasksLoading || dsaLoading || logsLoading;

  const weeklyHoursData = useMemo(
    () => buildWeeklyHoursSeries(weeks, logs, currentWeekIndex, dailyTargetHours),
    [weeks, logs, currentWeekIndex, dailyTargetHours]
  );

  const dsaTimelineData = useMemo(() => buildDsaOverTimeSeries(questions), [questions]);

  const sortedQuizTopics = useMemo(
    () =>
      Object.values(quizStats).sort(
        (a, b) => (b.lastAttemptAt || '').localeCompare(a.lastAttemptAt || '')
      ),
    [quizStats]
  );
  const difficultyData = useMemo(() => buildDifficultySplitSeries(questions), [questions]);
  const weakTopicsData = useMemo(() => buildWeakTopicsSeries(questions), [questions]);
  const monthCompletionData = useMemo(
    () => buildMonthCompletionSeries(monthProgress),
    [monthProgress]
  );
  const trackHoursData = useMemo(() => buildTrackHoursSeries(tasks), [tasks]);

  const hasAnyHours = logs.some((l) => l.hoursStudied > 0);
  const hasAnyRoadmapTasks = overall.total > 0;
  const maxWeakTotal = Math.max(1, ...(weakTopicsData.map((d) => d.totalWeak)));

  const weeklyHoursChart = (
    <ChartCard
      title="Weekly Study Hours vs Target"
      subtitle={`Dashed gold line = ${hoursSummary.weeklyTargetHours}h target (${dailyTargetHours}h/day)`}
      headerRight={<Badge variant="red">{hoursSummary.totalHours}h total</Badge>}
      loading={loading}
      empty={!hasAnyHours}
      emptyTitle="No study hours logged yet"
      emptyMessage="Log daily study sessions to compare your weekly consistency against your target."
      emptyActionLabel="Log Study Hours"
      emptyActionTo="/log"
    >
      <div className="h-[230px] w-full min-w-0 sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={weeklyHoursData}
            margin={{ top: 10, right: 10, left: isMobile ? 4 : -10, bottom: 4 }}
          >
            <defs>
              <linearGradient id="toyBarRed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A9C6E5" />
                <stop offset="100%" stopColor="#7F9DBE" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis
              dataKey="week"
              interval={isMobile ? 'preserveStartEnd' : 0}
              minTickGap={isMobile ? 22 : 10}
              tick={{ fontSize: isMobile ? 10 : 11, fill: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}
            />
            <YAxis
              unit="h"
              hide={isMobile}
              tick={{ fontSize: 11, fill: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}
            />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <ReferenceLine
              y={hoursSummary.weeklyTargetHours}
              stroke="#D94A4A"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <Bar
              dataKey="hours"
              name="Hours Studied"
              fill="url(#toyBarRed)"
              stroke="var(--ink)"
              strokeWidth={1.2}
              radius={[6, 6, 2, 2]}
              maxBarSize={38}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  const dsaOverTimeChart = (
    <ChartCard
      title="DSA Solved Over Time"
      subtitle="Daily solved count & cumulative trajectory"
      headerRight={<Badge variant="info">{dsaSummary.totalSolved} solved</Badge>}
      loading={loading}
      empty={dsaTimelineData.length === 0}
      emptyTitle="No solved DSA questions yet"
      emptyMessage="Mark solved LeetCode problems with dates to track your momentum over time."
      emptyActionLabel="Open DSA Tracker"
      emptyActionTo="/dsa"
    >
      <div className="h-[230px] w-full min-w-0 sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={dsaTimelineData}
            margin={{ top: 10, right: 10, left: isMobile ? 4 : -14, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
            <XAxis
              dataKey="date"
              interval="preserveStartEnd"
              minTickGap={24}
              tickFormatter={(val: string) => (isMobile && val.length >= 10 ? val.slice(5) : val)}
              tick={{ fontSize: isMobile ? 10 : 11, fill: '#6B7280' }}
            />
            <YAxis allowDecimals={false} hide={isMobile} tick={{ fontSize: 11, fill: '#6B7280' }} />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Line
              type="monotone"
              dataKey="cumulative"
              name="Cumulative Solved"
              stroke="#D7263D"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#D7263D' }}
              activeDot={{ r: 7 }}
            />
            <Line
              type="monotone"
              dataKey="solved"
              name="Daily Solved"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={{ r: 3, fill: '#3B82F6' }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  const difficultyChart = (
    <ChartCard
      title="Difficulty Split"
      subtitle="Distribution across Easy, Medium & Hard questions"
      headerRight={<Badge variant="gold">{questions.length} logged</Badge>}
      loading={loading}
      empty={difficultyData.length === 0}
      emptyTitle="No questions to split yet"
      emptyMessage="Log Easy, Medium, and Hard problems to inspect your difficulty balance."
      emptyActionLabel="Log First Question"
      emptyActionTo="/dsa"
    >
      <div className="h-[240px] w-full min-w-0 sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={difficultyData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="44%"
              innerRadius="46%"
              outerRadius="72%"
              paddingAngle={4}
            >
              {difficultyData.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  const weakTopicsChart = (
    <ChartCard
      title="Weak Topics (Revisit & Stuck)"
      subtitle="Tags with the highest Revisit + Stuck count for Sunday revision"
      headerRight={
        <Badge variant="warning">
          {dsaSummary.revisitCount + dsaSummary.stuckCount} queued
        </Badge>
      }
      loading={loading}
      empty={weakTopicsData.length === 0}
      emptyTitle="No weak topics detected"
      emptyMessage="Great job — or mark tricky questions as Revisit/Stuck in the DSA Tracker."
      emptyActionLabel="Review DSA Tracker"
      emptyActionTo="/dsa"
    >
      {/* Ranked List on mobile (< md), stacked BarChart on md+ */}
      <div className="space-y-2.5 md:hidden">
        {weakTopicsData.map((item, idx) => {
          const pct = Math.round((item.totalWeak / maxWeakTotal) * 100);
          return (
            <div
              key={item.tag}
              className="rounded-xl border border-poster-border/60 bg-poster-pink/40 px-3 py-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-extrabold text-ink">
                  #{idx + 1} {item.tag}
                </span>
                <div className="flex items-center gap-1.5">
                  {item.revisit > 0 && <Badge variant="warning">{item.revisit} Revisit</Badge>}
                  {item.stuck > 0 && <Badge variant="danger">{item.stuck} Stuck</Badge>}
                </div>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200/80">
                <div
                  className="h-full rounded-full bg-ribbon-red"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden h-[260px] w-full min-w-0 md:block">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            layout="vertical"
            data={weakTopicsData}
            margin={{ top: 6, right: 16, left: 6, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
            <YAxis
              type="category"
              dataKey="tag"
              width={86}
              tick={{ fontSize: 11, fill: '#1F2430' }}
            />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Bar dataKey="revisit" name="Revisit" stackId="weak" fill="#F5B301" stroke="#1F2430" strokeWidth={1.4} />
            <Bar
              dataKey="stuck"
              name="Stuck"
              stackId="weak"
              fill="#D7263D"
              stroke="#1F2430"
              strokeWidth={1.4}
              radius={[0, 8, 8, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  const monthCompletionChart = (
    <ChartCard
      title="Month-Wise Roadmap Completion"
      subtitle="Task completion percentage across all 6 months"
      headerRight={
        <Badge variant="success">
          {overall.done}/{overall.total} tasks
        </Badge>
      }
      loading={loading}
      empty={!hasAnyRoadmapTasks}
      emptyTitle="Roadmap tasks not loaded"
      emptyMessage="Sign in or check Settings to seed your 24-week roadmap tasks."
      emptyActionLabel="Open Settings"
      emptyActionTo="/settings"
      className="lg:col-span-2"
    >
      <div className="h-[230px] w-full min-w-0 sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={monthCompletionData}
            margin={{ top: 10, right: 12, left: isMobile ? 4 : -10, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
            <XAxis
              dataKey="month"
              tickFormatter={(m: string) => (isMobile ? m.replace('Month ', 'M') : m)}
              tick={{ fontSize: isMobile ? 11 : 12, fill: '#1F2430', fontWeight: 700 }}
            />
            <YAxis
              domain={[0, 100]}
              unit="%"
              hide={isMobile}
              tick={{ fontSize: 11, fill: '#6B7280' }}
            />
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              formatter={(value: number, _name, item) => [
                `${value}% (${item.payload.done}/${item.payload.total} tasks)`,
                item.payload.label,
              ]}
            />
            <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Bar
              dataKey="percent"
              name="Completion %"
              radius={[12, 12, 4, 4]}
              stroke="#1F2430"
              strokeWidth={1.8}
              maxBarSize={56}
            >
              {monthCompletionData.map((entry) => (
                <Cell key={entry.month} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  const trackBreakdownChart = (
    <ChartCard
      title="Hours & Task Progress by Track"
      subtitle="Planned vs completed/logged hours across Java, DSA, Python, React, ML & AI"
      loading={loading}
      empty={!hasAnyRoadmapTasks}
      emptyTitle="No track tasks loaded"
      emptyMessage="Sign in or reset roadmap tasks to inspect track-wise hours."
      className="lg:col-span-2"
    >
      <div className="h-[240px] w-full min-w-0 sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={trackHoursData}
            margin={{ top: 10, right: 12, left: isMobile ? 4 : -10, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="label" tick={{ fontSize: isMobile ? 10 : 12, fill: 'var(--ink)', fontFamily: 'var(--font-mono)' }} />
            <YAxis hide={isMobile} unit="h" tick={{ fontSize: 11, fill: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }} />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Bar dataKey="plannedHours" name="Planned (h)" fill="#DED5C8" radius={[4, 4, 0, 0]} />
            <Bar
              dataKey="completedHours"
              name="Completed / Spent (h)"
              fill="#A6C5A6"
              stroke="var(--ink)"
              strokeWidth={1.2}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Analytics' }]} />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              Analytics
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-nb-ink-2">
            Your learning performance, progress and insights.
          </p>
        </div>

        {/* Mobile Chart Layout Toggle */}
        <div
          className="inline-flex rounded-[10px] border border-nb-border bg-nb-paper-2/75 p-0.5 lg:hidden"
          role="group"
          aria-label="Chart layout mode"
        >
          <button
            type="button"
            onClick={() => setMobileChartMode('stack')}
            aria-pressed={mobileChartMode === 'stack'}
            className={`min-h-[40px] rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              mobileChartMode === 'stack'
                ? 'bg-nb-paper text-nb-ink notebook-shadow'
                : 'text-nb-ink-2 hover:text-nb-ink'
            }`}
          >
            Stacked
          </button>
          <button
            type="button"
            onClick={() => setMobileChartMode('swipe')}
            aria-pressed={mobileChartMode === 'swipe'}
            className={`min-h-[40px] rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              mobileChartMode === 'swipe'
                ? 'bg-nb-paper text-nb-ink notebook-shadow'
                : 'text-nb-ink-2 hover:text-nb-ink'
            }`}
          >
            Swipe
          </button>
        </div>
      </div>

      {/* Four Tinted StatTiles + Top Focus Area Sticky Note */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile tint="rose" value={`${overall.percent}%`} label="Roadmap" />
          <StatTile tint="sage" value={`${hoursSummary.totalHours.toFixed(1)}h`} label="Study Hours" />
          <StatTile tint="sky" value={dsaSummary.totalSolved} label="DSA Solved" />
          <StatTile
            tint="yellow"
            value={
              sortedQuizTopics.length > 0
                ? `${Math.round(
                    (sortedQuizTopics.reduce((acc, s) => acc + s.bestScore, 0) /
                      (sortedQuizTopics.length * 5)) *
                      100
                  )}%`
                : '0%'
            }
            label="Quiz Mastery"
          />
        </div>

        <StickyNote tint="sticky" tilt={2} tape className="flex flex-col justify-center p-3.5 text-center">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-nb-ink-2">
            Top Focus Area
          </div>
          <div className="mt-1 font-hand text-2xl font-bold leading-tight text-nb-ink">
            {weakTopicsData[0]?.tag ?? 'All Clear!'}
          </div>
          <p className="mt-0.5 text-[10.5px] text-nb-ink-2">
            {weakTopicsData[0]
              ? `${weakTopicsData[0].totalWeak} revisit/stuck items`
              : 'No weak topics right now'}
          </p>
        </StickyNote>
      </div>

      {/* Keep legacy summary hidden cleanly while preserving DOM data hooks */}
      <StaggerGrid className="hidden">
        <StaggerItem>
          <Card accent="month1" tinted hoverable radius="md" padding="sm" className="h-full">
            <div className="text-xs font-bold text-ink-muted">Overall Roadmap</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              <CountUp value={overall.percent} suffix="%" />
            </div>
            <div className="text-[11px] text-ink-muted">
              {overall.done} / {overall.total} tasks
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card accent="month3" tinted hoverable radius="md" padding="sm" className="h-full">
            <div className="text-xs font-bold text-ink-muted">Study Hours</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              <CountUp value={hoursSummary.totalHours} decimals={1} suffix="h" />
            </div>
            <div className="text-[11px] text-ink-muted">
              Target: {hoursSummary.weeklyTargetHours}h/wk
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card accent="month5" tinted hoverable radius="md" padding="sm" className="h-full">
            <div className="text-xs font-bold text-ink-muted">DSA Solved</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              <CountUp value={dsaSummary.totalSolved} />
            </div>
            <div className="text-[11px] text-ink-muted">
              {dsaSummary.revisitCount} revisit · {dsaSummary.stuckCount} stuck
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card accent="month2" tinted hoverable radius="md" padding="sm" className="h-full">
            <div className="text-xs font-bold text-ink-muted">Top Focus Area</div>
            <div className="mt-1 truncate font-display text-xl font-extrabold text-ink">
              {weakTopicsData[0]?.tag ?? 'All Clear'}
            </div>
            <div className="text-[11px] text-ink-muted">
              {weakTopicsData[0]
                ? `${weakTopicsData[0].totalWeak} queued Qs`
                : 'No weak tags'}
            </div>
          </Card>
        </StaggerItem>
      </StaggerGrid>

      {/* Mobile Horizontal Swipe Mode */}
      {mobileChartMode === 'swipe' && (
        <div className="mt-6 lg:hidden">
          <ScrollRow ariaLabel="Swipe between analytics charts">
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">{weeklyHoursChart}</div>
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">{dsaOverTimeChart}</div>
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">{difficultyChart}</div>
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">{weakTopicsChart}</div>
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">
              {monthCompletionChart}
            </div>
            <div className="w-[88vw] max-w-[420px] shrink-0 snap-center">
              {trackBreakdownChart}
            </div>
          </ScrollRow>
        </div>
      )}

      {/* Stacked Mobile / 2-Column Desktop Charts Grid */}
      <div
        className={`mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2 ${
          mobileChartMode === 'swipe' ? 'hidden lg:grid' : 'grid'
        }`}
      >
        {weeklyHoursChart}
        {dsaOverTimeChart}
        {difficultyChart}
        {weakTopicsChart}
        {monthCompletionChart}
        {trackBreakdownChart}
      </div>

      {/* Striver A2Z Sheet Section Progress + Pace Estimate */}
      <div className="mt-6 space-y-4" data-testid="analytics-a2z-section">
        <Card accent="month3" radius="md" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-extrabold text-ink sm:text-lg">
              Striver A2Z Pace Estimate
            </h2>
            <p className="text-xs font-medium text-ink-muted">
              {a2zPace.solvedTotal}/{a2zPace.problemsTotal} solved ({a2zPace.percent}%) ·{' '}
              {a2zPace.projectedDateLabel
                ? `Projected finish: ${a2zPace.projectedDateLabel} (${a2zPace.weeklyPace}/wk vs ${a2zPace.paceTargetPerWeek}/wk target)`
                : `Solve A2Z problems to project your completion date (${a2zPace.paceTargetPerWeek}/wk target)`}
            </p>
          </div>
          <Link to="/roadmap/a2z">
            <Button size="sm" variant="primary">
              Open A2Z Sheet →
            </Button>
          </Link>
        </Card>
        <A2zAnalyticsBlock sheet={A2Z_SHEET} progressBySection={a2zProgressBySection} />
        <A2zCustomChartsCard progressBySection={a2zProgressBySection} />
      </div>

      {/* Topic Quiz Mastery List */}
      <Card
        accent="gold"
        radius="md"
        className="mt-6"
        data-testid="analytics-topic-mastery"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-ink sm:text-lg">
              Topic Mastery (Quizzes)
            </h2>
            <p className="text-xs text-ink-muted">
              {quizAttempts.length} total quiz {quizAttempts.length === 1 ? 'attempt' : 'attempts'} ·{' '}
              Green 4–5/5 · Yellow 3/5 · Red 0–2/5
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => openTopicQuiz()}
          >
            Start Topic Quiz
          </Button>
        </div>

        {sortedQuizTopics.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-poster-border/70 px-3 py-4 text-center text-xs font-medium text-ink-muted">
            Complete a 5-question Java quiz from Today&apos;s Plan to track topic mastery here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedQuizTopics.map((stat) => {
              const badge = getMasteryBadgeMeta(stat.bestScore);
              return (
                <div
                  key={stat.topicId}
                  data-testid={`mastery-topic-${stat.topicId}`}
                  className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1F2430]/20 bg-white p-3 dark:border-navy-border dark:bg-navy-elevated"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="red">Java</Badge>
                      <span className="truncate font-display text-sm font-extrabold text-ink">
                        {stat.topicName}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-ink-muted">
                      Last: {stat.lastScore}/5 · {stat.attempts} attempt{stat.attempts === 1 ? '' : 's'}
                      {stat.wrongQuestionIds.length > 0
                        ? ` · ${stat.wrongQuestionIds.length} to revise`
                        : ''}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <button
                      type="button"
                      onClick={() =>
                        openTopicQuiz({ language: stat.language, topicId: stat.topicId })
                      }
                      className="text-[11px] font-extrabold text-brand-red hover:underline"
                    >
                      Retake →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
