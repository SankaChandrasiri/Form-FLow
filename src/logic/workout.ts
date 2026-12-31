// Rules for a workout in progress: starting values, rest times, last time's numbers, records.
import type { Exercise } from '../data/exercises';
import { e1rm } from './suggest';
import type { ExerciseLog, PlanItem, Prefs, SetLog, Suggestion } from './types';

export interface Session {
  day: number;
  /** the day it was started; it keeps this date even if it ends after midnight */
  date: string;
  started: number;
  index: number;
  sets: Record<string, SetLog[]>;
  /** exercises replaced for this workout only: plan item id → the changed item */
  swaps?: Record<string, PlanItem>;
  restEnd?: number;
  restTotal?: number;
  /** the warm-up was done or skipped */
  warmed?: boolean;
}

export const startSets = (it: PlanItem, sg: Suggestion): SetLog[] =>
  Array.from({ length: it.sets }, (_, i) => {
    const kg = it.weightKg ?? sg.weightKg, w = kg === undefined ? {} : { weightKg: kg };
    return it.holdSec && !it.reps ? { ...w, holdSec: it.holdSec, done: false } : { ...w, reps: it.repsList?.[i] ?? it.reps ?? sg.reps, holdSec: it.holdSec ?? sg.holdSec, done: false };
  });
/** done by the clock: holds, and any exercise planned in seconds */
export const timed = (ex: Exercise, it?: Pick<PlanItem, 'holdSec' | 'reps'>) => ex.mode === 'hold' || (!!it?.holdSec && !it.reps);
/** "3 × 10", "2 × 30 s", "1 to 5 and back" */
export const amount = (it: Pick<PlanItem, 'sets' | 'reps' | 'holdSec' | 'repsList'>, ex: Exercise) => {
  const l = it.repsList; if (l) { const top = Math.max(...l); return l.length > 3 && l[0] === l[l.length - 1] ? `${l[0]} up to ${top} and back` : l.join(', ') + ' reps'; }
  return `${it.sets} × ${timed(ex, it) ? `${it.holdSec ?? '–'} s` : it.reps ?? '–'}`;
};

/** seconds of rest: longest after heavy leg work, shortest after holds */
export const restFor = (ex: Exercise, p?: Pick<Prefs, 'goal' | 'minutes'>) => {
  const s = ex.category === 'yoga' || ex.category === 'stretch' ? 15 : ex.mode === 'hold' ? 45 : ex.mode === 'reps' ? 60 : ex.region === 'lower' ? 150 : 90;
  return p && (p.goal === 'fitness' || p.goal === 'weight' || p.minutes <= 20) ? Math.min(60, s) : s; // short sessions and fitness goals rest less
};

export const setText = (s: SetLog, hold: boolean) => (hold || (s.holdSec && !s.reps) ? `${s.holdSec ?? '–'} s` : `${s.weightKg ? `${s.weightKg} kg × ` : ''}${s.reps ?? '–'}${s.weightKg ? '' : ' reps'}`);

/** what the user did for this set last time (the last set if there were fewer) */
export const lastSet = (history: ExerciseLog[], i: number): SetLog | undefined => {
  const s = history[0]?.sets; return s?.[Math.min(i, s.length - 1)];
};

const best = (sets: SetLog[]) => Math.max(0, ...sets.map(s => e1rm(s.weightKg ?? 0, s.reps ?? 0) ?? 0));
/** a new estimated best, only once there is something to beat */
export function record(sets: SetLog[], history: ExerciseLog[]): { now: number; before: number } | null {
  const now = best(sets), before = Math.max(0, ...history.map(l => best(l.sets)));
  return before > 0 && now > before + 0.4 ? { now, before } : null;
}

/** rest after this set, in seconds; undefined at the very end of the workout or when the next exercise follows at once */
export function restAfter(items: PlanItem[], index: number, ex: Exercise, p?: Pick<Prefs, 'goal' | 'minutes'>): number {
  const it = items[index]; if (!it.circuit) return it.rest ?? restFor(ex, p);
  return items[index + 1]?.circuit === it.circuit ? it.rest ?? 0 : it.roundRest ?? 60;
}
/** in a circuit: where to go after a set is done. Same round, next exercise; then the next round; then the exercise after the circuit. */
export function nextInCircuit(items: PlanItem[], index: number, sets: Record<string, SetLog[]>): number {
  const c = items[index].circuit; if (!c) return index;
  let a = index, b = index; while (items[a - 1]?.circuit === c) a--; while (items[b + 1]?.circuit === c) b++;
  const left = (n: number) => { const s = sets[items[n].id]; return s ? s.filter(x => !x.done).length : items[n].sets; };
  const most = Math.max(...Array.from({ length: b - a + 1 }, (_, k) => left(a + k)));
  if (!most) return Math.min(b + 1, items.length - 1);
  for (let k = 1; k <= b - a + 1; k++) { const n = a + ((index - a + k) % (b - a + 1)); if (left(n) === most) return n; }
  return index;
}
/** the exercises of a day in groups: a circuit is one group, every other exercise its own */
export function groups(items: PlanItem[]): PlanItem[][] {
  const out: PlanItem[][] = [];
  items.forEach((it, i) => { if (it.circuit && items[i - 1]?.circuit === it.circuit) out[out.length - 1].push(it); else out.push([it]); });
  return out;
}

/** rough length in minutes: the work of each set plus the rests */
export const minutes = (list: { ex: Exercise; sets: number; item?: PlanItem; rest?: number }[], p?: Prefs) => Math.max(5, Math.round(list.reduce((t, { ex, sets, item, rest }) => {
  const one = item?.circuit ? (timed(ex, item) ? item.holdSec ?? 30 : Math.min(60, (item.repsList ? item.repsList.reduce((a, b) => a + b, 0) / item.repsList.length : item.reps ?? 10) * 2.5)) + 8 : 40;
  return t + sets * (one * (ex.perSide ? 1.75 : 1) + (rest ?? restFor(ex, p)));
}, 0) / 300) * 5);

/** planned days of this week (Monday first) that have a logged workout */
export function weekDone(plan: PlanItem[], logs: ExerciseLog[], today: string) {
  const t = new Date(today + 'T12:00:00'); const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dates = new Set(logs.map(l => l.date));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return dates.has(iso(d)); });
  return { days, done: days.filter(Boolean).length, goal: new Set(plan.map(p => p.day)).size };
}
