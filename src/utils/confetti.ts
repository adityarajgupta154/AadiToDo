import confetti from 'canvas-confetti';

const COLORS = ['#D7263D', '#F5B301', '#3B82F6', '#34A853', '#7C3AED', '#22B8CF'];

export function triggerWeekConfetti(): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  confetti({
    particleCount: 75,
    spread: 68,
    origin: { y: 0.65 },
    colors: COLORS,
    disableForReducedMotion: true,
  });
}

export function triggerMonthConfetti(): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  confetti({
    particleCount: 65,
    angle: 60,
    spread: 62,
    origin: { x: 0.15, y: 0.65 },
    colors: COLORS,
    disableForReducedMotion: true,
  });
  window.setTimeout(() => {
    confetti({
      particleCount: 65,
      angle: 120,
      spread: 62,
      origin: { x: 0.85, y: 0.65 },
      colors: COLORS,
      disableForReducedMotion: true,
    });
  }, 160);
}
