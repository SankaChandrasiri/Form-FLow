// Anatomical figure: real muscle and bone meshes (BodyParts3D) posed on the GPU.
//
// The keyframed rig (a tree of plain nodes) says where every bone should point. This module turns that
// into joint rotations and sends them to a vertex shader, which applies each joint as a *partial*
// rotation about its real joint centre (weight 0..1 per vertex). Unlike ordinary skinning this does not
// collapse at bent knees, hips and shoulders. Muscles thicken as they shorten (constant volume).
//
// Data files figure/male.json and figure/female.json are built by tools/figure (see docs/FIGURE.md).
import * as THREE from 'three';
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js';
import maleData from './figure/male.json';
import femaleData from './figure/female.json';

export type Side = 1 | -1;
export type Sex = 'male' | 'female';
export interface LimbNodes { upper: THREE.Object3D; lower: THREE.Object3D; end: THREE.Object3D; side: Side; arm: boolean }

interface Enc { t: string; n: number; c: number; b: string }
interface JointSet { hip: number[]; knee: number[]; ankle: number[]; sh: number[]; el: number[]; wr: number[]; sc: number[]; pn: number[]; hd: number[]; fy: number }
interface Data {
  groups: string[]; lo: number[]; hi: number[]; us: number[]; pos: Enc; nor: Enc; uv: Enc; w: Enc; misc: Enc; bul: Enc; idx: Enc;
  hands: { start: number; n: number; pos: Enc; nor: Enc }[];
  mus: { k: number; g: number; p: number[][]; w: number[][] }[];
  j: { left: JointSet; right: JointSet }; sp: [string, number[]][];
}

/** drawn size relative to the source body, so leg length matches the motion keyframes */
const S = 1.13;
const N_OPS = 48, N_MUS = 112;
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

function decode(e: Enc): ArrayBufferView & { length: number;[i: number]: number } {
  const raw = Uint8Array.from(atob(e.b), c => c.charCodeAt(0));
  const pl = inflateSync(raw), n = e.n * e.c, size = +e.t[2];
  const out = size === 1 ? new Uint8Array(n) : size === 2 ? new Uint16Array(n) : new Uint32Array(n);
  // byte planes → channel-major deltas → interleaved values
  for (let c = 0; c < e.c; c++) {
    let acc = 0;
    for (let i = 0; i < e.n; i++) {
      const s = c * e.n + i; let d = 0;
      for (let b = 0; b < size; b++) d += pl[b * n + s] * 2 ** (8 * b);
      acc += d; out[i * e.c + c] = acc; acc = out[i * e.c + c];
    }
  }
  if (e.t[1] === 'i') return size === 1 ? new Int8Array(out.buffer) : new Int16Array(out.buffer);
  return out as any;
}

export const DEFORM_PARS = /* glsl */`
attribute vec4 wA; attribute vec4 wB; attribute vec4 misc; attribute vec4 bul;
uniform vec3 uRv[${N_OPS}]; uniform vec3 uPv[${N_OPS}]; uniform vec4 uMus[${N_MUS / 4}];
uniform float uFloor; uniform vec3 uIns[2]; uniform vec3 uLo; uniform vec3 uHi; uniform vec3 uC; uniform vec3 uP; uniform mat3 uR;
void ffRot(inout vec3 p, inout vec3 n, vec3 rv, vec3 c, float w) {
  float a = length(rv) * w; if (a < 1e-4) return;
  vec3 k = normalize(rv); float s = sin(a), o = 1. - cos(a);
  vec3 q = p - c;
  p = c + q + cross(k, q) * s + cross(k, cross(k, q)) * o;
  n = n + cross(k, n) * s + cross(k, cross(k, n)) * o;
}
void ffDeform(inout vec3 p, inout vec3 n) {
  p = mix(uLo, uHi, p);
  int m = int(misc.z + .5);
  if (m < ${N_MUS}) { vec4 q = uMus[m / 4]; int r = m - (m / 4) * 4; float g = r == 0 ? q.x : r == 1 ? q.y : r == 2 ? q.z : q.w; p += bul.xyz * .1 * g; }
  int kd = int(misc.x + .5), o = kd * 8;
  ffRot(p, n, uRv[o], uPv[o], wA.x);
  if (kd < 4) { ffRot(p, n, uRv[o+1], uPv[o+1], wA.y); ffRot(p, n, uRv[o+2], uPv[o+2], wA.z); }
  else if (wA.z > .003) { // chest and back sheets: stretched in a straight line toward where they join the arm bone
    float w = wA.z; vec3 q = mix(kd == 4 ? uIns[0] : uIns[1], p, w * w), q0 = q, d = n;
    ffRot(q, d, uRv[o+1], uPv[o+1], .35); ffRot(q, d, uRv[o+2], uPv[o+2], 1.);
    vec3 e = p; ffRot(e, n, uRv[o+2], uPv[o+2], w * .8); p += (q - q0) * w;
  }
  ffRot(p, n, uRv[o+3], uPv[o+3], wA.w);
  ffRot(p, n, uRv[o+4], uPv[o+4], wB.x); ffRot(p, n, uRv[o+5], uPv[o+5], wB.y); ffRot(p, n, uRv[o+6], uPv[o+6], wB.z); ffRot(p, n, uRv[o+7], uPv[o+7], wB.w);
  p = uP + uR * (p - uC) * ${S.toFixed(3)}; n = uR * n;
  if (p.y < .05) p.y = uFloor + .005 * log(1. + exp((p.y - uFloor) / .005)); // the body presses on the floor or mat, never through it
}
`;

