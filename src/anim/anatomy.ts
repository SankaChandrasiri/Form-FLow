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
  neutral: 0xeceaea, deep: 0xd9d6d6, tendon: 0xfbfbfb, head: 0xe9e8e8,
  primary: 0xe0552e, secondary: 0xf2c4ae, shorts: 0x2147b5, shoe: 0x1f3fa8, sole: 0xf5f6f8,
};

type Side = 1 | -1;
export interface LimbNodes { upper: THREE.Object3D; lower: THREE.Object3D; end: THREE.Object3D; side: Side; arm: boolean }
export type Sex = 'male' | 'female';
export interface Rig {
  sex: Sex;
  ponytail?: THREE.Object3D;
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
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  // fibres run along the muscle (texture v): many fine grey lines, like an anatomy render
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256, w = 0.35 + Math.random() * 0.9;
    g.fillStyle = `rgba(120,120,128,${0.05 + Math.random() * 0.13})`;
    g.fillRect(x, -10, w, 150);
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(Math.random() * 256, -10, 0.8, 150); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1); // finer, denser fibres
  t.colorSpace = THREE.SRGBColorSpace;
  fibreTex = t;
  return t;
}
function muscleMat(color = COL.neutral) {
  const m = new THREE.MeshPhysicalMaterial({ color, map: fibre(), bumpMap: fibre(), bumpScale: 0.12, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.15, sheenColor: new THREE.Color(0xffffff) });
  // blend the two ends of each muscle into cream tendon colour (per-vertex "tendon" weight)
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float tendon;\nvarying float vTendon;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTendon = tendon;');
    sh.fragmentShader = 'varying float vTendon;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.97, 0.97), clamp(vTendon, 0.0, 1.0));');
  };
  return m;
}
const shared = new Map<string, THREE.Material>();
function sm(key: string, make: () => THREE.Material) { if (!shared.has(key)) shared.set(key, make()); return shared.get(key)!; }
const deepMat = () => sm('deep', () => muscleMat(COL.deep));
const tendonMat = () => sm('tendon', () => new THREE.MeshStandardMaterial({ color: COL.tendon, roughness: 0.35, metalness: 0.0 }));
const headMat = () => sm('head', () => new THREE.MeshPhysicalMaterial({ color: COL.head, map: fibre(), roughness: 0.6, clearcoat: 0.1 }));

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
  // LatheGeometry expects the profile from bottom to top; reversed order flips the faces inward
  pts.reverse();
  const g = new THREE.LatheGeometry(pts, 20);
  g.computeVertexNormals();
  // tendon weight: 1 at the very ends, fading to 0 within ~14% of the length
  const pos = g.attributes.position, tw = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const t = -pos.getY(i) / len;
    tw[i] = Math.max(1 - THREE.MathUtils.smoothstep(t, 0.0, 0.14), THREE.MathUtils.smoothstep(t, 0.86, 1.0));
  }
  g.setAttribute('tendon', new THREE.BufferAttribute(tw, 1));
  return g;
}
function zeroTendon<G extends THREE.BufferGeometry>(g: G): G {
  g.setAttribute('tendon', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g;
}
function capsuleMesh(len: number, r: number, down: boolean, mat: THREE.Material, sx = 1, sz = 1) {
  const m = new THREE.Mesh(zeroTendon(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r * 0.6), 6, 16)), mat);
  m.position.y = down ? -len / 2 : len / 2; m.scale.set(sx, 1, sz); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ball(r: number, mat: THREE.Material) {
  const m = new THREE.Mesh(zeroTendon(new THREE.SphereGeometry(r, 18, 14)), mat); m.castShadow = true; return m;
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
    const sg = new THREE.SphereGeometry(1, 20, 14);
    sg.setAttribute('tendon', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count), 1));
    const m = new THREE.Mesh(sg, muscleMat());
    m.position.set(...p); m.scale.set(...s); m.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
    m.castShadow = true; m.receiveShadow = true; node.add(m); list.push({ id, mesh: m });
    return m;
  };
}

