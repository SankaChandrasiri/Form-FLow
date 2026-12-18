// Anatomical "écorché" figure: shaped muscle bellies with a fibre texture on a jointed skeleton.
// Target muscles are coloured by the player; everything else stays a muted rose-grey.
import * as THREE from 'three';
import type { MuscleId } from '../data/exercises';

export const DIM = {
  spineOff: 0.05, spineLen: 0.24, chestLen: 0.23, shoulderY: 0.2, shoulderX: 0.19,
  neckLen: 0.08, headR: 0.105, upperArm: 0.3, foreArm: 0.27, hand: 0.09,
  hipX: 0.1, hipY: -0.05, thigh: 0.44, shin: 0.43,
};

export const COL = {
  neutral: 0xdcc6c1, deep: 0xc2aaa5, tendon: 0xf1ebe4, head: 0xc6cbd2,
  primary: 0xf03a22, secondary: 0xff9b2f, shorts: 0x2147b5, shoe: 0x1f3fa8, sole: 0xf5f6f8,
};

type Side = 1 | -1;
export interface LimbNodes { upper: THREE.Object3D; lower: THREE.Object3D; end: THREE.Object3D; side: Side; arm: boolean }
export interface Rig {
  root: THREE.Object3D; spine: THREE.Object3D; chest: THREE.Object3D; neck: THREE.Object3D;
  lArm: LimbNodes; rArm: LimbNodes; lLeg: LimbNodes; rLeg: LimbNodes;
  muscles: { id: MuscleId | null; mesh: THREE.Mesh }[];
  clothes: THREE.Mesh[];
}

// ───────────── textures & materials ─────────────
let fibreTex: THREE.Texture | null = null;
function fibre(): THREE.Texture {
  if (fibreTex) return fibreTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 128);
  // fibres run along the muscle (texture v), so draw thin vertical streaks
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 256, w = 0.6 + Math.random() * 1.6, l = 180 + Math.random() * 60;
    g.fillStyle = `rgba(${Math.random() < 0.55 ? '255,255,255' : '150,150,150'},${0.1 + Math.random() * 0.18})`;
    g.fillRect(x, Math.random() * 20 - 10, w, l);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  fibreTex = t;
  return t;
}
function muscleMat(color = COL.neutral) {
  return new THREE.MeshPhysicalMaterial({ color, map: fibre(), bumpMap: fibre(), bumpScale: 0.35, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color(0xffd6cc) });
}
const shared = new Map<string, THREE.Material>();
function sm(key: string, make: () => THREE.Material) { if (!shared.has(key)) shared.set(key, make()); return shared.get(key)!; }
const deepMat = () => sm('deep', () => muscleMat(COL.deep));
const tendonMat = () => sm('tendon', () => new THREE.MeshStandardMaterial({ color: COL.tendon, roughness: 0.35, metalness: 0.0 }));
const headMat = () => sm('head', () => new THREE.MeshPhysicalMaterial({ color: COL.head, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 }));

// ───────────── shapes ─────────────
/** spindle-shaped muscle belly hanging down (-Y) from its origin */
function spindleGeo(len: number, r: number, bias = 0.5): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // shift the widest point toward `bias` (0 = top, 1 = bottom)
    const tt = bias === 0.5 ? t : Math.pow(t, Math.log(0.5) / Math.log(bias));
    const rr = r * Math.pow(Math.sin(Math.PI * tt), 0.75) + 0.0015;
    pts.push(new THREE.Vector2(rr, -t * len));
  }
  const g = new THREE.LatheGeometry(pts, 18);
  g.computeVertexNormals();
  return g;
}
function capsuleMesh(len: number, r: number, down: boolean, mat: THREE.Material, sx = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r * 0.6), 6, 16), mat);
  m.position.y = down ? -len / 2 : len / 2; m.scale.set(sx, 1, sz); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ball(r: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat); m.castShadow = true; return m;
}