export interface HandSpec {
  /** bar = gripping something along X or Z; flat = palm on floor when low; free = relaxed */
  kind: 'barX' | 'barZ' | 'free';
  /** forearm turn from palm-forward, degrees (0 = supinated, 90 = palm to thigh, 160 = palm back) */
  pron: number;
  curl: number;
  under?: boolean;
}

export class Figure {
  mesh: THREE.Mesh;
  data: Data;
  dims: { upperArm: number; foreArm: number; thigh: number; shin: number };
  groups: string[];
  roles: number[];
  /** world transform of each palm centre and its thumb axis, for hand-held weights */
  palms = [new THREE.Vector3(), new THREE.Vector3()];
  palmQ = [new THREE.Quaternion(), new THREE.Quaternion()];
  handQ = [new THREE.Quaternion(), new THREE.Quaternion()];
  readonly triangles: number;
  private u: Record<string, { value: any }>;
  get uniforms() { return this.u; }
  private C: THREE.Vector3;
  private J: { left: JointSet; right: JointSet };
  private piv: THREE.Vector3[] = [];
  private rv: THREE.Vector3[] = [];
  private mk = new Float32Array(N_MUS);
  private open: { pos: Uint16Array; nor: Int8Array }[] = [];
  private grip: { pos: Uint16Array; nor: Int8Array }[] = [];
  private curl = -1;
  private restLen: number[];

