// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-NVNLXGLTWJ
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Flame, Layers, Moon, Smartphone, Sun, Trash2 } from 'lucide-react';
import { PosterBackground } from '@/components/layout';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  PageContainer,
  ResponsiveGrid,
  ResponsiveTable,
  ScrollRow,
  Section,
  Stack,
  TouchTarget,
  type ResponsiveColumn,
} from '@/components/ui';
import {
  useBreakpoint,
  useIsMobile,
  usePrefersReducedMotion,
  useViewportHeight,
} from '@/hooks/useResponsive';

interface DemoRow {
  id: string;
  week: string;
  topic: string;
  target: string;
  status: 'Done' | 'In Progress' | 'Upcoming';
}

const DEMO_ROWS: DemoRow[] = [
  { id: '1', week: 'W1', topic: 'Java + Arrays', target: '10 Qs', status: 'Done' },
  { id: '2', week: 'W5', topic: 'React + TypeScript', target: '20 Qs', status: 'In Progress' },
  { id: '3', week: 'W12', topic: 'FastAPI + MLflow', target: '30 Qs', status: 'In Progress' },
  { id: '4', week: 'W20', topic: 'RAG + AI Agents', target: '40 Qs', status: 'Upcoming' },
];

const COLUMNS: ResponsiveColumn<DemoRow>[] = [
  { key: 'week', header: 'Week', cell: (r) => <Badge variant="red">{r.week}</Badge> },
  { key: 'topic', header: 'Focus Topic', cell: (r) => <span className="font-bold">{r.topic}</span> },
  { key: 'target', header: 'DSA Target', cell: (r) => <span className="tabular-nums">{r.target}</span> },
  {
    key: 'status',
    header: 'Status',
    align: 'right',
    cell: (r) => (
      <Badge variant={r.status === 'Done' ? 'success' : r.status === 'In Progress' ? 'info' : 'default'}>
        {r.status}
      </Badge>
    ),
  },
];

export function ResponsiveTestPage() {
  const breakpoint = useBreakpoint();
  const isMobile = useIsMobile();
  const viewportHeight = useViewportHeight();
  const reducedMotion = usePrefersReducedMotion();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sampleInput, setSampleInput] = useState('');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem('ai-roadmap-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-dvh-fallback relative pb-safe-bottom pt-safe-top">
      <PosterBackground />

      <header className="sticky top-0 z-30 border-b border-poster-border/80 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#151a26]/95">
        <PageContainer className="flex h-16 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-xs font-bold text-brand-red-deep hover:bg-month-1-tint"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </Link>
            <span className="truncate font-display text-sm font-extrabold text-ink sm:text-base">
              Responsive Foundation Test
            </span>
          </div>

          <TouchTarget
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleTheme}
            className="border border-poster-border/70 bg-white text-ink dark:border-white/15 dark:bg-[#19202e]"
          >
            {isDark ? <Sun className="h-4 w-4 text-brand-gold" /> : <Moon className="h-4 w-4" />}
          </TouchTarget>
        </PageContainer>
      </header>

      <main className="relative z-10">
        <PageContainer>
          {/* Fluid Typography & Hook Telemetry */}
          <Section spacing="normal">
            <Card accent="red" radius="md">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="red">Dev Primitives Lab</Badge>
                <Badge variant="gold">
                  <Smartphone className="h-3 w-3" aria-hidden="true" />
                  <span>Breakpoint: {breakpoint}</span>
                </Badge>
                <Badge variant={isMobile ? 'info' : 'success'}>
                  {isMobile ? 'Mobile (<768px)' : 'Desktop (>=768px)'}
                </Badge>
                <Badge variant="default">Height: {viewportHeight}px</Badge>
                <Badge variant={reducedMotion ? 'warning' : 'default'}>
                  Reduced Motion: {String(reducedMotion)}
                </Badge>
              </div>

              <h1 className="fluid-display-xl mt-4 font-display font-black italic leading-tight text-ink">
                Fluid Hero Title <span className="text-brand-red">28px → 72px</span>
              </h1>
              <h2 className="fluid-h1 mt-2 font-display font-extrabold text-ink">
                Fluid H1 Section Heading
              </h2>
              <p className="mt-2 text-base leading-relaxed text-ink-muted">
                Body text defaults to 16px across viewports, and inputs stay &ge; 16px on mobile so
                iOS Safari never auto-zooms on focus.
              </p>

              <Stack direction="responsive" gap="sm" align="start" className="mt-4">
                <Button variant="primary" onClick={() => setSheetOpen(true)}>
                  Open Draggable BottomSheet
                </Button>
                <input
                  type="text"
                  value={sampleInput}
                  onChange={(e) => setSampleInput(e.target.value)}
                  placeholder="Test 16px mobile input (no iOS zoom)..."
                  aria-label="Test 16px input"
                  className="min-h-[44px] w-full flex-1 rounded-xl border border-poster-border bg-white px-3.5 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:w-auto sm:text-sm"
                />
                <TouchTarget
                  aria-label="Sample 44px touch target button"
                  className="border border-poster-border bg-month-1-tint text-brand-red-deep"
                >
                  <Trash2 className="h-4 w-4" />
                </TouchTarget>
              </Stack>
            </Card>
          </Section>

          {/* ResponsiveGrid 1 -> 2 -> 3 -> 4 */}
          <Section
            title="ResponsiveGrid (1 → 2 → 3 → 4)"
            subtitle="Scales progressively across base (320px), sm (640px), lg (1024px), and xl (1280px)."
            spacing="compact"
          >
            <ResponsiveGrid cols={4}>
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx} accent={`month${idx}` as 'month1'} tinted radius="md">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold text-ink">
                    <Layers className="h-4 w-4 text-brand-red" aria-hidden="true" />
                    <span>Grid Tile {idx}</span>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    Equal-width responsive cell with zero horizontal overflow at 320px.
                  </p>
                </Card>
              ))}
            </ResponsiveGrid>
          </Section>

          {/* ScrollRow with fade edges */}
          <Section
            title="ScrollRow (Snap + Fade Edges)"
            subtitle="Swipe horizontally on touchscreens; edge gradients appear automatically when scrollable."
            spacing="compact"
          >
            <ScrollRow ariaLabel="Demo scrollable roadmap cards">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Card
                  key={n}
                  accent={`month${n}` as 'month1'}
                  tinted
                  radius="md"
                  className="w-[240px] shrink-0 snap-start"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-ink">
                      Month {n}
                    </span>
                    <Flame className="h-4 w-4 text-brand-red" aria-hidden="true" />
                  </div>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    Snap-aligned horizontal card with soft scroll fade.
                  </p>
                </Card>
              ))}
            </ScrollRow>
          </Section>

          {/* ResponsiveTable */}
          <Section
            title="ResponsiveTable (Table on md+, Stacked Cards on Mobile)"
            subtitle="Resize across 768px to switch seamlessly between stacked cards and table rows."
            spacing="compact"
          >
            <Card accent="red" radius="md">
              <ResponsiveTable data={DEMO_ROWS} columns={COLUMNS} keyExtractor={(r) => r.id} />
            </Card>
          </Section>
        </PageContainer>
      </main>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Draggable BottomSheet"
        description="Swipe down on mobile (<768px) or press Esc to close."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<Check className="h-4 w-4" />}
              onClick={() => setSheetOpen(false)}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Uses <code>100dvh</code> height cap with <code>100vh</code> fallback and{' '}
          <code>env(safe-area-inset-bottom)</code> footer spacing so the home bar never overlaps
          actions.
        </p>
      </BottomSheet>
    </div>
  );
}

export default ResponsiveTestPage;
