import { useEffect, useRef } from 'react';
import type { BangladeshWeatherTheme } from '../hooks/useBangladeshWeather';

export type FrostPhase = 'frosted' | 'warming' | 'clear' | 'shattered' | 'regenerating';

interface FrostedIceOverlayProps {
  phase: FrostPhase;
  weatherTheme: BangladeshWeatherTheme;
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
  life: number; // 1 -> 0
  rays: { angle: number; len: number; bend: number }[];
}

interface WeatherParticle {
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
const SCENE_DURATION = 6.2; // seconds per freelance service animation
const SCENE_COUNT = 5;

const CRACKS: CrackLine[] = [
  { x1: 0.02, y1: 0.72, mx: 0.12, my: 0.80, x2: 0.24, y2: 0.90, branchX: 0.16, branchY: 0.64, delay: 0.12 },
  { x1: 0.29, y1: 0.96, mx: 0.34, my: 0.68, x2: 0.39, y2: 0.45, branchX: 0.28, branchY: 0.56, delay: 0.28 },
  { x1: 0.80, y1: 0.52, mx: 0.89, my: 0.33, x2: 0.98, y2: 0.22, branchX: 0.86, branchY: 0.62, delay: 0.18 },
  { x1: 0.88, y1: 0.90, mx: 0.94, my: 0.72, x2: 0.99, y2: 0.56, branchX: 0.90, branchY: 0.64, delay: 0.42 },
];

const INITIAL_PARTICLES: WeatherParticle[] = Array.from({ length: 62 }, (_, idx) => ({
  nx: -0.04 + ((idx * 19.7) % 108) / 100,
  y: ((idx * 29.3) % 100) / 100,
  radius: 1.2 + (idx % 4) * 0.9,
  speedY: 0.09 + (idx % 5) * 0.035,
  swayAmp: 6 + (idx % 4) * 4,
  swayFreq: 0.8 + (idx % 5) * 0.28,
  phase: idx * 0.73,
  isStar: idx % 5 === 0,
  alpha: 0.62 + (idx % 4) * 0.1,
}));

const RAIN_DROPS_ON_GLASS = Array.from({ length: 24 }, (_, idx) => ({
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
  frost: number
) {
  ctx.save();
  ctx.globalAlpha = frost;

  const topDrifts = [
    { start: 0.05, end: 0.27, peak: 8.5 },
    { start: 0.23, end: 0.48, peak: 7.0 },
    { start: 0.45, end: 0.74, peak: 8.0 },
    { start: 0.71, end: 0.95, peak: 9.0 },
  ];

  for (const drift of topDrifts) {
    const sx = x + w * drift.start;
    const ex = x + w * drift.end;
    const mid = (sx + ex) * 0.5;
    const grad = ctx.createLinearGradient(mid, y - drift.peak, mid, y + 6);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    grad.addColorStop(0.65, 'rgba(235, 249, 255, 0.92)');
    grad.addColorStop(1, 'rgba(186, 228, 242, 0.22)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx, y + 2.5);
    ctx.quadraticCurveTo(mid - (ex - sx) * 0.18, y - drift.peak * frost, mid, y - drift.peak * 0.82 * frost);
    ctx.quadraticCurveTo(mid + (ex - sx) * 0.22, y - drift.peak * 1.05 * frost, ex, y + 2.5);
    ctx.quadraticCurveTo(mid, y + 6, sx, y + 2.5);
    ctx.closePath();
    ctx.fill();
  }

  const r = h / 2;
  const bottomGrad = ctx.createLinearGradient(x, y + h - 5, x, y + h + 3);
  bottomGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  bottomGrad.addColorStop(0.65, 'rgba(240, 251, 255, 0.84)');
  bottomGrad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
  ctx.fillStyle = bottomGrad;
  ctx.beginPath();
  ctx.moveTo(x + r, y + h - 1);
  ctx.lineTo(x + w - r, y + h - 1);
  ctx.lineTo(x + w - r - 8, y + h + 2.5);
  ctx.lineTo(x + r + 8, y + h + 2.5);
  ctx.closePath();
  ctx.fill();

  const icicleSpots = [0.09, 0.15, 0.29, 0.45, 0.63, 0.77, 0.85, 0.91];
  icicleSpots.forEach((ratio, idx) => {
    const ix = x + w * ratio;
    const len = (7 + (idx % 3) * 4.2) * frost;
    const halfW = 2.1 + (idx % 2) * 1.0;
    const icicleGrad = ctx.createLinearGradient(ix, y + h, ix, y + h + len);
    icicleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    icicleGrad.addColorStop(0.6, 'rgba(195, 238, 252, 0.82)');
    icicleGrad.addColorStop(1, 'rgba(165, 224, 245, 0.22)');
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

/* ============================================================================
   5 ROTATING PROFESSIONAL FREELANCE SERVICE ANIMATIONS (DownWorksUp)
   ============================================================================ */

/** Scene 0: Graphic Design — Live Vector Pen Tool drawing Bézier Logo Curve + Color Swatches */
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

  // Control handles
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

  // Glowing Bézier curve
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

  // Square anchor points
  [p0, evalCubic(0.5), p3].forEach((pt, idx) => {
    if (idx === 1 && drawT < 0.5) return;
    if (idx === 2 && drawT < 0.96) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#006A4E';
    ctx.lineWidth = 1.5;
    ctx.fillRect(pt.x - 3.3, pt.y - 3.3, 6.6, 6.6);
    ctx.strokeRect(pt.x - 3.3, pt.y - 3.3, 6.6, 6.6);
  });

  // Animated Pen Tool Nib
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

  // Floating Color Swatch Bar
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

/** Scene 1: Web & App Development — Live Coding Terminal + Glowing </> Brackets + Mobile UI Preview */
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
  const boxW = Math.min(185, pillW * 0.30);
  const boxH = 34;
  const bx = cx - boxW * 0.5;
  const by = cy - boxH * 0.5;

  // Miniature translucent IDE card
  ctx.fillStyle = 'rgba(4, 24, 18, 0.82)';
  ctx.strokeStyle = 'rgba(92, 230, 160, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  // Window traffic-light dots
  ['#FF5A6B', '#FFD97D', '#5CE6A0'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(bx + 8 + idx * 6.5, by + 6.5, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Live typing syntax-highlighted code bars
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

  // Blinking terminal caret
  if (Math.floor(time * 4) % 2 === 0 || reducedMotion) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cursorX, cursorY - 3, 2, 6);
  }

  // Floating glowing `</>` emblem on the right side
  const floatY = reducedMotion ? 0 : Math.sin(time * 2.8) * 3;
  ctx.font = '700 13px monospace';
  ctx.fillStyle = '#FFD97D';
  ctx.shadowColor = 'rgba(92, 230, 160, 0.9)';
  ctx.shadowBlur = 8;
  ctx.fillText('</>', bx + boxW + 10, cy + 5 + floatY);
  ctx.shadowBlur = 0;

  // Floating live React/Code badge on left
  ctx.font = '700 12px monospace';
  ctx.fillStyle = '#5CE6A0';
  ctx.fillText('{ }', bx - 28, cy + 4 - floatY);

  ctx.restore();
}

/** Scene 2: Video Editing & Motion — Multi-Track Timeline + Moving Golden Playhead + Audio Waveform */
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

  // Track 1: Video Clip Blocks
  const clips = [
    { x: 0, w: 0.28, c: '#008260' },
    { x: 0.31, w: 0.34, c: '#C69C4B' },
    { x: 0.68, w: 0.30, c: '#D92338' },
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

  // Track 2: Live Dancing Audio Waveform Bars
  const barCount = 26;
  for (let i = 0; i < barCount; i++) {
    const bx = startX + (i / barCount) * spanW;
    const wave = reducedMotion
      ? 0.55
      : 0.25 + 0.75 * Math.abs(Math.sin(time * 4.2 + i * 0.55));
    const bh = 3 + wave * 11;
    ctx.fillStyle = i % 3 === 0 ? '#FFD97D' : '#5CE6A0';
    ctx.fillRect(bx, cy + 12 - bh, 3.5, bh);
  }

  // Scrubbing Golden Playhead Line + Top Diamond Marker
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

/** Scene 3: AI & Data Analytics — Glowing Neural Network Nodes + Traveling Golden Data Pulses */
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

  // Synaptic lines
  ctx.strokeStyle = 'rgba(130, 232, 255, 0.55)';
  ctx.lineWidth = 1.1;
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(nodes[a].x, nodes[a].y);
    ctx.lineTo(nodes[b].x, nodes[b].y);
    ctx.stroke();
  }

  // Traveling glowing golden/emerald AI signal pulses along edges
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

  // Glowing Neural Nodes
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

/** Scene 4: Digital Marketing & SEO Growth — Rising Revenue Bars + Soaring Golden Growth Arrow */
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

  // Rising emerald & gold bars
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

  // Glowing Upward Trend Arrow sweeping over the bars
  const pStart = { x: startX - 6, y: bottomY - 8 };
  const pMid = { x: startX + spanW * 0.5, y: bottomY - 19 };
  const pEnd = { x: startX + spanW + 4, y: bottomY - 37 };

  ctx.strokeStyle = '#FFD97D';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = 'rgba(255, 217, 125, 0.9)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y);
  ctx.quadraticCurveTo(pMid.x, pMid.y, pStart.x + (pEnd.x - pStart.x) * growth, pStart.y + (pEnd.y - pStart.y) * growth);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Arrowhead + sparkling growth star at tip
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
  weatherTheme,
  shatterOrigin,
  shatterKey,
  hoverPoint,
}: FrostedIceOverlayProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shardsRef = useRef<ShatterShard[]>([]);
  const burstRef = useRef<BurstParticle[]>([]);
  const impactRef = useRef<ImpactFlash | null>(null);
  const particlesRef = useRef<WeatherParticle[]>(INITIAL_PARTICLES.map((f) => ({ ...f })));
  const phaseRef = useRef<FrostPhase>(phase);
  const weatherRef = useRef<BangladeshWeatherTheme>(weatherTheme);
  const hoverRef = useRef<{ x: number; y: number } | null>(hoverPoint);
  const frostLevelRef = useRef<number>(phase === 'frosted' ? 1 : 0);
  const lastShatterKeyRef = useRef<number>(0);

  useEffect(() => {
    weatherRef.current = weatherTheme;
  }, [weatherTheme]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    hoverRef.current = hoverPoint;
  }, [hoverPoint]);

  // Dramatic Spiderweb Impact + 44-Shard Crystalline Shatter Explosion on Click!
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
    const theme = weatherRef.current;

    // 1. Spiderweb fracture flash radiating from click point
    const rays = Array.from({ length: 12 }, (_, idx) => ({
      angle: (idx / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.28,
      len: 36 + Math.random() * 75,
      bend: (Math.random() - 0.5) * 0.45,
    }));
    impactRef.current = { x: ox, y: oy, life: 1, rays };

    // 2. 44 Sharp Faceted Shattered Ice / Crystal Shards exploding outward
    const tintsByTheme: Record<BangladeshWeatherTheme, string[]> = {
      winter_frost: [
        'rgba(255, 255, 255, 0.96)',
        'rgba(216, 246, 255, 0.92)',
        'rgba(168, 228, 248, 0.88)',
        'rgba(235, 252, 255, 0.94)',
      ],
      monsoon_rain: [
        'rgba(165, 232, 255, 0.92)',
        'rgba(120, 214, 242, 0.88)',
        'rgba(225, 249, 255, 0.94)',
        'rgba(92, 230, 160, 0.78)',
      ],
      thunderstorm: [
        'rgba(255, 224, 130, 0.92)',
        'rgba(176, 222, 255, 0.9)',
        'rgba(235, 248, 255, 0.94)',
        'rgba(130, 185, 230, 0.86)',
      ],
      sunny_golden: [
        'rgba(255, 232, 164, 0.94)',
        'rgba(255, 206, 108, 0.9)',
        'rgba(255, 250, 232, 0.96)',
        'rgba(148, 240, 194, 0.82)',
      ],
      cloudy_breeze: [
        'rgba(242, 250, 255, 0.94)',
        'rgba(204, 232, 242, 0.88)',
        'rgba(229, 246, 240, 0.9)',
        'rgba(255, 255, 255, 0.94)',
      ],
    };

    const tints = tintsByTheme[theme];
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
    const burstColor =
      theme === 'sunny_golden'
        ? '255, 232, 160'
        : theme === 'monsoon_rain' || theme === 'thunderstorm'
          ? '196, 240, 255'
          : '255, 255, 255';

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
        color: burstColor,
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

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      width = Math.max(1, host.offsetWidth);
      height = Math.max(1, host.offsetHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const totalW = width + PAD_X * 2;
      const totalH = height + PAD_Y * 2;
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
      canvas.style.width = `${totalW}px`;
      canvas.style.height = `${totalH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      const theme = weatherRef.current;

      if (currentPhase === 'shattered' || currentPhase === 'clear') {
        frostLevelRef.current = Math.max(0, frostLevelRef.current - dt * 8.0);
      } else if (currentPhase === 'warming') {
        // Gentle slow thaw while hovering so clicking ALWAYS triggers the shatter, while steady hover still clears smoothly!
        frostLevelRef.current = Math.max(0.18, frostLevelRef.current - dt * 0.45);
      } else if (currentPhase === 'regenerating') {
        frostLevelRef.current = Math.min(1, frostLevelRef.current + dt * 0.85);
      } else {
        frostLevelRef.current = Math.min(1, frostLevelRef.current + dt * 3.0);
      }

      const frost = frostLevelRef.current;
      const canvasW = width + PAD_X * 2;
      const canvasH = height + PAD_Y * 2;

      ctx.clearRect(0, 0, canvasW, canvasH);

      if (frost > 0.01 && width > 20 && height > 20) {
        // 1. Inside-Pill Weather-Matched Frosted Glass Coat
        ctx.save();
        drawRoundedPill(ctx, PAD_X, PAD_Y, width, height);
        ctx.clip();

        const bgGrad = ctx.createLinearGradient(PAD_X, PAD_Y, PAD_X, PAD_Y + height);
        if (theme === 'monsoon_rain') {
          bgGrad.addColorStop(0, `rgba(116, 194, 224, ${0.34 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(12, 62, 78, ${0.46 * frost})`);
          bgGrad.addColorStop(1, `rgba(6, 36, 46, ${0.58 * frost})`);
        } else if (theme === 'thunderstorm') {
          bgGrad.addColorStop(0, `rgba(88, 128, 178, ${0.38 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(14, 26, 48, ${0.52 * frost})`);
          bgGrad.addColorStop(1, `rgba(8, 18, 34, ${0.62 * frost})`);
        } else if (theme === 'sunny_golden') {
          bgGrad.addColorStop(0, `rgba(255, 226, 146, ${0.32 * frost})`);
          bgGrad.addColorStop(0.45, `rgba(22, 74, 52, ${0.36 * frost})`);
          bgGrad.addColorStop(1, `rgba(10, 42, 30, ${0.50 * frost})`);
        } else if (theme === 'cloudy_breeze') {
          bgGrad.addColorStop(0, `rgba(210, 236, 242, ${0.34 * frost})`);
          bgGrad.addColorStop(0.5, `rgba(24, 68, 66, ${0.42 * frost})`);
          bgGrad.addColorStop(1, `rgba(10, 38, 36, ${0.54 * frost})`);
        } else {
          bgGrad.addColorStop(0, `rgba(186, 232, 248, ${0.38 * frost})`);
          bgGrad.addColorStop(0.42, `rgba(14, 58, 72, ${0.42 * frost})`);
          bgGrad.addColorStop(1, `rgba(8, 34, 42, ${0.56 * frost})`);
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(PAD_X, PAD_Y, width, height);

        // Edge crystalline vignette
        const edgeGrad = ctx.createRadialGradient(
          PAD_X + width * 0.5,
          PAD_Y + height * 0.5,
          Math.max(12, width * (0.14 + (1 - frost) * 0.42)),
          PAD_X + width * 0.5,
          PAD_Y + height * 0.5,
          width * 0.54
        );
        edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        edgeGrad.addColorStop(0.72, `rgba(218, 245, 255, ${0.26 * frost})`);
        edgeGrad.addColorStop(1, `rgba(255, 255, 255, ${0.76 * frost})`);
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(PAD_X, PAD_Y, width, height);

        // Weather-specific textures inside the frosted pill
        if (theme === 'winter_frost') {
          const dendriteAlpha = 0.85 * frost;
          drawFrostDendrite(ctx, PAD_X + 6, PAD_Y + 8, 32 * frost, 0.38, dendriteAlpha);
          drawFrostDendrite(ctx, PAD_X + 12, PAD_Y + height - 6, 30 * frost, -0.46, dendriteAlpha);
          drawFrostDendrite(ctx, PAD_X + width - 8, PAD_Y + 9, 34 * frost, Math.PI - 0.4, dendriteAlpha);
          drawFrostDendrite(ctx, PAD_X + width - 10, PAD_Y + height - 8, 30 * frost, Math.PI + 0.46, dendriteAlpha);

          ctx.lineCap = 'round';
          for (const crack of CRACKS) {
            const cp = Math.max(0, Math.min(1, (frost - crack.delay * 0.45) / 0.55));
            if (cp <= 0) continue;
            const x1 = PAD_X + crack.x1 * width;
            const y1 = PAD_Y + crack.y1 * height;
            const mx = PAD_X + crack.mx * width;
            const my = PAD_Y + crack.my * height;
            const x2 = PAD_X + crack.x2 * width;
            const y2 = PAD_Y + crack.y2 * height;
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * cp})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            if (cp < 0.5) {
              const p = cp * 2;
              ctx.lineTo(x1 + (mx - x1) * p, y1 + (my - y1) * p);
            } else {
              const p = (cp - 0.5) * 2;
              ctx.lineTo(mx, my);
              ctx.lineTo(mx + (x2 - mx) * p, my + (y2 - my) * p);
              const bx = PAD_X + crack.branchX * width;
              const by = PAD_Y + crack.branchY * height;
              ctx.moveTo(mx, my);
              ctx.lineTo(mx + (bx - mx) * p, my + (by - my) * p);
            }
            ctx.stroke();
          }
        } else if (theme === 'monsoon_rain' || theme === 'thunderstorm') {
          for (const drop of RAIN_DROPS_ON_GLASS) {
            const slide = prefersReducedMotion ? 0 : ((time * 0.06 + drop.phase) % 1) * 8;
            const dx = PAD_X + drop.nx * width;
            const dy = PAD_Y + drop.ny * height + slide;
            ctx.fillStyle = `rgba(215, 245, 255, ${0.55 * frost})`;
            ctx.beginPath();
            ctx.arc(dx, dy, drop.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * frost})`;
            ctx.beginPath();
            ctx.arc(dx - drop.r * 0.3, dy - drop.r * 0.3, drop.r * 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
          if (theme === 'thunderstorm' && !prefersReducedMotion) {
            const cycle = time % 5.5;
            const flash =
              cycle > 4.65 && cycle < 4.78 ? 0.55 : cycle > 4.84 && cycle < 4.94 ? 0.35 : 0;
            if (flash > 0) {
              ctx.fillStyle = `rgba(255, 248, 220, ${flash * frost})`;
              ctx.fillRect(PAD_X, PAD_Y, width, height);
            }
          }
        } else if (theme === 'sunny_golden') {
          const beamOffset = prefersReducedMotion ? 0 : Math.sin(time * 0.45) * 40;
          for (let b = 0; b < 3; b++) {
            const bx = PAD_X + width * (0.2 + b * 0.3) + beamOffset;
            const beamGrad = ctx.createLinearGradient(bx - 35, PAD_Y, bx + 45, PAD_Y + height);
            beamGrad.addColorStop(0, 'rgba(255, 232, 155, 0)');
            beamGrad.addColorStop(0.5, `rgba(255, 232, 155, ${0.22 * frost})`);
            beamGrad.addColorStop(1, 'rgba(255, 232, 155, 0)');
            ctx.fillStyle = beamGrad;
            ctx.fillRect(PAD_X, PAD_Y, width, height);
          }
        } else if (theme === 'cloudy_breeze') {
          for (let c = 0; c < 4; c++) {
            const cx = PAD_X + (((time * (14 + c * 4) + c * 190) % (width + 160)) - 80);
            const cy = PAD_Y + height * (0.25 + (c % 2) * 0.5);
            const cloudGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
            cloudGrad.addColorStop(0, `rgba(240, 252, 255, ${0.28 * frost})`);
            cloudGrad.addColorStop(1, 'rgba(240, 252, 255, 0)');
            ctx.fillStyle = cloudGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, 56, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Interactive subtle warm-spot thaw halo under cursor when hovering (hints click-to-shatter!)
        if (currentPhase === 'warming' && hoverRef.current) {
          const hx = PAD_X + hoverRef.current.x;
          const hy = PAD_Y + hoverRef.current.y;
          const warmGrad = ctx.createRadialGradient(hx, hy, 4, hx, hy, 78);
          warmGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
          warmGrad.addColorStop(0.6, 'rgba(92, 230, 160, 0.1)');
          warmGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = warmGrad;
          ctx.beginPath();
          ctx.arc(hx, hy, 78, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp rim border
        drawRoundedPill(ctx, PAD_X + 1, PAD_Y + 1, width - 2, height - 2);
        ctx.strokeStyle =
          theme === 'sunny_golden'
            ? `rgba(255, 232, 165, ${0.85 * frost})`
            : `rgba(255, 255, 255, ${0.86 * frost})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();

        // 2. Perimeter Snow Banks & Icicles (winter) or Top-Rim Rain Splashes (monsoon/storm)
        if (theme === 'winter_frost') {
          drawPerimeterSnowBanks(ctx, PAD_X, PAD_Y, width, height, frost);
        } else if (theme === 'monsoon_rain' || theme === 'thunderstorm') {
          ctx.save();
          ctx.globalAlpha = frost * 0.8;
          for (let i = 0; i < 6; i++) {
            const splashCycle = prefersReducedMotion ? 0.5 : (time * 1.9 + i * 0.43) % 1;
            const sx = PAD_X + width * (0.12 + i * 0.15);
            const sy = PAD_Y + 1;
            ctx.strokeStyle = `rgba(210, 245, 255, ${(1 - splashCycle) * 0.8})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(sx, sy, 2 + splashCycle * 7, Math.PI, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 3. Rotating Multi-Service Freelance Animations (auto-cycles smoothly across 5 DownWorksUp tracks!)
        if (frost > 0.22 && width > 240) {
          const totalCycle = time / SCENE_DURATION;
          const sceneIndex = Math.floor(totalCycle) % SCENE_COUNT;
          const localT = totalCycle - Math.floor(totalCycle);
          // Smooth fade-in (0..0.1) and fade-out (0.9..1.0) between scenes
          const sceneFade =
            localT < 0.1 ? localT / 0.1 : localT > 0.9 ? (1 - localT) / 0.1 : 1;
          const sceneAlpha = Math.min(1, (frost - 0.22) / 0.65) * sceneFade;

          if (sceneIndex === 0) {
            drawSceneGraphicDesign(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 1) {
            drawSceneWebDev(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 2) {
            drawSceneVideoEditing(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          } else if (sceneIndex === 3) {
            drawSceneAIAnalytics(ctx, PAD_X, PAD_Y, width, height, time, sceneAlpha, prefersReducedMotion);
          } else {
            drawSceneMarketingSEO(ctx, PAD_X, PAD_Y, width, height, localT, time, sceneAlpha, prefersReducedMotion);
          }
        }

        // 4. Live Weather Atmospheric Particles
        for (const p of particlesRef.current) {
          if (!prefersReducedMotion) {
            const speedMult =
              theme === 'thunderstorm'
                ? 5.8
                : theme === 'monsoon_rain'
                  ? 4.0
                  : theme === 'sunny_golden'
                    ? 0.45
                    : theme === 'cloudy_breeze'
                      ? 0.55
                      : 1.0;

            if (theme === 'sunny_golden') {
              p.y -= p.speedY * speedMult * dt;
              if (p.y < -0.04) {
                p.y = 1.04;
                p.nx = -0.04 + Math.random() * 1.08;
              }
            } else {
              p.y += p.speedY * speedMult * dt;
              if (p.y > 1.04) {
                p.y = -0.04;
                p.nx = -0.04 + Math.random() * 1.08;
              }
            }
          }

          const fx =
            PAD_X +
            p.nx * width +
            (prefersReducedMotion ? 0 : Math.sin(time * p.swayFreq + p.phase) * p.swayAmp);
          const fy = p.y * canvasH;
          const edgeFade = Math.min(1, fy / 20, (canvasH - fy) / 20);
          const a = Math.max(0, p.alpha * edgeFade * frost);
          if (a <= 0.02) continue;

          if (theme === 'monsoon_rain' || theme === 'thunderstorm') {
            const slant = theme === 'thunderstorm' ? -9 : -4.5;
            const len = theme === 'thunderstorm' ? 16 : 11;
            ctx.strokeStyle = `rgba(215, 245, 255, ${a * 0.85})`;
            ctx.lineWidth = theme === 'thunderstorm' ? 1.25 : 1;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx + slant, fy + len);
            ctx.stroke();
          } else if (theme === 'sunny_golden') {
            const glow = 0.55 + 0.45 * Math.sin(time * 2.5 + p.phase);
            ctx.fillStyle = `rgba(255, 232, 150, ${a * glow})`;
            ctx.beginPath();
            ctx.arc(fx, fy, p.radius * 1.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (theme === 'cloudy_breeze') {
            ctx.fillStyle = `rgba(245, 252, 255, ${a * 0.78})`;
            ctx.beginPath();
            ctx.ellipse(fx, fy, p.radius * 1.8, p.radius * 0.85, 0.35, 0, Math.PI * 2);
            ctx.fill();
          } else {
            if (p.isStar) {
              drawStarFlake(ctx, fx, fy, p.radius * 2.1, time * 0.7 + p.phase, a);
            } else {
              ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
              ctx.beginPath();
              ctx.arc(fx, fy, p.radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 5. Spiderweb Impact Fracture Flash on Click!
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
          // Bright shockwave ring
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
      ? 1
      : phase === 'regenerating'
        ? 0.96
        : phase === 'warming'
          ? 0.48
          : 0;

  const blurAmount =
    phase === 'frosted' || phase === 'regenerating'
      ? 'blur(4px) saturate(1.25)'
      : phase === 'warming'
        ? 'blur(1.5px) saturate(1.1)'
        : 'blur(0px)';

  const glassShadow =
    weatherTheme === 'sunny_golden'
      ? 'inset 0 0 24px rgba(255, 232, 160, 0.55), inset 0 2px 5px rgba(255, 248, 220, 0.85), 0 0 26px rgba(255, 212, 112, 0.35)'
      : weatherTheme === 'monsoon_rain' || weatherTheme === 'thunderstorm'
        ? 'inset 0 0 24px rgba(175, 230, 255, 0.58), inset 0 2px 5px rgba(225, 248, 255, 0.85), 0 0 26px rgba(130, 215, 255, 0.35)'
        : 'inset 0 0 26px rgba(255, 255, 255, 0.72), inset 0 2px 6px rgba(255, 255, 255, 0.95), inset 0 -4px 16px rgba(175, 232, 248, 0.55), 0 0 28px rgba(220, 248, 255, 0.45)';

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-full z-20"
    >
      {/* Crisp Weather-Matched Frosted Glass Veil */}
      <div
        className="absolute inset-0 rounded-full transition-all duration-300 ease-out"
        style={{
          opacity: blurOpacity,
          backdropFilter: blurAmount,
          WebkitBackdropFilter: blurAmount,
          boxShadow: blurOpacity > 0.1 ? glassShadow : 'none',
        }}
      />

      {/* Extended Canvas Layer (5 Rotating Freelance Animations + Live BD Weather + Spiderweb Click-to-Shatter!) */}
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
