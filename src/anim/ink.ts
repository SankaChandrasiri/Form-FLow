// The 2D view: the anatomical figure drawn as an ink-and-flat-colour illustration, seen straight on.
//
// It is the same body and the same pose as the 3D view, so every muscle and joint agrees with it.
// Pass 1 paints flat tones and writes a number for each muscle (alpha) and its depth.
// Pass 2 draws the ink: thick where the body meets the background or one limb passes another, thin between muscles.
import * as THREE from 'three';
import { DEFORM_PARS, type Figure } from './figure';

export type View2D = 'side' | 'front' | 'back';
export type Style = 'full' | 'targets';
type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/** flat colours (as seen on screen): the muscles doing the work always stand out most */
const PAL: Record<Style, Record<'none' | 'prim' | 'sec', RGB>> = {
  targets: { none: hex('#d9dde5'), prim: hex('#ee4a22'), sec: hex('#f7ab86') },
  full: { none: hex('#cf8172'), prim: hex('#ea3c14'), sec: hex('#ec7550') },
};
const FIX: Record<string, RGB> = { skin: hex('#e3e6ec'), bone: hex('#f1eee6'), cloth: hex('#2f62d6'), hair: hex('#4a3328') };
const VIEWS: Record<View2D, { n: THREE.Vector3; r: THREE.Vector3 }> = {
  front: { n: new THREE.Vector3(0, 0, 1), r: new THREE.Vector3(1, 0, 0) },
  back: { n: new THREE.Vector3(0, 0, -1), r: new THREE.Vector3(-1, 0, 0) },
  // looking from the body's left, so the figure faces right
  side: { n: new THREE.Vector3(-1, 0, 0), r: new THREE.Vector3(0, 0, 1) },
};
const UP = new THREE.Vector3(0, 1, 0);

/** three flat tones with soft steps, lit from the upper left of the picture */
const TONE = /* glsl */`
uniform vec3 uL; uniform vec3 uN;
vec3 ffTone(vec3 c, vec3 n) {
  n = normalize(n); if (dot(n, uN) < 0.) n = -n;
  float d = dot(n, uL), lum = dot(c, vec3(.3, .59, .11));
  vec3 dark = c * mix(vec3(.66, .60, .66), vec3(.74, .76, .84), step(.75, lum)), light = mix(c, vec3(1.), .30);
  vec3 o = mix(dark, c, smoothstep(.18, .30, d));
  return mix(o, light, smoothstep(.76, .86, d));
}`;