  constructor(sex: Sex) {
    const d = this.data = (sex === 'female' ? femaleData : maleData) as unknown as Data;
    this.J = d.j; this.groups = d.groups; this.roles = d.groups.map(() => 0);
    const len = (a: number[], b: number[]) => v3(a).distanceTo(v3(b)) * S;
    const L = d.j.left;
    this.dims = { upperArm: len(L.sh, L.el), foreArm: len(L.el, L.wr), thigh: len(L.hip, L.knee), shin: len(L.knee, L.ankle) };
    const hip = v3(L.hip).add(v3(d.j.right.hip)).multiplyScalar(0.5);
    this.C = new THREE.Vector3(0, hip.y + 0.05 / S, hip.z);

    const g = new THREE.BufferGeometry();
    const at = (n: string, e: Enc, norm: boolean) => { const a = new THREE.BufferAttribute(decode(e) as any, e.c, norm); g.setAttribute(n, a); return a; };
    const pos = at('position', d.pos, true), nor = at('normal', d.nor, true);
    at('fuv', d.uv, true); at('misc', d.misc, false); at('bul', d.bul, true);
    const w = decode(d.w) as unknown as Uint8Array, wi = new THREE.InterleavedBuffer(w as any, 8);
    g.setAttribute('wA', new THREE.InterleavedBufferAttribute(wi, 4, 0, true));
    g.setAttribute('wB', new THREE.InterleavedBufferAttribute(wi, 4, 4, true));
    g.setIndex(new THREE.BufferAttribute(decode(d.idx) as any, 1));
    this.triangles = d.idx.n / 3;
    for (const h of d.hands) {
      this.open.push({ pos: (pos.array as Uint16Array).slice(h.start * 3, (h.start + h.n) * 3), nor: (nor.array as Int8Array).slice(h.start * 3, (h.start + h.n) * 3) });
      this.grip.push({ pos: decode(h.pos) as any, nor: decode(h.nor) as any });
    }

    // joint table: kinds are legL legR armL armR torsoL torsoR, 8 slots each (tips first, spine last)
    const sp = Object.fromEntries(d.sp.map(([k, c]) => [k, v3(c)]));
    for (const kind of ['leg', 'arm', 'tor']) for (const s of ['left', 'right'] as const) {
      const j = d.j[s], c = kind === 'leg' ? [j.ankle, j.knee, j.hip, j.hip] : kind === 'arm' ? [j.wr, j.wr, j.el, j.sh] : [[0, 1.592, 0.008], j.sh, j.sh, j.sc];
      this.piv.push(...c.map(v3));
      this.piv.push(...(kind === 'arm' ? [v3(j.sh), v3(j.sc), sp.tho, sp.lum] : [sp.hea, sp.nek, sp.tho, sp.lum]));
    }
    this.rv = this.piv.map(() => new THREE.Vector3());

    this.u = {
      uRv: { value: this.rv }, uPv: { value: this.piv }, uMus: { value: Array.from({ length: N_MUS / 4 }, () => new THREE.Vector4()) },
      uFloor: { value: 0 }, uIns: { value: [d.j.left, d.j.right].map(j => v3(j.sh).addScaledVector(v3(j.el).sub(v3(j.sh)).normalize(), 0.055)) },
      uLo: { value: v3(d.lo) }, uHi: { value: v3(d.hi) }, uC: { value: this.C }, uP: { value: new THREE.Vector3() }, uR: { value: new THREE.Matrix3() },
      uCol: { value: d.groups.map(() => new THREE.Color()) }, uGlow: { value: d.groups.map(() => 0) }, uUs: { value: new THREE.Vector2(d.us[0], d.us[1]) },
    };
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52 });
    const G = d.groups.length;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = DEFORM_PARS + `attribute vec2 fuv; uniform vec3 uCol[${G}]; uniform float uGlow[${G}]; uniform vec2 uUs;
varying vec3 vCol; varying float vGlow; varying float vT; varying vec2 vF; varying float vA;\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 ffP = position; vec3 objectNormal = normal; ffDeform(ffP, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = ffP; int gi = int(misc.y + .5); vCol = uCol[gi]; vGlow = uGlow[gi]; vT = bul.w; vF = fuv * uUs; vA = misc.w / 255.;');
      sh.fragmentShader = /* glsl */`varying vec3 vCol; varying float vGlow; varying float vT; varying vec2 vF; varying float vA;
