// Procedural 3D exercise player (three.js). Bundled into a single offline HTML page
// that the app shows inside a WebView (see scripts/build-player.mjs).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MOTIONS } from './motions';
import type { Grip, Key, Limb, Motion, Pair, Prop, V3 } from './types';
import { EXERCISES, MUSCLE_NAMES, type MuscleId } from '../data/exercises';

const D2R = Math.PI / 180;

import { buildRig, DIM, paint, type LimbNodes, type Rig, type Sex } from './anatomy';
import { drawFigure, drawProps, project, type Fit, type Style, type View2D } from './flat';

const COL = {
  floor: 0xf4f4f5, mat: 0xdde1e6, metal: 0x9aa3ae, plate: 0x30343b, wood: 0x7a5a42, frame: 0x6b7480,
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

// ───────────────────────── smooth (spline) interpolation ─────────────────────────
// Every numeric value of a pose is flattened into one vector, then interpolated with a time-aware
// cubic Hermite (Catmull-Rom) spline through all keys. Velocity is continuous, so the figure flows
// through keyframes instead of stopping at each one; keys that repeat a pose (holds) get zero velocity.
function flatLimb(l: RLimb, out: number[]) { out.push(...l.a, l.b, ...l.end, ...l.pole, l.gy, l.gz); }
function flatten(k: RKey): number[] {
  const o: number[] = [...k.p, ...k.r, ...k.spine, ...k.neck, ...k.bar];
  flatLimb(k.la, o); flatLimb(k.ra, o); flatLimb(k.ll, o); flatLimb(k.rl, o);
  return o;
}
function unflatLimb(tpl: RLimb, v: number[], i: number): [RLimb, number] {
  const g = (n: number) => v.slice(i, (i += n)) as unknown as V3;
  const a = g(3); const b = v[i++]; const end = g(3); const pole = g(3); const gy = v[i++]; const gz = v[i++];
  return [{ mode: tpl.mode, hasEnd: tpl.hasEnd, a, b, end, pole, gy, gz }, i];
}
function unflatten(tpl: RKey, v: number[]): RKey {
  let i = 0; const g = () => v.slice(i, (i += 3)) as unknown as V3;
  const p = g(), r = g(), spine = g(), neck = g(), bar = g();
  let la: RLimb, ra: RLimb, ll: RLimb, rl: RLimb;
  [la, i] = unflatLimb(tpl.la, v, i); [ra, i] = unflatLimb(tpl.ra, v, i);
  [ll, i] = unflatLimb(tpl.ll, v, i); [rl, i] = unflatLimb(tpl.rl, v, i);
  return { ...tpl, p, r, spine, neck, bar, la, ra, ll, rl };
}
const sameModes = (a: RKey, b: RKey) => a.la.mode === b.la.mode && a.ra.mode === b.ra.mode && a.ll.mode === b.ll.mode && a.rl.mode === b.rl.mode;
const near = (a: number[], b: number[]) => a.every((x, j) => Math.abs(x - b[j]) < 1e-6);

/** Hermite tangent at key P1 (time t1) from its neighbours; zero next to a hold */
function tangent(P0: number[], P1: number[], P2: number[], dtPrev: number, dtNext: number): number[] {
  if (near(P0, P1) || near(P1, P2)) return P1.map(() => 0);
  return P1.map((_, j) => {
    const m = (P2[j] - P0[j]) / (dtPrev + dtNext);
    // keep the curve from overshooting at turning points (monotone cubic rule)
    const d1 = P1[j] - P0[j], d2 = P2[j] - P1[j];
    return d1 * d2 <= 0 ? 0 : m;
  });
}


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
  flats: number[][] = [];
  clock = 0;
  motion: Motion | null = null;
  total = 1;
  t = 0;
  speed = 1;
  playing = true;
  stepMode = false;
  showMuscles = true;
  showClothes = false;
  sex: Sex = 'male';
  mode: '2d' | '3d' = '3d';
  view2d: View2D = 'side';
  style2d: Style = 'full';
  ctx2d: CanvasRenderingContext2D | null = null;
  fit2d: Fit = { S: 300, ox: 0, oy: 0 };
  barPos = new THREE.Vector3();
  pump = 0;
  lastDt = 1 / 60;
  private ptDir = new THREE.Vector3(0, -1, -0.4).normalize();
  private ptPrev = new THREE.Vector3();
  exerciseId = '';
  lastErr = 0;
  onCue: (cue: string, idx: number, n: number, work: boolean) => void = () => {};
  private lastSeg = -1;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xf5f5f6);
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.0;
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.enablePan = false;
    this.controls.minDistance = 1.5; this.controls.maxDistance = 7;
    this.controls.maxPolarAngle = Math.PI * 0.53;

    const s = this.scene;
    s.fog = new THREE.Fog(0xf5f5f6, 6, 14);
    s.add(new THREE.HemisphereLight(0xffffff, 0xd8d8dc, 2.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(2.5, 5, 3.5); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 4;
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -2.5; sc.right = 2.5; sc.top = 3; sc.bottom = -2; sc.near = 0.5; sc.far = 12;
    sun.shadow.bias = -0.0005; (sun.shadow as any).intensity = 0.45;
    s.add(sun);
    const rim = new THREE.DirectionalLight(0xffe6dc, 1.3); rim.position.set(-3, 2.5, -3); s.add(rim);
    const fill = new THREE.DirectionalLight(0xdfe9ff, 0.6); fill.position.set(-2.5, 1.5, 3); s.add(fill);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshStandardMaterial({ color: COL.floor, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    
    s.add(this.propsGroup);
    this.rig = buildRig(s, this.sex);
    for (const { mesh } of this.rig.muscles) mesh.userData.base = mesh.scale.clone();
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  attach2D(c: HTMLCanvasElement) { this.ctx2d = c.getContext('2d'); }

  /** scale and centre the 2D drawing so the whole movement (and its props) fits the canvas */
  computeFit() {
    const c = this.ctx2d?.canvas; if (!c || !this.motion) return;
    const unit: Fit = { S: 1, ox: 0, oy: 0 };
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (v: THREE.Vector3) => { const [x, y] = project(v, this.view2d, unit); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    const R = this.rig, saveT = this.t;
    for (let t = 0; t < this.total; t += Math.max(0.1, this.total / 40)) {
      this.pose(t);
      for (const n of [R.root, R.neck, R.lArm.end, R.rArm.end, R.lLeg.end, R.rLeg.end, R.lArm.lower, R.rArm.lower, R.lLeg.lower, R.rLeg.lower])
        add(n.getWorldPosition(new THREE.Vector3()));
      add(R.neck.localToWorld(new THREE.Vector3(0, 0.33, 0)));
      add(new THREE.Vector3(0, 0, 0));
    }
    const props = this.motion.props ?? [];
    if (props.includes('barbell')) { add(this.barPos.clone().add(new THREE.Vector3(this.view2d === 'front' ? 0.85 : 0, 0.23, 0.23))); add(this.barPos.clone().add(new THREE.Vector3(this.view2d === 'front' ? -0.85 : 0, -0.23, -0.23))); }
    if (props.includes('pullupBar')) add(new THREE.Vector3(0, 2.4, 0));
    this.t = saveT; this.pose(saveT);
    const W = c.width, H = c.height, top = H * 0.15, bottom = H * 0.17, side = W * 0.05;
    const w = Math.max(0.6, x1 - x0) + 0.3, h = Math.max(1.0, y1 - y0) + 0.08;
    const S = Math.min((W - 2 * side) / w, (H - top - bottom) / h);
    this.fit2d = { S, ox: W / 2 - ((x0 + x1) / 2) * S, oy: top + (H - top - bottom) / 2 - ((y0 + y1) / 2) * S };
  }

  draw2D() {
    const ctx = this.ctx2d!, c = ctx.canvas, f = this.fit2d, R = this.rig;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#eef1f6');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    // soft floor shadow under the body
    const pelvis = R.root.getWorldPosition(new THREE.Vector3());
    const g0 = project(new THREE.Vector3(pelvis.x, 0, pelvis.z), this.view2d, f);
    const sh = ctx.createRadialGradient(g0[0], g0[1], 1, g0[0], g0[1], f.S * 0.5);
    sh.addColorStop(0, 'rgba(40,50,70,0.22)'); sh.addColorStop(1, 'rgba(40,50,70,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(g0[0], g0[1], f.S * 0.5, f.S * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    const props = this.motion?.props ?? [];
    const ex = EXERCISES.find(e => e.id === this.exerciseId);
    const hands = [R.lArm.end, R.rArm.end].map(n => n.localToWorld(new THREE.Vector3(0, -0.05, 0)));
    const chestP = R.chest.getWorldPosition(new THREE.Vector3());
    const nearHand = hands.map(h => this.view2d === 'side' ? h.x - chestP.x : h.z - chestP.z);
    const pd = { bar: this.barPos, hands, nearHand };
    drawProps(ctx, props, this.view2d, f, pd, 'back');
    const on = this.showMuscles;
    drawFigure(ctx, R, this.view2d, f, {
      prim: new Set(on ? ex?.primary ?? [] : []), sec: new Set(on ? ex?.secondary ?? [] : []),
      style: on ? this.style2d : 'full', pulse: 0.25 + 0.75 * this.pump, female: this.sex === 'female',
      tail: THREE.MathUtils.clamp(-(this.ptDir.z + 0.45) * 0.9, -0.5, 0.5),
    });
    drawProps(ctx, props, this.view2d, f, pd, 'front');
  }

  /** switch between the male and female figure */
  setSex(sex: Sex) {
    if (sex === this.sex) return;
    this.sex = sex;
    this.scene.remove(this.rig.root);
    this.rig.root.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    this.rig = buildRig(this.scene, sex);
    for (const { mesh } of this.rig.muscles) mesh.userData.base = mesh.scale.clone();
    if (this.exerciseId) { const t = this.t, v = this.camera.position.clone(), tg = this.controls.target.clone(); this.load(this.exerciseId); this.t = t; this.camera.position.copy(v); this.controls.target.copy(tg); }
  }

  load(id: string) {
    const m = MOTIONS[id];
    if (!m) throw new Error('No motion for ' + id);
    this.exerciseId = id; this.motion = m;
    this.keys = resolve(m);
    this.total = this.keys.reduce((s, k) => s + k.d, 0);
    this.flats = this.keys.map(flatten);
    this.view2d = m.view2d ?? (m.camera && Math.abs(Math.sin((m.camera.az) * D2R)) < 0.5 ? 'front' : 'side');
    this.t = 0; this.lastSeg = -1;
    this.buildProps(m.props ?? []);
    this.paintMuscles();
    this.view('default');
    this.pose(0);
    this.computeFit();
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
          const pl2 = cyl(0.17, 0.035, 0x1c1f24, 'x', 0.8, 0.1); pl2.position.x = s * 0.77; b.add(pl2);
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
    const i0 = (i - 1 + n) % n, i2 = (i + 1) % n, i3 = (i + 2) % n;
    const a = this.keys[i], b = this.keys[i2];
    const h = a.d, s = THREE.MathUtils.clamp((tt - acc) / h, 0, 1);
    let k: RKey;
    const F = this.flats;
    if (n >= 3 && sameModes(this.keys[i0], a) && sameModes(a, b) && sameModes(b, this.keys[i3])) {
      const P1 = F[i], P2 = F[i2];
      if (near(P1, P2)) k = a; // hold
      else {
        const m1 = tangent(F[i0], P1, P2, this.keys[i0].d, h);
        const m2 = tangent(P1, P2, F[i3], h, b.d);
        if (m1.every(x => x === 0) && m2.every(x => x === 0)) {
          // start and end at rest: quintic "smootherstep" (zero velocity AND acceleration at both ends, no jerk)
          const q = s * s * s * (s * (s * 6 - 15) + 10);
          k = unflatten(a, P1.map((p, j) => p + (P2[j] - p) * q));
          if (i !== this.lastSeg) { this.lastSeg = i; this.onCue(a.cue, i, n, a.work); }
          return this.applyPose(k, a.work, s);
        }
        const s2 = s * s, s3 = s2 * s;
        const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
        k = unflatten(a, P1.map((p, j) => h00 * p + h10 * h * m1[j] + h01 * P2[j] + h11 * h * m2[j]));
      }
    } else k = lKey(a, b, ease(s));
    if (i !== this.lastSeg) { this.lastSeg = i; this.onCue(a.cue, i, n, a.work); }
    return this.applyPose(k, a.work, s);
  }

  applyPose(k: RKey, work: boolean, u: number): number {
    const R = this.rig;
    R.root.position.set(...k.p);
    R.root.rotation.set(k.r[0] * D2R, k.r[1] * D2R, k.r[2] * D2R);
    R.spine.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.chest.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.neck.rotation.set(k.neck[0] * D2R, k.neck[1] * D2R, k.neck[2] * D2R);
    // gentle breathing (about 15 breaths a minute) so holds look alive
    const br = Math.sin(this.clock * Math.PI * 2 / 4);
    R.chest.rotation.x -= br * 0.8 * D2R;
    R.chest.scale.set(1 + br * 0.012, 1, 1 + br * 0.02);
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
    this.barPos.copy(bar);

    // muscles bulge as their joint bends (biceps with elbow flexion, hamstrings/calves with knee flexion)
    // and target muscles swell slightly while they work
    const flexOf = (L: LimbNodes) => {
      const a = new THREE.Vector3(0, -1, 0).applyQuaternion(L.upper.getWorldQuaternion(new THREE.Quaternion()));
      const b = new THREE.Vector3(0, -1, 0).applyQuaternion(L.lower.getWorldQuaternion(new THREE.Quaternion()));
      return THREE.MathUtils.clamp(a.angleTo(b) / (140 * D2R), 0, 1);
    };
    const flex = new Map<THREE.Object3D, number>();
    for (const L of [R.lArm, R.rArm, R.lLeg, R.rLeg]) { const f = flexOf(L); flex.set(L.upper, f); flex.set(L.lower, f); }
    const pump = work ? Math.sin(u * Math.PI) : 0;
    this.pump = pump;
    for (const { id, mesh } of R.muscles) {
      const base = mesh.userData.base as THREE.Vector3 | undefined;
      if (!base) continue;
      const f = flex.get(mesh.parent!) ?? 0;
      let g = 1;
      if (id === 'biceps' || id === 'forearms') g += 0.24 * f;
      else if (id === 'triceps') g -= 0.06 * f;
      else if (id === 'hamstrings' || id === 'calves') g += 0.1 * f;
      if (mesh.userData.role === 2) g += 0.05 * pump;
      mesh.scale.set(base.x * g, base.y * (1 - (g - 1) * 0.25), base.z * g);
    }

    // pulse the target muscles while they work
    const glow = work ? 0.05 + 0.15 * Math.sin(u * Math.PI) : 0.03;
    for (const { mesh } of R.muscles) {
      const role = mesh.userData.role as number;
      const m = mesh.material as THREE.MeshPhysicalMaterial;
      m.emissive.setHex(role === 2 ? COL.primary : role === 1 ? COL.secondary : 0);
      m.emissiveIntensity = role ? glow * (role === 2 ? 0.9 : 0.5) : 0;
    }
    // ponytail: a damped spring that trails the head's motion
    if (R.ponytail) {
      const p = R.ponytail.getWorldPosition(new THREE.Vector3());
      const vel = p.clone().sub(this.ptPrev).divideScalar(Math.max(1e-3, this.lastDt));
      this.ptPrev.copy(p);
      const hq = R.neck.getWorldQuaternion(new THREE.Quaternion());
      const rest = new THREE.Vector3(0, -0.55, -1).applyQuaternion(hq).add(new THREE.Vector3(0, -1.4, 0)).normalize();
      const kk = Math.min(1, this.lastDt * 7);
      this.ptDir.lerp(rest, kk).addScaledVector(vel, -0.05 * kk * 3).normalize();
      // never swing into the head: keep it behind the neck plane
      const back = new THREE.Vector3(0, 0, -1).applyQuaternion(hq);
      if (this.ptDir.dot(back) < 0.05) this.ptDir.addScaledVector(back, 0.05 - this.ptDir.dot(back)).normalize();
      setWorldQuat(R.ponytail, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), this.ptDir));
    }
    this.lastErr = err;
    return err;
  }

  /** advance by dt seconds; in step mode, pause at each phase boundary */
  tick(dt: number) {
    this.clock += dt;
    if (dt > 0) this.lastDt = dt;
    if (this.playing) {
      const before = this.segmentAt(this.t);
      this.t += dt * this.speed;
      const after = this.segmentAt(this.t);
      if (this.stepMode && after !== before) {
        this.t = this.segStart(after) + 1e-4; this.playing = false;
      }
    }
    this.pose(this.t);
    if (this.mode === '2d' && this.ctx2d) this.draw2D();
    else { this.controls.update(); this.renderer.render(this.scene, this.camera); }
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