interface MOpt { flat?: number; rx?: number; ry?: number; rz?: number; bias?: number; sx?: number }
function makeMuscler(list: Rig['muscles']) {
  return (node: THREE.Object3D, id: MuscleId | null, top: [number, number, number], len: number, r: number, o: MOpt = {}) => {
    const m = new THREE.Mesh(spindleGeo(len, r, o.bias ?? 0.5), muscleMat());
    m.position.set(...top);
    m.rotation.set((o.rx ?? 0) * Math.PI / 180, (o.ry ?? 0) * Math.PI / 180, (o.rz ?? 0) * Math.PI / 180);
    m.scale.set(o.sx ?? 1, 1, o.flat ?? 0.8);
    m.castShadow = true; m.receiveShadow = true;
    node.add(m); list.push({ id, mesh: m });
    return m;
  };
}
function blobber(list: Rig['muscles']) {
  return (node: THREE.Object3D, id: MuscleId | null, p: [number, number, number], s: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), muscleMat());
    m.position.set(...p); m.scale.set(...s); m.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
    m.castShadow = true; m.receiveShadow = true; node.add(m); list.push({ id, mesh: m });
    return m;
  };
}

// ───────────── limbs ─────────────
function buildLimb(parent: THREE.Object3D, at: [number, number, number], side: Side, arm: boolean, R: Rig): LimbNodes {
  const M = makeMuscler(R.muscles), B = blobber(R.muscles);
  const upper = new THREE.Object3D(); upper.position.set(...at); parent.add(upper);
  const L1 = arm ? DIM.upperArm : DIM.thigh, L2 = arm ? DIM.foreArm : DIM.shin;
  upper.add(capsuleMesh(L1, arm ? 0.04 : 0.062, true, deepMat()));
  const lower = new THREE.Object3D(); lower.position.y = -L1; upper.add(lower);
  lower.add(capsuleMesh(L2, arm ? 0.033 : 0.045, true, deepMat()));
  const joint = ball(arm ? 0.036 : 0.05, tendonMat()); lower.add(joint);
  const end = new THREE.Object3D(); end.position.y = -L2; lower.add(end);
  const s = side;

  if (arm) {
    // deltoid: three heads wrapping the shoulder
    M(upper, 'frontDelt', [0.008 * s, 0.035, 0.034], 0.17, 0.047, { rx: -14, flat: 0.75, bias: 0.35 });
    M(upper, 'sideDelt', [0.04 * s, 0.04, 0], 0.18, 0.052, { rz: 10 * s, flat: 0.85, bias: 0.35 });
    M(upper, 'rearDelt', [0.008 * s, 0.035, -0.034], 0.17, 0.047, { rx: 14, flat: 0.75, bias: 0.35 });
    // biceps (two heads) and triceps (long + lateral head)
    M(upper, 'biceps', [0.008 * s, -0.07, 0.032], 0.2, 0.04, { flat: 0.9, bias: 0.55 });
    M(upper, 'biceps', [-0.012 * s, -0.08, 0.026], 0.18, 0.026, { flat: 0.9, bias: 0.55 });
    M(upper, 'triceps', [-0.008 * s, -0.05, -0.035], 0.22, 0.042, { flat: 0.85, bias: 0.4 });
    M(upper, 'triceps', [0.022 * s, -0.04, -0.022], 0.17, 0.03, { flat: 0.85, bias: 0.35 });
    // forearm flexors / extensors
    M(lower, 'forearms', [-0.008 * s, -0.01, 0.018], 0.19, 0.032, { flat: 0.85, bias: 0.3 });
    M(lower, 'forearms', [0.018 * s, -0.01, -0.012], 0.19, 0.03, { flat: 0.85, bias: 0.3 });
    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.05, 6, 12), deepMat()); hand.scale.set(1.25, 1, 0.6); hand.position.y = -DIM.hand / 2; hand.castShadow = true; end.add(hand);
    const wrist = ball(0.026, tendonMat()); end.add(wrist);
  } else {
    // quadriceps: rectus femoris, vastus lateralis, vastus medialis
    M(upper, 'quads', [0, -0.05, 0.055], 0.34, 0.05, { flat: 0.75, bias: 0.45 });
    M(upper, 'quads', [0.045 * s, -0.06, 0.018], 0.34, 0.052, { flat: 0.8, bias: 0.55 });
    M(upper, 'quads', [-0.03 * s, -0.22, 0.035], 0.2, 0.046, { flat: 0.8, bias: 0.62 });
    // hamstrings: biceps femoris + semitendinosus
    M(upper, 'hamstrings', [0.022 * s, -0.04, -0.046], 0.34, 0.044, { flat: 0.8, bias: 0.45 });
    M(upper, 'hamstrings', [-0.022 * s, -0.04, -0.046], 0.34, 0.042, { flat: 0.8, bias: 0.45 });
    // adductors (inner thigh)
    M(upper, 'adductors', [-0.05 * s, -0.01, 0.0], 0.28, 0.045, { flat: 0.9, bias: 0.3, rz: 6 * s });
    // patella
    const pat = ball(0.03, tendonMat()); pat.position.set(0, -L1 + 0.01, 0.045); pat.scale.set(1, 1.2, 0.6); upper.add(pat);
    // calves: gastrocnemius (2 heads) + soleus; tibialis anterior stays neutral
    M(lower, 'calves', [0.022 * s, -0.02, -0.034], 0.2, 0.04, { flat: 0.85, bias: 0.4 });
    M(lower, 'calves', [-0.022 * s, -0.02, -0.034], 0.21, 0.042, { flat: 0.85, bias: 0.4 });
    M(lower, 'calves', [0, -0.12, -0.028], 0.22, 0.038, { flat: 0.8, bias: 0.5 });
    M(lower, null, [0.022 * s, -0.04, 0.028], 0.3, 0.026, { flat: 0.8, bias: 0.35 });
    const ach = capsuleMesh(0.12, 0.011, true, tendonMat()); ach.position.set(0, -0.32, -0.03); lower.add(ach);
    // shoe
    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 14), sm('shoe', () => new THREE.MeshStandardMaterial({ color: COL.shoe, roughness: 0.55 })));
    upperShoe.rotation.x = Math.PI / 2; upperShoe.scale.set(1.05, 1, 0.75); upperShoe.position.set(0, -0.03, 0.06); upperShoe.castShadow = true; end.add(upperShoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.27), sm('sole', () => new THREE.MeshStandardMaterial({ color: COL.sole, roughness: 0.6 })));
    sole.position.set(0, -0.063, 0.062); sole.castShadow = true; end.add(sole);
    const ankle = ball(0.034, tendonMat()); end.add(ankle);
    // shorts leg
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.09, 0.12, 20, 1, true), shortsMat());
    leg.position.y = -0.04; leg.castShadow = true; upper.add(leg); R.clothes.push(leg);
  }
  B(upper, null, [0, 0, 0], arm ? [0.045, 0.045, 0.045] : [0.07, 0.07, 0.07]);
  return { upper, lower, end, side, arm };
}

