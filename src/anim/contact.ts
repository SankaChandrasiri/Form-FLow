// Small corrections that keep hands, arms and weights on the surface of the body instead of inside it.
// The numbers in contact.generated.json are worked out by scripts/overlap_fix.py; each belongs to one arm position of one exercise.
import data from './contact.generated.json';
import type { Motion } from './types';

export interface Unit { key: string; kind: string; v: number[]; uses: { k: number; f: 'la' | 'ra' | 'bar'; m: number }[] }
/** the same arm position in several keys, or mirrored on the other side, is one unit, so it stays the same everywhere */
export function units(keys: any[], motion: Motion): Unit[] {
  const U = new Map<string, Unit>();
  const add = (key: string, kind: string, v: number[], use: Unit['uses'][0]) => { if (!U.has(key)) U.set(key, { key, kind, v, uses: [] }); U.get(key)!.uses.push(use); };
  keys.forEach((k, n) => {
    for (const f of ['la', 'ra'] as const) {
      const l = k[f], m = f === 'ra' ? -1 : 1, v = l.mode === 'fk' ? [...l.a, l.b] : [l.mode === 'ik' ? l.a[0] * m : l.a[0], l.a[1], l.a[2], l.pole[0] * m, l.pole[1], l.pole[2]];
      add(l.mode + (l.on ?? '') + v.map(x => +x.toFixed(4) || 0), l.mode, v, { k: n, f, m });
    }
    if (motion.props?.includes('barbell') && !motion.barAttach) add('bar' + k.bar, 'bar', [...k.bar], { k: n, f: 'bar', m: 1 });
  });
  return [...U.values()];
}
export function putUnit(keys: any[], u: Unit, d: number[]) {
  for (const { k, f, m } of u.uses) {
    const v = u.v.map((x, i) => x + (d[i] ?? 0));
    if (f === 'bar') { keys[k] = { ...keys[k], bar: v }; continue; }
    const l = keys[k][f]; keys[k] = { ...keys[k], [f]: u.kind === 'fk' ? { ...l, a: v.slice(0, 3), b: v[3] } : { ...l, a: [u.kind === 'ik' ? v[0] * m : v[0], v[1], v[2]], pole: [v[3] * m, v[4], v[5]] } };
  }
}
const FIX = data as unknown as Record<string, Record<string, Record<string, number[]>>>;
export function applyContact(keys: any[], motion: Motion, sex: string, id: string) {
  const f = FIX[sex]?.[id]; if (f) for (const u of units(keys, motion)) if (f[u.key]) putUnit(keys, u, f[u.key]);
}
