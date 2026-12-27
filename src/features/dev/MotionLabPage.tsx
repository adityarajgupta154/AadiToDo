// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PU4ULAIBCV
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Gauge, Magnet, RotateCcw, Smartphone, Sparkles, Vibrate } from 'lucide-react';
import { AppShell, RibbonBanner } from '@/components/layout';
import { Badge, Button, Card, FlipCard3D, type MonthNumber } from '@/components/ui';
import { HeroLogo3D, MonthTower3D, TrophyShelf3D } from '@/three';
import { m as motion } from 'framer-motion';
import {
  CheckStampAnimated,
  CountUpNumber,
  DrawArrow,
  DrawCircle,
  DrawUnderline,
  InkFillBar,
  InkFillRing,
  LineBoil,
  MascotReactions,
  NOTEBOOK_DURATIONS,
  NOTEBOOK_EASINGS,
  OrbitText,
  PAGE_FLIP_CONFIG,
  PaperLift,
  PourScroll,
  PushStack,
  Reveal,
  ScrollScene,
  SketchLoader,
  Stagger,
  StaggerItem,
  StickyDrop,
  WaterfillLogo,
  XpPop,
  stampPop,
  tabSwap,
  toggleFpsMeterOverlay,
  useAnimationLoop,
  useHaptics,
  useInView,
  useMagnetic,
  useMotion,
  useMotionLevel,
  useScrollProgress,
  useTilt,
  type FunLevelPreference,
  type WaterfillShape,
} from '@/motion';
import { playSfx, unlockSoundPack } from '@/lib/soundPack';

const LazyPaperConfetti = lazy(() =>
  import('@/motion/PaperConfetti').then((m) => ({ default: m.PaperConfetti }))
);