function shortsMat() {
  return sm('shorts', () => new THREE.MeshStandardMaterial({ color: COL.shorts, roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 1 })) as THREE.MeshStandardMaterial;
}

export function buildRig(scene: THREE.Scene): Rig {
  const R = { muscles: [], clothes: [] } as unknown as Rig;
  const M = makeMuscler(R.muscles), B = blobber(R.muscles);
  const root = new THREE.Object3D(); scene.add(root);
  const pelvis = ball(1, deepMat()); pelvis.scale.set(0.15, 0.1, 0.1); root.add(pelvis);
  const spine = new THREE.Object3D(); spine.position.y = DIM.spineOff; root.add(spine);
  spine.add(capsuleMesh(DIM.spineLen, 0.115, false, deepMat(), 1.05, 0.72));
  const chest = new THREE.Object3D(); chest.position.y = DIM.spineLen; spine.add(chest);
  chest.add(capsuleMesh(DIM.chestLen + 0.03, 0.14, false, deepMat(), 1.15, 0.66));
  const neck = new THREE.Object3D(); neck.position.y = DIM.chestLen; chest.add(neck);
  neck.add(capsuleMesh(DIM.neckLen + 0.05, 0.042, false, deepMat()));
  const head = ball(DIM.headR, headMat()); head.position.y = DIM.neckLen + DIM.headR * 0.95; head.scale.set(0.88, 1.16, 1.0); neck.add(head);

  for (const s of [1, -1] as Side[]) {
    // chest: pectoralis major as a broad fan
    B(chest, 'chest', [0.07 * s, 0.155, 0.075], [0.085, 0.065, 0.04], [8, 0, -12 * s]);
    B(chest, 'chest', [0.06 * s, 0.12, 0.08], [0.07, 0.04, 0.032], [0, 0, 8 * s]);
    // serratus (neutral) and obliques
    B(chest, null, [0.12 * s, 0.07, 0.045], [0.03, 0.05, 0.03]);
    M(spine, 'obliques', [0.1 * s, 0.24, 0.035], 0.24, 0.04, { rz: 8 * s, flat: 0.8 });
    // back: lats, rhomboids / mid traps, upper traps, erectors
    M(chest, 'lats', [0.13 * s, 0.17, -0.05], 0.3, 0.055, { rz: -14 * s, flat: 0.55, bias: 0.35 });
    B(chest, 'upperBack', [0.05 * s, 0.16, -0.08], [0.05, 0.07, 0.028], [0, 0, 12 * s]);
    M(chest, 'traps', [0.0, 0.31, -0.035], 0.22, 0.034, { rz: 68 * s, flat: 0.8, bias: 0.4 });
    M(spine, 'lowerBack', [0.036 * s, 0.24, -0.07], 0.27, 0.032, { flat: 0.8 });
    // glutes and hip flexors
    B(root, 'glutes', [0.07 * s, -0.035, -0.07], [0.085, 0.09, 0.06]);
    B(root, 'glutes', [0.11 * s, 0.0, -0.03], [0.045, 0.06, 0.04]);
    B(root, 'hipFlexors', [0.075 * s, -0.035, 0.07], [0.04, 0.055, 0.03], [0, 0, -15 * s]);
  }
  // rectus abdominis: six blocks
  for (const y of [0.04, 0.11, 0.18]) for (const s of [1, -1]) B(spine, 'abs', [0.03 * s, y, 0.078], [0.029, 0.03, 0.016]);
  B(spine, 'abs', [0, 0.25, 0.07], [0.055, 0.03, 0.02]);

  // shorts body
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.172, 0.16, 26, 1, true), shortsMat());
  sh.scale.set(1, 1, 0.74); sh.position.y = -0.02; sh.castShadow = true; root.add(sh); R.clothes.push(sh);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.012, 8, 30), sm('band', () => new THREE.MeshStandardMaterial({ color: 0x173580, roughness: 0.6, transparent: true })));
  band.rotation.x = Math.PI / 2; band.scale.set(1, 0.74, 1); band.position.y = 0.06; root.add(band); R.clothes.push(band);

  R.root = root; R.spine = spine; R.chest = chest; R.neck = neck;
  R.lArm = buildLimb(chest, [DIM.shoulderX, DIM.shoulderY, 0], 1, true, R);
  R.rArm = buildLimb(chest, [-DIM.shoulderX, DIM.shoulderY, 0], -1, true, R);
  R.lLeg = buildLimb(root, [DIM.hipX, DIM.hipY, 0], 1, false, R);
  R.rLeg = buildLimb(root, [-DIM.hipX, DIM.hipY, 0], -1, false, R);
  return R;
}

/** Colour every muscle by role; make shorts see-through when they would hide a target muscle. */
export function paint(R: Rig, prim: Set<string>, sec: Set<string>, on: boolean, clothes: boolean) {
  for (const { id, mesh } of R.muscles) {
    const m = mesh.material as THREE.MeshPhysicalMaterial;
    const role = !on || !id ? 0 : prim.has(id) ? 2 : sec.has(id) ? 1 : 0;
    m.color.setHex(role === 2 ? COL.primary : role === 1 ? COL.secondary : COL.neutral);
    m.emissive.setHex(0); mesh.userData.role = role;
  }
  const hidden = ['glutes', 'hipFlexors', 'adductors'].some(x => prim.has(x) || sec.has(x));
  for (const c of R.clothes) {
    c.visible = clothes;
    const mm = c.material as THREE.MeshStandardMaterial;
    mm.opacity = on && hidden ? 0.28 : 1; mm.depthWrite = !(on && hidden);
  }
}
