// Procedural 3D exercise player (three.js). Bundled into a single offline HTML page
// that the app shows inside a WebView (see scripts/build-player.mjs).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MOTIONS } from './motions';
import type { Grip, Key, Limb, Motion, Pair, Prop, V3 } from './types';
import { EXERCISES, MUSCLE_NAMES, type MuscleId } from '../data/exercises';

const D2R = Math.PI / 180;

import { buildRig, DIM, paint, type LimbNodes, type Rig } from './anatomy';

const COL = {
  floor: 0xe4e8ee, mat: 0x3d7fd6, metal: 0x9aa3ae, plate: 0x30343b, wood: 0x7a5a42, frame: 0x6b7480,
  primary: 0xf03a22, secondary: 0xff9b2f,
};
const matCache = new Map<number, THREE.MeshStandardMaterial>();
function mat(color: number, rough = 0.65, metal = 0.05) {
  const k = color * 7 + Math.round(rough * 100);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return matCache.get(k)!;
}
function box(w: number, h: number, d: number, color: number, rough = 0.7, metal = 0.05) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, metal));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(r: number, len: number, color: number, axis: 'x' | 'y' | 'z' = 'y', rough = 0.4, metal = 0.6) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), mat(color, rough, metal));
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  return m;
}
type Side = 1 | -1;
void (0 as unknown as Side);

// ───────────────────────── keyframe resolution ─────────────────────────
interface RLimb { mode: 'fk' | 'ik' | 'grip'; a: V3; b: number; end: V3; hasEnd: boolean; pole: V3; gy: number; gz: number }
interface RKey { d: number; cue: string; work: boolean; p: V3; r: V3; spine: V3; neck: V3; bar: V3; la: RLimb; ra: RLimb; ll: RLimb; rl: RLimb }

function isPair(x: Pair): x is { l: Limb; r: Limb } { return (x as any).l !== undefined; }
function toR(l: Limb, arm: boolean): RLimb {
  if ('fk' in l) return { mode: 'fk', a: [...l.fk] as V3, b: l.bend ?? 0, end: l.end ?? [0, 0, 0], hasEnd: !!l.end, pole: [0, 0, 1], gy: 0, gz: 0 };
  if ('ik' in l) return { mode: 'ik', a: [...l.ik] as V3, b: 0, end: l.end ?? [0, 0, 0], hasEnd: !arm || !!l.end, pole: l.pole ?? (arm ? [0, -0.3, -1] : [0, 0, 1]), gy: 0, gz: 0 };
  const g = l as Grip;
  return { mode: 'grip', a: [g.grip, 0, 0], b: 0, end: [0, 0, 0], hasEnd: false, pole: g.pole ?? [0, -0.3, -1], gy: g.gy ?? 0.03, gz: g.gz ?? 0 };
}
function mirror(r: RLimb): RLimb {
  if (r.mode === 'ik') return { ...r, a: [-r.a[0], r.a[1], r.a[2]], pole: [-r.pole[0], r.pole[1], r.pole[2]], end: [r.end[0], -r.end[1], -r.end[2]] };
  if (r.mode === 'grip') return { ...r, pole: [-r.pole[0], r.pole[1], r.pole[2]] };
  return { ...r };
}
function pair(p: Pair, arm: boolean): [RLimb, RLimb] {
  if (isPair(p)) return [toR(p.l, arm), toR(p.r, arm)];
  const l = toR(p, arm); return [l, mirror(l)];
}

