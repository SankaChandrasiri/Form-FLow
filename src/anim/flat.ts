// 2D illustrated muscle figure ("anatomy poster" style), drawn on a canvas.
// Each body part is a hand-authored illustration (front and side versions) in centimetres, in the
// part's own frame. Every frame it is placed by projecting the 3D rig's bones, so all 3D motions
// play in 2D too. Muscles: red-orange with shading, fibre lines and white tendons; targets glow.
import * as THREE from 'three';
import type { Rig, LimbNodes } from './figure';

export type View2D = 'side' | 'front';
export type Style = 'full' | 'targets';
type V2 = [number, number];
type Ctx = CanvasRenderingContext2D;

interface St {
  prim: Set<string>; sec: Set<string>; style: Style; pulse: number; dim: number; female: boolean;
}

// ───────────── colours ─────────────
const RED = { edge: '#8c1a08', mid: '#e8471f', hi: '#ff9a72', line: 'rgba(95,16,4,0.7)' };
const ORANGE = { edge: '#c25e0c', mid: '#ff9324', hi: '#ffc27a', line: 'rgba(120,60,8,0.5)' };
const GREY = { edge: '#8c929b', mid: '#c6cad1', hi: '#eceef1', line: 'rgba(80,86,96,0.45)' };
const TENDON = '244,236,230';

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function pal(id: string | null, st: St) {
  const isP = !!id && st.prim.has(id), isS = !!id && st.sec.has(id);
  let p = RED;
  if (st.style === 'targets') p = isP ? RED : isS ? ORANGE : GREY;
  else if (isS) p = { ...RED, mid: '#f25d2a', hi: '#ff9a62' };
  const k = st.dim;
  return { edge: shade(p.edge, k), mid: shade(p.mid, k), hi: shade(p.hi, k), line: p.line, target: isP, second: isS };
}
function glowOn(ctx: Ctx, c: ReturnType<typeof pal>, st: St) {
  if (c.target) { ctx.shadowColor = `rgba(255,${st.style === 'full' ? 70 : 40},20,${0.55 + 0.4 * st.pulse})`; ctx.shadowBlur = 8 + 14 * st.pulse; }
  else if (c.second && st.style === 'targets') { ctx.shadowColor = 'rgba(255,150,40,0.45)'; ctx.shadowBlur = 6; }
}
const glowOff = (ctx: Ctx) => { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; };

// ───────────── primitives (local cm coordinates) ─────────────
interface Sp { id: string | null; a: V2; b: V2; w: number; pk?: number; cv?: number; tA?: number; tB?: number; end?: number }
/** spindle-shaped muscle belly with tendon ends, side shading and fibres */
function spindle(ctx: Ctx, m: Sp, st: St) {
  const [ax, ay] = m.a, [bx, by] = m.b;
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const pk = m.pk ?? 0.5, cv = m.cv ?? 0, endW = m.end ?? 0.16;
  const N = 16, left: V2[] = [], right: V2[] = [], ctr: V2[] = [], hws: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = t < pk ? 0.5 * t / pk : 0.5 + 0.5 * (t - pk) / (1 - pk);
    const prof = Math.pow(Math.sin(Math.PI * u), 0.65);
    const hw = (m.w / 2) * (endW + (1 - endW) * prof);
    const off = cv * Math.sin(Math.PI * t);
    const cx = ax + dx * t + px * off, cy = ay + dy * t + py * off;
    ctr.push([cx, cy]); hws.push(hw);
    left.push([cx + px * hw, cy + py * hw]); right.push([cx - px * hw, cy - py * hw]);
  }
  const path = new Path2D();
  const pts = [...left, ...right.reverse()];
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    path.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  path.closePath();
  const c = pal(m.id, st);
  const mid = ctr[Math.round(N * pk)], hw = hws[Math.round(N * pk)];
  const g = ctx.createLinearGradient(mid[0] + px * hw, mid[1] + py * hw, mid[0] - px * hw, mid[1] - py * hw);
  g.addColorStop(0, c.edge); g.addColorStop(0.28, c.hi); g.addColorStop(0.58, c.mid); g.addColorStop(1, c.edge);
  glowOn(ctx, c, st); ctx.fillStyle = g; ctx.fill(path); glowOff(ctx);
  // tendons
  const tA = m.tA ?? 0.13, tB = m.tB ?? 0.15;
  const tg = ctx.createLinearGradient(ax, ay, bx, by);
  tg.addColorStop(0, `rgba(${TENDON},0.97)`); tg.addColorStop(tA, `rgba(${TENDON},0)`);
  tg.addColorStop(1 - tB, `rgba(${TENDON},0)`); tg.addColorStop(1, `rgba(${TENDON},0.97)`);
  ctx.fillStyle = tg; ctx.fill(path);
  // fibres
  ctx.lineWidth = 0.16; ctx.strokeStyle = 'rgba(255,232,215,0.32)';
  for (const f of [-0.62, -0.3, 0.02, 0.34, 0.64]) {
    ctx.beginPath();
    for (let i = 2; i <= N - 2; i++) {
      const x = ctr[i][0] + px * hws[i] * f, y = ctr[i][1] + py * hws[i] * f;
      if (i === 2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.lineWidth = 0.24; ctx.strokeStyle = c.line; ctx.stroke(path);
}
/** rounded "block" muscle (abs, glutes, patella-like plates) */
function blob(ctx: Ctx, id: string | null, cx: number, cy: number, rx: number, ry: number, st: St, rot = 0) {
  const c = pal(id, st);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const p = new Path2D(); p.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.35, Math.min(rx, ry) * 0.1, 0, 0, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, c.hi); g.addColorStop(0.5, c.mid); g.addColorStop(1, c.edge);
  glowOn(ctx, c, st); ctx.fillStyle = g; ctx.fill(p); glowOff(ctx);
  ctx.lineWidth = 0.15; ctx.strokeStyle = 'rgba(255,232,215,0.28)';
  for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(f * rx * 0.5, 0, rx * 0.35, ry * 0.8, 0, -1.2, 1.2); ctx.stroke(); }
  ctx.lineWidth = 0.22; ctx.strokeStyle = c.line; ctx.stroke(p);
  ctx.restore();
}
function rrect(ctx: Ctx, id: string | null, x: number, y: number, w: number, h: number, st: St) {
  const c = pal(id, st), r = Math.min(w, h) * 0.38;
  const p = new Path2D(); p.roundRect(x, y, w, h, r);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, c.hi); g.addColorStop(0.55, c.mid); g.addColorStop(1, c.edge);
  glowOn(ctx, c, st); ctx.fillStyle = g; ctx.fill(p); glowOff(ctx);
  ctx.lineWidth = 0.22; ctx.strokeStyle = c.line; ctx.stroke(p);
}
/** free-form muscle from an SVG path, shaded along (g) and with fibre lines */
function shapeM(ctx: Ctx, id: string | null, d: string, g: [number, number, number, number], st: St, fibres: [number, number, number, number][] = []) {
  const c = pal(id, st); const p = new Path2D(d);
  const gr = ctx.createLinearGradient(...g);
  gr.addColorStop(0, c.edge); gr.addColorStop(0.3, c.hi); gr.addColorStop(0.65, c.mid); gr.addColorStop(1, c.edge);
  glowOn(ctx, c, st); ctx.fillStyle = gr; ctx.fill(p); glowOff(ctx);
  ctx.save(); ctx.clip(p); ctx.lineWidth = 0.16; ctx.strokeStyle = 'rgba(255,232,215,0.32)';
  for (const [x1, y1, x2, y2] of fibres) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  ctx.restore();
  ctx.lineWidth = 0.24; ctx.strokeStyle = c.line; ctx.stroke(p);
}
function base(ctx: Ctx, d: string, st: St) {
  const p = new Path2D(d);
  ctx.fillStyle = st.style === 'targets' ? shade('#7f858e', st.dim) : shade('#7a1c0a', st.dim);
  ctx.fill(p);
  ctx.lineWidth = 0.45; ctx.strokeStyle = st.style === 'targets' ? 'rgba(70,76,86,0.7)' : 'rgba(70,12,2,0.75)'; ctx.stroke(p);
}
function tendon(ctx: Ctx, a: V2, b: V2, w: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, px = -dy / L * w / 2, py = dx / L * w / 2;
  const p = new Path2D();
  p.moveTo(a[0] + px * 0.4, a[1] + py * 0.4); p.quadraticCurveTo((a[0] + b[0]) / 2 + px, (a[1] + b[1]) / 2 + py, b[0] + px * 0.5, b[1] + py * 0.5);
  p.lineTo(b[0] - px * 0.5, b[1] - py * 0.5); p.quadraticCurveTo((a[0] + b[0]) / 2 - px, (a[1] + b[1]) / 2 - py, a[0] - px * 0.4, a[1] - py * 0.4); p.closePath();
  const g = ctx.createLinearGradient(a[0] + px, a[1] + py, a[0] - px, a[1] - py);
  g.addColorStop(0, '#d9cfc8'); g.addColorStop(0.4, '#fbf7f4'); g.addColorStop(1, '#cfc4bc');
  ctx.fillStyle = g; ctx.fill(p);
}
function cloth(ctx: Ctx, d: string, st: St, g: [number, number, number, number], alpha = 1) {
  const p = new Path2D(d);
  const gr = ctx.createLinearGradient(...g);
  gr.addColorStop(0, shade('#3a63d6', st.dim)); gr.addColorStop(0.5, shade('#2449b3', st.dim)); gr.addColorStop(1, shade('#132c78', st.dim));
  ctx.globalAlpha = alpha; ctx.fillStyle = gr; ctx.fill(p);
  ctx.lineWidth = 0.25; ctx.strokeStyle = 'rgba(10,25,70,0.6)'; ctx.stroke(p);
  ctx.globalAlpha = 1;
}
const hidesTarget = (st: St, ids: string[]) => st.style === 'targets' && ids.some(i => st.prim.has(i) || st.sec.has(i));