// ───────────── limbs ─────────────
function buildLimb(parent: THREE.Object3D, at: [number, number, number], side: Side, arm: boolean, R: Rig): LimbNodes {
  const k = R.sex === 'female' ? (arm ? 0.84 : 0.9) : 1; // female: ~30% less muscle volume → radius ×0.84 (arms), legs a little fuller
  const M0 = makeMuscler(R.muscles), B = blobber(R.muscles);
  const M: typeof M0 = (node, id, top, len, r, o = {}) => M0(node, id, top, len, r * k, o);
  const upper = new THREE.Object3D(); upper.position.set(...at); parent.add(upper);
  const L1 = arm ? DIM.upperArm : DIM.thigh, L2 = arm ? DIM.foreArm : DIM.shin;
  upper.add(capsuleMesh(L1, arm ? 0.046 : 0.064, true, deepMat()));
  const lower = new THREE.Object3D(); lower.position.y = -L1; upper.add(lower);
  lower.add(capsuleMesh(L2, arm ? 0.037 : 0.05, true, deepMat()));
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
    M(lower, 'forearms', [0.028 * s, 0.03, 0.004], 0.17, 0.026, { flat: 0.85, bias: 0.25, rz: -4 * s }); // brachioradialis
    M(upper, null, [0.0, -0.17, 0.01 * s], 0.12, 0.02, { flat: 0.9 }); // brachialis peeking out
    const hand = new THREE.Mesh(zeroTendon(new THREE.CapsuleGeometry(0.028, 0.05, 6, 12)), deepMat()); hand.scale.set(1.25, 1, 0.6); hand.position.y = -DIM.hand / 2; hand.castShadow = true; end.add(hand);
    const wrist = ball(0.026, tendonMat()); end.add(wrist);
  } else {
    // quadriceps: rectus femoris, vastus lateralis, vastus medialis
    M(upper, 'quads', [0, -0.04, 0.062], 0.36, 0.058, { flat: 0.85, bias: 0.45 });
    M(upper, 'quads', [0.05 * s, -0.05, 0.026], 0.36, 0.058, { flat: 0.85, bias: 0.55 });
    M(upper, 'quads', [-0.034 * s, -0.2, 0.042], 0.22, 0.05, { flat: 0.85, bias: 0.62 });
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
    // bare foot: arch, heel and toes in the muscle-model style
    const footTop = new THREE.Mesh(zeroTendon(new THREE.CapsuleGeometry(0.036, 0.15, 6, 14)), muscleMat()); footTop.rotation.x = Math.PI / 2;
    footTop.scale.set(1.15, 1, 0.62); footTop.position.set(0, -0.045, 0.055); footTop.castShadow = true; end.add(footTop); R.muscles.push({ id: null, mesh: footTop });
    const heel = ball(0.034, tendonMat()); heel.position.set(0, -0.045, -0.03); end.add(heel);
    for (let t = 0; t < 5; t++) { const toe = ball(0.011 - t * 0.001, tendonMat()); toe.position.set((0.03 - t * 0.014) * s, -0.06, 0.155 - t * 0.006); toe.scale.set(1, 0.8, 1.6); end.add(toe); }
    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 14), sm('shoe', () => new THREE.MeshStandardMaterial({ color: COL.shoe, roughness: 0.55 })));
    upperShoe.rotation.x = Math.PI / 2; upperShoe.scale.set(1.05, 1, 0.75); upperShoe.position.set(0, -0.03, 0.06); upperShoe.castShadow = true; upperShoe.userData.covers = []; end.add(upperShoe); R.clothes.push(upperShoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.27), sm('sole', () => new THREE.MeshStandardMaterial({ color: COL.sole, roughness: 0.6 })));
    sole.position.set(0, -0.063, 0.062); sole.castShadow = true; sole.userData.covers = []; end.add(sole); R.clothes.push(sole);
    const ankle = ball(0.034, tendonMat()); end.add(ankle);
    // shorts leg
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.09, 0.12, 20, 1, true), shortsMat());
    leg.position.y = -0.04; leg.castShadow = true; leg.userData.covers = HIP; upper.add(leg); R.clothes.push(leg);
  }
  B(upper, null, [0, 0, 0], arm ? [0.045, 0.045, 0.045] : [0.07, 0.07, 0.07]);
  return { upper, lower, end, side, arm };
}

const HIP = ['glutes', 'hipFlexors', 'adductors'];
function shortsMat() {
  return sm('shorts', () => new THREE.MeshStandardMaterial({ color: COL.shorts, roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 1 })) as THREE.MeshStandardMaterial;
}

