// Entry point bundled into the offline player page.
import { Overlap } from './overlap';
import { MOTIONS } from './motions';
import { Player } from './engine';
import { EXERCISES, MUSCLE_NAMES } from '../data/exercises';

declare global {
  interface Window { ReactNativeWebView?: { postMessage(s: string): void }; FF?: unknown; __EXERCISE__?: string }
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const canvas = $<HTMLCanvasElement>('#c');
const player = new Player(canvas);
const test = /[?&]test/.test(location.search);

function fit() {
  player.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fit); fit();

const cueEl = $('#cue'), phaseEl = $('#phase'), legendEl = $('#legend'), playBtn = $('#play'), nextBtn = $('#next');
player.onCue = (cue, i, n, work) => {
  cueEl.textContent = cue;
  phaseEl.textContent = `Phase ${i + 1} / ${n}`;
  cueEl.classList.toggle('work', work);
};

function legend(id: string) {
  const ex = EXERCISES.find(e => e.id === id);
  if (!ex) { legendEl.innerHTML = ''; return; }
  const chip = (m: string, cls: string) => `<span class="chip ${cls}"><i></i>${MUSCLE_NAMES[m as keyof typeof MUSCLE_NAMES]}</span>`;
  legendEl.innerHTML = ex.primary.map(m => chip(m, 'p')).join('') + ex.secondary.map(m => chip(m, 's')).join('');
  legendEl.style.display = player.showMuscles && !(window as any).__EMBED__ ? '' : 'none';
}

function load(id: string) {
  player.load(id);
  vi = 0; syncMode();
  legend(id);
  syncButtons();
}
function syncButtons() {
  playBtn.textContent = player.playing ? '❚❚' : '▶';
  nextBtn.style.display = player.stepMode && !player.playing ? '' : 'none';
  $('#spd').textContent = player.speed === 1 ? '1×' : player.speed === 0.5 ? '½×' : '¼×';
  $('#spd').classList.toggle('on', player.speed !== 1);
  $('#learn').classList.toggle('on', player.stepMode);
  $('#mus').classList.toggle('on', player.showMuscles);
}

playBtn.onclick = () => { player.playing = !player.playing; syncButtons(); };
nextBtn.onclick = () => { player.playing = true; syncButtons(); };
$('#spd').onclick = () => { player.speed = player.speed === 1 ? 0.5 : player.speed === 0.5 ? 0.25 : 1; syncButtons(); };
const VIEWS = ['default', 'front', 'side', 'back'] as const;
const VNAME = { default: '3D view', front: 'Front', side: 'Side', back: 'Back' };
const NEXT2 = { side: 'front', front: 'back', back: 'side' } as const;
let vi = 0;
$('#vw').onclick = () => {
  if (player.mode === '2d') { player.view2d = NEXT2[player.view2d]; player.computeFit(); syncMode(); return; }
  vi = (vi + 1) % VIEWS.length; player.view(VIEWS[vi]); $('#vw').textContent = VNAME[VIEWS[vi]];
};
function syncMode() {
  const two = player.mode === '2d';
  $('#md').textContent = 'Flat';
  $('#md').classList.toggle('on', two);
  $('#sty').style.display = two ? '' : 'none';
  $('#sty').textContent = player.style2d === 'full' ? 'All red' : 'Targets';
  if (two) $('#vw').textContent = VNAME[player.view2d];
  else $('#vw').textContent = VNAME[VIEWS[vi]];
}
$('#md').onclick = () => { player.mode = player.mode === '2d' ? '3d' : '2d'; if (player.mode === '2d') player.computeFit(); syncMode(); };
$('#sty').onclick = () => { player.style2d = player.style2d === 'full' ? 'targets' : 'full'; syncMode(); };
$('#learn').onclick = () => {
  player.stepMode = !player.stepMode;
  if (player.stepMode) player.speed = 0.5; else player.speed = 1;
  player.playing = true; syncButtons();
};
$('#mr').onclick = () => { const m = $('#more'), open = m.hasAttribute('hidden'); m.toggleAttribute('hidden', !open); $('#mr').classList.toggle('on', open); $('#mr').setAttribute('aria-expanded', String(open)); };
$('#mus').onclick = () => { player.showMuscles = !player.showMuscles; player.paintMuscles(); legend(player.exerciseId); syncButtons(); };
$('#sex').onclick = () => { player.setSex(player.sex === 'male' ? 'female' : 'male'); $('#sex').textContent = player.sex === 'male' ? 'Male' : 'Female'; legend(player.exerciseId); };
$('#pStart').onclick = () => { player.showPose('start'); syncButtons(); };
$('#pEnd').onclick = () => { player.showPose('finish'); syncButtons(); };


// messages from the app
function onMsg(e: MessageEvent) {
  try {
    const m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    if (m?.type === 'load' && m.id) load(m.id);
    if (m?.type === 'sex' && (m.sex === 'male' || m.sex === 'female')) { player.setSex(m.sex); $('#sex').textContent = m.sex === 'male' ? 'Male' : 'Female'; }
  } catch { /* ignore */ }
}
window.addEventListener('message', onMsg);
document.addEventListener('message', onMsg as any);

// the web page passes its options after the exercise id: #barbell_squat~embed~female
const [hashId, ...opts] = decodeURIComponent(location.hash.slice(1)).split('~');
if (opts.includes('embed')) (window as any).__EMBED__ = true;
// the app's theme: skin-<background>-<chosen button>-<its text>
const skin = (opts.find(o => o.startsWith('skin-')) ?? (window as any).__SKIN__ ?? '').split('-');
if (skin.length === 4) {
  const dark = opts.includes('dark') || (window as any).__STAGE__ === 'dark'; document.body.classList.add(dark ? 'dark' : 'blue'); player.setStage(dark ? 'dark' : 'blue', '#' + skin[1]);
  ['--bg', '--on', '--ont'].forEach((k, i) => document.body.style.setProperty(k, '#' + skin[i + 1]));
}
if (opts.includes('female') || (window as any).__SEX__ === 'female') { player.setSex('female'); }
if ((window as any).__MODE__ === '2d') player.mode = '2d';
$('#sex').textContent = player.sex === 'male' ? 'Male' : 'Female';
const initial = window.__EXERCISE__ || hashId || 'barbell_squat';
load(initial);
window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'ready' }));

