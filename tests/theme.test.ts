import { applyTheme, C, DEFAULT_THEME, THEMES, themeName } from '../src/theme';
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const lum = (h: string) => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const con = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [n, t] of Object.entries(THEMES)) {
  const bad = ([['text', 'bg'], ['text', 'card'], ['text', 'card2'], ['sub', 'bg'], ['sub', 'card'], ['sub', 'card2'], ['faint', 'card'], ['accent', 'bg'], ['accent', 'card'], ['onAccent', 'accent'], ['onSel', 'sel'], ['onFill', 'fill'], ['onHead', 'head'], ['headSub', 'head'], ['navOn', 'nav'], ['faint', 'nav'], ['good', 'goodBg'], ['text', 'goodBg'], ['text', 'badBg'], ['amber', 'card'], ['stageSub', 'stageBg'], ['stageText', 'stageBg'], ['stageSub', 'stageEdge'], ['headOnText', 'headOn']] as const)
    .map(([a, b]) => [a, b, con(t[a], t[b])] as const).filter(x => x[2] < 4.5).map(x => `${x[0]} on ${x[1]} ${x[2].toFixed(2)}`);
  ok(!bad.length, `${n}: all text reads at 4.5 to 1 or better ${bad}`);
}
applyTheme('black'); ok(C.accent === THEMES.black.accent, 'a theme can be chosen'); applyTheme('nonsense'); ok(themeName === DEFAULT_THEME && C.bg === THEMES[DEFAULT_THEME].bg, 'an unknown name falls back to the default');
if (fails) process.exit(1); console.log('all passed');
