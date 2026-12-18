export const C = {
  bg: '#0f141c', card: '#171e29', card2: '#1d2532', line: '#2a3444',
  text: '#e8edf4', sub: '#93a2b6', faint: '#64738a',
  accent: '#3fb59c', accentDark: '#2f7d6d', red: '#e5463b', amber: '#f4a23a', blue: '#5b9cf2',
};
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const todayIdx = () => (new Date().getDay() + 6) % 7;
export const isoDate = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
