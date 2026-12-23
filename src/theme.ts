/** Every colour in the app. Muscle orange-red marks target muscles on the figure and the maps. */
const anatomy = {
  bg: '#f4f4f5', card: '#ffffff', card2: '#ececee', line: '#dcdce0',
  text: '#1a1b1e', sub: '#5b5d66', faint: '#74767f',
  accent: '#c93a12', onAccent: '#ffffff', sel: '#1a1b1e', onSel: '#ffffff', red: '#b3261e', amber: '#8a5200', low: '#e9a58f',
  good: '#1f7a4a', goodBg: '#eaf4ee', badBg: '#fbeceb',
  head: '#f4f4f5', onHead: '#1a1b1e', headSub: '#5b5d66', nav: '#ffffff', navOn: '#c93a12',
  tile: '#f4f4f5', body: '#d3d5da', idle: '#c0c3ca', prime: '#ea4a1f', help: '#f5b09a', shoe: '#8d9099',
  stage: 'light', bar: 'dark' as 'dark' | 'light',
};
type Theme = typeof anatomy;
const night: Theme = {
  bg: '#151515', card: '#202021', card2: '#2c2c2e', line: '#3a3a3d',
  text: '#f3f2f0', sub: '#b1afab', faint: '#8f8d89',
  accent: '#ff6b3a', onAccent: '#1c0a03', sel: '#f3f2f0', onSel: '#151515', red: '#ff5449', amber: '#f2b155', low: '#8a4a34',
  good: '#4cb67c', goodBg: '#1d2b23', badBg: '#321f1d',
  head: '#151515', onHead: '#f3f2f0', headSub: '#b1afab', nav: '#202021', navOn: '#ff6b3a',
  tile: '#2c2c2e', body: '#8b8c90', idle: '#737478', prime: '#ff5a26', help: '#d99a84', shoe: '#4c4d51',
  stage: 'dark', bar: 'light',
};
const cobalt: Theme = {
  bg: '#ffffff', card: '#ffffff', card2: '#eaf0fd', line: '#cfdaf3',
  text: '#0e1c42', sub: '#475781', faint: '#64739b',
  accent: '#1f4fbf', onAccent: '#ffffff', sel: '#1f4fbf', onSel: '#ffffff', red: '#b3261e', amber: '#8a5200', low: '#9db6ee',
  good: '#1f7a4a', goodBg: '#eaf4ee', badBg: '#fbeceb',
  head: '#1f4fbf', onHead: '#ffffff', headSub: '#d6e1fb', nav: '#ffffff', navOn: '#1f4fbf',
  tile: '#eaf0fd', body: '#c9d2e6', idle: '#b3bfd9', prime: '#ea4a1f', help: '#f5b09a', shoe: '#1f4fbf',
  stage: 'blue', bar: 'light',
};
const THEMES: Record<string, Theme> = { anatomy, night, cobalt };
export const C: Theme = THEMES[(globalThis as any).__THEME__] ?? anatomy;
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const todayIdx = () => (new Date().getDay() + 6) % 7;
export const isoDate = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