export class Ink {
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 12);
  private rt: THREE.WebGLRenderTarget;
  private fig = new Map<Figure, THREE.ShaderMaterial>();
  private flat = new Map<string, THREE.ShaderMaterial>();
  private light = { value: new THREE.Vector3() };
  private to = { value: new THREE.Vector3() };
  private isSide = { value: 0 };
  private post: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private qs = new THREE.Scene();
  private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private size = new THREE.Vector2();
  bg = new THREE.Color('#ffffff');
  dark = false;

  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), generateMipmaps: false });
    this.post = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true,
      uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, uPx: { value: 1 }, uBg: { value: new THREE.Vector3() }, uClear: { value: 0 }, uFar: { value: 12 }, uShadow: { value: new THREE.Vector4() }, uInk: { value: new THREE.Vector3() }, uSs: { value: 1 } },
      vertexShader: 'out vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */`
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tC, tD; uniform float uPx, uFar, uClear, uSs; uniform vec3 uBg, uInk; uniform vec4 uShadow;
ivec2 S;
float ID(ivec2 p){ return texelFetch(tC, clamp(p, ivec2(0), S - 1), 0).a; }
float Z(ivec2 p){ return texelFetch(tD, clamp(p, ivec2(0), S - 1), 0).r * uFar; }
void main(){
  S = textureSize(tC, 0); vec2 fp = v * vec2(S); ivec2 p = ivec2(fp);
  float id = ID(p), z = Z(p), on = step(.004, id);
  // average colour of the covered pixels, so edges stay clean
  vec4 a = vec4(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec4 c = texelFetch(tC, clamp(ivec2(fp - .5) + ivec2(x, y), ivec2(0), S - 1), 0); if (c.a > .004) a += vec4(c.rgb, 1.); }
  vec3 c = a.w > 0. ? a.rgb / a.w : vec3(0.);
  float cov = uSs > 1.5 ? a.w / 4. : on;
  // ink: ask two rings of neighbours whether they belong to something else
  float thick = 0., thin = 0.;
  for (int i = 0; i < 16; i++) {
    float t = float(i) * .3927; vec2 d = vec2(cos(t), sin(t));
    ivec2 q = ivec2(fp + d * uPx * 1.25), r = ivec2(fp + d * uPx * .62);
    float qi = ID(q), qz = Z(q);
    if (on != step(.004, qi) || (abs(qz - z) > .065 && qi != id) || abs(qz - z) > .11) thick += 1.;
    if (abs(ID(r) - id) > .002) thin += 1.;
  }
  float k = max(smoothstep(.5, 6., thick), .62 * smoothstep(.5, 7., thin));
  if (on > .5 && id < .79) k *= 1. - .75 * smoothstep(9., 14., thick); // no black dots where a tiny gap shows between muscles
  vec3 ink = on > .5 ? mix(uInk, c * .22, .45) : uInk;
  vec2 s = (v - uShadow.xy) / max(uShadow.zw, 1e-4); float sh = uShadow.z > 0. ? .20 * exp(-dot(s, s) * 2.2) : 0.;
  vec3 back = mix(uBg, uInk, sh); 
  vec3 col = mix(back, c, cov); float al = max(cov, k);
  col = mix(uClear > .5 && cov < .01 ? ink : col, ink, k);
  o = vec4(col, uClear > .5 ? al : 1.);
}`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false; this.qs.add(this.quad);
  }

  private figure(F: Figure) {
    let m = this.fig.get(F); if (m) return m;
    const G = F.groups.length, n = (k: string) => F.groups.indexOf(k), g = (k: string) => n(k).toFixed(1);
    m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...F.uniforms, uFlat: { value: F.groups.map(() => new THREE.Vector3()) }, uPump: { value: F.groups.map(() => 0) }, uL: this.light, uN: this.to, uSide: this.isSide },
      vertexShader: `${DEFORM_PARS}