function N2MicroInteractionsGallery() {
  const [checked, setChecked] = useState(false);
  const [xpKey, setXpKey] = useState(0);
  const [confettiOn, setConfettiOn] = useState(false);
  const [pct, setPct] = useState(68);
  const [stickyKey, setStickyKey] = useState(0);

  return (
    <Card accent="gold" radius="md">
      <Suspense fallback={null}>
        <LazyPaperConfetti active={confettiOn} onDone={() => setConfettiOn(false)} />
      </Suspense>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-nb-ink">
            N2 Sketchbook Micro-Interactions Gallery
          </h2>
          <p className="text-xs text-nb-ink-2">
            All reusable primitives respecting Full / Lite / Off &amp; reduced motion
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="gold" onClick={() => setConfettiOn(true)}>
            Paper Confetti
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPct((p) => (p >= 95 ? 25 : p + 25))}>
            Ink Fill ({pct}%)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* Strokes */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="font-mono text-[10px] uppercase text-nb-ink-2">Draw Strokes</div>
          <div className="mt-2 font-hand text-2xl font-bold text-nb-ink">
            <DrawCircle>Great!</DrawCircle>
          </div>
          <DrawUnderline className="mt-1" />
          <DrawArrow className="mt-2" />
        </div>

        {/* Ink Fill + CountUp */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="font-mono text-[10px] uppercase text-nb-ink-2">InkFill + CountUp</div>
          <div className="mt-2 flex items-center gap-3">
            <InkFillRing value={pct} size={56} />
            <div className="flex-1 space-y-2">
              <div className="font-hand text-2xl font-bold text-nb-ink">
                <CountUpNumber value={pct * 10} suffix=" XP" />
              </div>
              <InkFillBar value={pct} />
            </div>
          </div>
        </div>

        {/* CheckStamp + XpPop */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="font-mono text-[10px] uppercase text-nb-ink-2">CheckStamp + XpPop</div>
          <div className="relative mt-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setChecked((c) => !c);
                if (!checked) setXpKey((k) => k + 1);
              }}
              data-testid="n2-demo-check"
              className="flex min-h-[44px] items-center gap-2 rounded-[8px] border border-nb-border px-3 text-xs font-semibold text-nb-ink"
            >
              <CheckStampAnimated checked={checked} />
              <span className={checked ? 'nb-pencil-strike text-nb-ink-2' : ''}>
                Solve Two Sum
              </span>
            </button>
            {xpKey > 0 && <XpPop triggerKey={xpKey} label="+10 XP" className="absolute -top-3 right-2" />}
          </div>
        </div>

        {/* StickyDrop + PaperLift */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-nb-ink-2">StickyDrop + PaperLift</span>
            <button
              type="button"
              onClick={() => setStickyKey((k) => k + 1)}
              className="text-[11px] font-semibold text-nb-red underline"
            >
              Replay
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <StickyDrop key={stickyKey} tilt={-2} className="rounded-[4px] border border-nb-ink/80 bg-[var(--tint-sticky)] px-2.5 py-1.5 font-hand text-base font-bold text-nb-ink notebook-shadow">
              Pinned!
            </StickyDrop>
            <PaperLift className="rounded-[8px] border border-nb-border bg-nb-paper-2 px-3 py-2 text-xs font-semibold text-nb-ink">
              Hover Lift
            </PaperLift>
          </div>
        </div>

        {/* SketchLoader + LineBoil */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="font-mono text-[10px] uppercase text-nb-ink-2">SketchLoader + LineBoil</div>
          <div className="mt-2 flex items-center gap-4">
            <SketchLoader size={44} />
            <LineBoil className="rounded-[8px] border border-nb-ink/70 bg-[var(--tint-sky)] px-3 py-1.5 font-hand text-xl font-bold text-nb-ink">
              Boil!
            </LineBoil>
          </div>
        </div>

        {/* MascotReactions */}
        <div className="rounded-[10px] border border-nb-border bg-nb-paper p-3">
          <div className="font-mono text-[10px] uppercase text-nb-ink-2">MascotReactions</div>
          <div className="mt-2 flex items-center gap-3">
            <MascotReactions className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-nb-ink/70 bg-[var(--tint-rose)] text-xl">
              🤖
            </MascotReactions>
            <span className="text-xs text-nb-ink-2">Bobs gently, tilts on hover, pauses off-screen.</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function PageFlipLabPreview() {
  const level = useMotionLevel();
  const [durationMs, setDurationMs] = useState<number>(PAGE_FLIP_CONFIG.desktopDurationMs);
  const [perspectivePx, setPerspectivePx] = useState<number>(PAGE_FLIP_CONFIG.desktopPerspectivePx);
  const [scrubAngle, setScrubAngle] = useState<number>(0);
  const [lastFps, setLastFps] = useState<number | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<HTMLDivElement | null>(null);
  const frontLightRef = useRef<HTMLDivElement | null>(null);
  const edgeShadowRef = useRef<HTMLDivElement | null>(null);
  const baseShadowRef = useRef<HTMLDivElement | null>(null);
  const pages = [
    { title: 'Dashboard', tint: 'var(--tint-rose)', desc: "Today's mission, streak sticky & stat tiles." },
    { title: 'Roadmap', tint: 'var(--tint-yellow)', desc: 'M1–M6 divider tabs & 24-week checklist.' },
    { title: 'DSA Journal', tint: 'var(--tint-sky)', desc: 'Solved, Revisit & Stuck counters with PaperTable.' },
    { title: 'Analytics', tint: 'var(--tint-sage)', desc: 'Weekly study hours & difficulty split on graph paper.' },
  ];

  const runFlip = async (direction: 'forward' | 'backward') => {
    if (isFlipping || !stageRef.current || !leafRef.current) return;
    setIsFlipping(true);
    setScrubAngle(0);
    const { startNotebookPageFlip } = await import('@/motion/pageFlipEngine');
    const nextIdx =
      direction === 'forward'
        ? (pageIdx + 1) % pages.length
        : (pageIdx - 1 + pages.length) % pages.length;

    const ctrl = startNotebookPageFlip({
      stageEl: stageRef.current,
      baseEl: stageRef.current,
      leafEl: leafRef.current,
      frontLightEl: frontLightRef.current,
      edgeShadowEl: edgeShadowRef.current,
      baseShadowEl: baseShadowRef.current,
      spineShadowEl: null,
      direction,
      mode: level === 'lite' ? 'lite' : 'full',
      isDesktop: true,
      durationOverrideMs: durationMs,
      perspectiveOverridePx: perspectivePx,
      onCleanup: () => {
        setPageIdx(nextIdx);
        setIsFlipping(false);
      },
    });
    const metrics = await ctrl.done;
    if (metrics) setLastFps(metrics.avgFps);
  };

  const cur = pages[pageIdx];
  const next = pages[(pageIdx + 1) % pages.length];

  return (
    <Card accent="red" radius="md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-nb-ink">
            N1b True 3D Notebook Page-Flip Lab
          </h2>
          <p className="text-xs text-nb-ink-2">
            Two-face WAAPI leaf turning around the left spiral edge
            {lastFps ? ` · Last flip: ~${lastFps} FPS` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" disabled={isFlipping} onClick={() => void runFlip('forward')}>
            Flip Forward →
          </Button>
          <Button size="sm" variant="outline" disabled={isFlipping} onClick={() => void runFlip('backward')}>
            ← Flip Back
          </Button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block rounded-[10px] border border-nb-border bg-nb-paper-2/60 p-2.5 text-xs">
          <div className="mb-1 flex justify-between font-mono text-[11px]">
            <span>Duration</span>
            <strong>{durationMs} ms</strong>
          </div>
          <input
            type="range"
            min={260}
            max={1100}
            step={20}
            value={durationMs}
            onChange={(e) => setDurationMs(Number(e.target.value))}
            className="w-full accent-nb-red"
          />
        </label>
        <label className="block rounded-[10px] border border-nb-border bg-nb-paper-2/60 p-2.5 text-xs">
          <div className="mb-1 flex justify-between font-mono text-[11px]">
            <span>Perspective</span>
            <strong>{perspectivePx} px</strong>
          </div>
          <input
            type="range"
            min={800}
            max={2200}
            step={50}
            value={perspectivePx}
            onChange={(e) => setPerspectivePx(Number(e.target.value))}
            className="w-full accent-nb-red"
          />
        </label>
        <label className="block rounded-[10px] border border-nb-border bg-nb-paper-2/60 p-2.5 text-xs">
          <div className="mb-1 flex justify-between font-mono text-[11px]">
            <span>Frame Scrub</span>
            <strong>{scrubAngle}°</strong>
          </div>
          <input
            type="range"
            min={-180}
            max={0}
            step={5}
            value={scrubAngle}
            onChange={(e) => setScrubAngle(Number(e.target.value))}
            className="w-full accent-nb-red"
          />
        </label>
      </div>

      <div className="mx-auto flex max-w-lg overflow-hidden rounded-[12px] border border-nb-ink/30 bg-nb-paper">
        <div className="notebook-spiral w-7 shrink-0" aria-hidden="true" />
        <div
          ref={stageRef}
          style={{ perspective: `${perspectivePx}px`, perspectiveOrigin: 'left center' }}
          className="relative h-44 flex-1 bg-nb-paper"
        >
          {/* Base underneath */}
          <div className="absolute inset-0 flex flex-col justify-center p-5" style={{ backgroundColor: next.tint }}>
            <span className="font-mono text-[10px] uppercase tracking-wider text-nb-ink-2">Base Page (Next)</span>
            <div className="font-hand text-3xl font-bold text-nb-ink">{next.title}</div>
            <p className="mt-1 text-xs text-nb-ink-2">{next.desc}</p>
          </div>

          <div ref={baseShadowRef} className="nb-flip-base-shadow" aria-hidden="true" />

          {/* Rotating 3D Leaf */}
          <div
            ref={leafRef}
            style={{
              height: '100%',
              transform: !isFlipping && scrubAngle !== 0 ? `rotateY(${scrubAngle}deg)` : undefined,
            }}
            className="nb-flip-leaf"
          >
            <div
              className="nb-flip-face nb-flip-front nb-flip-front--thick flex flex-col justify-center p-5"
              style={{ backgroundColor: cur.tint }}
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-nb-ink-2">Front Leaf (Current)</span>
              <div className="font-hand text-3xl font-bold text-nb-ink">{cur.title}</div>
              <p className="mt-1 text-xs text-nb-ink-2">{cur.desc}</p>
              <div ref={frontLightRef} className="nb-flip-front-light" aria-hidden="true" />
              <div ref={edgeShadowRef} className="nb-flip-edge-shadow" aria-hidden="true" />
            </div>
            <div className="nb-flip-face nb-flip-back">
              <div className="nb-flip-back-tint" />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function NotebookTransitionPreview() {
  const level = useMotionLevel();
  const [pageIdx, setPageIdx] = useState(0);
  const [dir, setDir] = useState<'forward' | 'backward' | 'deeper' | 'shallower'>('forward');
  const [activeTab, setActiveTab] = useState(0);
  const [stampKey, setStampKey] = useState(0);
  const pages = ['Dashboard', 'Roadmap', 'DSA Journal', 'Practice Library'];
  const tabs = ['24-Week Plan', 'A2Z Sheet', 'Settings'];

  const trigger = (nextDir: typeof dir, delta: number) => {
    setDir(nextDir);
    setPageIdx((i) => (i + delta + pages.length) % pages.length);
  };

  const isForward = dir === 'forward' || dir === 'deeper';
  const isStack = dir === 'deeper' || dir === 'shallower';

  return (
    <Card accent="red" radius="md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-nb-ink">
            N1 Notebook Page-Switch Preview
          </h2>
          <p className="text-xs text-nb-ink-2">
            Active level: <strong>{level.toUpperCase()}</strong> · Transform &amp; opacity only
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            unlockSoundPack();
            playSfx('pageFlip', true);
          }}
        >
          Test Page-Flip Sound
        </Button>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={() => trigger('forward', 1)}>
          Forward Turn →
        </Button>
        <Button size="sm" variant="outline" onClick={() => trigger('backward', -1)}>
          ← Back Turn
        </Button>
        <Button size="sm" variant="gold" onClick={() => trigger('deeper', 1)}>
          Stack Deeper ↗
        </Button>
        <Button size="sm" variant="outline" onClick={() => trigger('shallower', -1)}>
          Pop Back ↙
        </Button>
        <Button size="sm" variant="outline" onClick={() => setStampKey((k) => k + 1)}>
          Stamp Pop
        </Button>
      </div>

      <div style={level === 'full' ? { perspective: '1400px' } : undefined}>
        <motion.div
          key={`${pageIdx}-${dir}`}
          initial={
            level === 'off'
              ? { opacity: 1 }
              : level === 'lite'
                ? { opacity: 0.35, y: 8 }
                : isStack
                  ? { opacity: 0.4, x: dir === 'deeper' ? 28 : -18, scale: dir === 'deeper' ? 0.985 : 1.01 }
                  : { opacity: 0.25, x: isForward ? 18 : -18, rotateY: isForward ? -10 : 10, scale: 0.992 }
          }
          animate={{ opacity: 1, x: 0, y: 0, rotateY: 0, scale: 1 }}
          transition={
            level === 'off'
              ? { duration: 0 }
              : {
                  duration: level === 'lite' ? NOTEBOOK_DURATIONS.lite : NOTEBOOK_DURATIONS.desktopPage,
                  ease: NOTEBOOK_EASINGS.paperSettle,
                }
          }
          style={{ transformOrigin: isStack ? 'center center' : 'left center' }}
          className="rounded-[12px] border border-nb-ink/70 bg-nb-paper p-4 notebook-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-nb-ink-2">
                {dir} · {level}
              </span>
              <div className="font-hand text-3xl font-bold text-nb-ink">{pages[pageIdx]}</div>
            </div>
            <motion.span
              key={stampKey}
              variants={stampPop}
              initial={level === 'off' ? 'visible' : 'hidden'}
              animate="visible"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-nb-ink/80 bg-[var(--tint-sage)] font-mono text-xs font-bold text-nb-ink"
            >
              ✓
            </motion.span>
          </div>
        </motion.div>
      </div>

      {/* Tab Swap preview */}
      <div className="mt-4">
        <div className="inline-flex gap-1 rounded-[10px] border border-nb-border bg-nb-paper-2 p-1">
          {tabs.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setActiveTab(idx)}
              className={`min-h-[36px] rounded-[8px] px-3 text-xs font-semibold ${
                activeTab === idx
                  ? 'border border-nb-ink/70 bg-nb-paper text-nb-ink notebook-shadow'
                  : 'text-nb-ink-2'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <motion.div
          key={activeTab}
          variants={tabSwap}
          initial={level === 'off' ? 'visible' : 'hidden'}
          animate="visible"
          className="mt-2 rounded-[10px] border border-nb-border bg-nb-paper-2/60 p-3 text-xs text-nb-ink"
        >
          Tab content: <strong>{tabs[activeTab]}</strong>
        </motion.div>
      </div>
    </Card>
  );
}

function ParticleLoopDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { level, particleScale, isTabHidden } = useMotion();
  const { isInView } = useInView(canvasRef);
  const [tickRate, setTickRate] = useState(0);
  const dotsRef = useRef(
    Array.from({ length: 24 }, (_, idx) => ({
      x: (idx * 37) % 280,
      y: (idx * 23) % 120,
      vx: ((idx % 5) - 2) * 0.055 || 0.04,
      vy: ((idx % 3) - 1) * 0.045 || 0.035,
      r: 4 + (idx % 4),
      color: idx % 3 === 0 ? '#D7263D' : idx % 3 === 1 ? '#F5B301' : '#3B82F6',
    }))
  );

  useAnimationLoop(
    (deltaMs) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      setTickRate(Math.round(1000 / Math.max(1, deltaMs)));
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const activeCount = Math.max(4, Math.round(dotsRef.current.length * particleScale));
      for (let i = 0; i < activeCount; i++) {
        const d = dotsRef.current[i];
        d.x += d.vx * deltaMs;
        d.y += d.vy * deltaMs;
        if (d.x < d.r || d.x > canvas.width - d.r) d.vx *= -1;
        if (d.y < d.r || d.y > canvas.height - d.r) d.vy *= -1;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#1F2430';
        ctx.stroke();
      }
    },
    { ref: canvasRef }
  );

  useEffect(() => {
    if (level !== 'off') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [level]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-ink">
          Particle Canvas ({level === 'full' ? '60 FPS target' : level === 'lite' ? '30 FPS cap' : 'Halted'})
        </span>
        <Badge variant={isInView && !isTabHidden && level !== 'off' ? 'success' : 'default'}>
          {level === 'off' ? 'Paused (Off)' : `${tickRate} Hz`}
        </Badge>
      </div>
      <canvas
        ref={canvasRef}
        width={280}
        height={120}
        className="w-full rounded-xl border-2 border-[#1F2430]/20 bg-poster-pink/40 dark:border-navy-border dark:bg-navy-base"
      />
    </div>
  );
}

export function MotionLabPage() {
  const { preference, level, autoDetectedLevel, fpsEstimate, setPreference } = useMotion();
  const { isSupported: hapticsSupported, vibrate } = useHaptics();
  const [replayKey, setReplayKey] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [waterPct, setWaterPct] = useState(64);
  const [waterShape, setWaterShape] = useState<WaterfillShape>('logo');
  const [stepIdx, setStepIdx] = useState(0);
  const [pourPulse, setPourPulse] = useState(0);
  const [labFlipped, setLabFlipped] = useState(false);

  const progressTargetRef = useRef<HTMLDivElement | null>(null);
  const scrollProgress = useScrollProgress(progressTargetRef);
  const { isInView, isVisibleAndActive } = useInView(progressTargetRef);

  const magneticRef = useRef<HTMLButtonElement | null>(null);
  useMagnetic(magneticRef, { strength: 0.28 });

  const tiltRef = useRef<HTMLDivElement | null>(null);
  const { tilt, permissionState, requestOrientationPermission } = useTilt(tiltRef, {
    maxTilt: 10,
    enableDeviceOrientation: true,
  });

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="gold">DEV Route</Badge>
          <Link to="/" className="font-semibold text-brand-red-deep hover:underline">
            ← Back to Dashboard
          </Link>
        </div>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Activity className="h-4 w-4 text-brand-red" />}
          onClick={() => toggleFpsMeterOverlay()}
        >
          Toggle FPS Overlay (Shift+F)
        </Button>
      </div>

      <RibbonBanner title="Task U2 / N1b / N2 — Motion Engine Lab" />

      <div className="mt-6 space-y-6">
        <PageFlipLabPreview />
        <NotebookTransitionPreview />
        <N2MicroInteractionsGallery />

        {/* 1. Fun Level Controller */}
        <Card accent="red" radius="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">
                Fun Level System (`auto` · `full` · `lite` · `off`)
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Active: <strong>{level}</strong> · Auto recommendation:{' '}
                <strong>{autoDetectedLevel}</strong>
                {fpsEstimate ? ` · 1s probe: ~${fpsEstimate} FPS` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['auto', 'full', 'lite', 'off'] as FunLevelPreference[]).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={preference === mode ? 'primary' : 'outline'}
                  onClick={() => setPreference(mode)}
                >
                  {mode.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>
        </Card>

        {/* 2. Reveal & Stagger Primitives */}
        <Card accent="gold" radius="md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-extrabold text-ink">
              &lt;Reveal /&gt; &amp; &lt;Stagger /&gt; Primitives
            </h2>
            <Button
              size="sm"
              variant="gold"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => setReplayKey((k) => k + 1)}
            >
              Replay Reveals
            </Button>
          </div>

          <div key={replayKey} className="grid gap-4 md:grid-cols-3">
            {(['fadeUp', 'scaleIn', 'pushIn'] as const).map((preset) => (
              <Reveal
                key={preset}
                preset={preset}
                className="toy-card rounded-2xl border-[#1F2430]/20 bg-poster-pink/40 p-4 text-center dark:border-navy-border dark:bg-navy-elevated"
              >
                <Badge variant="red">{preset}</Badge>
                <p className="mt-2 text-xs font-semibold text-ink-muted">
                  Adapts automatically between Full springs, Lite fades, and Off instant states.
                </p>
              </Reveal>
            ))}
          </div>

          <Stagger key={`stagger-${replayKey}`} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {['W1 · Java', 'W2 · Arrays', 'W3 · OOP', 'W4 · Big-O'].map((label) => (
              <StaggerItem
                key={label}
                className="rounded-xl border-2 border-[#1F2430]/15 bg-white p-3 text-center text-xs font-extrabold text-ink dark:border-navy-border dark:bg-navy-card"
              >
                {label}
              </StaggerItem>
            ))}
          </Stagger>
        </Card>

        {/* 3. ScrollScene + useScrollProgress + useInView */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card accent="month3" radius="md">
            <h2 className="font-display text-base font-extrabold text-ink">
              &lt;ScrollScene /&gt; (GSAP + ScrollTrigger)
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Pins in <strong>Full</strong> mode, unpins automatically in <strong>Lite</strong>, static in <strong>Off</strong>.
            </p>
            <ScrollScene
              scrub
              start="top 85%"
              end="bottom 25%"
              onProgress={(p) => setSceneProgress(p)}
              buildTimeline={({ tl, gsap, element }) => {
                const box = element.querySelector('[data-scene-box]');
                if (box) {
                  tl.fromTo(box, { x: -24, scale: 0.94 }, { x: 24, scale: 1.04 });
                  void gsap;
                }
              }}
              className="mt-4 rounded-2xl border-2 border-[#1F2430]/20 bg-month-3-tint/60 p-5"
            >
              <div
                data-scene-box
                className="mx-auto flex h-16 max-w-xs items-center justify-center rounded-xl border-2 border-[#1F2430] bg-white px-4 text-xs font-extrabold text-ink shadow-sticker-sm dark:bg-navy-elevated"
              >
                Scrub Progress: {Math.round(sceneProgress * 100)}%
              </div>
            </ScrollScene>
          </Card>

          <div ref={progressTargetRef}>
            <Card accent="month5" radius="md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-extrabold text-ink">
                  useScrollProgress &amp; useInView
                </h2>
                <Badge variant={isVisibleAndActive ? 'success' : 'default'}>
                  InView: {String(isInView)}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                rAF-throttled viewport travel progress: <strong>{Math.round(scrollProgress * 100)}%</strong>
              </p>
              <div className="toy-progress-track mt-3 h-3.5 w-full overflow-hidden rounded-full bg-white dark:bg-navy-base">
                <div
                  className="toy-progress-tube h-full rounded-full bg-month-5 transition-none"
                  style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                />
              </div>

              <div className="mt-5">
                <ParticleLoopDemo />
              </div>
            </Card>
          </div>
        </div>

        {/* 4. useMagnetic, useTilt, useHaptics */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card accent="month1" radius="md">
            <div className="flex items-center gap-2">
              <Magnet className="h-4 w-4 text-brand-red" aria-hidden="true" />
              <h3 className="font-display text-sm font-extrabold text-ink">useMagnetic</h3>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Desktop pointer magnet (active only in Full mode).
            </p>
            <div className="mt-4 flex justify-center py-2">
              <button
                ref={magneticRef}
                type="button"
                className="toy-pressable toy-pressable-red rounded-2xl bg-ribbon-red px-5 py-2.5 text-sm font-extrabold text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Hover Magnet
                </span>
              </button>
            </div>
          </Card>

          <Card accent="month4" radius="md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-month-4-to" aria-hidden="true" />
                <h3 className="font-display text-sm font-extrabold text-ink">useTilt (3D + Gyro)</h3>
              </div>
              <Badge variant="default">
                {tilt.rotateX}° / {tilt.rotateY}°
              </Badge>
            </div>
            <div
              ref={tiltRef}
              className="mt-3 flex h-24 items-center justify-center rounded-2xl border-2 border-[#1F2430] bg-month-4-tint p-3 text-center text-xs font-extrabold text-ink shadow-sticker-sm"
            >
              Move cursor or tilt phone
            </div>
            {permissionState === 'prompt' && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Smartphone className="h-3.5 w-3.5" />}
                onClick={() => void requestOrientationPermission()}
                className="mt-3 w-full"
              >
                Enable Phone Gyroscope
              </Button>
            )}
          </Card>

          <Card accent="month2" radius="md">
            <div className="flex items-center gap-2">
              <Vibrate className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h3 className="font-display text-sm font-extrabold text-ink">useHaptics</h3>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {hapticsSupported
                ? 'navigator.vibrate patterns active.'
                : 'No vibration hardware detected on this browser.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['tap', 'complete', 'milestone', 'bounce', 'error'] as const).map((kind) => (
                <Button key={kind} size="sm" variant="outline" onClick={() => vibrate(kind)}>
                  {kind}
                </Button>
              ))}
            </div>
          </Card>
        </div>

        {/* 5. Task U3 Signature Animations Showcase */}
        <Card accent="red" radius="md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">
                Task U3 — Four Signature Animations
              </h2>
              <p className="text-xs text-ink-muted">
                Live playground for PushStack, OrbitText, WaterfillLogo, and PourScroll across Full / Lite / Off.
              </p>
            </div>
            <Badge variant="red">Signature Kit</Badge>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* WaterfillLogo + OrbitText Sandbox */}
            <div className="rounded-2xl border border-poster-border/70 bg-poster-pink/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-extrabold text-ink">
                  WaterfillLogo + OrbitText
                </h3>
                <div className="flex flex-wrap gap-1">
                  {(['logo', 'flame', 'drop', 'month'] as WaterfillShape[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setWaterShape(s)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        waterShape === s
                          ? 'border-[#1F2430] bg-ribbon-red text-white'
                          : 'border-poster-border bg-white text-ink-muted'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="my-4 flex justify-center">
                <OrbitText
                  text="LEARN • BUILD • INNOVATE • GET PLACED"
                  radius={58}
                  speed={16}
                  fontSize={8}
                  colour="#D7263D"
                  secondaryRing={{
                    text: 'FULL • LITE • OFF MODES',
                    radius: 44,
                    speed: 22,
                    direction: 'ccw',
                    fontSize: 6.5,
                    colour: '#D97706',
                  }}
                >
                  <WaterfillLogo
                    progress={waterPct / 100}
                    shape={waterShape}
                    month={2}
                    monthGlyph="⚡"
                    size={54}
                    interactive
                    speechText={`${waterPct}% filled!`}
                  />
                </OrbitText>
              </div>

              <label className="block text-xs font-bold text-ink">
                Fill Level: <span className="tabular-nums">{waterPct}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={waterPct}
                  onChange={(e) => setWaterPct(Number(e.target.value))}
                  className="mt-1.5 w-full accent-brand-red"
                />
              </label>
            </div>

            {/* PushStack Step-Deck + PourScroll Mini-Glass */}
            <div className="space-y-4 rounded-2xl border border-poster-border/70 bg-poster-pink/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-extrabold text-ink">
                  PushStack Step-Deck &amp; PourScroll
                </h3>
                <Button
                  size="sm"
                  variant="gold"
                  onClick={() => {
                    setPourPulse((p) => p + 1);
                    setWaterPct((prev) => (prev >= 100 ? 15 : Math.min(100, prev + 15)));
                  }}
                >
                  Drop &amp; Pour (+15%)
                </Button>
              </div>

              <PourScroll
                variant="mini-glass"
                progress={waterPct / 100}
                pourPulseKey={pourPulse}
                colour="#E53950"
                title="Lab Pour Cup"
                subtitle="Tap Drop & Pour to pulse liquid"
              />

              <PushStack
                mode="step-deck"
                activeIndex={stepIdx}
                onChangeIndex={setStepIdx}
                steps={[
                  { id: 's1', label: 'Goal', content: <p className="text-xs font-bold text-ink">Step 1: Set daily target hours and push over previous cards.</p> },
                  { id: 's2', label: 'Tasks', content: <p className="text-xs font-bold text-ink">Step 2: Tick scheduled tasks to pour into your progress cup.</p> },
                  { id: 's3', label: 'Streak', content: <p className="text-xs font-bold text-ink">Step 3: Keep your flame streak alive every single day.</p> },
                ]}
              />
            </div>
          </div>
        </Card>

        {/* 6. Task U4 Lightweight 3D (R3F + CSS 3D) */}
        <Card accent="gold" radius="md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">
                Task U4 — Three.js + CSS 3D Showcase
              </h2>
              <p className="text-xs text-ink-muted">
                Lazy-loaded procedural WebGL (`frameloop=&quot;demand&quot;`, capped mobile DPR) with instant SVG/CSS fallbacks in Lite/Off.
              </p>
            </div>
            <Badge variant="gold">3D WebGL + Fallbacks</Badge>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-poster-border/70 bg-poster-pink/40 p-4 text-center">
              <p className="mb-2 text-xs font-extrabold text-ink">HeroLogo3D (Tap to bounce)</p>
              <HeroLogo3D size={92} />
            </div>

            <div className="rounded-2xl border border-poster-border/70 bg-poster-pink/40 p-4">
              <p className="mb-2 text-xs font-extrabold text-ink">MonthTower3D (6 Months)</p>
              <MonthTower3D
                currentMonth={2 as MonthNumber}
                monthProgress={{
                  1: { done: 24, total: 24, percent: 100 },
                  2: { done: 10, total: 24, percent: 42 },
                  3: { done: 0, total: 24, percent: 0 },
                  4: { done: 0, total: 24, percent: 0 },
                  5: { done: 0, total: 24, percent: 0 },
                  6: { done: 0, total: 24, percent: 0 },
                }}
                height={165}
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-poster-border/70 bg-poster-pink/40 p-4">
              <p className="text-xs font-extrabold text-ink">FlipCard3D &amp; TrophyShelf3D</p>
              <FlipCard3D
                flipped={labFlipped}
                front={
                  <Button size="sm" variant="primary" onClick={() => setLabFlipped(true)} className="w-full">
                    Front: Tap to 3D Flip
                  </Button>
                }
                back={
                  <Button size="sm" variant="gold" onClick={() => setLabFlipped(false)} className="w-full">
                    Back: Approach Notes! (Flip Back)
                  </Button>
                }
              />
              <TrophyShelf3D
                demoUnlockedIds={['first-step', 'dsa-10', 'streak-7']}
                stats={{
                  tasksDone: 18,
                  dsaSolved: 15,
                  currentStreak: 7,
                  longestStreak: 7,
                  projectsDone: 1,
                  weeksDone: 2,
                }}
                earnedById={{}}
              />
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