if (/[?&]clean/.test(location.search)) document.body.classList.add('clean');
if (!test) {
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    player.tick(dt); syncPlayIfChanged();
    requestAnimationFrame(loop);
  };
  let was = player.playing;
  const syncPlayIfChanged = () => { if (was !== player.playing) { was = player.playing; syncButtons(); } };
  requestAnimationFrame(loop);
} else {
  // test hooks: pose at a given time and render one frame
  let ov: Overlap | null = null; const getOv = () => (ov?.sex === player.sex ? ov : (ov = new Overlap(player)));
  window.FF = {
    player,
    load,
    view: (v: string) => player.view(v as any),
    sex: (s: 'male' | 'female') => player.setSex(s),
    mode: (m: '2d' | '3d', v?: 'side' | 'front' | 'back', st?: 'full' | 'targets') => { player.mode = m; if (v) player.view2d = v; if (st) player.style2d = st; player.computeFit(); syncMode(); player.tick(0); },
    step: (dt: number) => { player.playing = true; player.tick(dt); },
    pose: (w: 'start' | 'finish') => { player.showPose(w); player.tick(0); },
    frame: (t: number) => { player.playing = false; player.t = t; player.tick(0); return player.lastErr; },
    total: () => player.total,
    audit: () => player.audit(),
    /** where body parts pass through each other (scripts/overlap.py) */
    overlap: (id: string, n?: number) => getOv().scan(id, n),
    fixOverlap: (id: string, s?: number) => getOv().fix(id, s),
    ids: () => EXERCISES.map(e => e.id),
    muscles: () => Object.fromEntries(EXERCISES.map(e => [e.id, [...e.primary].sort() + '|' + [...e.secondary].sort()])),
    /** pictures with no background, for scripts/figure_images.py */
    cut: () => { player.clear = true; player.scene.fog = null; player.renderer.setClearColor(0xffffff, 0); },
    /** paint one muscle only, to find where it is on the chart */
    one: (m: string, role = 2) => { const f = (player as any).rig.figure; f.groups.forEach((g: string, i: number) => { f.roles[i] = g === m ? role : 0; }); player.tick(0); },
    /** standing upright, palms forward, drawn in ink like an anatomy chart */
    chart: (id: string, back: boolean) => {
      MOTIONS._chart = { hand: { kind: 'free', pron: 0, curl: 0.05 }, camera: { az: 0, el: 0, dist: 3, target: [0, 0.9, 0] },
        keys: [{ d: 1, cue: '', arms: { fk: [0, 15, 0], bend: 4 }, legs: { fk: [0, 5, 0], bend: 0 } }] } as any;
      player.load('_chart'); player.exerciseId = id; player.paintMuscles(); player.floor.visible = false; player.playing = false;
      const c = player.camera; c.fov = 8; c.near = 5; c.updateProjectionMatrix();
      player.controls.target.set(0, 0.93, 0); player.controls.maxDistance = 99; c.position.set(0, 0.93, back ? -14.2 : 14.2); player.controls.update();
      player.mode = '2d'; player.style2d = 'targets'; player.view2d = back ? 'back' : 'front'; player.computeFit(); player.tick(0);
    },
  };
}