float ffH(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float ffN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = ffH(i.x + i.y*57.), b = ffH(i.x+1.+i.y*57.), c = ffH(i.x+(i.y+1.)*57.), d = ffH(i.x+1.+(i.y+1.)*57.); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`
  float isM = step(-.5, vT), T = clamp(vT, 0., 1.);
  float fx = vF.x + ffN(vF * vec2(40., 14.)) * .0016;
  float fb = .55 * ffN(vec2(fx * 900., vF.y * 10.)) + .45 * ffN(vec2(fx * 2100., vF.y * 18.));   // muscle fibres
  float aa = 1. - smoothstep(.0005, .0022, fwidth(vF.x));
  vec3 cm = vCol * mix(1., mix(.58, 1.16, fb), aa * isM * (1. - .75 * T));
  cm = mix(cm, vec3(.93, .925, .915), T * isM);                                                  // tendon ends
  float A = pow(clamp(vA, 0., 1.), 1.25);                                                         // baked shading between muscles
  diffuseColor.rgb = cm * mix(vec3(.16) + .3 * cm, vec3(1.), A);
`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vCol * vGlow * (1. - T) * A;');
    };
    this.mesh = new THREE.Mesh(g, mat);
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = DEFORM_PARS + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; vec3 ffNn = vec3(0.,1.,0.); ffDeform(transformed, ffNn);');
    };
    this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.restLen = d.mus.map(m => m.p.slice(1).reduce((s, p, i) => s + v3(p).distanceTo(v3(m.p[i])), 0));
    this.setCurl(0.25);
    this.setColors(new Set(), new Set());
  }

  /** node offsets for the keyframe rig, so its joints sit exactly on this body's joints */
  layout() {
    const C = this.C, sp = Object.fromEntries(this.data.sp.map(([k, c]) => [k, v3(c)]));
    const rel = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().sub(b).multiplyScalar(S);
    return {
      spine: rel(sp.lum, C), chest: rel(sp.tho, sp.lum), neck: rel(sp.nek, sp.tho), headTop: 0.28,
      hip: [rel(v3(this.J.left.hip), C), rel(v3(this.J.right.hip), C)],
      sh: [rel(v3(this.J.left.sh), sp.tho), rel(v3(this.J.right.sh), sp.tho)],
      sc: [rel(v3(this.J.left.sc), sp.tho), rel(v3(this.J.right.sc), sp.tho)],
      /** where a back-squat bar rests, relative to the chest node */
      backBar: rel(new THREE.Vector3(0, 1.368, -0.022), sp.tho),
      /** and a front-squat bar */
      frontBar: rel(new THREE.Vector3(0, 1.372, 0.172), sp.tho),
    };
  }
  /** the way the palm faces when the hand is turned to q */
  palmDir(i: number, q: THREE.Quaternion) { return v3((i ? this.J.right : this.J.left).pn).applyQuaternion(q); }

  /** height of the surface the body rests on */
  setFloor(y: number) { this.u.uFloor.value = y; }

  setCurl(c: number) {
    if (Math.abs(c - this.curl) < 1e-3) return; this.curl = c;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute, nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    this.data.hands.forEach((h, i) => {
      const P = pos.array as Uint16Array, N = nor.array as Int8Array, o = h.start * 3;
      for (let k = 0; k < h.n * 3; k++) {
        P[o + k] = this.open[i].pos[k] * (1 - c) + this.grip[i].pos[k] * c;
        N[o + k] = Math.max(-127, Math.min(127, this.open[i].nor[k] * (1 - c) + this.grip[i].nor[k] * c));
      }
    });
    pos.needsUpdate = nor.needsUpdate = true;
  }

  /** target muscles orange-red, helpers pale salmon, everything else white-grey */
  setColors(prim: Set<string>, sec: Set<string>) {
    const base: Record<string, [number, number, number]> = { none: [.585, .585, .6], skin: [.62, .62, .625], bone: [.66, .66, .66], cloth: [.035, .10, .36], hair: [.075, .045, .032] };
    this.groups.forEach((g, i) => {
      const role = this.roles[i] = prim.has(g) ? 2 : sec.has(g) ? 1 : 0;
      const c = role === 2 ? [.70, .115, .028] : role === 1 ? [.74, .40, .31] : base[g] ?? base.none;
      (this.u.uCol.value[i] as THREE.Color).setRGB(c[0], c[1], c[2]);
    });
  }
  setGlow(k: number) { this.roles.forEach((r, i) => { this.u.uGlow.value[i] = r === 2 ? k : r === 1 ? k * 0.35 : 0; }); }

  /** palm centre relative to the wrist, in hand space (metres, drawn size) */
  palmOffset(i: number) { const j = i ? this.J.right : this.J.left; return v3(j.hd).multiplyScalar(0.088 * S).addScaledVector(v3(j.pn), 0.030 * S); }

  /** world orientation of a hand whose fingers point along hd with the palm facing pn */
  handOrientation(i: number, hd: THREE.Vector3, pn: THREE.Vector3) {
    const j = i ? this.J.right : this.J.left;
    return frameQ(hd, pn).multiply(frameQ(v3(j.hd), v3(j.pn)).invert());
  }
  /** relaxed hand: follows the forearm, turned by `pron` degrees from palm-forward */
  naturalHand(i: number, L: LimbNodes, pron: number) {
    const j = i ? this.J.right : this.J.left, fore = v3(j.wr).sub(v3(j.el)).normalize();
    const qf = this.foreQ(i, L);
    // straighten the hand onto the forearm, then turn it
    const st = new THREE.Quaternion().setFromUnitVectors(v3(j.hd), fore).slerp(new THREE.Quaternion(), 0.35);
    return qf.multiply(new THREE.Quaternion().setFromAxisAngle(fore, (i ? -1 : 1) * pron * Math.PI / 180)).multiply(st);
  }
  private boneQ(L: LimbNodes, a: number[], b: number[]) {
    const dir = v3(b).sub(v3(a)).normalize();
    return L.upper.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(0, -1, 0)));
  }
  private hinge(Rw: THREE.Quaternion, L: LimbNodes, a: number[], b: number[]) {
    const to = new THREE.Vector3(0, -1, 0).applyQuaternion(L.lower.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(Rw.clone().invert());
    return new THREE.Quaternion().setFromUnitVectors(v3(b).sub(v3(a)).normalize(), to.normalize());
  }
  private foreQ(i: number, L: LimbNodes) {
    const j = i ? this.J.right : this.J.left, Rw = this.boneQ(L, j.sh, j.el);
    return Rw.clone().multiply(this.hinge(Rw, L, j.el, j.wr));
  }

  private set(op: number, q: THREE.Quaternion) {
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    const s = Math.sqrt(Math.max(0, 1 - q.w * q.w)), a = 2 * Math.acos(Math.min(1, q.w));
    if (s < 1e-6) this.rv[op].set(0, 0, 0); else this.rv[op].set(q.x, q.y, q.z).multiplyScalar(a / s);
  }

  /** read the solved rig and update the shader. scap = shoulder-blade rotation (chest space), hands = world hand orientations */
  update(rig: { root: THREE.Object3D; spine: THREE.Object3D; chest: THREE.Object3D; neck: THREE.Object3D; lArm: LimbNodes; rArm: LimbNodes; lLeg: LimbNodes; rLeg: LimbNodes },
    scap: THREE.Quaternion[], hands: THREE.Quaternion[], footFlat: boolean[], tail: THREE.Quaternion) {
    const root = rig.root.getWorldQuaternion(new THREE.Quaternion());
    this.u.uP.value.copy(rig.root.position); this.u.uR.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(root));
    const half = new THREE.Quaternion().slerp(rig.neck.quaternion, 0.5);
    const chest = rig.chest.getWorldQuaternion(new THREE.Quaternion());
    for (let i = 0; i < 2; i++) {
      const j = i ? this.J.right : this.J.left, A = i ? rig.rArm : rig.lArm, G = i ? rig.rLeg : rig.lLeg;
      const leg = i * 8, arm = 16 + i * 8, tor = 32 + i * 8;
      // leg
      const Rh = this.boneQ(G, j.hip, j.knee), kn = this.hinge(Rh, G, j.knee, j.ankle), Rk = Rh.clone().multiply(kn);
      this.set(leg + 2, root.clone().invert().multiply(Rh)); this.set(leg + 1, kn);
      const straight = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -j.fy);
      const foot = footFlat[i] ? G.end.getWorldQuaternion(new THREE.Quaternion()).multiply(straight) : Rk.clone().multiply(G.end.quaternion);
      this.set(leg, limit(Rk.clone().invert().multiply(foot), 80));
      // arm
      const Qs = chest.clone().multiply(scap[i]), Ru = this.boneQ(A, j.sh, j.el), el = this.hinge(Ru, A, j.el, j.wr), Rf = Ru.clone().multiply(el);
      const sh = Qs.invert().multiply(Ru), ax = v3(j.el).sub(v3(j.sh)).normalize(), tw = twist(sh, ax);
      const sw = sh.clone().multiply(tw.clone().invert());
      this.set(arm + 3, tw.clone()); this.set(arm + 4, sw.clone()); this.set(tor + 1, tw); this.set(tor + 2, sw);
      this.set(arm + 2, el); this.set(arm + 5, scap[i].clone()); this.set(tor + 3, scap[i].clone());
      const h = Rf.clone().invert().multiply(hands[i]), fa = v3(j.wr).sub(v3(j.el)).normalize(), ft = twist(h, fa);
      this.set(arm + 1, ft.clone()); const bend = limit(ft.invert().multiply(h), 78); this.set(arm, bend.clone());
      this.handQ[i].copy(hands[i]);
      const wr = A.end.getWorldPosition(new THREE.Vector3());
      this.palms[i].copy(this.palmOffset(i).applyQuaternion(hands[i]).add(wr));
      // weight handle runs along the thumb side of the palm
      const thumb = v3(j.hd).cross(v3(j.pn)).normalize();
      this.palmQ[i].setFromUnitVectors(new THREE.Vector3(1, 0, 0), thumb.applyQuaternion(hands[i]));
      // spine (shared)
      for (const o of [leg, tor]) { this.set(o + 4, half.clone()); this.set(o + 5, half.clone()); }
      for (const o of [leg, arm, tor]) { this.set(o + 6, rig.chest.quaternion.clone()); this.set(o + 7, rig.spine.quaternion.clone()); }
      this.set(tor, tail.clone());
    }
    this.bulge();
  }

  /** constant-volume bulge: thickness changes with 1/sqrt(length) */
  private bulge() {
    const p = new THREE.Vector3(), q = new THREE.Vector3(), k = new THREE.Vector3(), c = new THREE.Vector3();
    this.data.mus.forEach((m, mi) => {
      let L = 0;
      for (let i = 0; i < m.p.length; i++) {
        p.set(m.p[i][0], m.p[i][1], m.p[i][2]);
        for (let o = 0; o < 8; o++) {
          const rv = this.rv[m.k * 8 + o], a = rv.length() * m.w[i][o];
          if (a > 1e-4) { k.copy(rv).normalize(); c.copy(this.piv[m.k * 8 + o]); p.sub(c).applyAxisAngle(k, a).add(c); }
        }
        if (i) L += p.distanceTo(q); q.copy(p);
      }
      if (DELTS.includes(this.data.groups[m.g])) this.mk[mi] = -0.3 * THREE.MathUtils.smoothstep(this.rv[m.k * 8 + 4].length(), 0.35, 1.3);
      else this.mk[mi] = THREE.MathUtils.clamp(Math.sqrt(this.restLen[mi] / L), 0.93, 1.16) - 1;
    });
    for (let i = 0; i < N_MUS / 4; i++) (this.u.uMus.value[i] as THREE.Vector4).set(this.mk[i * 4], this.mk[i * 4 + 1], this.mk[i * 4 + 2], this.mk[i * 4 + 3]);
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.customDepthMaterial?.dispose(); }
}

