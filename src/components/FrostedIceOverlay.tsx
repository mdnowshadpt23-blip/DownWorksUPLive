import { useEffect, useRef } from 'react';
import type { BangladeshSeason } from '../hooks/useBangladeshWeather';

export type FrostPhase = 'frosted' | 'warming' | 'clear' | 'shattered' | 'regenerating';

interface FrostedIceOverlayProps {
  phase: FrostPhase;
  season: BangladeshSeason;
  isStormNow?: boolean;
  shatterOrigin: { x: number; y: number } | null;
  shatterKey: number;
  hoverPoint: { x: number; y: number } | null;
}

interface ShatterShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  alpha: number;
  decay: number;
  points: { x: number; y: number }[];
  highlight: number;
  tint: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
}

interface ImpactFlash {
  x: number;
  y: number;
  life: number;
  rays: { angle: number; len: number; bend: number }[];
}

interface WipeBlob {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  life: number;
  decay: number;
}

interface SnowFlake {
  nx: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  isStar: boolean;
  alpha: number;
}

interface SeasonMote {
  nx: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  swayFreq: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  variant: number;
}

interface CrackLine {
  x1: number;
  y1: number;
  mx: number;
  my: number;
  x2: number;
  y2: number;
  branchX: number;
  branchY: number;
  delay: number;
}

const PAD_X = 64;
const PAD_Y = 70;
const SCENE_DURATION = 6.2;
const SCENE_COUNT = 6; // 5 freelance service scenes + 1 Frost-Wipe Ice Melt reveal scene

const CRACKS: CrackLine[] = [
  { x1: 0.02, y1: 0.72, mx: 0.12, my: 0.80, x2: 0.24, y2: 0.90, branchX: 0.16, branchY: 0.64, delay: 0.12 },
  { x1: 0.29, y1: 0.96, mx: 0.34, my: 0.68, x2: 0.39, y2: 0.45, branchX: 0.28, branchY: 0.56, delay: 0.28 },
  { x1: 0.80, y1: 0.52, mx: 0.89, my: 0.33, x2: 0.98, y2: 0.22, branchX: 0.86, branchY: 0.62, delay: 0.18 },
  { x1: 0.88, y1: 0.90, mx: 0.94, my: 0.72, x2: 0.99, y2: 0.56, branchX: 0.90, branchY: 0.64, delay: 0.42 },
];

// Continuous Winter Snowflakes active across all 6 seasons
const INITIAL_SNOW: SnowFlake[] = Array.from({ length: 48 }, (_, idx) => ({
  nx: -0.04 + ((idx * 21.3) % 108) / 100,
  y: ((idx * 31.7) % 100) / 100,
  radius: 1.15 + (idx % 4) * 0.85,
  speedY: 0.085 + (idx % 5) * 0.032,
  swayAmp: 6 + (idx % 4) * 4,
  swayFreq: 0.8 + (idx % 5) * 0.26,
  phase: idx * 0.73,
  isStar: idx % 5 === 0,
  alpha: 0.6 + (idx % 4) * 0.1,
}));

// Seasonal atmospheric particles (raindrops, Kashphul wisps, harvest leaves, spring petals, golden sun motes)
const INITIAL_SEASON_MOTES: SeasonMote[] = Array.from({ length: 34 }, (_, idx) => ({
  nx: -0.04 + ((idx * 27.9) % 108) / 100,
  y: ((idx * 37.1) % 100) / 100,
  size: 3.2 + (idx % 4) * 1.4,
  speedY: 0.1 + (idx % 5) * 0.04,
  driftX: 8 + (idx % 4) * 5,
  swayFreq: 0.9 + (idx % 4) * 0.35,
  phase: idx * 0.92,
  rot: idx * 0.6,
  rotSpeed: (idx % 2 === 0 ? 1 : -1) * (0.9 + (idx % 3) * 0.45),
  variant: idx % 3,
}));

const RAIN_DROPS_ON_GLASS = Array.from({ length: 22 }, (_, idx) => ({
  nx: 0.05 + ((idx * 41) % 90) / 100,
  ny: 0.14 + ((idx * 29) % 72) / 100,
  r: 1.4 + (idx % 3) * 1.15,
  phase: idx * 1.1,
}));

function drawRoundedPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const r = Math.min(h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
}

function drawStarFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrostDendrite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(240, 252, 255, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, 0);
  for (const t of [0.3, 0.58, 0.82]) {
    const bx = length * t;
    const twigLen = length * (1 - t) * 0.6;
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + twigLen * 0.65, -twigLen * 0.72);
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + twigLen * 0.65, twigLen * 0.72);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPerimeterSnowBanks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frost: number,
  intensity: number // 1.0 in Sheet (Winter), ~0.72 continuous snow crust in other 5 seasons
) {
  ctx.save();
  ctx.globalAlpha = frost * intensity;

  const topDrifts = [
    { start: 0.05, end: 0.27, peak: 8.2 * intensity },
    { start: 0.23, end: 0.48, peak: 6.8 * intensity },
    { start: 0.45, end: 0.74, peak: 7.8 * intensity },
    { start: 0.71, end: 0.95, peak: 8.6 * intensity },
  ];

  for (const drift of topDrifts) {
    const sx = x + w * drift.start;
    const ex = x + w * drift.end;
    const mid = (sx + ex) * 0.5;
    const grad = ctx.createLinearGradient(mid, y - drift.peak, mid, y + 6);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    grad.addColorStop(0.65, 'rgba(235, 249, 255, 0.9)');
    grad.addColorStop(1, 'rgba(186, 228, 242, 0.2)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx, y + 2.5);
    ctx.quadraticCurveTo(mid - (ex - sx) * 0.18, y - drift.peak * frost, mid, y - drift.peak * 0.82 * frost);
    ctx.quadraticCurveTo(mid + (ex - sx) * 0.22, y - drift.peak * 1.05 * frost, ex, y + 2.5);
    ctx.quadraticCurveTo(mid, y + 5.5, sx, y + 2.5);
    ctx.closePath();
    ctx.fill();
  }

  const r = h / 2;
  const bottomGrad = ctx.createLinearGradient(x, y + h - 5, x, y + h + 3);
  bottomGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  bottomGrad.addColorStop(0.65, 'rgba(240, 251, 255, 0.82)');
  bottomGrad.addColorStop(1, 'rgba(255, 255, 255, 0.94)');
  ctx.fillStyle = bottomGrad;
  ctx.beginPath();
  ctx.moveTo(x + r, y + h - 1);
  ctx.lineTo(x + w - r, y + h - 1);
  ctx.lineTo(x + w - r - 8, y + h + 2.5);
  ctx.lineTo(x + r + 8, y + h + 2.5);
  ctx.closePath();
  ctx.fill();

  const icicleSpots = [0.09, 0.16, 0.30, 0.46, 0.63, 0.77, 0.85, 0.91];
  icicleSpots.forEach((ratio, idx) => {
    const ix = x + w * ratio;
    const len = (6.5 + (idx % 3) * 4.0) * frost * intensity;
    const halfW = (2.0 + (idx % 2) * 0.9) * Math.max(0.75, intensity);
    const icicleGrad = ctx.createLinearGradient(ix, y + h, ix, y + h + len);
    icicleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    icicleGrad.addColorStop(0.6, 'rgba(195, 238, 252, 0.82)');
    icicleGrad.addColorStop(1, 'rgba(165, 224, 245, 0.2)');
    ctx.fillStyle = icicleGrad;
    ctx.beginPath();
    ctx.moveTo(ix - halfW, y + h - 1);
    ctx.lineTo(ix + halfW, y + h - 1);
    ctx.lineTo(ix, y + h + len);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

function drawPetalOrLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  fill: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.85, -size * 0.1, 0, size);
  ctx.quadraticCurveTo(-size * 0.85, -size * 0.1, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function applyFrostWipeCutout(
  frostCtx: CanvasRenderingContext2D,
  blobs: WipeBlob[],
  idleSweepT: number | null,
  w: number,
  h: number
) {
  const allBlobs: { x: number; y: number; rx: number; ry: number; rot: number; strength: number }[] = [];

  for (const b of blobs) {
    if (b.life > 0.02) {
      allBlobs.push({
        x: b.x,
        y: b.y,
        rx: b.rx * (0.45 + 0.55 * b.life),
        ry: b.ry * (0.45 + 0.55 * b.life),
        rot: b.rot,
        strength: Math.min(1, b.life * 1.3),
      });
    }
  }

  if (idleSweepT !== null) {
    const reveal =
      idleSweepT < 0.48
        ? idleSweepT / 0.48
        : idleSweepT < 0.74
          ? 1
          : Math.max(0, 1 - (idleSweepT - 0.74) / 0.26);

    if (reveal > 0.03) {
      const count = 18;
      const startX = w * 0.22;
      const endX = w * 0.76;
      const activeCount = Math.max(1, Math.floor(count * Math.min(1, reveal * 1.15)));

      for (let i = 0; i < activeCount; i++) {
        const u = i / (count - 1);
        const bx = startX + (endX - startX) * u;
        const envelope = Math.sin(u * Math.PI);
        const waveY = Math.sin(u * 9.5) * 3.8 + Math.cos(u * 5.2) * 2.2;
        const rx = (12 + envelope * 20) * reveal;
        const ry = (3.5 + envelope * 10.5 + (i % 3) * 1.4) * reveal;
        allBlobs.push({
          x: bx,
          y: h * 0.53 + waveY,
          rx,
          ry,
          rot: (u - 0.5) * 0.14,
          strength: reveal,
        });
      }
    }
  }

  if (allBlobs.length === 0) return;

  frostCtx.save();
  frostCtx.globalCompositeOperation = 'source-atop';
  frostCtx.shadowColor = 'rgba(210, 245, 255, 0.95)';
  frostCtx.shadowBlur = 7;

  for (const b of allBlobs) {
    frostCtx.fillStyle = `rgba(240, 252, 255, ${0.9 * b.strength})`;
    frostCtx.beginPath();
    frostCtx.ellipse(b.x, b.y, b.rx + 3.4, b.ry + 3.2, b.rot, 0, Math.PI * 2);
    frostCtx.fill();
  }
  frostCtx.restore();

  frostCtx.save();
  frostCtx.globalCompositeOperation = 'destination-out';
  for (const b of allBlobs) {
    const cutGrad = frostCtx.createRadialGradient(b.x, b.y, b.ry * 0.15, b.x, b.y, Math.max(b.rx, b.ry));
    cutGrad.addColorStop(0, `rgba(0, 0, 0, ${0.98 * b.strength})`);
    cutGrad.addColorStop(0.76, `rgba(0, 0, 0, ${0.92 * b.strength})`);
    cutGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    frostCtx.fillStyle = cutGrad;
    frostCtx.beginPath();
    frostCtx.ellipse(b.x, b.y, b.rx, b.ry, b.rot, 0, Math.PI * 2);
    frostCtx.fill();
  }
  frostCtx.restore();
}

/* ============================================================================
   5 FREELANCE SERVICE ANIMATIONS (Scenes 0..4) + FROST WIPE REVEAL (Scene 5)
   ============================================================================ */

function drawSceneGraphicDesign(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  pillW: number,
  pillH: number,
  localT: number,
  time: number,
  alpha: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const drawT = reducedMotion ? 0.75 : Math.min(1, localT / 0.82);

  const baseX = pillX + pillW * 0.38;
  const baseY = pillY + pillH * 0.52;
  const spanW = Math.min(220, pillW * 0.36);

  const p0 = { x: baseX, y: baseY + 11 };
  const p1 = { x: baseX + spanW * 0.32, y: baseY - 24 };
  const p2 = { x: baseX + spanW * 0.66, y: baseY + 22 };
  const p3 = { x: baseX + spanW, y: baseY - 11 };

  const evalCubic = (t: number) => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  };

  ctx.strokeStyle = 'rgba(130, 232, 255, 0.8)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.moveTo(p3.x, p3.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const ctrl of [p1, p2]) {
    ctx.fillStyle = '#5CE6A0';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ctrl.x, ctrl.y, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const strokeGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
  strokeGrad.addColorStop(0, '#5CE6A0');
  strokeGrad.addColorStop(0.5, '#FFD97D');
  strokeGrad.addColorStop(1, '#FF5A6B');
  ctx.strokeStyle = strokeGrad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255, 217, 125, 0.8)';
  ctx.shadowBlur = 9;
  ctx.beginPath();
  for (let i = 0; i <= 34; i++) {
    const pt = evalCubic((i / 34) * drawT);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  [p0, evalCubic(0.5), p3].forEach((pt, idx) => {
    if (idx === 1 && drawT < 0.5) return;
    if (idx === 2 && drawT < 0.96) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#006A4E';
    ctx.lineWidth = 1.5;
    ctx.fillRect(pt.x - 3.3, pt.y - 3.3, 6.6, 6.6);
    ctx.strokeRect(pt.x - 3.3, pt.y - 3.3, 6.6, 6.6);
  });

  const tip = evalCubic(drawT);
  const nextTip = evalCubic(Math.min(1, drawT + 0.02));
  const tangent = Math.atan2(nextTip.y - tip.y, nextTip.x - tip.x);

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(tangent - Math.PI * 0.32);
  ctx.fillStyle = '#FFD97D';
  ctx.strokeStyle = '#062018';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(9, -15);
  ctx.lineTo(17, -9);
  ctx.lineTo(13, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#006A4E';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(9, -15);
  ctx.lineTo(15, -22);
  ctx.lineTo(23, -15);
  ctx.lineTo(17, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const sx = baseX + spanW * 0.52;
  const sy = pillY - 12 + (reducedMotion ? 0 : Math.sin(time * 2.4) * 2.5);
  ctx.fillStyle = 'rgba(6, 26, 20, 0.92)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(sx - 30, sy - 9, 60, 18, 9);
  ctx.fill();
  ctx.stroke();
  ['#5CE6A0', '#FFD97D', '#FF5A6B', '#7DD3FC'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx - 19 + i * 12.6, sy, 3.9, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawSceneWebDev(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  pillW: number,
  pillH: number,
  localT: number,
  time: number,
  alpha: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = pillX + pillW * 0.52;
  const cy = pillY + pillH * 0.5;
  const boxW = Math.min(185, pillW * 0.3);
  const boxH = 34;
  const bx = cx - boxW * 0.5;
  const by = cy - boxH * 0.5;

  ctx.fillStyle = 'rgba(4, 24, 18, 0.82)';
  ctx.strokeStyle = 'rgba(92, 230, 160, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  ['#FF5A6B', '#FFD97D', '#5CE6A0'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(bx + 8 + idx * 6.5, by + 6.5, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  const lines = [
    { y: by + 14, segs: [{ w: 28, c: '#7DD3FC' }, { w: 46, c: '#FFD97D' }, { w: 22, c: '#5CE6A0' }] },
    { y: by + 21, segs: [{ w: 14, c: '#FF5A6B' }, { w: 58, c: '#E6F9F2' }, { w: 26, c: '#5CE6A0' }] },
    { y: by + 28, segs: [{ w: 36, c: '#5CE6A0' }, { w: 34, c: '#FFD97D' }] },
  ];

  const progress = reducedMotion ? 1 : Math.min(1, localT * 1.35);
  let budget = progress * 320;
  let cursorX = bx + 10;
  let cursorY = by + 14;

  for (const line of lines) {
    let lx = bx + 10;
    for (const seg of line.segs) {
      if (budget <= 0) break;
      const drawW = Math.min(seg.w, budget);
      ctx.fillStyle = seg.c;
      ctx.beginPath();
      ctx.roundRect(lx, line.y - 2, drawW, 3.4, 1.7);
      ctx.fill();
      cursorX = lx + drawW + 2;
      cursorY = line.y;
      lx += seg.w + 5;
      budget -= seg.w;
    }
  }

  if (Math.floor(time * 4) % 2 === 0 || reducedMotion) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cursorX, cursorY - 3, 2, 6);
  }

  const floatY = reducedMotion ? 0 : Math.sin(time * 2.8) * 3;
  ctx.font = '700 13px monospace';
  ctx.fillStyle = '#FFD97D';
  ctx.shadowColor = 'rgba(92, 230, 160, 0.9)';
  ctx.shadowBlur = 8;
  ctx.fillText('</>', bx + boxW + 10, cy + 5 + floatY);
  ctx.shadowBlur = 0;

  ctx.font = '700 12px monospace';
  ctx.fillStyle = '#5CE6A0';
  ctx.fillText('{ }', bx - 28, cy + 4 - floatY);

  ctx.restore();
}

function drawSceneVideoEditing(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  pillW: number,
  pillH: number,
  localT: number,
  time: number,
  alpha: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const spanW = Math.min(210, pillW * 0.34);
  const startX = pillX + pillW * 0.37;
  const cy = pillY + pillH * 0.52;

  const clips = [
    { x: 0, w: 0.28, c: '#008260' },
    { x: 0.31, w: 0.34, c: '#C69C4B' },
    { x: 0.68, w: 0.3, c: '#D92338' },
  ];
  for (const clip of clips) {
    ctx.fillStyle = clip.c;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(startX + clip.x * spanW, cy - 15, clip.w * spanW, 11, 3.5);
    ctx.fill();
    ctx.stroke();
  }

  const barCount = 26;
  for (let i = 0; i < barCount; i++) {
    const bx = startX + (i / barCount) * spanW;
    const wave = reducedMotion ? 0.55 : 0.25 + 0.75 * Math.abs(Math.sin(time * 4.2 + i * 0.55));
    const bh = 3 + wave * 11;
    ctx.fillStyle = i % 3 === 0 ? '#FFD97D' : '#5CE6A0';
    ctx.fillRect(bx, cy + 12 - bh, 3.5, bh);
  }

  const headX = startX + (reducedMotion ? 0.55 : localT) * spanW;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.shadowColor = 'rgba(255, 217, 125, 0.9)';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(headX, cy - 19);
  ctx.lineTo(headX, cy + 16);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#FF5A6B';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(headX, cy - 23);
  ctx.lineTo(headX + 5, cy - 18);
  ctx.lineTo(headX, cy - 14);
  ctx.lineTo(headX - 5, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawSceneAIAnalytics(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  pillW: number,
  pillH: number,
  time: number,
  alpha: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const startX = pillX + pillW * 0.37;
  const spanW = Math.min(210, pillW * 0.35);
  const cy = pillY + pillH * 0.5;

  const nodes = [
    { x: startX, y: cy - 11 },
    { x: startX, y: cy + 11 },
    { x: startX + spanW * 0.34, y: cy - 14 },
    { x: startX + spanW * 0.34, y: cy },
    { x: startX + spanW * 0.34, y: cy + 14 },
    { x: startX + spanW * 0.7, y: cy - 9 },
    { x: startX + spanW * 0.7, y: cy + 9 },
    { x: startX + spanW, y: cy },
  ];

  const edges: [number, number][] = [
    [0, 2], [0, 3], [1, 3], [1, 4],
    [2, 5], [3, 5], [3, 6], [4, 6],
    [5, 7], [6, 7],
  ];

  ctx.strokeStyle = 'rgba(130, 232, 255, 0.55)';
  ctx.lineWidth = 1.1;
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(nodes[a].x, nodes[a].y);
    ctx.lineTo(nodes[b].x, nodes[b].y);
    ctx.stroke();
  }

  edges.forEach(([a, b], idx) => {
    const t = reducedMotion ? 0.5 : (time * 0.85 + idx * 0.21) % 1;
    const px = nodes[a].x + (nodes[b].x - nodes[a].x) * t;
    const py = nodes[a].y + (nodes[b].y - nodes[a].y) * t;
    ctx.fillStyle = idx % 2 === 0 ? '#FFD97D' : '#5CE6A0';
    ctx.shadowColor = 'rgba(255, 217, 125, 0.9)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  nodes.forEach((n, idx) => {
    const pulse = reducedMotion ? 1 : 0.85 + 0.25 * Math.sin(time * 3.5 + idx);
    ctx.fillStyle = idx === nodes.length - 1 ? '#FF5A6B' : '#062018';
    ctx.strokeStyle = idx % 2 === 0 ? '#5CE6A0' : '#FFD97D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

function drawSceneMarketingSEO(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  pillW: number,
  pillH: number,
  localT: number,
  time: number,
  alpha: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const startX = pillX + pillW * 0.39;
  const spanW = Math.min(195, pillW * 0.32);
  const bottomY = pillY + pillH * 0.78;
  const growth = reducedMotion ? 1 : Math.min(1, localT * 1.4);

  const barHeights = [10, 15, 13, 21, 26, 33];
  const barStep = spanW / barHeights.length;

  barHeights.forEach((maxH, idx) => {
    const barProgress = Math.max(0, Math.min(1, growth * 1.4 - idx * 0.1));
    const h = maxH * barProgress;
    const x = startX + idx * barStep;
    const grad = ctx.createLinearGradient(x, bottomY - h, x, bottomY);
    grad.addColorStop(0, idx === barHeights.length - 1 ? '#FFD97D' : '#5CE6A0');
    grad.addColorStop(1, 'rgba(0, 106, 78, 0.35)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, bottomY - h, barStep * 0.56, h, [3, 3, 0, 0]);
    ctx.fill();
  });

  const pStart = { x: startX - 6, y: bottomY - 8 };
  const pMid = { x: startX + spanW * 0.5, y: bottomY - 19 };
  const pEnd = { x: startX + spanW + 4, y: bottomY - 37 };

  ctx.strokeStyle = '#FFD97D';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = 'rgba(255, 217, 125, 0.9)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y);
  ctx.quadraticCurveTo(
    pMid.x,
    pMid.y,
    pStart.x + (pEnd.x - pStart.x) * growth,
    pStart.y + (pEnd.y - pStart.y) * growth
  );
  ctx.stroke();
  ctx.shadowBlur = 0;

  const tipX = pStart.x + (pEnd.x - pStart.x) * growth;
  const tipY = pStart.y + (pEnd.y - pStart.y) * growth;
  const glow = reducedMotion ? 1 : 0.75 + 0.35 * Math.sin(time * 7);
  ctx.fillStyle = '#FF5A6B';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 4.2 * glow, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function FrostedIceOverlay({
  phase,
  season,
  isStormNow = false,
  shatterOrigin,
  shatterKey,
  hoverPoint,
}: FrostedIceOverlayProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frostBufferRef = useRef<HTMLCanvasElement | null>(null);
  const shardsRef = useRef<ShatterShard[]>([]);
  const burstRef = useRef<BurstParticle[]>([]);
  const impactRef = useRef<ImpactFlash | null>(null);
  const wipeBlobsRef = useRef<WipeBlob[]>([]);
  const lastHoverPtRef = useRef<{ x: number; y: number } | null>(null);
  const snowRef = useRef<SnowFlake[]>(INITIAL_SNOW.map((f) => ({ ...f })));
  const seasonMotesRef = useRef<SeasonMote[]>(INITIAL_SEASON_MOTES.map((m) => ({ ...m })));
  const phaseRef = useRef<FrostPhase>(phase);
  const seasonRef = useRef<BangladeshSeason>(season);
  const stormRef = useRef<boolean>(isStormNow);
  const frostLevelRef = useRef<number>(phase === 'frosted' ? 1 : 0);
  const lastShatterKeyRef = useRef<number>(0);

  useEffect(() => {
    seasonRef.current = season;
  }, [season]);

  useEffect(() => {
    stormRef.current = isStormNow;
  }, [isStormNow]);

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === 'clear' || phase === 'shattered') {
      wipeBlobsRef.current = [];
      lastHoverPtRef.current = null;
    }
  }, [phase]);

  // Interactive cursor frost-wipe trail
  useEffect(() => {
    if (!hoverPoint) {
      lastHoverPtRef.current = null;
      return;
    }
    const prev = lastHoverPtRef.current;
    const dist = prev ? Math.hypot(hoverPoint.x - prev.x, hoverPoint.y - prev.y) : 999;
    if (dist < 6) return;

    const steps = prev ? Math.min(6, Math.max(1, Math.floor(dist / 10))) : 1;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const bx = prev ? prev.x + (hoverPoint.x - prev.x) * t : hoverPoint.x;
      const by = prev ? prev.y + (hoverPoint.y - prev.y) * t : hoverPoint.y;
      wipeBlobsRef.current.push({
        x: bx + (Math.random() - 0.5) * 4,
        y: by + (Math.random() - 0.5) * 3,
        rx: 18 + Math.random() * 14,
        ry: 9 + Math.random() * 6,
        rot: (Math.random() - 0.5) * 0.4,
        life: 1,
        decay: 0.22 + Math.random() * 0.08,
      });
    }
    if (wipeBlobsRef.current.length > 48) {
      wipeBlobsRef.current = wipeBlobsRef.current.slice(-48);
    }
    lastHoverPtRef.current = hoverPoint;
  }, [hoverPoint]);

  // Dramatic Spiderweb Impact + 44-Shard Crystalline Shatter Explosion on Click
  useEffect(() => {
    if (shatterKey === 0 || shatterKey === lastShatterKeyRef.current) return;
    lastShatterKeyRef.current = shatterKey;

    const host = hostRef.current;
    if (!host) return;
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    if (w <= 0 || h <= 0) return;

    const ox = (shatterOrigin?.x ?? w * 0.5) + PAD_X;
    const oy = (shatterOrigin?.y ?? h * 0.5) + PAD_Y;
    const activeSeason = seasonRef.current;

    const rays = Array.from({ length: 12 }, (_, idx) => ({
      angle: (idx / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.28,
      len: 36 + Math.random() * 75,
      bend: (Math.random() - 0.5) * 0.45,
    }));
    impactRef.current = { x: ox, y: oy, life: 1, rays };

    const tintsBySeason: Record<BangladeshSeason, string[]> = {
      grishmo: ['rgba(255, 232, 164, 0.94)', 'rgba(255, 255, 255, 0.94)', 'rgba(255, 206, 108, 0.88)', 'rgba(216, 246, 255, 0.9)'],
      borsha: ['rgba(165, 232, 255, 0.92)', 'rgba(255, 255, 255, 0.94)', 'rgba(120, 214, 242, 0.88)', 'rgba(92, 230, 160, 0.78)'],
      shorot: ['rgba(255, 255, 255, 0.96)', 'rgba(208, 240, 255, 0.9)', 'rgba(235, 250, 255, 0.94)', 'rgba(182, 226, 242, 0.86)'],
      hemonto: ['rgba(255, 226, 152, 0.92)', 'rgba(255, 255, 255, 0.94)', 'rgba(234, 188, 104, 0.88)', 'rgba(216, 246, 255, 0.9)'],
      sheet: ['rgba(255, 255, 255, 0.97)', 'rgba(216, 246, 255, 0.93)', 'rgba(168, 228, 248, 0.88)', 'rgba(235, 252, 255, 0.95)'],
      boshonto: ['rgba(255, 138, 154, 0.9)', 'rgba(255, 255, 255, 0.95)', 'rgba(255, 224, 130, 0.9)', 'rgba(148, 240, 194, 0.84)'],
    };

    const tints = tintsBySeason[activeSeason];
    const shards: ShatterShard[] = [];
    for (let i = 0; i < 44; i++) {
      const px = i < 18 ? ox + (Math.random() - 0.5) * 180 : PAD_X + Math.random() * w;
      const py = PAD_Y + 2 + Math.random() * Math.max(8, h - 4);
      const dx = px - ox;
      const dy = py - oy;
      const dist = Math.hypot(dx, dy) + 14;
      const burst = 3.2 + Math.random() * 6.4;

      const size = 8 + Math.random() * 16;
      const sides = 3 + Math.floor(Math.random() * 3);
      const points: { x: number; y: number }[] = [];
      for (let s = 0; s < sides; s++) {
        const theta = (s / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
        const rad = size * (0.5 + Math.random() * 0.72);
        points.push({ x: Math.cos(theta) * rad, y: Math.sin(theta) * rad });
      }

      shards.push({
        x: px,
        y: py,
        vx: (dx / dist) * burst + (Math.random() - 0.5) * 3.0,
        vy: (dy / dist) * burst - 2.4 - Math.random() * 3.2,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 0.3,
        alpha: 0.99,
        decay: 0.013 + Math.random() * 0.012,
        points,
        highlight: 0.85 + Math.random() * 0.15,
        tint: tints[i % tints.length],
      });
    }

    const burstParticles: BurstParticle[] = [];
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 6.2;
      burstParticles.push({
        x: ox + (Math.random() - 0.5) * 140,
        y: oy + (Math.random() - 0.5) * 34,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        radius: 1.5 + Math.random() * 2.8,
        alpha: 0.98,
        decay: 0.016 + Math.random() * 0.016,
        color: i % 2 === 0 ? '255, 255, 255' : '206, 244, 255',
      });
    }

    shardsRef.current = shards;
    burstRef.current = burstParticles;
    frostLevelRef.current = 0;
  }, [shatterKey, shatterOrigin]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!frostBufferRef.current) {
      frostBufferRef.current = document.createElement('canvas');
    }
    const frostBuffer = frostBufferRef.current;
    const frostCtx = frostBuffer.getContext('2d');
    if (!frostCtx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      width = Math.max(1, host.offsetWidth);
      height = Math.max(1, host.offsetHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const totalW = width + PAD_X * 2;
      const totalH = height + PAD_Y * 2;
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
      canvas.style.width = `${totalW}px`;
      canvas.style.height = `${totalH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      frostBuffer.width = Math.round(width * dpr);
      frostBuffer.height = Math.round(height * dpr);
      frostCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    window.addEventListener('resize', resize);

    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const time = now / 1000;

      const currentPhase = phaseRef.current;
      const activeSeason = seasonRef.current;
      const isStorm = stormRef.current;

      if (currentPhase === 'shattered' || currentPhase === 'clear') {
        frostLevelRef.current = Math.max(0, frostLevelRef.current - dt * 8.0);
      } else if (currentPhase === 'warming') {
        frostLevelRef.current = Math.max(0.28, frostLevelRef.current - dt * 0.35);
      } else if (currentPhase === 'regenerating') {
        frostLevelRef.current = Math.min(1, frostLevelRef.current + dt * 0.85);
      } else {
        frostLevelRef.current = Math.min(1, frostLevelRef.current + dt * 3.0);
      }

      if (wipeBlobsRef.current.length > 0) {
        const healSpeed = currentPhase === 'warming' ? 0.55 : 1.4;
        const aliveBlobs: WipeBlob[] = [];
        for (const b of wipeBlobsRef.current) {
          b.life -= b.decay * healSpeed * dt;
          if (b.life > 0.02) aliveBlobs.push(b);
        }
        wipeBlobsRef.current = aliveBlobs;
      }

      const frost = frostLevelRef.current;
      const canvasW = width + PAD_X * 2;
      const canvasH = height + PAD_Y * 2;

      ctx.clearRect(0, 0, canvasW, canvasH);

      const totalCycle = time / SCENE_DURATION;
      const sceneIndex = Math.floor(totalCycle) % SCENE_COUNT;
      const localT = totalCycle - Math.floor(totalCycle);

      if (frost > 0.01 && width > 20 && height > 20) {
        // 1. Offscreen Season-Tinted Frosted Glass Layer
        frostCtx.clearRect(0, 0, width, height);
        frostCtx.save();
        drawRoundedPill(frostCtx, 0, 0, width, height);
        frostCtx.clip();

        const bgGrad = frostCtx.createLinearGradient(0, 0, 0, height);
        if (activeSeason === 'grishmo') {
          // Summer Golden-Emerald Frost
          bgGrad.addColorStop(0, `rgba(255, 224, 142, ${0.36 * frost})`);
          bgGrad.addColorStop(0.45, `rgba(24, 72, 54, ${0.46 * frost})`);
          bgGrad.addColorStop(1, `rgba(10, 42, 34, ${0.58 * frost})`);
        } else if (activeSeason === 'borsha') {
          // Monsoon Rain-Mist Frost
          bgGrad.addColorStop(0, `rgba(122, 198, 228, ${0.42 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(12, 58, 76, ${0.52 * frost})`);
          bgGrad.addColorStop(1, `rgba(6, 34, 48, ${0.64 * frost})`);
        } else if (activeSeason === 'shorot') {
          // Autumn Sky-Azure & White Cloud Frost
          bgGrad.addColorStop(0, `rgba(196, 232, 250, ${0.42 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(20, 68, 82, ${0.48 * frost})`);
          bgGrad.addColorStop(1, `rgba(8, 38, 46, ${0.58 * frost})`);
        } else if (activeSeason === 'hemonto') {
          // Late Autumn Harvest-Gold & Morning Dew Frost
          bgGrad.addColorStop(0, `rgba(242, 212, 148, ${0.38 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(30, 66, 52, ${0.48 * frost})`);
          bgGrad.addColorStop(1, `rgba(12, 38, 32, ${0.6 * frost})`);
        } else if (activeSeason === 'boshonto') {
          // Spring Crimson-Blossom & Emerald Frost
          bgGrad.addColorStop(0, `rgba(248, 198, 210, ${0.34 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(18, 66, 54, ${0.46 * frost})`);
          bgGrad.addColorStop(1, `rgba(8, 38, 34, ${0.58 * frost})`);
        } else {
          // Sheet (Winter) Arctic Frost
          bgGrad.addColorStop(0, `rgba(176, 226, 246, ${0.48 * frost})`);
          bgGrad.addColorStop(0.42, `rgba(14, 58, 76, ${0.52 * frost})`);
          bgGrad.addColorStop(1, `rgba(8, 34, 48, ${0.64 * frost})`);
        }
        frostCtx.fillStyle = bgGrad;
        frostCtx.fillRect(0, 0, width, height);

        // Continuous snowy-white crystalline edge vignette in all 6 seasons
        const edgeGrad = frostCtx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.max(12, width * (0.14 + (1 - frost) * 0.42)),
          width * 0.5,
          height * 0.5,
          width * 0.54
        );
        edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        edgeGrad.addColorStop(0.72, `rgba(210, 244, 255, ${0.28 * frost})`);
        edgeGrad.addColorStop(1, `rgba(255, 255, 255, ${0.8 * frost})`);
        frostCtx.fillStyle = edgeGrad;
        frostCtx.fillRect(0, 0, width, height);

        // Continuous Winter Frost Corner Dendrites & Cracks (strongest in Sheet, subtle crystalline frost year-round)
        const winterFactor = activeSeason === 'sheet' ? 1.0 : 0.62;
        const dendriteAlpha = 0.85 * frost * winterFactor;
        drawFrostDendrite(frostCtx, 6, 8, 32 * frost * winterFactor, 0.38, dendriteAlpha);
        drawFrostDendrite(frostCtx, 12, height - 6, 30 * frost * winterFactor, -0.46, dendriteAlpha);
        drawFrostDendrite(frostCtx, width - 8, 9, 34 * frost * winterFactor, Math.PI - 0.4, dendriteAlpha);
        drawFrostDendrite(frostCtx, width - 10, height - 8, 30 * frost * winterFactor, Math.PI + 0.46, dendriteAlpha);

        frostCtx.lineCap = 'round';
        for (const crack of CRACKS) {
          const cp = Math.max(0, Math.min(1, (frost - crack.delay * 0.45) / 0.55));
          if (cp <= 0) continue;
          const x1 = crack.x1 * width;
          const y1 = crack.y1 * height;
          const mx = crack.mx * width;
          const my = crack.my * height;
          const x2 = crack.x2 * width;
          const y2 = crack.y2 * height;
          frostCtx.strokeStyle = `rgba(255, 255, 255, ${0.78 * cp * winterFactor})`;
          frostCtx.lineWidth = 1.05;
          frostCtx.beginPath();
          frostCtx.moveTo(x1, y1);
          if (cp < 0.5) {
            const p = cp * 2;
            frostCtx.lineTo(x1 + (mx - x1) * p, y1 + (my - y1) * p);
          } else {
            const p = (cp - 0.5) * 2;
            frostCtx.lineTo(mx, my);
            frostCtx.lineTo(mx + (x2 - mx) * p, my + (y2 - my) * p);
            const bx = crack.branchX * width;
            const by = crack.branchY * height;
            frostCtx.moveTo(mx, my);
            frostCtx.lineTo(mx + (bx - mx) * p, my + (by - my) * p);
          }
          frostCtx.stroke();
        }

        // Season-Specific Inside-Glass Atmospheric Layer
        if (activeSeason === 'grishmo') {
          // Warm Golden Summer Sunbeams
          const beamOffset = prefersReducedMotion ? 0 : Math.sin(time * 0.45) * 42;
          for (let b = 0; b < 3; b++) {
            const bx = width * (0.2 + b * 0.3) + beamOffset;
            const beamGrad = frostCtx.createLinearGradient(bx - 35, 0, bx + 45, height);
            beamGrad.addColorStop(0, 'rgba(255, 232, 155, 0)');
            beamGrad.addColorStop(0.5, `rgba(255, 232, 155, ${0.26 * frost})`);
            beamGrad.addColorStop(1, 'rgba(255, 232, 155, 0)');
            frostCtx.fillStyle = beamGrad;
            frostCtx.fillRect(0, 0, width, height);
          }
        } else if (activeSeason === 'borsha') {
          // Monsoon Raindrop Beads on Glass (+ Lightning Flash if stormy)
          for (const drop of RAIN_DROPS_ON_GLASS) {
            const slide = prefersReducedMotion ? 0 : ((time * 0.06 + drop.phase) % 1) * 8;
            const dx = drop.nx * width;
            const dy = drop.ny * height + slide;
            frostCtx.fillStyle = `rgba(215, 245, 255, ${0.58 * frost})`;
            frostCtx.beginPath();
            frostCtx.arc(dx, dy, drop.r, 0, Math.PI * 2);
            frostCtx.fill();
            frostCtx.fillStyle = `rgba(255, 255, 255, ${0.88 * frost})`;
            frostCtx.beginPath();
            frostCtx.arc(dx - drop.r * 0.3, dy - drop.r * 0.3, drop.r * 0.35, 0, Math.PI * 2);
            frostCtx.fill();
          }
          if (isStorm && !prefersReducedMotion) {
            const cycle = time % 5.5;
            const flash = cycle > 4.65 && cycle < 4.78 ? 0.55 : cycle > 4.84 && cycle < 4.94 ? 0.32 : 0;
            if (flash > 0) {
              frostCtx.fillStyle = `rgba(255, 248, 220, ${flash * frost})`;
              frostCtx.fillRect(0, 0, width, height);
            }
          }
        } else if (activeSeason === 'shorot') {
          // Soft Drifting Shorot White Clouds
          for (let c = 0; c < 4; c++) {
            const cx = ((time * (16 + c * 4) + c * 185) % (width + 160)) - 80;
            const cy = height * (0.28 + (c % 2) * 0.44);
            const cloudGrad = frostCtx.createRadialGradient(cx, cy, 4, cx, cy, 58);
            cloudGrad.addColorStop(0, `rgba(255, 255, 255, ${0.34 * frost})`);
            cloudGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            frostCtx.fillStyle = cloudGrad;
            frostCtx.beginPath();
            frostCtx.arc(cx, cy, 58, 0, Math.PI * 2);
            frostCtx.fill();
          }
        } else if (activeSeason === 'hemonto') {
          // Morning Dew Mist & Golden Paddy Glow
          const mistGrad = frostCtx.createLinearGradient(0, height * 0.3, width, height);
          mistGrad.addColorStop(0, `rgba(255, 220, 130, ${0.2 * frost})`);
          mistGrad.addColorStop(0.5, `rgba(230, 248, 242, ${0.18 * frost})`);
          mistGrad.addColorStop(1, `rgba(255, 215, 115, ${0.22 * frost})`);
          frostCtx.fillStyle = mistGrad;
          frostCtx.fillRect(0, 0, width, height);
        }

        // Apply Interactive Cursor Frost-Wipe Trail + Autonomous Scene 5 Melt Window
        const idleWipeT = sceneIndex === 5 && !prefersReducedMotion ? localT : null;
        applyFrostWipeCutout(frostCtx, wipeBlobsRef.current, idleWipeT, width, height);

        // Crisp pill border rim
        drawRoundedPill(frostCtx, 1, 1, width - 2, height - 2);
        frostCtx.strokeStyle =
          activeSeason === 'grishmo' || activeSeason === 'hemonto'
            ? `rgba(255, 238, 185, ${0.86 * frost})`
            : `rgba(255, 255, 255, ${0.88 * frost})`;
        frostCtx.lineWidth = 1.8;
        frostCtx.stroke();
        frostCtx.restore();

        // Blit carved frost layer cleanly onto main canvas
        ctx.drawImage(frostBuffer, 0, 0, frostBuffer.width, frostBuffer.height, PAD_X, PAD_Y, width, height);

        // 2. Continuous Perimeter White Snow Banks & Icicles (fullest in Winter, always present as continuous winter snow!)
        drawPerimeterSnowBanks(
          ctx,
          PAD_X,
          PAD_Y,
          width,
          height,
          frost,
          activeSeason === 'sheet' ? 1.0 : 0.72
        );

        // Extra Monsoon top-rim rain splashes during Borsha
        if (activeSeason === 'borsha') {
          ctx.save();
          ctx.globalAlpha = frost * 0.8;
          for (let i = 0; i < 6; i++) {
            const splashCycle = prefersReducedMotion ? 0.5 : (time * 1.9 + i * 0.43) % 1;
            const sx = PAD_X + width * (0.12 + i * 0.15);
            const sy = PAD_Y + 1;
            ctx.strokeStyle = `rgba(210, 245, 255, ${(1 - splashCycle) * 0.82})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(sx, sy, 2 + splashCycle * 7, Math.PI, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 3. Rotating Service Animations (Scenes 0..4; Scene 5 is the dedicated Frost-Wipe Melt Window!)
        if (frost > 0.25 && width > 240 && sceneIndex < 5) {
          const sceneFade =
            localT < 0.1 ? localT / 0.1 : localT > 0.9 ? (1 - localT) / 0.1 : 1;
          const sceneAlpha = Math.min(1, (frost - 0.25) / 0.65) * sceneFade;

          if (sceneIndex === 0) {
            drawSceneGraphicDesign(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 1) {
            drawSceneWebDev(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 2) {
            drawSceneVideoEditing(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 3) {
            drawSceneAIAnalytics(ctx, PAD_X, PAD_Y, width, height, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 4) {
            drawSceneMarketingSEO(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          }
        }

        // 4A. Seasonal Signature Particles Around Search Box (Bangladesh Six Seasons!)
        if (activeSeason !== 'sheet') {
          for (const m of seasonMotesRef.current) {
            if (!prefersReducedMotion) {
              if (activeSeason === 'grishmo') {
                // Warm golden sun motes floating softly upward
                m.y -= m.speedY * 0.45 * dt;
                if (m.y < -0.04) {
                  m.y = 1.04;
                  m.nx = -0.04 + Math.random() * 1.08;
                }
              } else if (activeSeason === 'borsha') {
                // Brisk monsoon rain streaks
                m.y += m.speedY * (isStorm ? 5.2 : 3.8) * dt;
                if (m.y > 1.04) {
                  m.y = -0.04;
                  m.nx = -0.04 + Math.random() * 1.08;
                }
              } else if (activeSeason === 'shorot') {
                // Kashphul wisps gliding across horizontally in gentle breeze
                m.nx += 0.045 * dt;
                m.y += m.speedY * 0.28 * dt;
                if (m.nx > 1.06) m.nx = -0.06;
                if (m.y > 1.04) m.y = -0.04;
              } else {
                // Hemonto golden leaves & Boshonto crimson-gold spring petals tumbling gracefully
                m.y += m.speedY * 0.68 * dt;
                m.nx += 0.022 * dt;
                m.rot += m.rotSpeed * dt;
                if (m.y > 1.04) {
                  m.y = -0.04;
                  m.nx = -0.04 + Math.random() * 1.08;
                }
                if (m.nx > 1.06) m.nx = -0.06;
              }
            }

            const mx =
              PAD_X +
              m.nx * width +
              (prefersReducedMotion ? 0 : Math.sin(time * m.swayFreq + m.phase) * m.driftX);
            const my = m.y * canvasH;
            const edgeFade = Math.min(1, my / 20, (canvasH - my) / 20);
            const alpha = Math.max(0, 0.85 * edgeFade * frost);
            if (alpha <= 0.02) continue;

            if (activeSeason === 'grishmo') {
              const glow = 0.55 + 0.45 * Math.sin(time * 2.8 + m.phase);
              ctx.fillStyle = `rgba(255, 224, 130, ${alpha * glow})`;
              ctx.beginPath();
              ctx.arc(mx, my, m.size * 0.45, 0, Math.PI * 2);
              ctx.fill();
            } else if (activeSeason === 'borsha') {
              const slant = isStorm ? -8 : -4.5;
              const len = isStorm ? 15 : 11;
              ctx.strokeStyle = `rgba(205, 242, 255, ${alpha * 0.86})`;
              ctx.lineWidth = isStorm ? 1.25 : 1;
              ctx.beginPath();
              ctx.moveTo(mx, my);
              ctx.lineTo(mx + slant, my + len);
              ctx.stroke();
            } else if (activeSeason === 'shorot') {
              // Silvery-white Kashphul cotton plume wisp
              ctx.save();
              ctx.translate(mx, my);
              ctx.rotate(0.35 + Math.sin(time + m.phase) * 0.25);
              ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.82})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, m.size * 1.35, m.size * 0.42, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (activeSeason === 'hemonto') {
              // Golden paddy / autumn harvest leaves
              const leafColors = ['#F5C451', '#E59A3C', '#FFE28A'];
              drawPetalOrLeaf(ctx, mx, my, m.size * 0.9, m.rot, leafColors[m.variant], alpha);
            } else if (activeSeason === 'boshonto') {
              // Vibrant Krishnachura crimson, marigold-gold & pink spring petals
              const petalColors = ['#FF4D62', '#FFD166', '#FF8FA3'];
              drawPetalOrLeaf(ctx, mx, my, m.size * 0.92, m.rot, petalColors[m.variant], alpha);
            }
          }
        }

        // 4B. Continuous Winter Snowfall Effect (ALWAYS active alongside every Bangladesh season!)
        const snowDensityCount = activeSeason === 'sheet' ? snowRef.current.length : 30;
        for (let i = 0; i < snowDensityCount; i++) {
          const p = snowRef.current[i];
          if (!prefersReducedMotion) {
            p.y += p.speedY * dt;
            if (p.y > 1.04) {
              p.y = -0.04;
              p.nx = -0.04 + Math.random() * 1.08;
            }
          }

          const fx =
            PAD_X +
            p.nx * width +
            (prefersReducedMotion ? 0 : Math.sin(time * p.swayFreq + p.phase) * p.swayAmp);
          const fy = p.y * canvasH;
          const edgeFade = Math.min(1, fy / 20, (canvasH - fy) / 20);
          const snowAlphaScale = activeSeason === 'sheet' ? 1.0 : 0.78;
          const a = Math.max(0, p.alpha * edgeFade * frost * snowAlphaScale);
          if (a <= 0.02) continue;

          if (p.isStar) {
            drawStarFlake(ctx, fx, fy, p.radius * 2.0, time * 0.7 + p.phase, a);
          } else {
            ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
            ctx.beginPath();
            ctx.arc(fx, fy, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. Spiderweb Impact Fracture Flash on Click
      if (impactRef.current && impactRef.current.life > 0) {
        const imp = impactRef.current;
        imp.life = Math.max(0, imp.life - dt * 3.8);
        if (imp.life > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(255, 255, 255, ${imp.life * 0.95})`;
          ctx.lineWidth = 1.6;
          ctx.shadowColor = 'rgba(200, 245, 255, 0.95)';
          ctx.shadowBlur = 8;
          for (const ray of imp.rays) {
            const mx = imp.x + Math.cos(ray.angle) * ray.len * 0.5;
            const my = imp.y + Math.sin(ray.angle) * ray.len * 0.5;
            const ex = imp.x + Math.cos(ray.angle + ray.bend) * ray.len;
            const ey = imp.y + Math.sin(ray.angle + ray.bend) * ray.len;
            ctx.beginPath();
            ctx.moveTo(imp.x, imp.y);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, (1 - imp.life) * 54 + 6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${imp.life * 0.7})`;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Flying Faceted Shattered Ice Shards
      if (shardsRef.current.length > 0) {
        const aliveShards: ShatterShard[] = [];
        for (const s of shardsRef.current) {
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.25;
          s.vx *= 0.985;
          s.angle += s.vAngle;
          s.alpha -= s.decay;
          if (s.alpha <= 0.02) continue;
          aliveShards.push(s);

          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.angle);
          ctx.globalAlpha = Math.max(0, s.alpha);
          ctx.beginPath();
          s.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();
          ctx.fillStyle = s.tint;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${s.highlight})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();
        }
        shardsRef.current = aliveShards;
      }

      // 7. Explosive Crystal/Snow Dust Particles
      if (burstRef.current.length > 0) {
        const aliveBurst: BurstParticle[] = [];
        for (const d of burstRef.current) {
          d.x += d.vx;
          d.y += d.vy;
          d.vy += 0.09;
          d.alpha -= d.decay;
          if (d.alpha <= 0.02) continue;
          aliveBurst.push(d);

          ctx.fillStyle = `rgba(${d.color}, ${d.alpha})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        burstRef.current = aliveBurst;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  const blurOpacity =
    phase === 'frosted'
      ? 0.85
      : phase === 'regenerating'
        ? 0.8
        : phase === 'warming'
          ? 0.22
          : 0;

  const blurAmount =
    phase === 'frosted' || phase === 'regenerating'
      ? 'blur(2.5px) saturate(1.2)'
      : phase === 'warming'
        ? 'blur(0.5px) saturate(1.05)'
        : 'blur(0px)';

  const glassShadow =
    season === 'grishmo' || season === 'hemonto'
      ? 'inset 0 0 24px rgba(255, 232, 165, 0.58), inset 0 2px 5px rgba(255, 250, 230, 0.88), 0 0 26px rgba(220, 248, 255, 0.4)'
      : season === 'boshonto'
        ? 'inset 0 0 24px rgba(255, 210, 224, 0.56), inset 0 2px 5px rgba(255, 245, 248, 0.88), 0 0 26px rgba(220, 248, 255, 0.4)'
        : 'inset 0 0 26px rgba(255, 255, 255, 0.72), inset 0 2px 6px rgba(255, 255, 255, 0.95), inset 0 -4px 16px rgba(175, 232, 248, 0.55), 0 0 28px rgba(220, 248, 255, 0.45)';

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-full z-20"
    >
      {/* Crisp Six-Season + Winter Snow Frosted Glass Veil */}
      <div
        className="absolute inset-0 rounded-full transition-all duration-300 ease-out"
        style={{
          opacity: blurOpacity,
          backdropFilter: blurAmount,
          WebkitBackdropFilter: blurAmount,
          boxShadow: blurOpacity > 0.1 ? glassShadow : 'none',
        }}
      />

      {/* Extended Canvas Layer (Six Bangladesh Seasons + Continuous Winter Snow + Frost-Wipe + 6 Rotating Scenes + Shatter) */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute max-w-none"
        style={{
          left: `-${PAD_X}px`,
          top: `-${PAD_Y}px`,
          maxWidth: 'none',
          maxHeight: 'none',
        }}
      />
    </div>
  );
}