// ───────────── body parts: SIDE art (x = front, y along the part) ─────────────
const ART = {
  thighSide(ctx: Ctx, st: St) {
    base(ctx, 'M -7,1 C -8,10 -7.6,26 -4.2,42 L 4.6,44 C 5.6,36 9.4,20 8.4,4 Z', st);
    spindle(ctx, { id: 'hamstrings', a: [-4.6, 4], b: [-3.0, 42], w: 7.2, pk: 0.45, cv: -0.8, tB: 0.2 }, st);
    spindle(ctx, { id: 'quads', a: [1.0, 4], b: [1.8, 42], w: 10.4, pk: 0.56 }, st);
    spindle(ctx, { id: 'quads', a: [5.2, 1], b: [4.0, 41], w: 5.6, pk: 0.45, cv: 0.9 }, st);
    tendon(ctx, [-0.8, 3], [0.6, 41], 2.0);
    blob(ctx, null, 4.6, 43.2, 2.3, 3.0, { ...st, prim: new Set(), sec: new Set(), style: 'targets', dim: 1.35 * st.dim });
    if (st.female) cloth(ctx, 'M -7.5,-1 L 8.8,-1 L 9.2,6.5 C 3,7.8 -3,7.8 -7.8,6.2 Z', st, [-8, 0, 9, 7], hidesTarget(st, ['glutes', 'hamstrings', 'quads', 'hipFlexors']) ? 0.45 : 1);
    else cloth(ctx, 'M -8,-1 L 8.6,-1 L 9.8,12 C 3,13.8 -4,13.6 -8.6,11.6 Z', st, [-8, 0, 10, 13], hidesTarget(st, ['glutes', 'hamstrings', 'quads', 'hipFlexors']) ? 0.45 : 1);
  },
  shinSide(ctx: Ctx, st: St) {
    base(ctx, 'M -5.4,-3 C -5.4,-6 5,-6 5,-3 C 5,1 -5.4,1 -5.4,-3 Z', st);
    base(ctx, 'M -4.6,0 C -7,9 -3.6,30 -2,42 L 2.4,42 C 3.4,28 4.2,12 3.6,0 Z', st);
    spindle(ctx, { id: 'calves', a: [-1.4, 13], b: [-1.2, 36], w: 5.2, pk: 0.45 }, st);
    spindle(ctx, { id: 'calves', a: [-3.3, 0], b: [-2.4, 26], w: 7.0, pk: 0.36, cv: -1.4, tB: 0.22 }, st);
    spindle(ctx, { id: null, a: [0.4, 6], b: [0.1, 35], w: 2.6 }, st);
    spindle(ctx, { id: null, a: [2.3, 2], b: [1.1, 37], w: 3.4, pk: 0.35 }, st);
    tendon(ctx, [-2.0, 29], [-1.2, 42], 1.8);
  },
  armSide(ctx: Ctx, st: St) {
    base(ctx, 'M -5,0 C -5.5,8 -4.5,20 -3.6,30 L 3.6,30 C 4.4,20 5.5,9 5,0 Z', st);
    spindle(ctx, { id: 'triceps', a: [-2.4, 6], b: [-1.7, 29], w: 6.4, pk: 0.45 }, st);
    spindle(ctx, { id: 'biceps', a: [2.2, 9], b: [1.5, 28.5], w: 6.0, pk: 0.55 }, st);
    spindle(ctx, { id: 'rearDelt', a: [-2.8, -3], b: [-1.4, 13], w: 6.0, pk: 0.3 }, st);
    spindle(ctx, { id: 'frontDelt', a: [2.8, -3], b: [1.6, 13.5], w: 6.0, pk: 0.3 }, st);
    spindle(ctx, { id: 'sideDelt', a: [0, -4.5], b: [0.3, 14.5], w: 6.8, pk: 0.3 }, st);
    tendon(ctx, [0.3, 27.5], [0.2, 31], 3.6);
  },
  foreSide(ctx: Ctx, st: St) {
    base(ctx, 'M -3.8,-2 C -3.8,-4.6 3.8,-4.6 3.8,-2 C 3.8,1 -3.8,1 -3.8,-2 Z', st);
    base(ctx, 'M -3.6,0 C -4.2,6 -3,18 -2.2,27 L 2.2,27 C 3,18 4.4,6 3.8,0 Z', st);
    spindle(ctx, { id: 'forearms', a: [-1.5, 0], b: [-0.6, 25], w: 4.6, pk: 0.3, tB: 0.3 }, st);
    spindle(ctx, { id: 'forearms', a: [1.5, 0], b: [0.6, 25], w: 5.0, pk: 0.3, tB: 0.3 }, st);
  },
  handSide(ctx: Ctx, st: St) {
    shapeM(ctx, 'forearms', 'M -1.6,0 C -2.6,4 -2.1,8 -0.6,10.2 C 1,11 2.6,9 2.3,5 C 2.2,2 1.9,0.5 1.4,0 Z', [-2, 5, 2.5, 5], st, [[-0.6, 1, -0.3, 9.5], [0.6, 1, 0.9, 9.5]]);
    ctx.strokeStyle = 'rgba(250,240,232,0.8)'; ctx.lineWidth = 0.35;
    for (const x of [-0.5, 0.4, 1.2]) { ctx.beginPath(); ctx.moveTo(x, 1.5); ctx.lineTo(x + 0.3, 8.5); ctx.stroke(); }
  },
  shoeSide(ctx: Ctx, st: St) {
    // node frame: x forward, y down; ankle at 0,0; floor at y≈7
    const up = new Path2D('M -6.6,1 C -7.8,3.5 -7.4,6.4 -6.2,6.8 L 18.2,6.8 C 21.2,6.6 21.8,4.2 19.2,3.2 C 14,2.2 9,0.8 5,-2.8 C 3,-4 -1,-4 -4.2,-3 C -5.6,-2.4 -6.2,-0.6 -6.6,1 Z');
    const g = ctx.createLinearGradient(0, -4, 0, 7);
    g.addColorStop(0, shade('#3c6ae0', st.dim)); g.addColorStop(1, shade('#1a3a9c', st.dim));
    ctx.fillStyle = g; ctx.fill(up); ctx.lineWidth = 0.3; ctx.strokeStyle = 'rgba(8,20,60,0.7)'; ctx.stroke(up);
    ctx.fillStyle = shade('#f7f8fa', st.dim); ctx.beginPath(); ctx.roundRect(-7.2, 6.0, 28.4, 2.4, 1.1); ctx.fill();
    ctx.strokeStyle = 'rgba(120,128,140,0.8)'; ctx.lineWidth = 0.25; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(4.5 + i * 2.2, -1.6 + i * 1.1); ctx.lineTo(6.5 + i * 2.2, -0.4 + i * 1.1); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(-6.4, 4.4); ctx.quadraticCurveTo(6, 4.2, 19.4, 4.4); ctx.stroke();
  },
  pelvisSide(ctx: Ctx, st: St) {
    // node frame: x front, y UP; hip joints at y≈-5
    base(ctx, 'M -10,7 C -14,0 -13,-10 -6,-12 L 8,-10 C 11,-4 10,3 9,7 Z', st);
    blob(ctx, 'glutes', -7.2, -3.5, 7.8, 9.2, st, 0.15);
    blob(ctx, 'hipFlexors', 5.4, -2.5, 3.2, 4.8, st, -0.3);
    const sheer = hidesTarget(st, ['glutes', 'hipFlexors']) ? 0.45 : 1;
    if (st.female) cloth(ctx, 'M -11,6 C 2,7.4 8,6.8 9.6,5.8 L 10.4,-6.8 C 6,-8.8 -6,-9.8 -13,-6.4 C -14.4,-1.8 -12.6,3.4 -11,6 Z', st, [-13, 6, 10, -8], sheer);
    else cloth(ctx, 'M -10.6,7.6 C 2,8.6 8,7.6 9.4,6.4 L 10.8,-7.4 C 6,-10 -6,-11 -13,-7.6 C -14.6,-2.2 -12.6,4 -10.6,7.6 Z', st, [-13, 7, 10, -9], sheer);
    ctx.fillStyle = shade('#14317f', st.dim); ctx.fillRect(-10.8, 5.6, 20.4, 1.6);
  },
  abdSide(ctx: Ctx, st: St) {
    // spine node: x front, y UP (0..24)
    base(ctx, 'M -8.2,-1 C -8.8,8 -8.8,16 -8.8,25 L 9.8,25 C 9.2,16 9.2,8 9.8,-1 Z', st);
    spindle(ctx, { id: 'lowerBack', a: [-6.2, -1], b: [-6.6, 25], w: 4.6, pk: 0.5, tA: 0.2 }, st);
    spindle(ctx, { id: 'obliques', a: [1.2, 0], b: [1.4, 25], w: 12, pk: 0.5, cv: -0.6 }, st);
    spindle(ctx, { id: 'abs', a: [7.8, -1], b: [8.2, 25], w: 3.8, pk: 0.5, tA: 0.06, tB: 0.06 }, st);
    ctx.strokeStyle = 'rgba(250,240,232,0.85)'; ctx.lineWidth = 0.35;
    for (const y of [6, 12, 18]) { ctx.beginPath(); ctx.moveTo(6.2, y); ctx.lineTo(9.8, y + 0.4); ctx.stroke(); }
  },
  chestSide(ctx: Ctx, st: St) {
    // chest node: x front, y UP (0..23); shoulder joint at y 20
    base(ctx, 'M -9,0 C -10,8 -10.5,16 -9,23 L 4,25 C 9,22 11,16 10,8 C 9.6,4 9.5,2 9.5,0 Z', st);
    spindle(ctx, { id: 'lats', a: [-6.8, 19], b: [-4, -0.5], w: 9, pk: 0.4, cv: -1 }, st);
    spindle(ctx, { id: 'traps', a: [-5.2, 26], b: [-7.4, 13], w: 5.2, pk: 0.45 }, st);
    for (let i = 0; i < 4; i++) spindle(ctx, { id: null, a: [5.2, 12 - i * 3], b: [1.2, 10 - i * 3], w: 2.4, pk: 0.4, tA: 0.05, tB: 0.3 }, st);
    shapeM(ctx, 'chest', 'M 1.8,21 C 7,22.4 10.8,17.6 10.8,11.4 C 10.2,8 8,7 5,7.6 C 3.4,11 2.4,15.4 1.8,21 Z', [2, 21, 10.8, 8], st,
      [[2.4, 20, 10, 12], [2.2, 18, 9.4, 9.6], [2.6, 15, 7.4, 8.2], [3.2, 12, 5.6, 8]]);
    if (st.female) {
      const sheer = hidesTarget(st, ['chest']) ? 0.45 : 1;
      cloth(ctx, 'M -9.4,7 C -9.8,10 -9.8,13.5 -9.4,16 L 4,16.6 C 8.6,16.8 11.4,14.6 11.6,11 C 11.4,8 9.2,6.6 6,6.6 Z', st, [-9, 16, 11, 6], sheer);
      cloth(ctx, 'M 0.6,16 L 2.6,24.4 L 4.2,24 L 3.4,16 Z', st, [0, 24, 4, 16], sheer);
    }
  },
  neckHeadSide(ctx: Ctx, st: St) {
    // neck node: x front, y UP
    base(ctx, 'M -3.6,-1 C -4,4 -3.8,9 -3,12 L 3.6,12 C 4,8 4.2,4 4.6,-1 Z', st);
    spindle(ctx, { id: null, a: [-2.4, 13.5], b: [3.4, 0], w: 2.8, pk: 0.5 }, st);
    spindle(ctx, { id: 'traps', a: [-3.2, 12], b: [-4.6, -1], w: 3.2 }, st);
    head(ctx, st, 'side');
  },
  // ───────────── FRONT art (x = outward for limbs / figure's left for trunk) ─────────────
  thighFront(ctx: Ctx, st: St) {
    base(ctx, 'M -7,2 C -6.4,20 -5,34 -4,44 L 5.4,44 C 6.6,34 9.4,18 8.2,1 Z', st);
    spindle(ctx, { id: 'adductors', a: [-4.4, 1], b: [-2.8, 27], w: 6.2, pk: 0.35 }, st);
    spindle(ctx, { id: 'quads', a: [5.0, 5], b: [3.4, 41], w: 7.2, pk: 0.5 }, st);
    spindle(ctx, { id: 'quads', a: [0.6, 3], b: [0.6, 39], w: 6.6, pk: 0.45 }, st);
    spindle(ctx, { id: 'quads', a: [-3.0, 23], b: [-1.2, 42.5], w: 6.4, pk: 0.62, tA: 0.05 }, st);
    spindle(ctx, { id: null, a: [4.4, 1], b: [-3.6, 41], w: 2.2, pk: 0.5, cv: -0.8 }, st);
    blob(ctx, null, 0.4, 43.2, 2.6, 3.0, { ...st, prim: new Set(), sec: new Set(), style: 'targets', dim: 1.35 * st.dim });
    const sheer = hidesTarget(st, ['quads', 'adductors', 'hipFlexors', 'glutes']) ? 0.45 : 1;
    if (st.female) cloth(ctx, 'M -7.6,-1 L 8.8,-1 L 9.4,6.4 C 3,7.6 -3,7.4 -7.4,6.2 Z', st, [-8, 0, 9, 7], sheer);
    else cloth(ctx, 'M -7.8,-1 L 9,-1 L 10,12 C 4,13.6 -3,13.4 -7.6,12 Z', st, [-8, 0, 10, 13], sheer);
  },
  shinFront(ctx: Ctx, st: St) {
    base(ctx, 'M -5.6,-3 C -5.6,-6.5 5.6,-6.5 5.6,-3 C 5.6,1 -5.6,1 -5.6,-3 Z', st);
    base(ctx, 'M -5,0 C -6.4,10 -4,30 -3,42 L 3,42 C 4,30 6,10 5,0 Z', st);
    spindle(ctx, { id: 'calves', a: [-3.6, 1], b: [-2.6, 25], w: 5.2, pk: 0.34 }, st);
    spindle(ctx, { id: 'calves', a: [4.0, 1], b: [3.2, 22], w: 4.0, pk: 0.34 }, st);
    spindle(ctx, { id: null, a: [1.6, 2], b: [0.2, 37], w: 4.0, pk: 0.33 }, st);
    tendon(ctx, [-0.9, 3], [-0.5, 39], 1.4);
  },
  armFront(ctx: Ctx, st: St) {
    base(ctx, 'M -4.6,0 C -5,8 -4.4,20 -3.6,30 L 3.8,30 C 4.6,20 5.8,9 5.2,0 Z', st);
    spindle(ctx, { id: 'triceps', a: [3.0, 10], b: [2.4, 27.5], w: 3.0, pk: 0.45 }, st);
    spindle(ctx, { id: 'biceps', a: [-0.5, 9.5], b: [-0.2, 28.5], w: 6.4, pk: 0.55 }, st);
    spindle(ctx, { id: 'frontDelt', a: [-1.2, -3], b: [0, 13.5], w: 6.4, pk: 0.3 }, st);
    spindle(ctx, { id: 'sideDelt', a: [2.6, -4.2], b: [2.0, 13.5], w: 6.2, pk: 0.3 }, st);
    tendon(ctx, [0, 27.5], [0, 31], 3.8);
  },
  foreFront(ctx: Ctx, st: St) {
    base(ctx, 'M -4,-2 C -4,-4.6 4,-4.6 4,-2 C 4,1 -4,1 -4,-2 Z', st);
    base(ctx, 'M -3.8,0 C -4.4,6 -3.2,18 -2.4,27 L 2.4,27 C 3.2,18 4.6,6 4,0 Z', st);
    spindle(ctx, { id: 'forearms', a: [-1.2, 1], b: [-0.5, 25], w: 5.2, pk: 0.3, tB: 0.3 }, st);
    spindle(ctx, { id: 'forearms', a: [2.2, -1], b: [1.0, 23], w: 5.0, pk: 0.25, tB: 0.3 }, st);
  },
  handFront(ctx: Ctx, st: St) {
    shapeM(ctx, 'forearms', 'M -3.4,0 C -4,4 -3.6,8 -2.5,10.6 L 2.4,10.6 C 3.6,8 4,4 3.4,0 Z', [-3.5, 5, 3.5, 5], st, [[-1, 1, -1, 10], [1, 1, 1, 10]]);
    ctx.strokeStyle = 'rgba(250,240,232,0.85)'; ctx.lineWidth = 0.35;
    for (const x of [-1.6, -0.5, 0.6, 1.7]) { ctx.beginPath(); ctx.moveTo(x * 0.8, 2); ctx.lineTo(x, 10.4); ctx.stroke(); }
  },
  shoeFront(ctx: Ctx, st: St) {
    const up = new Path2D('M -4.6,-3 C -5.4,1 -5.6,4 -5.2,6.6 L 5.2,6.6 C 5.6,4 5.4,1 4.6,-3 C 2,-4 -2,-4 -4.6,-3 Z');
    const g = ctx.createLinearGradient(-5, 0, 5, 0);
    g.addColorStop(0, shade('#1a3a9c', st.dim)); g.addColorStop(0.45, shade('#3c6ae0', st.dim)); g.addColorStop(1, shade('#1a3a9c', st.dim));
    ctx.fillStyle = g; ctx.fill(up); ctx.lineWidth = 0.3; ctx.strokeStyle = 'rgba(8,20,60,0.7)'; ctx.stroke(up);
    ctx.fillStyle = shade('#f7f8fa', st.dim); ctx.beginPath(); ctx.roundRect(-5.8, 6, 11.6, 2.4, 1); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-1.8, -1.6 + i * 1.6); ctx.lineTo(1.8, -1.6 + i * 1.6); ctx.stroke(); }
  },
  pelvisFront(ctx: Ctx, st: St) {
    base(ctx, 'M -15.5,7 C -18,0 -17,-8 -12,-12 L 12,-12 C 17,-8 18,0 15.5,7 Z', st);
    for (const s of [1, -1]) blob(ctx, 'hipFlexors', 7.5 * s, -4, 3.2, 5.2, st, 0.4 * s);
    const sheer = hidesTarget(st, ['hipFlexors', 'adductors', 'glutes']) ? 0.45 : 1;
    if (st.female) cloth(ctx, 'M -16.4,6.2 L 16.4,6.2 L 17.8,-5 C 10,-7.6 4,-9.4 0,-9.8 C -4,-9.4 -10,-7.6 -17.8,-5 Z', st, [-17, 6, 17, -9], sheer);
    else cloth(ctx, 'M -16,7.4 L 16,7.4 L 18,-7 C 10,-9 4,-10.5 0,-11 C -4,-10.5 -10,-9 -18,-7 Z', st, [-18, 7, 18, -10], sheer);
    ctx.fillStyle = shade('#14317f', st.dim); ctx.fillRect(-16.2, 5.4, 32.4, 1.8);
    ctx.strokeStyle = 'rgba(10,25,70,0.45)'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(0, 5.4); ctx.lineTo(0, -9.8); ctx.stroke();
  },
  abdFront(ctx: Ctx, st: St) {
    base(ctx, 'M -14,-1 C -13,8 -12.4,16 -13.6,25 L 13.6,25 C 12.4,16 13,8 14,-1 Z', st);
    for (const s of [1, -1]) spindle(ctx, { id: 'obliques', a: [10.4 * s, -1], b: [11.2 * s, 25], w: 7.4, pk: 0.5, cv: 0.4 * s }, st);
    const rows = [[1, 5], [7, 5], [13, 5], [19, 5.4]];
    for (const [y, h] of rows) for (const s of [1, -1]) rrect(ctx, 'abs', s > 0 ? 0.55 : -5.95, y, 5.4, h, st);
    tendon(ctx, [0, -1], [0, 25], 0.9);
  },
  chestFront(ctx: Ctx, st: St) {
    base(ctx, 'M -14,0 C -15,8 -17,15 -18,21 C -10,24.5 10,24.5 18,21 C 17,15 15,8 14,0 Z', st);
    for (const s of [1, -1]) {
      spindle(ctx, { id: 'lats', a: [15.4 * s, 18], b: [12.4 * s, 2], w: 3.8, pk: 0.4 }, st);
      for (let i = 0; i < 3; i++) spindle(ctx, { id: null, a: [13.8 * s, 12 - i * 3], b: [10.6 * s, 10 - i * 3], w: 2.2, tB: 0.3 }, st);
      ctx.save(); ctx.scale(s, 1);
      shapeM(ctx, 'traps', 'M 3.4,26.5 C 8,25 12,23.4 17.2,22 L 15.2,20.6 C 11,21.6 7,22.2 3.4,22.6 Z', [3, 26, 17, 21], st);
      shapeM(ctx, 'chest', 'M 0.8,20.6 C 6,22.2 13,21.2 16.6,18 C 16,13 13,8.4 8,8 C 4,8 1.6,9 0.8,11 Z', [1, 20, 16, 9], st,
        [[1.2, 19, 15.6, 17.4], [1.2, 16.4, 15.4, 15], [1.2, 13.6, 14.4, 12], [1.6, 11, 12, 9.4]]);
      ctx.restore();
    }
    tendon(ctx, [0, 9], [0, 22], 1.1);
    if (st.female) {
      const sheer = hidesTarget(st, ['chest']) ? 0.45 : 1;
      cloth(ctx, 'M -14.6,6.4 C -15.4,10 -15.6,14 -14.4,17 C -10,19.6 -4,19.2 0,16.6 C 4,19.2 10,19.6 14.4,17 C 15.6,14 15.4,10 14.6,6.4 Z', st, [-15, 17, 15, 6], sheer);
      for (const s of [1, -1]) cloth(ctx, `M ${11.6 * s},16.4 L ${12.6 * s},24 L ${10.4 * s},24 L ${9.4 * s},16.4 Z`, st, [9 * s, 24, 12 * s, 16], sheer);
    }
  },
  neckHeadFront(ctx: Ctx, st: St) {
    base(ctx, 'M -4.4,-1 C -4.6,4 -4.2,9 -3.6,12 L 3.6,12 C 4.2,9 4.6,4 4.4,-1 Z', st);
    for (const s of [1, -1]) spindle(ctx, { id: null, a: [3.8 * s, 13], b: [1.0 * s, 0], w: 2.6 }, st);
    head(ctx, st, 'front');
  },
};

