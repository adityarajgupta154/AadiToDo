// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ENWHQMLCGA
import { useEffect, useRef } from 'react';
import { useMotionLevel } from './useMotion';

interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  shape: 'rect' | 'star' | 'dot';
}

const COLORS = ['#D94A4A', '#F5D98A', '#A6C5A6', '#A9C6E5', '#E7B7B7', '#C7B6DC'];

/**
 * Lightweight canvas paper-scrap confetti (< 60 particles, 1.2s, lazy-loaded).
 * Automatically no-ops when animation level is 'off' or reduced motion is active.
 */
export function PaperConfetti({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const level = useMotionLevel();

  useEffect(() => {
    if (!active || level === 'off') {
      if (active) onDone?.();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const count = level === 'lite' ? 24 : 48;
    const scraps: Scrap[] = Array.from({ length: count }, (_, i) => ({
      x: w * 0.5 + (Math.random() - 0.5) * Math.min(340, w * 0.7),
      y: h * 0.25 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 7,
      vy: -3 - Math.random() * 5,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.22,
      color: COLORS[i % COLORS.length],
      shape: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'rect' : 'dot',
    }));

    const start = performance.now();
    const duration = 1200;
    let raf = 0;

    const draw = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      const fade = Math.max(0, 1 - Math.max(0, elapsed - 700) / 500);

      for (const s of scraps) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.22;
        s.rot += s.vr;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        if (s.shape === 'rect') {
          ctx.fillRect(-s.size / 2, -s.size / 3, s.size, s.size * 0.65);
        } else if (s.shape === 'dot') {
          ctx.beginPath();
          ctx.arc(0, 0, s.size / 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const a = (p * Math.PI * 2) / 5 - Math.PI / 2;
            ctx.lineTo(Math.cos(a) * s.size * 0.65, Math.sin(a) * s.size * 0.65);
            const a2 = a + Math.PI / 5;
            ctx.lineTo(Math.cos(a2) * s.size * 0.3, Math.sin(a2) * s.size * 0.3);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < duration) {
        raf = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, w, h);
        onDone?.();
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active, level, onDone]);

  if (!active || level === 'off') return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="paper-confetti-canvas"
      className="pointer-events-none fixed inset-0 z-[70]"
    />
  );
}

export default PaperConfetti;