export function resolve(m: Motion): RKey[] {
  let prev: RKey = {
    d: 1, cue: '', work: false, p: [0, 0.99, 0], r: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], bar: [0, 1, 0.2],
    la: toR({ fk: [0, 6, 0], bend: 8 }, true), ra: toR({ fk: [0, 6, 0], bend: 8 }, true),
    ll: toR({ fk: [0, 2, 0], bend: 2 }, false), rl: toR({ fk: [0, 2, 0], bend: 2 }, false),
  };
  return m.keys.map((k: Key) => {
    const [la, ra] = k.arms ? pair(k.arms, true) : [prev.la, prev.ra];
    const [ll, rl] = k.legs ? pair(k.legs, false) : [prev.ll, prev.rl];
    const r: RKey = {
      d: k.d, cue: k.cue ?? '', work: !!k.work,
      p: k.root?.p ?? prev.p, r: k.root?.r ?? (k.root?.p ? prev.r : prev.r),
      spine: k.spine ?? prev.spine, neck: k.neck ?? prev.neck, bar: k.bar ?? prev.bar, la, ra, ll, rl,
    };
    prev = r; return r;
  });
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function lLimb(a: RLimb, b: RLimb, t: number): RLimb {
  if (a.mode !== b.mode) return t < 0.5 ? a : b;
  return { mode: a.mode, a: lv(a.a, b.a, t), b: lerp(a.b, b.b, t), end: lv(a.end, b.end, t), hasEnd: a.hasEnd || b.hasEnd, pole: lv(a.pole, b.pole, t), gy: lerp(a.gy, b.gy, t), gz: lerp(a.gz, b.gz, t) };
}
function lKey(a: RKey, b: RKey, t: number): RKey {
  return { d: a.d, cue: a.cue, work: a.work, p: lv(a.p, b.p, t), r: lv(a.r, b.r, t), spine: lv(a.spine, b.spine, t), neck: lv(a.neck, b.neck, t), bar: lv(a.bar, b.bar, t), la: lLimb(a.la, b.la, t), ra: lLimb(a.ra, b.ra, t), ll: lLimb(a.ll, b.ll, t), rl: lLimb(a.rl, b.rl, t) };
}
const ease = (t: number) => t * t * (3 - 2 * t);

// ───────────────────────── posing ─────────────────────────
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion();

function setWorldQuat(node: THREE.Object3D, q: THREE.Quaternion) {
  node.parent!.getWorldQuaternion(_qp);
  node.quaternion.copy(_qp.invert().multiply(q));
  node.updateMatrixWorld(true);
}
function basisQuat(dir: THREE.Vector3, front: THREE.Vector3, out: THREE.Quaternion) {
  const y = _v3.copy(dir).multiplyScalar(-1).normalize();
  const z = _v4.copy(front).addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  _m.makeBasis(x, y, z);
  return out.setFromRotationMatrix(_m);
}

/** returns reach error in metres (0 when the target is reachable) */
function solveIK(L: LimbNodes, target: THREE.Vector3, pole: V3, end: V3 | null): number {
  const L1 = L.arm ? DIM.upperArm : DIM.thigh, L2 = L.arm ? DIM.foreArm : DIM.shin;
  L.upper.rotation.set(0, 0, 0); L.lower.rotation.set(0, 0, 0); L.upper.updateMatrixWorld(true);
  const A = L.upper.getWorldPosition(new THREE.Vector3());
  const toT = _v1.copy(target).sub(A);
  let d = toT.length();
  const err = Math.max(0, d - (L1 + L2 - 0.002));
  d = THREE.MathUtils.clamp(d, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002);
  const dir = toT.normalize().clone();
  const P = new THREE.Vector3(...pole).normalize();
  const pp = P.clone().addScaledVector(dir, -P.dot(dir));
  if (pp.lengthSq() < 1e-6) pp.set(0, 0, 1).addScaledVector(dir, -dir.z);
  pp.normalize();
  const a = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const M = A.clone().addScaledVector(dir, L1 * Math.cos(a)).addScaledVector(pp, L1 * Math.sin(a));
  const T = A.clone().addScaledVector(dir, d);
  const sgn = L.arm ? -1 : 1; // biceps/forearm front faces away from the elbow point; quads/shin toward the knee point
  const d1 = M.clone().sub(A).normalize();
  const f1 = pp.clone().multiplyScalar(sgn);
  setWorldQuat(L.upper, basisQuat(d1, f1, _q));
  const d2 = T.clone().sub(M).normalize();
  const f2 = pp.clone().multiplyScalar(sgn);
  setWorldQuat(L.lower, basisQuat(d2, f2, _q));
  if (end) {
    _q.setFromEuler(new THREE.Euler(end[0] * D2R, end[1] * D2R, end[2] * D2R, 'XYZ'));
    setWorldQuat(L.end, _q);
  } else L.end.rotation.set(0, 0, 0);
  return err;
}

