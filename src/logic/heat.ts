// How much each muscle was trained lately, for the muscle heat map. Helping muscles count as half a set.
import { byId, type MuscleId } from '../data/exercises';
import type { ExerciseLog } from './types';

export interface Load { sets: number; last?: string; from: { id: string; sets: number }[] }
export type Period = 3 | 7 | 30;
export const daysAgo = (date: string, today: string) => Math.round((Date.parse(today) - Date.parse(date)) / 86400000);
/** hard sets for one muscle that fill the colour scale: about 10 a week */
export const FULL: Record<Period, number> = { 3: 6, 7: 10, 30: 43 };

export function loads(logs: ExerciseLog[], today: string, days: Period): Partial<Record<MuscleId, Load>> {
  const out: Partial<Record<MuscleId, Load>> = {};
  for (const l of logs) {
    const ex = byId(l.exerciseId), ago = daysAgo(l.date, today); if (!ex || ago < 0 || ex.category === 'stretch' || ex.category === 'yoga' || ex.category === 'warmup') continue;
    const n = l.sets.filter(s => s.done).length; if (!n) continue;
    const add = (m: MuscleId, k: number) => {
      const q = (out[m] ??= { sets: 0, from: [] }); if (!q.last || l.date > q.last) q.last = l.date; // the last training day counts even when it is older
      if (ago >= days) return; q.sets += k; const f = q.from.find(x => x.id === ex.id); if (f) f.sets += k; else q.from.push({ id: ex.id, sets: k });
    };
    ex.primary.forEach(m => add(m, n)); ex.secondary.forEach(m => add(m, n / 2));
  }
  for (const m in out) out[m as MuscleId]!.from.sort((a, b) => b.sets - a.sets);
  return out;
}
export const heatOf = (sets: number, days: Period) => Math.min(1, sets / FULL[days]);
export const agoText = (n: number) => (n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
