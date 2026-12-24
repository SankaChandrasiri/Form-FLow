// Finds places where one part of the body passes through another (or a hand weight passes through the body).
// The rest body is turned into radius maps: for each solid part, how far the surface lies from its axis at every height and angle.
// A point of another limb that lies nearer to the axis than that surface is inside. Used by scripts/overlap.py to check every exercise.
import * as THREE from 'three';
import type { Player } from './engine';
import { putUnit, units } from './contact';

const S = 1.13, NA = 40, NH = 40;
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
type Seg = 'pelvis' | 'belly' | 'chest' | 'head' | 'thighL' | 'thighR' | 'shinL' | 'shinR' | 'upperL' | 'upperR' | 'foreL' | 'foreR';
interface Solid { a: THREE.Vector3; ax: THREE.Vector3; e1: THREE.Vector3; e2: THREE.Vector3; len: number; R: Float32Array }
export interface Hit { pair: string; depth: number; t: number }

export class Overlap {
  solids = {} as Record<Seg, Solid>;
  pts: Record<string, number[]> = {};
  private P: Float32Array; private A: any; private n: number;
  constructor(private pl: Player, readonly sex = pl.sex) {
    const f = pl.rig.figure, g = f.mesh.geometry, at = g.attributes as any, d = f.data; this.A = at; this.n = at.position.count;
    const lo = d.lo, hi = d.hi, P = this.P = new Float32Array(this.n * 3);
    for (let i = 0; i < this.n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = lo[c] + (hi[c] - lo[c]) * at.position.getComponent(i, c);
    const k = (i: number) => at.misc.getX(i), y = (i: number) => P[i * 3 + 1], x = (i: number) => P[i * 3], j = d.j, W = (i: number, s: number) => (s < 4 ? at.wA.getComponent(i, s) : at.wB.getComponent(i, s - 4));
    const pick = (q: (i: number) => boolean) => { const o: number[] = []; for (let i = 0; i < this.n; i++) if (q(i)) o.push(i); return o; };
    const tor = (i: number) => k(i) >= 4 || (k(i) < 2 && W(i, 2) < 0.4);
    const mk = (s: Seg, a: THREE.Vector3, b: THREE.Vector3, ids: number[]) => {
      const ax = b.clone().sub(a), len = ax.length(); ax.normalize();
      const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), e2 = ax.clone().cross(e1), bins: number[][] = Array.from({ length: NA * NH }, () => []), v = new THREE.Vector3();
      for (const i of ids) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(a); const h = v.dot(ax) / len; if (h < 0 || h >= 1) continue; const r1 = v.dot(e1), r2 = v.dot(e2); bins[Math.floor(h * NH) * NA + Math.floor((Math.atan2(r2, r1) / Math.PI / 2 + 1) * NA) % NA].push(Math.hypot(r1, r2)); }
      const R = new Float32Array(NA * NH); for (let q = 0; q < R.length; q++) { const l = bins[q].sort((m, n) => m - n); R[q] = l.length ? l[Math.floor((l.length - 1) * 0.92)] : -1; }
      for (let pass = 0; pass < 12; pass++) for (let q = 0; q < R.length; q++) if (R[q] < 0) { const h = Math.floor(q / NA), w = q % NA, l = [R[h * NA + (w + 1) % NA], R[h * NA + (w + NA - 1) % NA], h ? R[q - NA] : -1, h < NH - 1 ? R[q + NA] : -1].filter(z => z > 0); if (l.length) R[q] = Math.min(...l); }
      this.solids[s] = { a, ax, e1, e2, len, R };
    };
    const c = (yy: number, z: number) => new THREE.Vector3(0, yy, z);
    mk('pelvis', c(0.80, 0.075), c(1.0, 0.075), pick(tor)); mk('belly', c(1.0, 0.075), c(1.13, 0.075), pick(tor));
    mk('chest', c(1.13, 0.065), c(1.37, 0.065), pick(i => tor(i) && Math.abs(x(i)) < 0.165)); mk('head', c(1.44, 0.095), c(1.66, 0.095), pick(i => k(i) >= 4 && y(i) > 1.42 && d.groups[Math.round(at.misc.getY(i))] !== 'hair'));
    for (const [s, i0] of [['L', 0], ['R', 1]] as const) {
      const q = i0 ? j.right : j.left, leg = (i: number) => k(i) === i0, arm = (i: number) => k(i) === 2 + i0, hand = (i: number) => arm(i) && W(i, 0) > 0.5;
      const mid = (a: number[], b: number[], t0: number, t1: number) => [V(a).lerp(V(b), t0), V(a).lerp(V(b), t1)] as const;
      const th = mid(q.hip, q.knee, 0.18, 0.97), sh = mid(q.knee, q.ankle, 0.05, 0.98), up = mid(q.sh, q.el, 0.2, 0.97), fo = mid(q.el, q.wr, 0.05, 0.98);
      mk(`thigh${s}`, th[0], th[1], pick(i => leg(i) && W(i, 2) > 0.8 && W(i, 1) < 0.5)); mk(`shin${s}`, sh[0], sh[1], pick(i => leg(i) && W(i, 1) > 0.5 && W(i, 0) < 0.5));
      mk(`upper${s}`, up[0], up[1], pick(i => arm(i) && W(i, 2) < 0.5 && W(i, 3) > 0.3)); mk(`fore${s}`, fo[0], fo[1], pick(i => arm(i) && W(i, 2) > 0.5 && !hand(i)));
      const thin = (l: number[], n: number) => l.filter((_, m) => m % Math.max(1, Math.round(l.length / n)) === 0);
      this.pts[`hand${s}`] = thin(pick(hand), 160); this.pts[`fore${s}`] = thin(pick(i => arm(i) && W(i, 2) > 0.9 && !hand(i)), 220);
      this.pts[`upper${s}`] = thin(pick(i => arm(i) && W(i, 2) < 0.2 && W(i, 3) > 0.75), 200);
      this.pts[`foot${s}`] = thin(pick(i => leg(i) && W(i, 0) > 0.5), 160); this.pts[`shin${s}`] = thin(pick(i => leg(i) && W(i, 1) > 0.9 && W(i, 0) < 0.5), 220); this.pts[`thigh${s}`] = thin(pick(i => leg(i) && W(i, 2) > 0.95 && W(i, 1) < 0.05), 260);
    }
  }
  /** the shader's bending, done here for one vertex */
  world(i: number, out: THREE.Vector3) {
    const f = this.pl.rig.figure, u = f.uniforms, o = this.A.misc.getX(i) * 8, rv = u.uRv.value as THREE.Vector3[], pv = u.uPv.value as THREE.Vector3[];
    out.set(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]);
    for (let s = 0; s < 8; s++) { const w = s < 4 ? this.A.wA.getComponent(i, s) : this.A.wB.getComponent(i, s - 4), r = rv[o + s], a = r.length() * w; if (a > 1e-4) out.sub(pv[o + s]).applyAxisAngle(tmpK.copy(r).normalize(), a).add(pv[o + s]); }
    return out.sub(u.uC.value).multiplyScalar(S).applyMatrix3(u.uR.value).add(u.uP.value);
  }
  /** world point -> rest space of a solid part */
  private frames() {
    const { rig } = this.pl, f = rig.figure as any, d = f.data, sp = Object.fromEntries(d.sp.map(([k, c]: [string, number[]]) => [k, V(c)])), q = (n: THREE.Object3D) => n.getWorldQuaternion(new THREE.Quaternion()), p = (n: THREE.Object3D) => n.getWorldPosition(new THREE.Vector3());
    const F = {} as Record<Seg, { q: THREE.Quaternion; p: THREE.Vector3; c: THREE.Vector3 }>;
    F.pelvis = { q: q(rig.root), p: p(rig.root), c: f.C }; F.belly = { q: q(rig.spine), p: p(rig.spine), c: sp.lum }; F.chest = { q: q(rig.chest), p: p(rig.chest), c: sp.tho }; F.head = { q: q(rig.neck), p: p(rig.neck), c: sp.nek };
    for (const [s, i] of [['L', 0], ['R', 1]] as const) {
      const j = i ? d.j.right : d.j.left, A = i ? rig.rArm : rig.lArm, G = i ? rig.rLeg : rig.lLeg, Rh = f.boneQ(G, j.hip, j.knee), Ru = f.boneQ(A, j.sh, j.el);
      F[`thigh${s}`] = { q: Rh, p: p(G.upper), c: V(j.hip) }; F[`shin${s}`] = { q: Rh.clone().multiply(f.hinge(Rh, G, j.knee, j.ankle)), p: p(G.lower), c: V(j.knee) };
      F[`upper${s}`] = { q: Ru, p: p(A.upper), c: V(j.sh) }; F[`fore${s}`] = { q: f.foreQ(i, A), p: p(A.lower), c: V(j.el) };
    }
    for (const k in F) F[k as Seg].q = F[k as Seg].q.clone().invert(); return F;
  }
  private depth(s: Seg, F: { q: THREE.Quaternion; p: THREE.Vector3; c: THREE.Vector3 }, w: THREE.Vector3) {
    const v = tmp.copy(w).sub(F.p).applyQuaternion(F.q).multiplyScalar(1 / S).add(F.c), o = this.solids[s]; v.sub(o.a);
    const h = v.dot(o.ax) / o.len; if (h < 0 || h >= 1) return -1; const a = v.dot(o.e1), b = v.dot(o.e2), r = Math.hypot(a, b);
    return (o.R[Math.floor(h * NH) * NA + Math.floor((Math.atan2(b, a) / Math.PI / 2 + 1) * NA) % NA] - r) * S;
  }
  static AGAINST: Record<string, Seg[]> = {
    hand: ['pelvis', 'belly', 'chest', 'head', 'thighL', 'thighR', 'shinL', 'shinR'], fore: ['pelvis', 'belly', 'chest', 'head', 'thighL', 'thighR', 'shinL', 'shinR'], upper: ['belly', 'pelvis', 'head', 'thighL', 'thighR'],
    foot: ['pelvis', 'belly', 'chest', 'head'], shin: ['pelvis', 'belly', 'chest', 'head'], thigh: ['belly', 'chest', 'head'],
  };
  /** deepest overlap of every pair of parts now, in metres */
  now(): Record<string, number> {
    const F = this.frames(), out: Record<string, number> = {}, w = new THREE.Vector3();
    for (const name in this.pts) {
      const kind = name.slice(0, -1), s = name.slice(-1), o = s === 'L' ? 'R' : 'L', vs = [...Overlap.AGAINST[kind]];
      if (kind === 'hand' || kind === 'fore') vs.push(`upper${o}`, `fore${o}`); if (kind === 'foot' || kind === 'shin') vs.push(`thigh${o}`, `shin${o}`); if (kind === 'thigh') vs.push(`thigh${o}`);
      const depth: Record<string, number[]> = {};
      for (const i of this.pts[name]) { this.world(i, w); for (const v of vs) { const d = this.depth(v as Seg, F[v as Seg], w); if (d > 0.004) (depth[v] ??= []).push(d); } }
      for (const v in depth) { const l = depth[v].sort((a, b) => b - a); if (l.length > 2) out[`${name}>${v}`] = +l[2].toFixed(3); }
    }
    // weights held in the hands
    const box = new THREE.Vector3();
    this.pl.propsGroup.updateMatrixWorld(true); this.pl.propsGroup.traverse(m => {
      const q = m as THREE.Mesh; if (!q.geometry || !q.userData.held) return; const pos = q.geometry.attributes.position, st = Math.max(1, Math.floor(pos.count / 60));
      for (let i = 0; i < pos.count; i += st) { box.fromBufferAttribute(pos, i); q.localToWorld(box); for (const v of ['pelvis', 'belly', 'chest', 'head', 'thighL', 'thighR', 'shinL', 'shinR'] as Seg[]) { const d = this.depth(v, F[v], box); if (d > 0.006) out[`weight>${v}`] = Math.max(out[`weight>${v}`] ?? 0, +d.toFixed(3)); } }
    });
    return out;
  }
  scan(id: string, n = 24): Hit[] {
    this.pl.load(id); this.pl.clock = 0; this.pl.playing = false; const best: Record<string, Hit> = {};
    for (let i = 0; i < n; i++) { const t = this.pl.total * i / n; this.pl.pose(t); const r = this.now(); for (const k in r) if (r[k] > (best[k]?.depth ?? 0)) best[k] = { pair: k, depth: r[k], t: +t.toFixed(2) }; }
    return Object.values(best).sort((a, b) => b.depth - a.depth);
  }

  // ── repair ── moves the arms (or the bar) as little as possible until nothing overlaps
  private cost(frames: number[]) {
    let c = 0;
    for (const t of frames) { const e = this.pl.pose(t); c += (e * 60) ** 2; const r = this.now(); for (const k in r) { const tol = /^(upper|thigh|shin|foot)/.test(k) ? 0.022 : k.startsWith('weight') ? 0.006 : 0.009, d = r[k] - tol; if (d > 0) c += (d * 100) ** 2; } }
    return c;
  }
  fix(id: string, sweeps = 14, n = 20) {
    const pl = this.pl; pl.raw = true; pl.load(id); pl.raw = false; pl.playing = false; pl.clock = 0; const U = units(pl.keys, pl.motion!), D = U.map(u => u.v.map(() => 0)), frames = Array.from({ length: n }, (_, i) => pl.total * (i + 0.5) / n);
    const put = () => { U.forEach((u, i) => putUnit(pl.keys, u, D[i])); (pl as any).reflat(); };
    const step = U.map(u => u.v.map((_, i) => (u.kind === 'fk' ? 12 : i < 3 ? 0.04 : 0.4)));
    const max = U.map(u => u.v.map((_, i) => (u.kind === 'fk' ? 45 : u.kind === 'bar' ? (i === 2 ? 0.07 : 0) : i >= 3 ? 1.2 : u.kind === 'grip' ? (i === 0 ? 0.07 : 0) : u.v[1] < 0.13 ? (i === 1 ? 0 : 0.05) : 0.22)));
    const unit = U.map(u => u.v.map((_, i) => (u.kind === 'fk' ? 14 : i < 3 ? 0.05 : 0.9)));
    const reg = () => D.reduce((s, d, i) => s + d.reduce((q, x, j) => q + (x / unit[i][j]) ** 2, 0), 0) * 1.2;
    let c = this.cost(frames) + reg(); const c0 = c;
    for (let s = 0; s < sweeps; s++) {
      let better = false;
      for (let i = 0; i < U.length; i++) for (let j = 0; j < D[i].length; j++) {
        if (!max[i][j]) continue; let hit = false;
        for (const g of [1, -1]) {
          const old = D[i][j], x = Math.max(-max[i][j], Math.min(max[i][j], old + g * step[i][j])); if (x === old) continue;
          D[i][j] = x; put(); const r = reg(), q = r < c ? this.cost(frames) + r : 1e9; if (q < c - 1e-3) { c = q; hit = better = true; break; } D[i][j] = old;
        }
        step[i][j] *= hit ? 1.3 : 0.5;
      }
      put(); if (!better && s > 5) break; if (c - reg() < 0.05 && s > 3) break;
    }
    put(); const out: Record<string, number[]> = {}; U.forEach((u, i) => { if (D[i].some(x => Math.abs(x) > 1e-4)) out[u.key] = D[i].map(x => +x.toFixed(3)); });
    return { before: +c0.toFixed(2), after: +(c - reg()).toFixed(2), d: out };
  }
}
const tmp = new THREE.Vector3(), tmpK = new THREE.Vector3();