function head(ctx: Ctx, st: St, view: View2D) {
  const cx = view === 'side' ? 1.4 : 0, cy = 21, rx = st.female ? 9.2 : 9.8, ry = st.female ? 12 : 12.6;
  if (st.female) {
    // hair behind the head + ponytail (angle from the player's spring)
    ctx.save();
    ctx.translate(view === 'side' ? -7 : 0, 28);
    ctx.rotate(view === 'side' ? -0.25 + (st as any).tail : (st as any).tail * 0.4);
    const hair = ctx.createLinearGradient(-4, 0, 4, 0);
    hair.addColorStop(0, shade('#1f1714', st.dim)); hair.addColorStop(0.5, shade('#4a362c', st.dim)); hair.addColorStop(1, shade('#1f1714', st.dim));
    ctx.fillStyle = hair;
    const tail = new Path2D(view === 'side'
      ? 'M -2.6,0 C -6,-6 -7.4,-14 -5.6,-22 C -4.8,-26 -3,-28 -1.6,-29 C -2.2,-24 -1.2,-16 1.6,-8 C 2.4,-5 2.6,-2 2.2,0 Z'
      : 'M -3.2,2 C -4.6,-6 -4.4,-15 -2.8,-24 L 2.8,-24 C 4.4,-15 4.6,-6 3.2,2 Z');
    ctx.fill(tail);
    ctx.strokeStyle = 'rgba(160,120,100,0.35)'; ctx.lineWidth = 0.25;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 0.8, -1); ctx.quadraticCurveTo(-3 + i, -12, -3 + i * 0.6, -24); ctx.stroke(); }
    ctx.fillStyle = shade('#2449b3', st.dim); ctx.beginPath(); ctx.ellipse(0, 0.6, 2.6, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(cx - 3, cy + 5, 1, cx, cy, ry * 1.1);
  g.addColorStop(0, shade('#fbfbfc', st.dim)); g.addColorStop(0.55, shade('#cfd3d8', st.dim)); g.addColorStop(1, shade('#8f959e', st.dim));
  ctx.fillStyle = g; ctx.beginPath();
  if (view === 'side') { ctx.ellipse(cx, cy, rx, ry, -0.18, 0, Math.PI * 2); }
  else ctx.ellipse(cx, cy, rx * 0.92, ry, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.lineWidth = 0.25; ctx.strokeStyle = 'rgba(90,96,106,0.55)'; ctx.stroke();
  if (view === 'side') { ctx.fillStyle = shade('#c3c8ce', st.dim); ctx.beginPath(); ctx.ellipse(cx + rx * 0.92, cy - 1, 1.2, 2.2, 0.1, 0, Math.PI * 2); ctx.fill(); }
  if (st.female) {
    // hair cap: pulled back over the top and back of the head
    const hc = ctx.createLinearGradient(cx - rx, cy + ry, cx + rx, cy);
    hc.addColorStop(0, shade('#1f1714', st.dim)); hc.addColorStop(0.6, shade('#4a362c', st.dim)); hc.addColorStop(1, shade('#2a1f1a', st.dim));
    ctx.fillStyle = hc; ctx.beginPath();
    if (view === 'side') ctx.ellipse(cx - 1.6, cy + 1.6, rx * 0.97, ry * 0.97, -0.18, Math.PI * 0.28, Math.PI * 1.32);
    else { ctx.ellipse(cx, cy + 0.6, rx * 0.96, ry * 0.96, 0, Math.PI * 0.06, Math.PI * 0.94); ctx.ellipse(cx, cy + 0.6, rx * 0.96, ry * 0.5, 0, Math.PI * 0.94, Math.PI * 0.06, true); }
    ctx.closePath(); ctx.fill();
  }
}

// ───────────── placement ─────────────
const tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3();
interface Part { node: THREE.Object3D; draw: (ctx: Ctx, st: St) => void; front: (ctx: Ctx, st: St) => void; up: 1 | -1; side: 1 | -1; dim?: number; depth: number; w: [number, number, number] }

export interface Fit { S: number; ox: number; oy: number }

export function project(v: THREE.Vector3, view: View2D, f: Fit): V2 {
  const X = view === 'side' ? v.z : v.x;
  return [f.ox + X * f.S, f.oy - v.y * f.S];
}
const projDir = (v: THREE.Vector3, view: View2D, S: number): V2 => [(view === 'side' ? v.z : v.x) * S, -v.y * S];

function parts(R: Rig): Part[] {
  const limb = (L: LimbNodes, arm: boolean): Part[] => [
    { node: L.upper, draw: arm ? ART.armSide : ART.thighSide, front: arm ? ART.armFront : ART.thighFront, up: -1, side: L.side, depth: 0, w: arm ? [1.55, 1.45, 0.84] : [1.65, 1.5, 0.9] },
    { node: L.lower, draw: arm ? ART.foreSide : ART.shinSide, front: arm ? ART.foreFront : ART.shinFront, up: -1, side: L.side, depth: 0, w: arm ? [1.45, 1.4, 0.84] : [1.5, 1.4, 0.9] },
    { node: L.end, draw: arm ? ART.handSide : ART.shoeSide, front: arm ? ART.handFront : ART.shoeFront, up: -1, side: L.side, depth: 0, w: arm ? [1.15, 1.1, 0.9] : [1.05, 1.05, 0.95] },
  ];
  return [
    { node: R.root, draw: ART.pelvisSide, front: ART.pelvisFront, up: 1, side: 1, depth: 0, w: [1.45, 1.12, 1.06] },
    { node: R.spine, draw: ART.abdSide, front: ART.abdFront, up: 1, side: 1, depth: 0, w: [1.5, 1.05, 0.9] },
    { node: R.chest, draw: ART.chestSide, front: ART.chestFront, up: 1, side: 1, depth: 0, w: [1.6, 1.12, 0.88] },
    { node: R.neck, draw: ART.neckHeadSide, front: ART.neckHeadFront, up: 1, side: 1, depth: 0, w: [1.1, 1.05, 0.95] },
    ...limb(R.lLeg, false), ...limb(R.rLeg, false), ...limb(R.lArm, true), ...limb(R.rArm, true),
  ];
}

export function drawFigure(ctx: Ctx, R: Rig, view: View2D, f: Fit, stBase: Omit<St, 'dim'> & { tail?: number }) {
  const ps = parts(R);
  const camDir = view === 'side' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  // sort far → near (limbs judged by their middle, trunk slightly behind the near limbs)
  for (const p of ps) {
    p.node.getWorldPosition(tmpP);
    const child = p.node.children.find(c => c.type === 'Object3D');
    const mid = tmpP.clone();
    if (child) mid.add(child.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    p.depth = mid.dot(camDir) + (p.node === R.neck ? 0.02 : 0);
  }
  ps.sort((a, b) => a.depth - b.depth);
  const k = f.S / 100; // px per cm
  for (const p of ps) {
    const q = p.node.getWorldQuaternion(tmpQ);
    p.node.getWorldPosition(tmpP);
    // the trunk art was drawn for a shorter back: slide and stretch it so waist, ribs and neck still meet
    let long = 1; const along = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (p.node === R.root) { tmpP.addScaledVector(along, 0.057); long = 1.14; }
    else if (p.node === R.spine) {
      const chest = R.chest.getWorldPosition(new THREE.Vector3());
      R.root.localToWorld(tmpP.set(0, 0.114, 0)); along.subVectors(chest, tmpP); long = along.length() / 0.24; along.normalize();
    } else if (p.node === R.chest) long = 1.06;
    const o = project(tmpP, view, f);
    const ax = (v: THREE.Vector3) => v.applyQuaternion(q);
    const Z = ax(new THREE.Vector3(0, 0, 1)), X = ax(new THREE.Vector3(1, 0, 0)), Y = ax(new THREE.Vector3(0, 1, 0));
    const zs = projDir(Z, view, 1), xs = projDir(X, view, 1);
    const useSide = Math.hypot(...zs) >= Math.hypot(...xs) * 0.9;
    const uW = useSide ? Z : X.clone().multiplyScalar(p.side);
    // illustration-style bulk: widen each part (more in side view), leaner on the female figure
    const wk = (useSide ? p.w[0] : p.w[1]) * (stBase.female ? p.w[2] : 1);
    const u = projDir(uW, view, k * wk), v = projDir((p.node === R.spine ? along : Y).clone().multiplyScalar(p.up * long), view, k);
    // limbs on the far side are drawn slightly darker for depth
    const far = p.depth < -0.06 ? 0.8 : 1;
    const st: St = { ...stBase, dim: far } as St;
    (st as any).tail = stBase.tail ?? 0;
    ctx.setTransform(u[0], u[1], v[0], v[1], o[0], o[1]);
    (useSide ? p.draw : p.front)(ctx, st);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ───────────── props (screen space) ─────────────
export interface PropData { bar: THREE.Vector3; hands: THREE.Vector3[]; nearHand: number[] }
function metal(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, '#6f7782'); g.addColorStop(0.5, '#e3e7ec'); g.addColorStop(1, '#6f7782'); return g;
}
function plate(ctx: Ctx, x: number, y: number, r: number, color = '#24282e', alpha = 1) {
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#4b525c'); g.addColorStop(1, color);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c9ced5'; ctx.beginPath(); ctx.arc(x, y, r * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}
function slab(ctx: Ctx, f: Fit, view: View2D, a: [number, number, number], b: [number, number, number], fill: string, alpha = 1) {
  const p = project(new THREE.Vector3(...a), view, f), q = project(new THREE.Vector3(...b), view, f);
  ctx.globalAlpha = alpha; ctx.fillStyle = fill;
  ctx.fillRect(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(q[0] - p[0]) || 3, Math.abs(q[1] - p[1]) || 3);
  ctx.globalAlpha = 1;
}
export function drawProps(ctx: Ctx, props: string[], view: View2D, f: Fit, d: PropData, layer: 'back' | 'front') {
  const S = f.S, P = (x: number, y: number, z: number) => project(new THREE.Vector3(x, y, z), view, f);
  const side = view === 'side';
  for (const pr of props) {
    if (layer === 'back') {
      if (pr === 'mat') {
        const a = side ? P(0, 0, -1.05) : P(-0.35, 0, 0), b = side ? P(0, 0, 0.85) : P(0.35, 0, 0);
        ctx.fillStyle = '#d3d8de'; ctx.beginPath(); ctx.roundRect(a[0], a[1] - 0.012 * S, b[0] - a[0], 0.014 * S, 3); ctx.fill();
      } else if (pr === 'bench') {
        if (side) { slab(ctx, f, view, [0, 0.45, -0.575], [0, 0.38, 0.675], '#7a5a42'); for (const z of [-0.45, 0.55]) slab(ctx, f, view, [0, 0.38, z - 0.03], [0, 0, z + 0.03], '#6b7480'); }
        else { slab(ctx, f, view, [-0.15, 0.45, 0], [0.15, 0.38, 0], '#7a5a42'); slab(ctx, f, view, [-0.11, 0.38, 0], [0.11, 0, 0], '#6b7480'); }
        for (const s of side ? [0] : [-0.5, 0.5]) slab(ctx, f, view, [s - 0.02, 1.1, -0.27], [s + 0.02, 0, -0.23], '#6b7480');
      } else if (pr === 'pullupBar') {
        if (side) { const c = P(0, 2.35, 0); ctx.fillStyle = metal(ctx, c[0], c[1] - 6, c[0], c[1] + 6); ctx.beginPath(); ctx.arc(c[0], c[1], 0.02 * S, 0, 7); ctx.fill(); slab(ctx, f, view, [0, 2.48, -0.03], [0, 0, 0.03], '#6b7480', 0.35); }
        else { slab(ctx, f, view, [-0.72, 2.37, 0], [0.72, 2.33, 0], '#c9ced5'); for (const s of [-0.72, 0.72]) slab(ctx, f, view, [s - 0.03, 2.45, 0], [s + 0.03, 0, 0], '#6b7480'); }
      } else if (pr === 'dipBars') {
        if (side) { slab(ctx, f, view, [0, 1.17, -0.45], [0, 1.13, 0.45], '#9aa3ae'); for (const z of [-0.4, 0.4]) slab(ctx, f, view, [0, 1.15, z - 0.025], [0, 0, z + 0.025], '#6b7480'); }
        else for (const s of [-0.26, 0.26]) { const c = P(s, 1.15, 0); ctx.fillStyle = '#9aa3ae'; ctx.beginPath(); ctx.arc(c[0], c[1], 0.024 * S, 0, 7); ctx.fill(); slab(ctx, f, view, [s - 0.025, 1.15, 0], [s + 0.025, 0, 0], '#6b7480', 0.6); }
      } else if (pr === 'latMachine') {
        if (side) { slab(ctx, f, view, [0, 2.6, -0.5], [0, 0, -0.4], '#6b7480'); slab(ctx, f, view, [0, 2.6, -0.47], [0, 2.5, 0.23], '#6b7480'); slab(ctx, f, view, [0, 0.5, -0.18], [0, 0.42, 0.22], '#7a5a42'); slab(ctx, f, view, [0, 0.42, 0], [0, 0, 0.05], '#6b7480'); }
        else { slab(ctx, f, view, [-0.05, 2.6, 0], [0.05, 0, 0], '#6b7480', 0.5); slab(ctx, f, view, [-0.21, 0.5, 0], [0.21, 0.42, 0], '#7a5a42'); }
        const top = P(0, 2.5, 0.16), b = P(d.bar.x * (side ? 0 : 1), d.bar.y, d.bar.z);
        ctx.strokeStyle = '#8b95a3'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(side ? top[0] : b[0], top[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else if (pr === 'legPress') {
        if (side) {
          const a = P(0, 0.45, -0.95), b2 = P(0, 1.05, -0.2);
          ctx.strokeStyle = '#7a5a42'; ctx.lineWidth = 0.06 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
          slab(ctx, f, view, [0, 0.48, -0.35], [0, 0.4, 0.05], '#7a5a42'); slab(ctx, f, view, [0, 0.4, -0.9], [0, 0, 0.3], '#6b7480');
          const r1 = P(0, 0.4, -0.1), r2 = P(0, 1.5, 1.15); ctx.strokeStyle = '#9aa3ae'; ctx.lineWidth = 0.03 * S; ctx.beginPath(); ctx.moveTo(r1[0], r1[1]); ctx.lineTo(r2[0], r2[1]); ctx.stroke();
        } else slab(ctx, f, view, [-0.25, 0.48, 0], [0.25, 0.4, 0], '#7a5a42');
      } else if (pr === 'wallLeft' || pr === 'wallRight') {
        const x = pr === 'wallLeft' ? 0.62 : -0.62;
        if (side) slab(ctx, f, view, [0, 2.2, -0.7], [0, 0, 0.7], '#d7dde5', 0.7);
        else slab(ctx, f, view, [x - 0.04, 2.2, 0], [x + 0.04, 0, 0], '#aeb7c3');
      } else if (pr === 'wallFront') {
        if (side) slab(ctx, f, view, [0, 1.5, 0.29], [0, 0, 0.37], '#aeb7c3');
        else slab(ctx, f, view, [0, 1.5, 0], [0.7, 0, 0], '#d7dde5', 0.6);
      } else if (pr === 'doorway') {
        if (side) slab(ctx, f, view, [0, 2.2, 0.03], [0, 0, 0.17], '#8a6a52');
        else { for (const s of [-0.6, 0.6]) slab(ctx, f, view, [s - 0.06, 2.2, 0], [s + 0.06, 0, 0], '#8a6a52'); slab(ctx, f, view, [-0.66, 2.26, 0], [0.66, 2.14, 0], '#8a6a52'); }
      }
    }
    if (pr === 'barbell') {
      const c = P(d.bar.x, d.bar.y, d.bar.z);
      if (side) {
        if (layer === 'back') plate(ctx, c[0], c[1], 0.225 * S, '#24282e', 1);
        else { plate(ctx, c[0], c[1], 0.225 * S, '#24282e', 0.82); ctx.fillStyle = '#3d6fd0'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(c[0], c[1], 0.17 * S, 0, 7); ctx.fill(); ctx.globalAlpha = 1; plate(ctx, c[0], c[1], 0.05 * S, '#9aa3ae'); }
      } else if (layer === 'front') {
        const a = P(-1, d.bar.y, 0), b = P(1, d.bar.y, 0), h = 0.014 * S;
        ctx.fillStyle = metal(ctx, 0, c[1] - h, 0, c[1] + h); ctx.fillRect(a[0], c[1] - h, b[0] - a[0], 2 * h);
        for (const s of [-1, 1]) {
          const p1 = P(0.72 * s, d.bar.y, 0), p2 = P(0.77 * s, d.bar.y, 0);
          ctx.fillStyle = '#24282e'; ctx.fillRect(p1[0] - 0.025 * S, c[1] - 0.225 * S, 0.05 * S, 0.45 * S);
          ctx.fillStyle = '#3d6fd0'; ctx.fillRect(p2[0] - 0.018 * S, c[1] - 0.17 * S, 0.036 * S, 0.34 * S);
        }
      }
    }
    if (pr === 'latMachine' && layer === 'front') {
      const c = P(d.bar.x, d.bar.y, d.bar.z), h = 0.012 * S;
      if (side) { ctx.fillStyle = '#30343b'; ctx.beginPath(); ctx.arc(c[0], c[1], 0.022 * S, 0, 7); ctx.fill(); }
      else { const a = P(-0.57, d.bar.y, 0), b = P(0.57, d.bar.y, 0); ctx.fillStyle = metal(ctx, 0, c[1] - h, 0, c[1] + h); ctx.fillRect(a[0], c[1] - h, b[0] - a[0], 2 * h); }
    }
    if (pr === 'legPress' && layer === 'front') {
      const c = P(d.bar.x, d.bar.y, d.bar.z);
      ctx.save(); ctx.translate(c[0], c[1]);
      if (side) { ctx.rotate(-0.6435); ctx.fillStyle = '#30343b'; ctx.fillRect(-0.03 * S, -0.3 * S, 0.05 * S, 0.6 * S); }
      else { ctx.fillStyle = 'rgba(48,52,59,0.35)'; ctx.fillRect(-0.37 * S, -0.3 * S, 0.74 * S, 0.6 * S); }
      ctx.restore();
    }
    if (pr === 'dumbbells') {
      d.hands.forEach((h, i) => {
        const near = d.nearHand[i] > 0;
        if ((layer === 'front') !== near) return;
        const c = P(h.x, h.y, h.z);
        if (side) { plate(ctx, c[0], c[1], 0.055 * S, '#2a2e35'); }
        else {
          const a = P(h.x - 0.09, h.y, h.z), b = P(h.x + 0.09, h.y, h.z);
          ctx.fillStyle = '#c9ced5'; ctx.fillRect(a[0], c[1] - 0.012 * S, b[0] - a[0], 0.024 * S);
          for (const p of [a, b]) { ctx.fillStyle = '#2a2e35'; ctx.beginPath(); ctx.roundRect(p[0] - 0.022 * S, c[1] - 0.05 * S, 0.044 * S, 0.1 * S, 3); ctx.fill(); }
        }
      });
    }
  }
}
