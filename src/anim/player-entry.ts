// Entry point bundled into the offline player page.
import { Player } from './engine';
import { EXERCISES, MUSCLE_NAMES } from '../data/exercises';

declare global {
  interface Window { ReactNativeWebView?: { postMessage(s: string): void }; FF?: unknown; __EXERCISE__?: string }
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const canvas = $<HTMLCanvasElement>('#c');
const player = new Player(canvas);
const test = /[?&]test/.test(location.search);

function fit() { player.resize(window.innerWidth, window.innerHeight); }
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
  vi = 0; $('#vw').textContent = 'View: 3D';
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
  $('#clo').classList.toggle('on', player.showClothes);
}

playBtn.onclick = () => { player.playing = !player.playing; syncButtons(); };
nextBtn.onclick = () => { player.playing = true; syncButtons(); };
$('#spd').onclick = () => { player.speed = player.speed === 1 ? 0.5 : player.speed === 0.5 ? 0.25 : 1; syncButtons(); };
const VIEWS = ['default', 'front', 'side', 'back'] as const;
const VNAME = { default: '3D', front: 'Front', side: 'Side', back: 'Back' };
let vi = 0;
$('#vw').onclick = () => { vi = (vi + 1) % VIEWS.length; player.view(VIEWS[vi]); $('#vw').textContent = 'View: ' + VNAME[VIEWS[vi]]; };
$('#learn').onclick = () => {
  player.stepMode = !player.stepMode;
  if (player.stepMode) player.speed = 0.5; else player.speed = 1;
  player.playing = true; syncButtons();
};
$('#mus').onclick = () => { player.showMuscles = !player.showMuscles; player.paintMuscles(); legend(player.exerciseId); syncButtons(); };
$('#clo').onclick = () => { player.showClothes = !player.showClothes; player.paintMuscles(); syncButtons(); };
$('#pStart').onclick = () => { player.showPose('start'); syncButtons(); };
$('#pEnd').onclick = () => { player.showPose('finish'); syncButtons(); };


// messages from the app
function onMsg(e: MessageEvent) {
  try {
    const m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    if (m?.type === 'load' && m.id) load(m.id);
  } catch { /* ignore */ }
}
window.addEventListener('message', onMsg);
document.addEventListener('message', onMsg as any);

const initial = window.__EXERCISE__ || decodeURIComponent(location.hash.slice(1)) || 'barbell_squat';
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
  window.FF = {
    player,
    load,
    view: (v: string) => player.view(v as any),
    pose: (w: 'start' | 'finish') => { player.showPose(w); player.tick(0); },
    frame: (t: number) => { player.playing = false; player.t = t; player.tick(0); return player.lastErr; },
    total: () => player.total,
    audit: () => player.audit(),
    ids: () => EXERCISES.map(e => e.id),
  };
}