export function buildRig(scene: THREE.Scene, sex: Sex = 'male'): Rig {
  const F = sex === 'female';
  const R = { muscles: [], clothes: [], sex } as unknown as Rig;
  const M = makeMuscler(R.muscles), B = blobber(R.muscles);
  const root = new THREE.Object3D(); scene.add(root);
  const pelvis = ball(1, deepMat()); pelvis.scale.set(F ? 0.165 : 0.15, F ? 0.105 : 0.1, F ? 0.11 : 0.1); root.add(pelvis);
  const spine = new THREE.Object3D(); spine.position.y = DIM.spineOff; root.add(spine);
  spine.add(capsuleMesh(DIM.spineLen, 0.115, false, deepMat(), F ? 0.94 : 1.05, 0.72));
  const chest = new THREE.Object3D(); chest.position.y = DIM.spineLen; spine.add(chest);
  chest.add(capsuleMesh(DIM.chestLen + 0.03, 0.14, false, deepMat(), F ? 1.03 : 1.15, 0.66));
  const neck = new THREE.Object3D(); neck.position.y = DIM.chestLen; chest.add(neck);
  neck.add(capsuleMesh(DIM.neckLen + 0.05, F ? 0.037 : 0.042, false, deepMat()));
  const headY = DIM.neckLen + DIM.headR * 0.95;
  const head = ball(DIM.headR, headMat()); head.position.y = headY; head.scale.set(F ? 0.85 : 0.88, F ? 1.12 : 1.16, 1.0); neck.add(head);
  // face: brow ridge, nose, cheekbones, jaw and chin so the head reads as anatomical, not a mannequin
  {
    const face = new THREE.Object3D(); face.position.y = headY; neck.add(face);
    const fb = (p: [number, number, number], sc: [number, number, number], rx = 0) => { const m = ball(1, headMat()); m.position.set(...p); m.scale.set(...sc); m.rotation.x = rx; face.add(m); };
    fb([0, 0.03, 0.075], [0.07, 0.016, 0.03]);                     // brow ridge
    fb([0, -0.005, 0.094], [0.014, 0.035, 0.018], 0.25);           // nose
    for (const s of [1, -1]) { fb([0.042 * s, -0.012, 0.07], [0.024, 0.02, 0.02]); fb([0.05 * s, -0.06, 0.035], [0.022, 0.04, 0.04], 0.3); } // cheekbones, jaw
    fb([0, -0.09, 0.07], [0.026, 0.02, 0.022]);                     // chin
    fb([0, -0.045, 0.085], [0.024, 0.008, 0.012]);                  // lips
  }
  for (const s of [1, -1] as Side[]) {
    // sternocleidomastoid: from behind the ear to the collarbone
    M(neck, null, [0.035 * s, 0.11, 0.0], 0.13, 0.014, { rx: -28, rz: 12 * s, flat: 1 });
  }
  if (F) {
    // hair cap and a ponytail that swings with the movement (driven by the player)
    const hairMat = sm('hair', () => new THREE.MeshStandardMaterial({ color: 0x3b2c26, roughness: 0.5 }));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(DIM.headR * 1.04, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    cap.position.set(0, headY + 0.008, -0.018); cap.rotation.x = -1.0; cap.scale.set(0.9, 1.12, 1.05); cap.castShadow = true; neck.add(cap);
    const pt = new THREE.Object3D(); pt.position.set(0, headY + 0.05, -0.09); neck.add(pt);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.007, 8, 16), sm('tie', () => new THREE.MeshStandardMaterial({ color: COL.shorts, roughness: 0.5 })));
    tie.rotation.x = Math.PI / 2; pt.add(tie);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.17, 6, 12), hairMat);
    tail.position.y = -0.1; tail.scale.set(1, 1, 0.8); tail.castShadow = true; pt.add(tail);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 12), hairMat); tip.position.y = -0.22; tip.rotation.x = Math.PI; pt.add(tip);
    R.ponytail = pt;
  }

  for (const s of [1, -1] as Side[]) {
    // chest: pectoralis major as a broad fan (smaller under a sports top on the female figure)
    B(chest, 'chest', [0.07 * s, 0.155, 0.075], F ? [0.072, 0.055, 0.034] : [0.085, 0.065, 0.04], [8, 0, -12 * s]);
    B(chest, 'chest', [0.06 * s, 0.12, 0.08], F ? [0.058, 0.034, 0.028] : [0.07, 0.04, 0.032], [0, 0, 8 * s]);
    // serratus anterior: three finger-like slips under the pec
    for (let j = 0; j < 3; j++) B(chest, null, [0.122 * s, 0.1 - j * 0.032, 0.05 - j * 0.004], [0.022, 0.014, 0.022], [0, 0, -25 * s]);
    M(spine, 'obliques', [0.1 * s, 0.24, 0.035], 0.24, F ? 0.036 : 0.04, { rz: 8 * s, flat: 0.8 });
    // back: lats, rhomboids / mid traps, infraspinatus, upper traps, erectors
    M(chest, 'lats', [0.13 * s, 0.17, -0.05], 0.3, F ? 0.048 : 0.055, { rz: -14 * s, flat: 0.55, bias: 0.35 });
    B(chest, 'upperBack', [0.05 * s, 0.16, -0.08], [0.05, 0.07, 0.028], [0, 0, 12 * s]);
    B(chest, 'upperBack', [0.1 * s, 0.15, -0.078], [0.045, 0.05, 0.022], [0, 0, -20 * s]);
    M(chest, 'traps', [0.0, 0.31, -0.035], 0.22, F ? 0.029 : 0.034, { rz: 68 * s, flat: 0.8, bias: 0.4 });
    M(spine, 'lowerBack', [0.036 * s, 0.24, -0.07], 0.27, 0.032, { flat: 0.8 });
    // glutes (fuller on the female figure) and hip flexors
    B(root, 'glutes', [0.07 * s, -0.035, -0.07], F ? [0.092, 0.095, 0.066] : [0.085, 0.09, 0.06]);
    B(root, 'glutes', [0.11 * s, 0.0, -0.03], F ? [0.05, 0.065, 0.045] : [0.045, 0.06, 0.04]);
    B(root, 'hipFlexors', [0.075 * s, -0.035, 0.07], [0.04, 0.055, 0.03], [0, 0, -15 * s]);
  }
  // rectus abdominis: six blocks
  for (const y of [0.04, 0.11, 0.18]) for (const s of [1, -1]) B(spine, 'abs', [0.03 * s, y, 0.078], [0.029, 0.03, F ? 0.012 : 0.016]);
  B(spine, 'abs', [0, 0.25, 0.07], [0.055, 0.03, 0.02]);

  // shorts body
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(F ? 0.165 : 0.16, F ? 0.18 : 0.172, F ? 0.13 : 0.16, 26, 1, true), shortsMat());
  sh.scale.set(1, 1, 0.74); sh.position.y = F ? -0.01 : -0.02; sh.castShadow = true; sh.userData.covers = HIP; root.add(sh); R.clothes.push(sh);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.012, 8, 30), sm('band', () => new THREE.MeshStandardMaterial({ color: 0x173580, roughness: 0.6, transparent: true })));
  band.rotation.x = Math.PI / 2; band.scale.set(F ? 1.05 : 1, 0.74, 1); band.position.y = 0.06; band.userData.covers = HIP; root.add(band); R.clothes.push(band);
  if (F) {
    // sports top: band + two shaped cups + straps
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.148, 0.075, 26, 1, true), shortsMat());
    top.scale.set(1.04, 1, 0.72); top.position.y = 0.13; top.castShadow = true; top.userData.covers = ['chest']; chest.add(top); R.clothes.push(top);
    for (const s of [1, -1]) {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), shortsMat());
      cup.scale.set(0.06, 0.046, 0.034); cup.position.set(0.06 * s, 0.142, 0.08); cup.castShadow = true; cup.userData.covers = ['chest']; chest.add(cup); R.clothes.push(cup);
      const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.12, 4, 8), shortsMat());
      strap.position.set(0.085 * s, 0.215, 0.0); strap.rotation.x = Math.PI / 2; strap.scale.set(1.6, 1, 1); strap.userData.covers = ['chest']; chest.add(strap); R.clothes.push(strap);
    }
  }

  R.root = root; R.spine = spine; R.chest = chest; R.neck = neck;
  const sx = F ? 0.169 : DIM.shoulderX; // ~11% narrower shoulders (CDC body measurements)
  R.lArm = buildLimb(chest, [sx, DIM.shoulderY, 0], 1, true, R);
  R.rArm = buildLimb(chest, [-sx, DIM.shoulderY, 0], -1, true, R);
  const hx = F ? 0.106 : DIM.hipX;
  R.lLeg = buildLimb(root, [hx, DIM.hipY, 0], 1, false, R);
  R.rLeg = buildLimb(root, [-hx, DIM.hipY, 0], -1, false, R);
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
  // each garment turns see-through when it would hide a muscle the exercise targets
  const mats = new Map<THREE.Material, boolean>();
  for (const c of R.clothes) {
    c.visible = clothes;
    const covers = (c.userData.covers as string[] | undefined) ?? [];
    const hit = on && covers.some(x => prim.has(x) || sec.has(x));
    mats.set(c.material as THREE.Material, (mats.get(c.material as THREE.Material) ?? false) || hit);
  }
  for (const c of R.clothes) {
    // shared materials: give a garment its own copy when its see-through state differs
    const covers = (c.userData.covers as string[] | undefined) ?? [];
    const hit = on && covers.some(x => prim.has(x) || sec.has(x));
    let mm = c.material as THREE.MeshStandardMaterial;
    if (!c.userData.ownMat) { mm = mm.clone(); c.material = mm; c.userData.ownMat = true; }
    mm.transparent = true; mm.opacity = hit ? 0.28 : 1; mm.depthWrite = !hit;
  }
  void mats;
}