function frameQ(a: THREE.Vector3, n: THREE.Vector3) {
  const y = a.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
function twist(q: THREE.Quaternion, ax: THREE.Vector3) {
  const d = q.x * ax.x + q.y * ax.y + q.z * ax.z;
  if (Math.abs(d) + Math.abs(q.w) < 1e-6) return new THREE.Quaternion();
  return new THREE.Quaternion(ax.x * d, ax.y * d, ax.z * d, q.w).normalize();
}
function limit(q: THREE.Quaternion, deg: number) {
  if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
  const a = 2 * Math.acos(Math.min(1, q.w)), m = deg * Math.PI / 180;
  return a > m ? new THREE.Quaternion().slerp(q, m / a) : q;
}

export interface Rig {
  root: THREE.Object3D; spine: THREE.Object3D; chest: THREE.Object3D; neck: THREE.Object3D;
  lArm: LimbNodes; rArm: LimbNodes; lLeg: LimbNodes; rLeg: LimbNodes;
  figure: Figure; lay: ReturnType<Figure['layout']>;
}
const DELTS = ['frontDelt', 'sideDelt', 'rearDelt'];
const cache: Partial<Record<Sex, Figure>> = {};
export function buildRig(scene: THREE.Scene, sex: Sex): Rig {
  const figure = cache[sex] ??= new Figure(sex), lay = figure.layout(), d = figure.dims;
  const node = (parent: THREE.Object3D, p: THREE.Vector3) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); return o; };
  const root = new THREE.Object3D(); scene.add(root, figure.mesh);
  const spine = node(root, lay.spine), chest = node(spine, lay.chest), neck = node(chest, lay.neck);
  const limb = (i: number, arm: boolean): LimbNodes => {
    const upper = node(arm ? chest : root, (arm ? lay.sh : lay.hip)[i]);
    const lower = node(upper, new THREE.Vector3(0, -(arm ? d.upperArm : d.thigh), 0));
    return { upper, lower, end: node(lower, new THREE.Vector3(0, -(arm ? d.foreArm : d.shin), 0)), side: i ? -1 : 1, arm };
  };
  return { root, spine, chest, neck, lArm: limb(0, true), rArm: limb(1, true), lLeg: limb(0, false), rLeg: limb(1, false), figure, lay };
}
