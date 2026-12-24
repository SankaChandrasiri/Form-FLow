// Procedural 3D exercise player (three.js). Bundled into a single offline HTML page
// that the app shows inside a WebView (see scripts/build-player.mjs).
import { applyContact } from './contact';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MOTIONS } from './motions';
import type { Attach, Grip, Key, Limb, Motion, Pair, Prop, V3 } from './types';
import { EXERCISES, MUSCLE_NAMES, type MuscleId } from '../data/exercises';

const D2R = Math.PI / 180;

import { buildRig, type HandSpec, type LimbNodes, type Rig, type Sex } from './figure';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Ink, type Style, type View2D } from './ink';

const COL = {
  floor: 0xf4f4f5, mat: 0xa9b6c6, metal: 0x9aa3ae, plate: 0x30343b, wood: 0x7a5a42, frame: 0x6b7480,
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
/** how much lower this body's ankle sits than the 7 cm the keyframes assume */
const ANKLE = 0.012;

// ───────────────────────── keyframe resolution ─────────────────────────
interface RLimb { mode: 'fk' | 'ik' | 'grip'; a: V3; b: number; end: V3; hasEnd: boolean; pole: V3; gy: number; gz: number; on?: 'chest' | 'hips' }
interface RKey { d: number; cue: string; work: boolean; p: V3; r: V3; spine: V3; neck: V3; bar: V3; ex: V3; la: RLimb; ra: RLimb; ll: RLimb; rl: RLimb }

function isPair(x: Pair): x is { l: Limb; r: Limb } { return (x as any).l !== undefined; }
function toR(l: Limb, arm: boolean): RLimb {
  if ('fk' in l) return { mode: 'fk', a: [...l.fk] as V3, b: l.bend ?? 0, end: l.end ?? [0, 0, 0], hasEnd: !!l.end, pole: [0, 0, 1], gy: 0, gz: 0 };
  if ('ik' in l) return { mode: 'ik', a: [...l.ik] as V3, b: 0, end: l.end ?? [0, 0, 0], hasEnd: !arm || !!l.end, pole: l.pole ?? (arm ? [0, -0.3, -1] : [0, 0, 1]), gy: 0, gz: 0, on: l.on };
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
    d: 1, cue: '', work: false, p: [0, 0.99, 0], r: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], bar: [0, 1, 0.2], ex: [0, 0, NaN],
    la: toR({ fk: [0, 6, 0], bend: 8 }, true), ra: toR({ fk: [0, 6, 0], bend: 8 }, true),
    ll: toR({ fk: [0, 2, 0], bend: 2 }, false), rl: toR({ fk: [0, 2, 0], bend: 2 }, false),
  };
  return m.keys.map((k: Key) => {
    const [la, ra] = k.arms ? pair(k.arms, true) : [prev.la, prev.ra];
    const [ll, rl] = k.legs ? pair(k.legs, false) : [prev.ll, prev.rl];
    const r: RKey = {
      d: k.d, cue: k.cue ?? '', work: !!k.work,
      p: k.root?.p ?? prev.p, r: k.root?.r ?? (k.root?.p ? prev.r : prev.r),
      spine: k.spine ?? prev.spine, neck: k.neck ?? prev.neck, bar: k.bar ?? prev.bar, ex: [k.shrug ?? prev.ex[0], k.wrist ?? prev.ex[1], k.pron ?? (Number.isNaN(prev.ex[2]) ? m.hand?.pron ?? 80 : prev.ex[2])], la, ra, ll, rl,
    };
    prev = r; return r;
  });
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function lLimb(a: RLimb, b: RLimb, t: number): RLimb {
  if (a.mode !== b.mode || a.on !== b.on) return t < 0.5 ? a : b;
  return { mode: a.mode, a: lv(a.a, b.a, t), b: lerp(a.b, b.b, t), end: lv(a.end, b.end, t), hasEnd: a.hasEnd || b.hasEnd, pole: lv(a.pole, b.pole, t), gy: lerp(a.gy, b.gy, t), gz: lerp(a.gz, b.gz, t), on: a.on };
}
function lKey(a: RKey, b: RKey, t: number): RKey {
  return { d: a.d, cue: a.cue, work: a.work, p: lv(a.p, b.p, t), r: lv(a.r, b.r, t), spine: lv(a.spine, b.spine, t), neck: lv(a.neck, b.neck, t), bar: lv(a.bar, b.bar, t), ex: lv(a.ex, b.ex, t), la: lLimb(a.la, b.la, t), ra: lLimb(a.ra, b.ra, t), ll: lLimb(a.ll, b.ll, t), rl: lLimb(a.rl, b.rl, t) };
}
const ease = (t: number) => t * t * (3 - 2 * t);