attribute vec2 fuv; uniform vec3 uFlat[${G}]; uniform float uPump[${G}]; uniform vec2 uUs; uniform vec3 uN; uniform float uSide;
varying vec3 vCol; varying vec3 vN; varying vec3 vR; varying vec2 vF; varying float vT; varying float vA; varying float vId; varying float vG; varying float vM; varying float vFar;
void main(){ vec3 p = position, n = normal; vR = mix(uLo, uHi, position); ffDeform(p, n); int g = int(misc.y + .5);
  vCol = mix(uFlat[g], vec3(1.,.50,.22), uPump[g]); vN = n; vF = fuv * uUs; vT = bul.w; vA = misc.w / 255.; vG = misc.y; vM = misc.z; vFar = uSide * smoothstep(-.05, -.09, dot(p - uP, uN)) * step(misc.x, 3.5);
  int gs = g == ${n('obliques')} ? ${n('abs')} : g == ${n('lowerBack')} ? ${n('lats')} : g; bool sh = gs == ${n('abs')} || gs == ${n('lats')};
  // the abdominal and lower-back sheets lie on one another in the scan: they share a number, so no false ink appears
  vId = sh ? (gs == ${n('abs')} ? 200. : 201.) / 255. : (mod(misc.z * 53. + misc.y * 17. + (misc.z > 200. && misc.y > 2.5 ? step(0., vR.x) * 7. : 0.), 199.) + 2.) / 255.;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${TONE}
varying vec3 vCol; varying vec3 vN; varying vec3 vR; varying vec2 vF; varying float vT; varying float vA; varying float vId; varying float vG; varying float vM; varying float vFar;
float H(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float N(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = H(i.x + i.y*57.), b = H(i.x+1.+i.y*57.), c = H(i.x+(i.y+1.)*57.), d = H(i.x+1.+(i.y+1.)*57.); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
void main(){
  float isM = step(-.5, vT), T = clamp(vT, 0., 1.);
  vec3 c = ffTone(vCol, vN), ink = vCol * .30;
  // fibres: fine strokes that run along the muscle and break up toward its light side
  float fx = vF.x + N(vF * vec2(40., 14.)) * .0016, w = fwidth(vF.x), vis = 1. - smoothstep(.0009, .0030, w);
  float st = smoothstep(.60, .80, N(vec2(fx * 620., vF.y * 9.)));
  c = mix(c, ink, .22 * st * isM * (1. - T) * vis);
  c = mix(c, ffTone(vec3(.955, .945, .925), vN), smoothstep(.30, .62, T) * isM);           // tendons
  float ax = abs(vR.x), sheet = step(200., vM);
  // the broad flat sheets are one smooth surface in the scan, so their landmarks are drawn in:
  // front: midline, outer edge of the abdominals and three tendon bands
  if (vR.z > .10 && (abs(vG - ${g('abs')}) < .5 || abs(vG - ${g('obliques')}) < .5 || vG < .5)) {
    float e = fwidth(vR.y) + fwidth(vR.x), y = vR.y, l = 0., shade = 0., lift = 0.;
    float edge = .066 - .040 * smoothstep(.97, .845, y) - .004 * smoothstep(1.06, 1.13, y), in1 = smoothstep(.835, .88, y) * smoothstep(1.155, 1.125, y);
    float inside = smoothstep(edge + .002, edge - .003, ax) * smoothstep(.002, .007, ax) * in1, sd = step(0., vR.x);
    float de = ax - edge; l = .55 * smoothstep(.0018 + e, .0004, abs(de)) * in1; shade = .55 * smoothstep(.013, .0, abs(de)) * in1;
    // three tendon bands, slightly curved and never quite level left and right; soft shade on both sides makes the blocks look round
    for (int i = 0; i < 3; i++) {
      float h = (i == 0 ? .992 : i == 1 ? 1.055 : 1.114) + (sd - .5) * (i == 1 ? -.006 : .005), t = ax / edge, dy = y + ax * ax * 2.6 + .0016 * sin(ax * 190. + float(i) * 2.) - h;
      l = max(l, (.60 - .25 * t) * smoothstep(.0020 + e, .0004, abs(dy)) * inside);
      shade = max(shade, .60 * smoothstep(.015, .0, abs(dy)) * inside);
      float m = dy - .029; lift = max(lift, inside * smoothstep(.016, .004, abs(m)) * smoothstep(.030, .012, abs(ax - edge * .48)));
    }
    shade = max(shade, .45 * smoothstep(.016, .003, ax) * in1);
    c = mix(c, c * vec3(.80, .82, .89), shade * (1. - .5 * lift)); c = mix(c, mix(c, vec3(1.), .30), lift * (1. - shade));
    c = mix(c, ink, l);
  }
  // back: the pale diamond of tendon over the lower spine
  float sat = max(vCol.r, max(vCol.g, vCol.b)) - min(vCol.r, min(vCol.g, vCol.b));
  if (vR.z < .07 && sat < .5 && (abs(vG - ${g('lats')}) < .5 || abs(vG - ${g('lowerBack')}) < .5)) {
    float hw = .058 * smoothstep(1.13, .965, vR.y) * smoothstep(.86, .955, vR.y);
    c = mix(c, ffTone(vec3(.945, .925, .90), vN), .85 * smoothstep(hw, hw - .010, ax) * smoothstep(.93, .96, vR.y));
  }
  c = mix(c, ink, mix(.62, .16, sheet) * smoothstep(.62, .18, vA));                         // creases between muscles
  c = mix(c, vec3(.80, .83, .90) * (c * .5 + .5), .42 * vFar);                               // the far arm and leg fall back a little
  gl_FragColor = vec4(c, vId);
}`,
    });
    this.fig.set(F, m); return m;
  }

  private prop(col: THREE.Color, id: number, alpha: number) {
    const s = col.getHexString(THREE.SRGBColorSpace), k = `${s}|${id}|${alpha}`; let m = this.flat.get(k); if (m) return m;
    m = new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Vector3(...hex('#' + s)) }, uA: { value: alpha }, uId: { value: id }, uL: this.light, uN: this.to }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; void main(){ vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
      fragmentShader: `${TONE} uniform vec3 uC; uniform float uA, uId; varying vec3 vN; void main(){ gl_FragColor = vec4(length(vN) > .1 ? ffTone(uC, vN) : uC, uId); }`,
    });
    this.flat.set(k, m); return m;
  }

  /** frame the whole movement in the free part of the picture (cue on top, buttons below) */
  fit(pts: THREE.Vector3[], view: View2D, aspect: number, free: [number, number] = [0.17, 0.15]) {
    const { n, r } = VIEWS[view]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { const x = p.dot(r); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    x0 -= .1; x1 += .1; y0 -= .03; y1 += .03;
    const h = Math.max((y1 - y0) / (1 - free[0] - free[1]), (x1 - x0) / aspect / .94, 1.35), w = h * aspect;
    const cx = (x0 + x1) / 2, top = (y0 + y1) / 2 + h * (.5 + (free[0] - free[1]) / 2);
    Object.assign(this.cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 }); this.cam.updateProjectionMatrix();
    this.cam.position.set(0, top - h / 2, 0).addScaledVector(r, cx).addScaledVector(n, 6);
    this.cam.up.copy(UP); this.cam.lookAt(this.cam.position.clone().sub(n)); this.cam.updateMatrixWorld(true);
    this.light.value.copy(r).multiplyScalar(-.42).addScaledVector(UP, .62).addScaledVector(n, .66).normalize(); this.to.value.copy(n);
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, F: Figure, props: THREE.Group, floor: THREE.Object3D, view: View2D, style: Style, roles: number[], pump: number, clear: boolean, ground: THREE.Vector3 | null) {
    this.isSide.value = view === 'side' ? 1 : 0; const { n, r } = VIEWS[view], m = this.figure(F), P = PAL[style];
    F.groups.forEach((g, i) => {
      const c = roles[i] === 2 ? P.prim : roles[i] === 1 ? P.sec : FIX[g] ?? P.none;
      (m.uniforms.uFlat.value[i] as THREE.Vector3).set(...c); m.uniforms.uPump.value[i] = roles[i] === 2 ? .45 * pump : roles[i] === 1 ? .15 * pump : 0;
    });
    // swap in the flat materials; equipment on the viewer's side that would cover the body is left out (its twin on the far side shows)
    const undo: (() => void)[] = [], old = F.mesh.material; F.mesh.material = m; undo.push(() => { F.mesh.material = old; });
    const at = new THREE.Vector3(); let k = 202;
    props.updateMatrixWorld(true);
    props.traverse(o => {
      const q = o as THREE.Mesh; if (!q.material) return;
      const mm = q.material as THREE.MeshStandardMaterial, vis = q.visible; undo.push(() => { q.material = mm; q.visible = vis; });
      (q.geometry.boundingBox ?? (q.geometry.computeBoundingBox(), q.geometry.boundingBox!)).getCenter(at); q.localToWorld(at);
      if (!q.userData.held && at.dot(n) > (view === 'side' ? .2 : view === 'back' ? .3 : 9)) q.visible = false;
      if (mm.transparent && view !== 'side') q.visible = false;
      q.material = this.prop(q.userData.faint && view === 'side' ? mm.color.clone().lerp(this.bg, .62) : mm.color, (k++) / 255, 1); if (k > 253) k = 202;
    });
    const fl = floor.visible; floor.visible = false; undo.push(() => { floor.visible = fl; });
    const bg = scene.background, env = scene.environment; scene.environment = null; undo.push(() => { scene.background = bg; scene.environment = env; });
    const px = gl.getPixelRatio(), ss = px < 1.5 ? 2 : 1; gl.getSize(this.size);
    const W = Math.round(this.size.x * px) * ss, H2 = Math.round(this.size.y * px) * ss;
    if (this.rt.width !== W || this.rt.height !== H2) this.rt.setSize(W, H2);
    const cc = gl.getClearColor(new THREE.Color()), ca = gl.getClearAlpha(), sh = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false; gl.setClearColor(0, 0); gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, this.cam);
    gl.setRenderTarget(null); gl.setClearColor(cc, ca); gl.shadowMap.autoUpdate = sh; undo.forEach(f => f());
    const u = this.post.uniforms, c = this.cam, w = c.right - c.left, h = c.top - c.bottom;
    // line weight follows the figure's size on screen, within what stays readable
    u.uPx.value = Math.max(1.1 * px, Math.min(2.6 * px, H2 / ss / h * .0036)) * ss; u.uSs.value = ss; u.uClear.value = clear ? 1 : 0;
    u.uBg.value.set(...hex('#' + this.bg.getHexString(THREE.SRGBColorSpace))); u.uInk.value.set(...hex(this.dark ? '#08090b' : '#232a3a'));
    if (ground && !clear) u.uShadow.value.set((ground.dot(r) - c.position.dot(r)) / w + .5, (0 - c.position.y) / h + .5, .42 / w * 1.2, .035 / h); else u.uShadow.value.set(0, 0, 0, 0);
    gl.render(this.qs, this.qc);
  }
}
