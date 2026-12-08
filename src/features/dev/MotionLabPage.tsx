import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Gauge, Magnet, RotateCcw, Smartphone, Sparkles, Vibrate } from 'lucide-react';
import { AppShell, RibbonBanner } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import {
  Reveal,
  ScrollScene,
  Stagger,
  StaggerItem,
  toggleFpsMeterOverlay,
  useAnimationLoop,
  useHaptics,
  useInView,
  useMagnetic,
  useMotion,
  useScrollProgress,
  useTilt,
  type FunLevelPreference,
} from '@/motion';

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

      <RibbonBanner title="Task U2 — Motion Engine Lab" />

      <div className="mt-6 space-y-6">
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
      </div>
    </AppShell>
  );
}