// ───────────────────────── smooth (spline) interpolation ─────────────────────────
// Every numeric value of a pose is flattened into one vector, then interpolated with a time-aware
// cubic Hermite (Catmull-Rom) spline through all keys. Velocity is continuous, so the figure flows
// through keyframes instead of stopping at each one; keys that repeat a pose (holds) get zero velocity.
function flatLimb(l: RLimb, out: number[]) { out.push(...l.a, l.b, ...l.end, ...l.pole, l.gy, l.gz); }
function flatten(k: RKey): number[] {
  const o: number[] = [...k.p, ...k.r, ...k.spine, ...k.neck, ...k.bar, ...k.ex];
  flatLimb(k.la, o); flatLimb(k.ra, o); flatLimb(k.ll, o); flatLimb(k.rl, o);
  return o;
}
function unflatLimb(tpl: RLimb, v: number[], i: number): [RLimb, number] {
  const g = (n: number) => v.slice(i, (i += n)) as unknown as V3;
  const a = g(3); const b = v[i++]; const end = g(3); const pole = g(3); const gy = v[i++]; const gz = v[i++];
  return [{ mode: tpl.mode, on: tpl.on, hasEnd: tpl.hasEnd, a, b, end, pole, gy, gz }, i];
}
function unflatten(tpl: RKey, v: number[]): RKey {
  let i = 0; const g = () => v.slice(i, (i += 3)) as unknown as V3;
  const p = g(), r = g(), spine = g(), neck = g(), bar = g(), ex = g();
  let la: RLimb, ra: RLimb, ll: RLimb, rl: RLimb;
  [la, i] = unflatLimb(tpl.la, v, i); [ra, i] = unflatLimb(tpl.ra, v, i);
  [ll, i] = unflatLimb(tpl.ll, v, i); [rl, i] = unflatLimb(tpl.rl, v, i);
  return { ...tpl, p, r, spine, neck, bar, ex, la, ra, ll, rl };
}
const sameModes = (a: RKey, b: RKey) => a.la.mode === b.la.mode && a.ra.mode === b.ra.mode && a.la.on === b.la.on && a.ra.on === b.ra.on && a.ll.mode === b.ll.mode && a.rl.mode === b.rl.mode;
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
/** how far, and which way, the last limb fell short of its target */
const SHORT = new THREE.Vector3();
function solveIK(L: LimbNodes, target: THREE.Vector3, pole: V3, end: V3 | null, DIM: Rig['figure']['dims']): number {
  const L1 = L.arm ? DIM.upperArm : DIM.thigh, L2 = L.arm ? DIM.foreArm : DIM.shin;
  L.upper.rotation.set(0, 0, 0); L.lower.rotation.set(0, 0, 0); L.upper.updateMatrixWorld(true);
  const A = L.upper.getWorldPosition(new THREE.Vector3());
  const toT = _v1.copy(target).sub(A);
  let d = toT.length();
  const err = Math.max(0, d - (L1 + L2 - 0.002));
  SHORT.copy(toT).setLength(1).multiplyScalar(err);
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
  dumbbells: THREE.Group[] = [];
  key!: THREE.DirectionalLight;
  rim!: THREE.DirectionalLight;
  hand: HandSpec = { kind: 'free', pron: 80, curl: 0.25 };
  private scap = [new THREE.Quaternion(), new THREE.Quaternion()];
  private slow = 0;
  barbell: THREE.Group | null = null;
  legSled: THREE.Group | null = null;
  cable: THREE.Line | null = null;
  heldMid: THREE.Object3D | null = null;
  moving: { o: THREE.Object3D; at: Attach; off: THREE.Vector3 }[] = [];
  cables: { o: THREE.Mesh; from: THREE.Vector3; at: Attach }[] = [];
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
  sex: Sex = 'male';
  mode: '2d' | '3d' = '3d';
  view2d: View2D = 'side';
  style2d: Style = 'targets';
  ink = new Ink();
  clear = false;
  barPos = new THREE.Vector3();
  pump = 0;
  lastDt = 1 / 60;
  private ptDir = new THREE.Vector3(0, -1, -0.4).normalize();
  private ptPrev = new THREE.Vector3();
  exerciseId = '';
  /** load the keyframes without the contact corrections */
  raw = false;
  lastErr = 0;
  onCue: (cue: string, idx: number, n: number, work: boolean) => void = () => {};
  private lastSeg = -1;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: /[?&]cut/.test(location.search) });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xf4f4f5);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.enablePan = false;
    this.controls.minDistance = 0.8; this.controls.maxDistance = 7;
    this.controls.maxPolarAngle = Math.PI * 0.53;

    const s = this.scene;
    s.fog = new THREE.Fog(0xf4f4f5, 6, 14);
    // white photo studio: soft room light plus a key and a rim light that follow the camera
    const pm = new THREE.PMREMGenerator(this.renderer);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.5; pm.dispose();
    const key = this.key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.radius = 6;
    const sc = key.shadow.camera as THREE.OrthographicCamera;
    sc.left = -2; sc.right = 2; sc.top = 2.4; sc.bottom = -1.6; sc.near = 0.5; sc.far = 12;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.006;
    this.rim = new THREE.DirectionalLight(0xffffff, 1.1);
    s.add(key, this.rim);
    const floor = this.floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.ShadowMaterial({ opacity: 0.15 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    
    s.add(this.propsGroup);
    this.rig = buildRig(s, this.sex);
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.motion) { this.view('default'); this.computeFit(); }
  }

  reflat() { this.flats = this.keys.map(flatten); }

  computeFit() {
    if (this.motion) this.ink.fit(this.reach, this.view2d, this.camera.aspect);
  }

  draw2D() {
    const R = this.rig, g = R.root.getWorldPosition(new THREE.Vector3()).add(R.chest.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    this.ink.render(this.renderer, this.scene, R.figure, this.propsGroup, this.floor, this.view2d, this.style2d, R.figure.roles, this.showMuscles ? this.pump : 0, this.clear, this.floor.visible ? g : null);
  }

  /** switch between the male and female figure */
  setSex(sex: Sex) {
    if (sex === this.sex) return;
    this.sex = sex;
    this.scene.remove(this.rig.root);
    this.scene.remove(this.rig.figure.mesh);
    this.rig = buildRig(this.scene, sex);
    if (this.exerciseId) { const t = this.t, v2 = this.view2d, v = this.camera.position.clone(), tg = this.controls.target.clone(); this.load(this.exerciseId); this.view2d = v2; this.computeFit(); this.t = t; this.camera.position.copy(v); this.controls.target.copy(tg); }
  }

  floor!: THREE.Mesh;
  /** backdrop to match the app's theme */
  setStage(k: 'dark' | 'blue', bg = k === 'dark' ? '#151515' : '#ffffff') {
    const c = new THREE.Color(bg);
    this.ink.bg.set(c); this.ink.dark = k === 'dark';
    this.renderer.setClearColor(c); (this.scene.fog as THREE.Fog).color.set(c);
    (this.floor.material as THREE.ShadowMaterial).opacity = k === 'dark' ? 0.55 : 0.13;
    if (k === 'dark') { this.scene.environmentIntensity = 0.38; this.key.intensity = 1.2; this.rim.intensity = 1.6; }
  }

  load(id: string) {
    const m = MOTIONS[id];
    if (!m) throw new Error('No motion for ' + id);
    this.exerciseId = id; this.motion = m;
    this.keys = resolve(m); if (!this.raw) applyContact(this.keys, m, this.sex, id);
    this.total = this.keys.reduce((s, k) => s + k.d, 0);
    this.flats = this.keys.map(flatten);
    this.view2d = m.view2d ?? (m.camera && Math.abs(Math.sin((m.camera.az) * D2R)) < 0.5 ? 'front' : 'side');
    const pr = m.props ?? [];
    this.hand = m.hand ?? (pr.includes('barbell') || pr.includes('pullupBar') || pr.includes('latMachine') ? { kind: 'barX', pron: 80, curl: 1 }
      : pr.includes('dipBars') ? { kind: 'barZ', pron: 80, curl: 1 } : { kind: 'free', pron: 80, curl: pr.includes('dumbbells') || pr.includes('dumbbellL') || pr.includes('kettlebell') ? 1 : pr.includes('goblet') ? 0.7 : 0.2 });
    // palms on the floor: straighten the scan's naturally curved fingers so the tips do not sink into the mat
    const floor = this.keys.some(k => [k.la, k.ra].some(r => r.mode === 'ik' && r.a[1] < 0.12));
    if (floor && this.hand.kind === 'free') this.hand = { ...this.hand, curl: -0.4 };
    this.rig.figure.setCurl(this.hand.curl);
    this.rig.figure.setFloor(pr.includes('mat') || pr.includes('matX') ? 0.013 : 0.001);
    this.t = 0; this.lastSeg = -1;
    this.buildProps(m.props ?? []);
    this.paintMuscles();
    this.measure();
    this.view('default');
    this.pose(0);
    this.computeFit();
  }

  private reach: THREE.Vector3[] = [];
  /** points the body and its weights pass through, used to frame the camera */
  private measure() {
    const R = this.rig, P = this.reach = [] as THREE.Vector3[], v = () => new THREE.Vector3();
    for (let i = 0; i < 14; i++) {
      this.pose(this.total * i / 14);
      for (const n of [R.root, R.chest, R.lArm.upper, R.rArm.upper, R.lArm.lower, R.rArm.lower, R.lLeg.lower, R.rLeg.lower]) P.push(n.getWorldPosition(v()));
      P.push(R.neck.localToWorld(new THREE.Vector3(0, 0.30, 0.04)), R.neck.localToWorld(new THREE.Vector3(0, 0.16, 0.14)));
      for (const L of [R.lLeg, R.rLeg]) P.push(L.end.localToWorld(new THREE.Vector3(0, -0.06, 0.2)), L.end.localToWorld(new THREE.Vector3(0, -0.06, -0.08)));
      const wt = this.dumbbells.length || this.heldMid ? 0.15 : 0.05;
      for (const h of R.figure.palms) P.push(h.clone(), h.clone().add(new THREE.Vector3(wt, 0.1, wt * 0.5)), h.clone().add(new THREE.Vector3(-wt, wt > 0.1 ? -0.1 : 0, -wt * 0.5)));
      for (const [x, y, z] of [[0.15, 0, -0.14], [-0.15, 0, -0.14], [0, 0, 0.12]]) P.push(R.root.localToWorld(new THREE.Vector3(x, y, z)));
      for (const [x, z] of [[0.2, -0.12], [-0.2, -0.12], [0, 0.14]]) P.push(R.chest.localToWorld(new THREE.Vector3(x, 0.15, z)));
      if (this.heldMid) P.push(this.heldMid.localToWorld(new THREE.Vector3(0, -0.26, 0)));
      if (this.motion?.props?.includes('barbell')) for (const s of [1, -1]) for (const y of [0.225, -0.225]) P.push(this.barPos.clone().add(new THREE.Vector3(s * 0.74, y, 0)));
    }
  }

  viewIdx = 0;
  view(name: 'default' | 'front' | 'side' | 'back' | 'top') {
    const c = this.motion?.camera ?? { az: 45, el: 10, dist: 3.2, target: [0, 0.9, 0] as V3 };
    const az = name === 'front' ? 0 : name === 'side' ? 90 : name === 'back' ? 180 : name === 'top' ? 30 : c.az;
    const el = name === 'top' ? 62 : name === 'default' ? c.el : 8;
    // frame the whole movement: fit every sampled body point (and the weights) into the free part of the view
    const n = new THREE.Vector3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), Math.cos(az * D2R) * Math.cos(el * D2R));
    const rt = new THREE.Vector3(Math.cos(az * D2R), 0, -Math.sin(az * D2R)), up = new THREE.Vector3().crossVectors(n, rt);
    const mid = new THREE.Vector3(), box = new THREE.Box3().setFromPoints(this.reach); box.getCenter(mid);
    const tv = Math.tan(this.camera.fov * D2R / 2) * 0.76, th = Math.tan(this.camera.fov * D2R / 2) * this.camera.aspect * 0.92;
    let r = 1.5, tgt = mid.clone();
    for (let k = 0; k < 4; k++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const d = this.reach.map(p => p.clone().sub(tgt));
      for (const q of d) { x0 = Math.min(x0, q.dot(rt)); x1 = Math.max(x1, q.dot(rt)); y0 = Math.min(y0, q.dot(up)); y1 = Math.max(y1, q.dot(up)); }
      tgt.addScaledVector(rt, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
      r = Math.max(2.1, ...this.reach.map(p => { const q = p.clone().sub(tgt); return q.dot(n) + Math.max(Math.abs(q.dot(rt)) / th, Math.abs(q.dot(up)) / tv); }));
    }
    this.controls.maxDistance = Math.max(7, r * 1.4);
    this.camera.position.copy(tgt).addScaledVector(n, r);
    this.controls.target.copy(tgt);
    this.controls.update();
  }

  paintMuscles() {
    const ex = EXERCISES.find(e => e.id === this.exerciseId);
    const on = this.showMuscles;
    this.rig.figure.setColors(new Set(on ? ex?.primary ?? [] : []), new Set(on ? ex?.secondary ?? [] : []));
  }

  buildProps(props: Prop[]) {
    const g = this.propsGroup; g.clear(); this.barbell = null; this.legSled = null; this.cable = null; this.dumbbells = []; this.heldMid = null; this.moving = []; this.cables = [];
    this.buildParts();
    for (const p of props) {
      if (p === 'cableBar') {
        const b = new THREE.Group(); b.add(cyl(0.014, 0.62, COL.metal, 'x', 0.3, 0.85)); for (const s of [1, -1]) { const t = cyl(0.021, 0.13, COL.plate, 'x'); t.position.x = s * 0.24; b.add(t); }
        b.traverse(o => { o.userData.held = true; }); g.add(b); this.barbell = b;
      } else if (p === 'kettlebell') {
        const b = new THREE.Group(), iron = mat(0x23262c, 0.55, 0.25);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.098, 32, 24), iron); ball.position.y = -0.165; const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 28), iron); foot.position.y = -0.255;
        const h = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 12, 28, Math.PI * 1.25), iron); h.rotation.z = -Math.PI * 0.125; h.position.y = -0.062;
        b.add(ball, foot, h); b.traverse(o => { o.castShadow = true; o.userData.held = true; }); g.add(b); this.heldMid = b; b.userData.hang = true;
      } else if (p === 'goblet') {
        const b = new THREE.Group(); b.add(cyl(0.016, 0.2, COL.metal, 'y', 0.3, 0.85));
        for (const k of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.075, 6), mat(0x1b1c1f, 0.5, 0.2)); w.position.y = k * 0.115; w.castShadow = true; b.add(w); }
        b.traverse(o => { o.userData.held = true; }); g.add(b); this.heldMid = b;
      } else if (p === 'barbell') {
        const b = new THREE.Group();
        b.add(cyl(0.014, 1.35, COL.metal, 'x', 0.3, 0.85));
        for (const s of [1, -1]) {
          const sl = cyl(0.024, 0.42, COL.metal, 'x', 0.3, 0.85); sl.position.x = s * 0.86; b.add(sl);
          let x = 0.70;
          for (const [R, L] of [[0.225, 0.045], [0.2, 0.036], [0.165, 0.032], [0.13, 0.028], [0.1, 0.024]]) {
            const pl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 56), mat(0x1b1c1f, 0.5, 0.25)); pl.rotation.z = Math.PI / 2; pl.position.x = s * x; pl.castShadow = true; b.add(pl);
            const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, R * 0.05, 8, 56), mat(0x1b1c1f, 0.5, 0.25)); lip.rotation.y = Math.PI / 2; lip.position.x = s * (x + L / 2); b.add(lip);
            if (R > 0.2) for (const [q, c] of [[0.93, 0x1b1c1f], [0.62, 0x3a3d44], [0.2, COL.metal]]) { const inner = new THREE.Mesh(new THREE.TorusGeometry(R * q, R * 0.045, 8, 56), mat(c, 0.5, 0.25)); inner.rotation.y = Math.PI / 2; inner.position.x = s * (x - L / 2); b.add(inner); }
            x += L + 0.006;
          }
          const col = cyl(0.034, 0.03, COL.metal, 'x'); col.position.x = s * (x + 0.02); b.add(col);
        }
        g.add(b); this.barbell = b;
      } else if (p === 'dumbbells' || p === 'dumbbellL') {
        for (let i = 0; i < (p === 'dumbbells' ? 2 : 1); i++) {
          const d = new THREE.Group(); d.add(cyl(0.015, 0.18, COL.metal, 'x', 0.3, 0.85));
          for (const k of [1, -1]) for (const [R, L] of [[0.052, 0.056], [0.045, 0.074]]) {
            const w = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 6), mat(0x1b1c1f, 0.5, 0.2)); w.rotation.z = Math.PI / 2; w.position.x = k * 0.107; w.castShadow = true; d.add(w);
          }
          d.traverse(o => { o.userData.held = true; }); g.add(d); this.dumbbells.push(d);
        }
      } else if (p === 'pullupBar') {
        const bar = cyl(0.018, 1.4, COL.metal, 'x'); bar.position.set(0, 2.35, 0); g.add(bar);
        for (const s of [1, -1]) { const post = box(0.06, 2.45, 0.06, COL.frame); post.position.set(s * 0.72, 1.225, 0); post.userData.faint = true; g.add(post); }
      } else if (p === 'bench') {
        const top = box(0.3, 0.07, 1.25, COL.wood); top.position.set(0, 0.415, 0.05); g.add(top);
        for (const z of [-0.45, 0.55]) { const leg = box(0.22, 0.38, 0.06, COL.frame); leg.position.set(0, 0.19, z); g.add(leg); }
        for (const s of [1, -1]) { const up = box(0.04, 1.1, 0.04, COL.frame); up.position.set(s * 0.5, 0.55, -0.25); up.userData.faint = true; g.add(up); }
      } else if (p === 'mat' || p === 'matX') {
        const m = box(p === 'mat' ? 0.72 : 2.3, 0.012, p === 'mat' ? 2.3 : 0.72, COL.mat, 0.95, 0); m.position.set(0, 0.006, p === 'mat' ? 0.08 : 0.06); g.add(m);
      } else if (p === 'dipBars') {
        for (const s of [1, -1]) {
          const bar = cyl(0.022, 0.9, COL.metal, 'z'); bar.position.set(s * 0.26, 1.15, 0); g.add(bar);
          for (const z of [-0.4, 0.4]) { const post = box(0.05, 1.15, 0.05, COL.frame); post.position.set(s * 0.26, 0.575, z); g.add(post); }
        }
      } else if (p === 'latMachine') {
        const seat = box(0.42, 0.08, 0.4, COL.wood); seat.position.set(0, 0.46, 0.02); g.add(seat);
        const pad = cyl(0.05, 0.5, COL.plate, 'x', 0.8, 0.1); pad.position.set(0, 0.72, 0.3); g.add(pad);
        const stem = box(0.04, 0.3, 0.04, COL.frame); stem.position.set(0, 0.58, 0.3); g.add(stem); const foot = box(0.04, 0.04, 0.3, COL.frame); foot.position.set(0, 0.45, 0.16); g.add(foot);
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
        const w = box(0.08, 2.2, 1.4, 0xb4bcc8); w.position.set(p === 'wallLeft' ? 0.62 : -0.62, 1.1, 0); g.add(w);
      } else if (p === 'wallFront') {
        const w = box(0.7, 1.5, 0.08, 0xb4bcc8); w.position.set(0.35, 0.75, 0.33);
        w.material = new THREE.MeshStandardMaterial({ color: 0x5b6b80, transparent: true, opacity: 0.28, roughness: 0.9 }); w.castShadow = false; g.add(w);
      } else if (p === 'doorway') {
        for (const s of [1, -1]) {
          const post = box(0.12, 2.15, 0.14, 0xa98566); post.position.set(s * 0.6, 1.075, 0.1); post.userData.faint = true; g.add(post);
          const wall = box(0.9, 2.5, 0.12, 0xb4bcc8); wall.position.set(s * 1.11, 1.25, 0.1); g.add(wall);
        }
        const lintel = box(1.32, 0.12, 0.14, 0xa98566); lintel.position.set(0, 2.2, 0.1); g.add(lintel);
      }
    }
  }

  /** benches, boxes, machines and cable towers described in the motion itself */
  private buildParts() {
    const g = this.propsGroup, T = { pad: COL.wood, frame: COL.frame, metal: COL.metal, plate: COL.plate, wall: 0xb4bcc8, box: 0xb98f63 };
    const put = (o: THREE.Object3D, at: V3) => { o.position.set(...at); g.add(o); return o; };
    for (const p of this.motion?.parts ?? []) {
      const c = T[p.col ?? 'pad'], m = p.b ? box(...p.b, c) : cyl(p.c![0], p.c![1], c, p.c![2], 0.6, 0.2), h = new THREE.Group(); h.add(m);
      if (p.rx) h.rotation.x = p.rx * D2R; if (p.rz) h.rotation.z = p.rz * D2R; put(h, p.at);
      if (p.on) { this.moving.push({ o: h, at: p.on, off: new THREE.Vector3(...p.at) }); h.traverse(o => { o.userData.held = true; }); }
    }
    const seen = new Set<string>();
    for (const c of this.motion?.cables ?? []) {
      const [x, y, z] = c.from, k = `${x},${z}`;
      if (!seen.has(k)) { // the tower stands just beyond the pulley, away from the figure
        seen.add(k); const n = new THREE.Vector2(x, z).normalize();
        const post = box(0.09, 2.25, 0.09, COL.frame); post.userData.faint = true; put(post, [x + n.x * 0.09, 1.125, z + n.y * 0.09]);
        put(box(0.42, 0.04, 0.42, COL.frame), [x + n.x * 0.09, 0.02, z + n.y * 0.09]);
      }
      const wheel = cyl(0.045, 0.025, COL.plate, Math.abs(x) > Math.abs(z) ? 'z' : 'x'); put(wheel, [x, y, z]);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 8), mat(0x3a4150, 0.6, 0.1)); w.userData.held = true; g.add(w);
      this.cables.push({ o: w, from: new THREE.Vector3(x, y, z), at: c.to });
    }
  }

  private where(a: Attach): THREE.Vector3 {
    const P = this.rig.figure.palms, v = new THREE.Vector3(), w = new THREE.Vector3();
    if (a === 'bar') return this.barPos.clone();
    if (a === 'L' || a === 'R') return P[a === 'L' ? 0 : 1].clone();
    if (a === 'hands') return P[0].clone().add(P[1]).multiplyScalar(0.5);
    this.rig.lLeg.end.getWorldPosition(v); return a === 'ankleL' ? v : v.add(this.rig.rLeg.end.getWorldPosition(w)).multiplyScalar(0.5);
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
    const F = R.figure;
    R.root.position.set(k.p[0], k.p[1] - ANKLE, k.p[2]);
    R.root.rotation.set(k.r[0] * D2R, k.r[1] * D2R, k.r[2] * D2R);
    R.spine.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.chest.rotation.set((k.spine[0] / 2) * D2R, (k.spine[1] / 2) * D2R, (k.spine[2] / 2) * D2R);
    R.neck.rotation.set(k.neck[0] * D2R, k.neck[1] * D2R, k.neck[2] * D2R);
    // gentle breathing (about 15 breaths a minute) so holds look alive
    const br = Math.sin(this.clock * Math.PI * 2 / 4);
    R.chest.rotation.x -= br * 0.8 * D2R;
    R.root.updateMatrixWorld(true);

    let bar = new THREE.Vector3(...k.bar);
    if (this.motion?.barAttach === 'back') bar = R.chest.localToWorld(R.lay.backBar.clone());
    if (this.motion?.barAttach === 'front') bar = R.chest.localToWorld(R.lay.frontBar.clone());
    const [shrug, wrist, pron] = k.ex, flat = this.motion?.palmsAt ?? 0;
    let err = 0;
    const gap = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const foot = [false, false], hands = [new THREE.Quaternion(), new THREE.Quaternion()];
    const leg = (L: LimbNodes, r: RLimb, i: number) => {
      gap[i].set(0, 0, 0); if (r.mode === 'fk') { applyFK(L, r); return; }
      const y = r.a[1]; foot[i] = r.hasEnd;
      // keyframes were authored for a 7 cm ankle height; this foot's ankle sits a little lower
      const tgt = new THREE.Vector3(r.a[0], y - ANKLE * (1 - THREE.MathUtils.smoothstep(Math.abs(y), 0.1, 0.2)), r.a[2]);
      err = Math.max(err, solveIK(L, tgt, r.pole, r.hasEnd ? r.end : null, F.dims)); gap[i].copy(SHORT);
    };
    const arm = (L: LimbNodes, r: RLimb, i: number) => {
      const H = this.hand;
      if (r.on) { // measured from the body: turn into a point in the room
        const n = r.on === 'chest' ? R.chest : R.root, p = n.localToWorld(new THREE.Vector3(...r.a)), d = new THREE.Vector3(...r.pole).applyQuaternion(n.getWorldQuaternion(new THREE.Quaternion()));
        r = { ...r, a: [p.x, p.y, p.z], pole: [d.x, d.y, d.z] };
      }
      const lift = !!r.on;
      this.scap[i].identity(); L.upper.position.copy(R.lay.sh[i]); L.upper.updateMatrixWorld(true);
      const fore = () => new THREE.Vector3(0, -1, 0).applyQuaternion(L.lower.getWorldQuaternion(new THREE.Quaternion()));
      const at = r.mode === 'ik' ? new THREE.Vector3(...r.a) : bar.clone().add(new THREE.Vector3(L.side * r.a[0], 0, 0));
      const held = r.mode === 'grip' || (r.mode === 'ik' && H.kind !== 'free');
      const orient = () => {
        if (held) {
          // fist round a bar: fingers square to the bar, palm facing the way an overhand grip faces
          const bx = H.kind === 'barZ' ? new THREE.Vector3(0, 0, -L.side) : new THREE.Vector3(1, 0, 0);
          const hd = fore(); hd.addScaledVector(bx, -hd.dot(bx)); if (hd.lengthSq() < 1e-4) hd.set(0, 1, 0); hd.normalize();
          return F.handOrientation(i, hd, H.kind === 'barZ' ? new THREE.Vector3(0, -1, 0).addScaledVector(new THREE.Vector3(L.side, 0, 0), -0.8) : new THREE.Vector3().crossVectors(bx, hd).multiplyScalar(H.under ? -1 : 1));
        }
        const q = F.naturalHand(i, L, pron);
        if (wrist) { const f = fore(), ax = f.clone().cross(F.palmDir(i, q)).normalize(); q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, wrist * D2R)); }
        if (r.mode === 'ik' && !lift) {
          const low = 1 - THREE.MathUtils.smoothstep(r.a[1] - flat, 0.09, flat ? 0.16 : 0.3);
          if (low > 0) { // palm flat on the floor, fingers pointing where the arm or body points
            const hd = fore(); hd.y = 0; const up = new THREE.Vector3(0, 1, 0).applyQuaternion(R.chest.getWorldQuaternion(new THREE.Quaternion())); up.y = 0;
            const prone = new THREE.Vector3(0, 0, 1).applyQuaternion(R.chest.getWorldQuaternion(new THREE.Quaternion())).y < 0.3;
            hd.multiplyScalar(0.6).add(up.multiplyScalar(!prone ? (hd.length() < 0.2 ? -0.5 : 0) : up.length() > 0.5 ? 1 : 0.2)).normalize(); hd.y = 0.24; // fingertips rest on the mat, not in it
            q.slerp(F.handOrientation(i, hd, new THREE.Vector3(0, -1, 0)), low);
          }
        }
        return q;
      };
      const solve = () => {
        if (r.mode === 'fk') { applyFK(L, r); L.upper.updateMatrixWorld(true); hands[i] = orient(); return 0; }
        let e = 0; const tgt = at.clone();
        for (let n = 0; n < 3; n++) {
          if (n) { if (!held && (lift || r.a[1] - flat > 0.12)) break; tgt.copy(at); if (held) tgt.sub(F.palmOffset(i).applyQuaternion(hands[i])); else tgt.y = Math.max(flat + 0.034, r.a[1] - 0.035); }
          e = solveIK(L, tgt, r.pole, null, F.dims); hands[i] = orient();
        }
        return e;
      };
      solve();
      // the shoulder blade follows the arm: 0.43 deg per degree at the shoulder joint, after the first 15 deg
      const d = new THREE.Vector3(0, -1, 0).applyQuaternion(L.upper.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(R.chest.getWorldQuaternion(new THREE.Quaternion()).invert());
      const el = Math.acos(THREE.MathUtils.clamp(-d.y, -1, 1)) / D2R, up = 0.301 * Math.max(0, el - 15);
      const back = THREE.MathUtils.clamp(-d.z, -0.3, 0.6) * 22; // drawn back when the elbow goes behind the body
      this.scap[i].setFromEuler(new THREE.Euler(0, -L.side * back * D2R, L.side * (up + shrug) * D2R));
      L.upper.position.copy(R.lay.sh[i]).sub(R.lay.sc[i]).applyQuaternion(this.scap[i]).add(R.lay.sc[i]);
      L.upper.updateMatrixWorld(true);
      SHORT.set(0, 0, 0); err = Math.max(err, solve()); gap[2 + i].copy(SHORT);
    };
    // when a hand or foot cannot quite reach, the whole body shifts toward it, as a person would
    for (let n = 0; n < 8; n++) {
      err = 0;
      leg(R.lLeg, k.ll, 0); leg(R.rLeg, k.rl, 1); R.root.updateMatrixWorld(true);
      arm(R.lArm, k.la, 0); arm(R.rArm, k.ra, 1);
      if (err < 0.003 || this.motion?.barAttach === 'back' || this.motion?.barAttach === 'front') break;
      const far = (a: THREE.Vector3, b: THREE.Vector3) => a.lengthSq() > 0 && b.lengthSq() > 0 ? a.clone().add(b).multiplyScalar(0.5) : a.clone().add(b);
      R.root.position.add(far(gap[0], gap[1])).add(far(gap[2], gap[3])); R.root.updateMatrixWorld(true);
    }
    R.root.updateMatrixWorld(true);

    const hangs = this.motion?.barAttach === 'hands';
    if (this.barbell && !hangs) {
      this.barbell.position.copy(bar);
      if (this.cable) {
        const pos = this.cable.geometry.attributes.position as THREE.BufferAttribute;
        pos.setXYZ(1, bar.x, bar.y + 0.02, bar.z); pos.needsUpdate = true;
      }
    }
    if (this.legSled) this.legSled.position.copy(bar);
    this.barPos.copy(bar);

    this.pump = work ? Math.sin(u * Math.PI) : 0;
    F.setGlow(0.05 + 0.3 * this.pump); // target muscles brighten while they work

    // ponytail: a damped spring that trails the head's motion
    const hq = R.neck.getWorldQuaternion(new THREE.Quaternion());
    const p = R.neck.localToWorld(new THREE.Vector3(0, 0.22, -0.08));
    const vel = p.clone().sub(this.ptPrev).divideScalar(Math.max(1e-3, this.lastDt)).clampLength(0, 3);
    this.ptPrev.copy(p);
    const rest = new THREE.Vector3(0, -1, -0.12).applyQuaternion(hq).add(new THREE.Vector3(0, -0.6, 0)).normalize();
    const kk = Math.min(1, this.lastDt * 7);
    this.ptDir.lerp(rest, kk).addScaledVector(vel, -0.12 * kk).normalize();
    const local = this.ptDir.clone().applyQuaternion(hq.clone().invert());
    local.z = Math.min(local.z, -0.05); local.y = Math.min(local.y, -0.6);
    // face down: the hair slides off to one side of the neck and hangs there
    const down = THREE.MathUtils.smoothstep(-new THREE.Vector3(0, 0, 1).applyQuaternion(hq).y, 0.3, 0.8);
    local.normalize().lerp(new THREE.Vector3(0.82, -0.42, 0.38), down).normalize(); // never swing into the neck
    const tail = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, -0.12).normalize(), local);
    // face up on the floor: the hair turns flat to one side instead of going under the head
    const lying = THREE.MathUtils.smoothstep(-new THREE.Vector3(0, 0, -1).applyQuaternion(hq).y, 0.35, 0.75);
    if (lying > 0) tail.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.58, 0)), lying);
    F.update(R, this.scap, hands, foot, tail);
    this.dumbbells.forEach((d, i) => { d.position.copy(F.palms[i]); d.quaternion.copy(F.palmQ[i]); });
    if (this.barbell && hangs) { bar = this.where('hands'); this.barbell.position.copy(bar); this.barbell.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), F.palms[0].clone().sub(F.palms[1]).normalize()); this.barPos.copy(bar); }
    if (this.heldMid) {
      const m = this.where('hands'); this.heldMid.position.copy(m);
      if (this.heldMid.userData.hang) { // a kettlebell hangs in line with the arms
        const d = m.clone().sub(R.lArm.upper.getWorldPosition(new THREE.Vector3()).add(R.rArm.upper.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5)).normalize();
        this.heldMid.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
      }
    }
    for (const p of this.moving) p.o.position.copy(this.where(p.at)).add(p.off);
    for (const c of this.cables) {
      const e = this.where(c.at), d = e.clone().sub(c.from), l = d.length();
      c.o.position.copy(c.from).addScaledVector(d, 0.5); c.o.scale.set(1, l, 1); c.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l));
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
    if (this.mode === '2d') this.draw2D();
    else { this.controls.update(); this.light(); this.renderer.render(this.scene, this.camera); }
    // keep it smooth on slower phones: drop resolution, then shadows' softness, if frames take too long
    if (dt > 0.034) this.slow++; else if (this.slow > 0) this.slow -= 0.5;
    if (this.slow > 45) {
      this.slow = 0; const pr = this.renderer.getPixelRatio();
      if (pr > 1) this.renderer.setPixelRatio(Math.max(1, pr - 0.35));
      else if (this.key.shadow.mapSize.x > 512) { this.key.shadow.mapSize.set(512, 512); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
    }
  }
  private light() {
    const d = this.camera.position.clone().sub(this.controls.target), a = Math.atan2(d.x, d.z), c = Math.cos(a), n = Math.sin(a), t = this.controls.target;
    this.key.position.set(t.x + 2.2 * c + 2.8 * n, 3.8, t.z + 2.8 * c - 2.2 * n); this.key.target.position.set(t.x, 0.6, t.z); this.key.target.updateMatrixWorld();
    this.rim.position.set(-2.6 * c - 2.4 * n, 2.4, -2.4 * c + 2.6 * n);
    this.scene.environmentRotation.set(0, a, 0);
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
    let idx = which === 'start' ? 0 : Math.floor(this.keys.length / 2);
    if (idx && this.keys.length === 4 && near(this.flats[0], this.flats[2])) idx = 1; // side-to-side movements: show one side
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