function applyFK(L: LimbNodes, r: RLimb) {
  const [flex, abd, rot] = r.a;
  L.upper.rotation.set(-flex * D2R, L.side * rot * D2R, L.side * abd * D2R, 'XYZ');
  L.lower.rotation.set((L.arm ? -r.b : r.b) * D2R, 0, 0);
  L.end.rotation.set(r.end[0] * D2R, r.end[1] * D2R, r.end[2] * D2R);
}

export class Player {
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  rig: Rig;
  propsGroup = new THREE.Group();
  barbell: THREE.Group | null = null;
  legSled: THREE.Group | null = null;
  cable: THREE.Line | null = null;
  keys: RKey[] = [];
  motion: Motion | null = null;
  total = 1;
  t = 0;
  speed = 1;
  playing = true;
  stepMode = false;
  showMuscles = true;
  showClothes = true;
  exerciseId = '';
  lastErr = 0;
  onCue: (cue: string, idx: number, n: number, work: boolean) => void = () => {};
  private lastSeg = -1;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xf1f4f8);
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.0;
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.enablePan = false;
    this.controls.minDistance = 1.5; this.controls.maxDistance = 7;
    this.controls.maxPolarAngle = Math.PI * 0.53;

    const s = this.scene;
    s.fog = new THREE.Fog(0xf1f4f8, 6, 14);
    s.add(new THREE.HemisphereLight(0xffffff, 0xb8c0cc, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(2.5, 5, 3.5); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 4;
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -2.5; sc.right = 2.5; sc.top = 3; sc.bottom = -2; sc.near = 0.5; sc.far = 12;
    sun.shadow.bias = -0.0005;
    s.add(sun);
    const rim = new THREE.DirectionalLight(0xfff1e8, 0.9); rim.position.set(-3, 2.5, -3); s.add(rim);
    const fill = new THREE.DirectionalLight(0xdfe9ff, 0.6); fill.position.set(-2.5, 1.5, 3); s.add(fill);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshStandardMaterial({ color: COL.floor, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    const grid = new THREE.PolarGridHelper(4.5, 8, 6, 48, 0xd3d9e1, 0xdbe0e7); grid.position.y = 0.002; s.add(grid);
    s.add(this.propsGroup);
    this.rig = buildRig(s);
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  load(id: string) {
    const m = MOTIONS[id];
    if (!m) throw new Error('No motion for ' + id);
    this.exerciseId = id; this.motion = m;
    this.keys = resolve(m);
    this.total = this.keys.reduce((s, k) => s + k.d, 0);
    this.t = 0; this.lastSeg = -1;
    this.buildProps(m.props ?? []);
    this.paintMuscles();
    this.view('default');
    this.pose(0);
  }

  viewIdx = 0;
  view(name: 'default' | 'front' | 'side' | 'back' | 'top') {
    const c = this.motion?.camera ?? { az: 45, el: 10, dist: 3.2, target: [0, 0.9, 0] as V3 };
    const tgt = new THREE.Vector3(...(c.target ?? [0, 0.9, 0]));
    const az = name === 'front' ? 0 : name === 'side' ? 90 : name === 'back' ? 180 : name === 'top' ? 30 : c.az;
    const el = name === 'top' ? 62 : name === 'default' ? c.el : 8;
    const r = c.dist * 0.9;
    this.camera.position.set(tgt.x + r * Math.sin(az * D2R) * Math.cos(el * D2R), tgt.y + r * Math.sin(el * D2R), tgt.z + r * Math.cos(az * D2R) * Math.cos(el * D2R));
    this.controls.target.copy(tgt);
    this.controls.update();
  }

  paintMuscles() {
    const ex = EXERCISES.find(e => e.id === this.exerciseId);
    paint(this.rig, new Set(ex?.primary ?? []), new Set(ex?.secondary ?? []), this.showMuscles, this.showClothes);
  }

  buildProps(props: Prop[]) {
    const g = this.propsGroup; g.clear(); this.barbell = null; this.legSled = null; this.cable = null;
    for (const s of [this.rig.lArm, this.rig.rArm]) for (const c of [...s.end.children]) if (c.userData.dumbbell) s.end.remove(c);
    for (const p of props) {
      if (p === 'barbell') {
        const b = new THREE.Group();
        b.add(cyl(0.014, 2.0, COL.metal, 'x'));
        for (const s of [1, -1]) {
          const pl = cyl(0.225, 0.05, COL.plate, 'x', 0.8, 0.1); pl.position.x = s * 0.72; b.add(pl);
          const pl2 = cyl(0.17, 0.035, 0x3d6fb0, 'x', 0.8, 0.1); pl2.position.x = s * 0.77; b.add(pl2);
          const col = cyl(0.03, 0.03, COL.metal, 'x'); col.position.x = s * 0.8; b.add(col);
        }
        g.add(b); this.barbell = b;
      } else if (p === 'dumbbells') {
        for (const s of [this.rig.lArm, this.rig.rArm]) {
          const d = new THREE.Group(); d.userData.dumbbell = true;
          d.add(cyl(0.016, 0.16, COL.metal, 'x'));
          for (const k of [1, -1]) { const w = box(0.04, 0.1, 0.1, COL.plate, 0.7, 0.2); w.position.x = k * 0.09; d.add(w); }
          d.position.set(0, -0.05, 0); s.end.add(d);
        }
      } else if (p === 'pullupBar') {
        const bar = cyl(0.018, 1.4, COL.metal, 'x'); bar.position.set(0, 2.35, 0); g.add(bar);
        for (const s of [1, -1]) { const post = box(0.06, 2.45, 0.06, COL.frame); post.position.set(s * 0.72, 1.225, 0); g.add(post); }
      } else if (p === 'bench') {
        const top = box(0.3, 0.07, 1.25, COL.wood); top.position.set(0, 0.415, 0.05); g.add(top);
        for (const z of [-0.45, 0.55]) { const leg = box(0.22, 0.38, 0.06, COL.frame); leg.position.set(0, 0.19, z); g.add(leg); }
        for (const s of [1, -1]) { const up = box(0.04, 1.1, 0.04, COL.frame); up.position.set(s * 0.5, 0.55, -0.25); g.add(up); }
      } else if (p === 'mat') {
        const m = box(0.7, 0.012, 1.9, COL.mat, 0.95, 0); m.position.set(0, 0.006, -0.1); g.add(m);
      } else if (p === 'dipBars') {
        for (const s of [1, -1]) {
          const bar = cyl(0.022, 0.9, COL.metal, 'z'); bar.position.set(s * 0.26, 1.15, 0); g.add(bar);
          for (const z of [-0.4, 0.4]) { const post = box(0.05, 1.15, 0.05, COL.frame); post.position.set(s * 0.26, 0.575, z); g.add(post); }
        }
      } else if (p === 'latMachine') {
        const seat = box(0.42, 0.08, 0.4, COL.wood); seat.position.set(0, 0.46, 0.02); g.add(seat);
        const pad = cyl(0.05, 0.5, COL.plate, 'x', 0.8, 0.1); pad.position.set(0, 0.72, 0.3); g.add(pad);
        const post = box(0.1, 2.6, 0.1, COL.frame); post.position.set(0, 1.3, -0.45); g.add(post);
        const arm = box(0.08, 0.08, 0.7, COL.frame); arm.position.set(0, 2.55, -0.12); g.add(arm);
        const leg = box(0.08, 0.42, 0.08, COL.frame); leg.position.set(0, 0.21, 0.02); g.add(leg);
        const b = new THREE.Group(); b.add(cyl(0.015, 1.15, COL.metal, 'x'));
        for (const s of [1, -1]) { const tip = cyl(0.022, 0.12, COL.plate, 'x'); tip.position.x = s * 0.52; b.add(tip); }
        g.add(b); this.barbell = b;
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 2.5, 0.16), new THREE.Vector3(0, 1.5, 0.12)]);
        this.cable = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xaab4c2 })); g.add(this.cable);
      } else if (p === 'legPress') {
        const back = box(0.5, 0.06, 0.85, COL.wood); back.position.set(0, 0.72, -0.55); back.rotation.x = 45 * D2R; g.add(back);
        const seat = box(0.5, 0.06, 0.4, COL.wood); seat.position.set(0, 0.45, -0.15); seat.rotation.x = -12 * D2R; g.add(seat);
        const base = box(0.5, 0.4, 1.2, COL.frame); base.position.set(0, 0.2, -0.3); g.add(base);
        for (const s of [1, -1]) { const rail = box(0.05, 0.05, 1.4, COL.metal, 0.4, 0.6); rail.position.set(s * 0.42, 0.95, 0.45); rail.rotation.x = -37 * D2R; g.add(rail); }
        const sled = new THREE.Group(); const plate = box(0.75, 0.6, 0.05, COL.plate, 0.7, 0.2); sled.add(plate);
        sled.rotation.x = -37 * D2R; g.add(sled); this.legSled = sled;
      } else if (p === 'wallLeft' || p === 'wallRight') {
        const w = box(0.08, 2.2, 1.4, 0x3b4554); w.position.set(p === 'wallLeft' ? 0.62 : -0.62, 1.1, 0); g.add(w);
      } else if (p === 'wallFront') {
        const w = box(0.7, 1.5, 0.08, 0x3b4554); w.position.set(0.35, 0.75, 0.33);
        w.material = new THREE.MeshStandardMaterial({ color: 0x5b6b80, transparent: true, opacity: 0.28, roughness: 0.9 }); w.castShadow = false; g.add(w);
      } else if (p === 'doorway') {
        for (const s of [1, -1]) {
          const post = box(0.12, 2.15, 0.14, 0x5a4636); post.position.set(s * 0.6, 1.075, 0.1); g.add(post);
          const wall = box(0.9, 2.5, 0.12, 0x3b4554); wall.position.set(s * 1.11, 1.25, 0.1); g.add(wall);
        }
        const lintel = box(1.32, 0.12, 0.14, 0x5a4636); lintel.position.set(0, 2.2, 0.1); g.add(lintel);
      }
    }
  }

  /** pose the rig at time t (seconds); returns the largest IK reach error */
  pose(t: number): number {
    const n = this.keys.length;
    let acc = 0, i = 0;
    const tt = ((t % this.total) + this.total) % this.total;
    for (i = 0; i < n; i++) { if (tt < acc + this.keys[i].d || i === n - 1) break; acc += this.keys[i].d; }
    const a = this.keys[i], b = this.keys[(i + 1) % n];
    const u = ease(THREE.MathUtils.clamp((tt - acc) / a.d, 0, 1));
    const k = lKey(a, b, u);
    if (i !== this.lastSeg) { this.lastSeg = i; this.onCue(a.cue, i, n, a.work); }
    return this.applyPose(k, a.work, u);
  }

  applyPose(k: RKey, work: boolean, u: number): number {
    const R = this.rig;
    R.root.position.set(...k.p);
    R.root.rotation.set(k.r[0] * D2R, k.r[1] * D2R, k.r[2] * D2R);
    R.spine.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.chest.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.neck.rotation.set(k.neck[0] * D2R, k.neck[1] * D2R, k.neck[2] * D2R);
    R.root.updateMatrixWorld(true);

    let bar = new THREE.Vector3(...k.bar);
    if (this.motion?.barAttach === 'back') bar = R.chest.localToWorld(new THREE.Vector3(0, DIM.chestLen + 0.01, -0.11));
    let err = 0;
    const limb = (L: LimbNodes, r: RLimb) => {
      if (r.mode === 'fk') { applyFK(L, r); return; }
      const tgt = r.mode === 'ik' ? new THREE.Vector3(...r.a) : bar.clone().add(new THREE.Vector3(L.side * r.a[0], r.gy, r.gz));
      err = Math.max(err, solveIK(L, tgt, r.pole, r.hasEnd ? r.end : null));
    };
    limb(R.lLeg, k.ll); limb(R.rLeg, k.rl);
    R.root.updateMatrixWorld(true);
    limb(R.lArm, k.la); limb(R.rArm, k.ra);
    R.root.updateMatrixWorld(true);

    if (this.barbell) {
      this.barbell.position.copy(bar);
      if (this.cable) {
        const pos = this.cable.geometry.attributes.position as THREE.BufferAttribute;
        pos.setXYZ(1, bar.x, bar.y + 0.02, bar.z); pos.needsUpdate = true;
      }
    }
    if (this.legSled) this.legSled.position.copy(bar);

    // pulse the target muscles while they work
    const glow = work ? 0.12 + 0.22 * Math.sin(u * Math.PI) : 0.06;
    for (const { mesh } of R.muscles) {
      const role = mesh.userData.role as number;
      const m = mesh.material as THREE.MeshPhysicalMaterial;
      m.emissive.setHex(role === 2 ? COL.primary : role === 1 ? COL.secondary : 0);
      m.emissiveIntensity = role ? glow * (role === 2 ? 0.9 : 0.5) : 0;
    }
    this.lastErr = err;
    return err;
  }

  /** advance by dt seconds; in step mode, pause at each phase boundary */
  tick(dt: number) {
    if (this.playing) {
      const before = this.segmentAt(this.t);
      this.t += dt * this.speed;
      const after = this.segmentAt(this.t);
      if (this.stepMode && after !== before) {
        this.t = this.segStart(after) + 1e-4; this.playing = false;
      }
    }
    this.pose(this.t);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  segmentAt(t: number) {
    const tt = ((t % this.total) + this.total) % this.total; let acc = 0;
    for (let i = 0; i < this.keys.length; i++) { acc += this.keys[i].d; if (tt < acc) return i; }
    return this.keys.length - 1;
  }
  segStart(i: number) {
    const loops = Math.floor(this.t / this.total);
    return loops * this.total + this.keys.slice(0, i).reduce((s, k) => s + k.d, 0);
  }

  /** jump to the first key (start) or the key where the main work ends (finish) and pause */
  showPose(which: 'start' | 'finish') {
    // start = first key; finish = the opposite end of the movement (middle key of the loop)
    const idx = which === 'start' ? 0 : Math.floor(this.keys.length / 2);
    this.t = this.keys.slice(0, idx).reduce((s, k) => s + k.d, 0) + 1e-4;
    this.playing = false;
    this.lastSeg = -1;
  }

  /** for automated checks: largest IK reach error over each key and mid-segment */
  audit(): { id: string; maxErr: number; at: number }[] {
    const out: { id: string; maxErr: number; at: number }[] = [];
    for (const id of Object.keys(MOTIONS)) {
      this.load(id); let worst = 0, at = 0;
      for (let t = 0; t < this.total; t += 0.05) { const e = this.pose(t); if (e > worst) { worst = e; at = t; } }
      out.push({ id, maxErr: +worst.toFixed(3), at: +at.toFixed(2) });
    }
    return out;
  }
}

export { MUSCLE_NAMES };
