// Every colour in the app, and the themes people can choose from (docs/COLOURS.md says why these).
// Red-orange always means "this muscle works", so buttons and links use another colour that stays apart from it, also for colour-blind eyes.
const sky = {
  bg: '#f5f8fe', card: '#ffffff', card2: '#e9f0fd', line: '#d9e3f6', edge: '#7c88a2',
  text: '#1c2a4a', sub: '#4f5e85', faint: '#5f6d90',
  accent: '#365fcb', onAccent: '#ffffff', sel: '#365fcb', onSel: '#ffffff', red: '#b8403a', amber: '#8a5200', low: '#b9cbf5',
  /** the one big action on a screen */
  fill: '#ffb691', onFill: '#3d1a08',
  good: '#24754c', goodBg: '#e7f5ed', badBg: '#fcedec',
  /** the top of a screen: chip = a day, on = the chosen day, track = an empty progress bar */
  head: '#dde8fd', onHead: '#1c2a4a', headSub: '#465683', headBar: '#f08a55', headTrack: '#ffffffc0', headChip: '#ffffffa0', headOn: '#365fcb', headOnText: '#ffffff', nav: '#ffffff', navOn: '#365fcb',
  tile: '#e9f0fd', body: '#c9d2e6', idle: '#b3bfd9', prime: '#ea4a1f', help: '#f5b09a', shoe: '#365fcb',
  /** the stage behind the muscle body */
  stageBg: '#c3d5f9', stageGlow: '#e6eeff', stageMid: '#b9cdf6', stageEdge: '#a9c0f0', stageText: '#1c2a4a', stageSub: '#3a4a76',
  stage: 'light' as 'light' | 'dark', bar: 'dark' as 'dark' | 'light',
};
export type Theme = typeof sky;
const sage: Theme = {
  ...sky, bg: '#f6faf6', card2: '#e6f1e9', line: '#d4e4d9', edge: '#788c80', text: '#1d3328', sub: '#4a6356', faint: '#586e62',
  accent: '#26734f', sel: '#26734f', low: '#b3dac3', fill: '#ffd0a3', onFill: '#3d2408', head: '#dbeee1', onHead: '#1d3328', headSub: '#405c4e', headBar: '#3f9c70', headOn: '#26734f', navOn: '#26734f', tile: '#e6f1e9',
  stageBg: '#c5e2cf', stageGlow: '#e7f5eb', stageMid: '#b7dac3', stageEdge: '#a0ccb1', stageText: '#1d3328', stageSub: '#365243',
};
const blossom: Theme = {
  ...sky, bg: '#fcf8fb', card2: '#f6eaf2', line: '#ecdce6', edge: '#948292', text: '#38243a', sub: '#695069', faint: '#765e76',
  accent: '#8f3f86', sel: '#8f3f86', low: '#dcbfe0', fill: '#ffbccb', onFill: '#4a1227', head: '#f3e2f2', onHead: '#38243a', headSub: '#654a66', headBar: '#c566a8', headOn: '#8f3f86', navOn: '#8f3f86', tile: '#f6eaf2',
  stageBg: '#e2d0ee', stageGlow: '#f6ecfb', stageMid: '#d7c1e8', stageEdge: '#ccb5e1', stageText: '#38243a', stageSub: '#57406a',
};
const midnight: Theme = {
  ...sky, bg: '#f6f7fb', card2: '#e8edf8', line: '#d2daea', edge: '#7e879d', text: '#0b1533', sub: '#48557a', faint: '#606c8c', accent: '#2350d8', sel: '#2350d8', low: '#9fb4f0', fill: '#ff7d24', onFill: '#1f0d00',
  head: '#0f1b3a', onHead: '#ffffff', headSub: '#aebce0', headBar: '#ff7d24', headTrack: '#ffffff33', headChip: '#ffffff1f', headOn: '#ffffff', headOnText: '#0f1b3a', navOn: '#2350d8', tile: '#e8edf8',
  stageBg: '#0f1b3a', stageGlow: '#2b4688', stageMid: '#172750', stageEdge: '#0a1229', stageText: '#ffffff', stageSub: '#aebce0', bar: 'light',
};
const night: Theme = {
  ...midnight, bg: '#0a1020', card: '#141c33', card2: '#202a48', line: '#303c60', edge: '#6c7590',
  text: '#f1f4fc', sub: '#b3bdd8', faint: '#94a0c0', accent: '#8fb0ff', onAccent: '#081230', sel: '#8fb0ff', onSel: '#081230', red: '#ff6a5f', amber: '#f2b155', low: '#3f558f',
  fill: '#ffb691', onFill: '#3d1a08', good: '#5cc98c', goodBg: '#14302a', badBg: '#3a1d24', head: '#0a1020', headSub: '#b3bdd8', headBar: '#ffb691', headTrack: '#202a48', headChip: '#202a48', headOn: '#8fb0ff', headOnText: '#081230', nav: '#10172b', navOn: '#8fb0ff', tile: '#202a48',
  stageBg: '#141c33', stageEdge: '#0b1226', stage: 'dark',
};
const black: Theme = {
  ...midnight, bg: '#0e100d', card: '#191c17', card2: '#272b23', line: '#393e33', edge: '#71756b',
  text: '#f3f5ef', sub: '#b7bcae', faint: '#989e8e', accent: '#c9ef3a', onAccent: '#151b00', sel: '#c9ef3a', onSel: '#151b00', red: '#ff6a5f', amber: '#f2b155', low: '#5f7026',
  fill: '#c9ef3a', onFill: '#151b00', good: '#69c98f', goodBg: '#1a2d20', badBg: '#371f1c', head: '#0e100d', onHead: '#f3f5ef', headSub: '#b7bcae', headBar: '#c9ef3a', headTrack: '#272b23', headChip: '#272b23', headOn: '#c9ef3a', headOnText: '#151b00', nav: '#151813', navOn: '#c9ef3a', tile: '#272b23',
  stageBg: '#191c17', stageGlow: '#434a38', stageMid: '#262a20', stageEdge: '#10120e', stageSub: '#b7bcae', stage: 'dark',
};
export type ThemeName = 'sky' | 'sage' | 'blossom' | 'black' | 'night' | 'midnight';
export const THEMES: Record<ThemeName, Theme> = { sky, sage, blossom, black, night, midnight };
export const THEME_LABEL: Record<ThemeName, [string, string]> = { sky: ['Sky', 'Light, soft blue'], sage: ['Sage', 'Light, soft green'], blossom: ['Blossom', 'Light, soft lilac'], black: ['Black', 'Black and lime'], night: ['Night', 'Dark blue, for the evening'], midnight: ['Midnight', 'Light with navy and orange'] };
export const DEFAULT_THEME: ThemeName = 'sky';
export let themeName: ThemeName = DEFAULT_THEME;
/** the colours in use now */
export const C: Theme = { ...THEMES[DEFAULT_THEME] };
const redo: (() => void)[] = [];
export const onTheme = (f: () => void) => { redo.push(f); };
export function applyTheme(n?: string) {
  const name = n && n in THEMES ? (n as ThemeName) : DEFAULT_THEME; if (name === themeName) return;
  themeName = name; Object.assign(C, THEMES[name]); redo.forEach(f => f());
}
/** the colours the 3D page needs: background, chosen button, its text */
export const playerSkin = () => ['skin', C.bg, C.accent, C.onAccent].join('-').replace(/#/g, '');
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const todayIdx = () => (new Date().getDay() + 6) % 7;
export const isoDate = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
