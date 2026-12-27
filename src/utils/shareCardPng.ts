// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VJVAAWBPY6
export interface ShareCardData {
  displayName: string;
  level: number;
  levelName: string;
  totalXp: number;
  streakDays: number;
  overallPercent: number;
  currentWeekIndex: number;
  tasksDone: number;
  tasksTotal: number;
  dsaSolved: number;
  hoursThisWeek?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawWaterfillEmblemA(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillRatio: number
) {
  const s = size / 100;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(50, 8);
    ctx.lineTo(86, 88);
    ctx.lineTo(68, 88);
    ctx.lineTo(61, 70);
    ctx.lineTo(39, 70);
    ctx.lineTo(32, 88);
    ctx.lineTo(14, 88);
    ctx.closePath();
    ctx.moveTo(43, 56);
    ctx.lineTo(50, 36);
    ctx.lineTo(57, 56);
    ctx.closePath();
  };

  // Base dark silhouette
  tracePath();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill('evenodd');

  // Clipped crimson-gold gradient liquid fill from bottom up
  ctx.save();
  tracePath();
  ctx.clip('evenodd');
  const clamped = Math.max(0.08, Math.min(1, fillRatio));
  const topY = 88 - clamped * 80;
  const grad = ctx.createLinearGradient(0, topY, 0, 90);
  grad.addColorStop(0, '#F5B301');
  grad.addColorStop(0.55, '#E53950');
  grad.addColorStop(1, '#B3122A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, 100, 100 - topY);
  ctx.restore();

  // Comic ink stroke
  tracePath();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.restore();
}

/**
 * Render an offscreen 1080x1350 PNG progress card Blob containing Waterfill A, streak, level & week stats.
 */
export async function generateShareCardPngBlob(data: ShareCardData): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is unavailable for generating Share Card PNG.');
  }

  // Background hero gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0B1020');
  bg.addColorStop(0.5, '#191D3A');
  bg.addColorStop(1, '#3B0D1E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative comic glow
  const glow = ctx.createRadialGradient(540, 360, 40, 540, 360, 420);
  glow.addColorStop(0, 'rgba(215, 38, 61, 0.35)');
  glow.addColorStop(0.5, 'rgba(245, 179, 1, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer comic card border
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 44);
  ctx.fillStyle = 'rgba(20, 27, 48, 0.72)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#F5B301';
  ctx.stroke();

  // Header pill
  drawRoundedRect(ctx, 320, 96, 440, 58, 29);
  ctx.fillStyle = '#D7263D';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AI HERO ROADMAP · PROGRESS CARD', 540, 134);

  // Waterfill A Emblem
  drawWaterfillEmblemA(ctx, 540, 340, 270, data.overallPercent / 100);

  // Big percent & name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${data.overallPercent}%`, 540, 560);

  ctx.fillStyle = '#F5B301';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${data.displayName || 'AI Builder'} · Week ${data.currentWeekIndex}/24`, 540, 620);

  // Level + XP Pill
  drawRoundedRect(ctx, 180, 670, 720, 110, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(245, 179, 1, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`LEVEL ${data.level} · ${data.levelName.toUpperCase()}`, 540, 718);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${data.totalXp.toLocaleString()} Total XP Earned`, 540, 758);

  // 3 Stat Tiles
  const tiles = [
    { label: 'STREAK', value: `${data.streakDays}d`, accent: '#FB7185' },
    { label: 'TASKS DONE', value: `${data.tasksDone}/${data.tasksTotal}`, accent: '#38BDF8' },
    { label: 'DSA SOLVED', value: `${data.dsaSolved}`, accent: '#4ADE80' },
  ];
  tiles.forEach((tile, idx) => {
    const tx = 96 + idx * 308;
    drawRoundedRect(ctx, tx, 830, 272, 180, 28);
    ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tile.accent;
    ctx.stroke();

    ctx.fillStyle = tile.accent;
    ctx.font = '900 54px system-ui, -apple-system, sans-serif';
    ctx.fillText(tile.value, tx + 136, 922);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(tile.label, tx + 136, 974);
  });

  // Week progress bar
  drawRoundedRect(ctx, 96, 1066, 888, 120, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(`24-Week Journey Progress (${data.overallPercent}%)`, 132, 1116);

  drawRoundedRect(ctx, 132, 1136, 816, 26, 13);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();

  const barW = Math.max(26, Math.round((816 * Math.min(100, data.overallPercent)) / 100));
  drawRoundedRect(ctx, 132, 1136, barW, 26, 13);
  const barGrad = ctx.createLinearGradient(132, 0, 132 + barW, 0);
  barGrad.addColorStop(0, '#D7263D');
  barGrad.addColorStop(1, '#F5B301');
  ctx.fillStyle = barGrad;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Build daily · Ship projects · Stay unstoppable', 540, 1255);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode Share Card PNG blob.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export type ShareCardOutcome = 'shared' | 'downloaded' | 'cancelled';

/**
 * Generates and shares a PNG progress card via Web Share API, falling back cleanly to PNG file download.
 */
export async function shareOrDownloadCardPng(data: ShareCardData): Promise<ShareCardOutcome> {
  const blob = await generateShareCardPngBlob(data);
  const fileName = `ai-roadmap-level-${data.level}-week-${data.currentWeekIndex}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `AI Hero Roadmap · Level ${data.level}`,
        text: `Week ${data.currentWeekIndex}/24 · ${data.streakDays}d streak · ${data.overallPercent}% complete!`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
