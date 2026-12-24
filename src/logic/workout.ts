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
  restEnd?: number;
  restTotal?: number;
  /** the warm-up was done or skipped */
  warmed?: boolean;
}

export const startSets = (it: PlanItem, sg: Suggestion): SetLog[] =>
  Array.from({ length: it.sets }, () => ({ weightKg: it.weightKg ?? sg.weightKg, reps: it.reps ?? sg.reps, holdSec: it.holdSec ?? sg.holdSec, done: false }));

/** seconds of rest: longest after heavy leg work, shortest after holds */
export const restFor = (ex: Exercise, p?: Pick<Prefs, 'goal' | 'minutes'>) => {
  const s = ex.category === 'yoga' || ex.category === 'stretch' ? 15 : ex.mode === 'hold' ? 45 : ex.mode === 'reps' ? 60 : ex.region === 'lower' ? 150 : 90;
  return p && (p.goal === 'fitness' || p.goal === 'weight' || p.minutes <= 20) ? Math.min(60, s) : s; // short sessions and fitness goals rest less
};

export const setText = (s: SetLog, hold: boolean) => (hold ? `${s.holdSec ?? '–'} s` : `${s.weightKg ? `${s.weightKg} kg × ` : ''}${s.reps ?? '–'}${s.weightKg ? '' : ' reps'}`);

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

/** rough length in minutes: about 40 s of work per set plus the rests */
export const minutes = (list: { ex: Exercise; sets: number }[], p?: Prefs) => Math.max(5, Math.round(list.reduce((t, { ex, sets }) => t + sets * ((ex.perSide ? 70 : 40) + restFor(ex, p)), 0) / 300) * 5);

/** planned days of this week (Monday first) that have a logged workout */
export function weekDone(plan: PlanItem[], logs: ExerciseLog[], today: string) {
  const t = new Date(today + 'T12:00:00'); const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dates = new Set(logs.map(l => l.date));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return dates.has(iso(d)); });
  return { days, done: days.filter(Boolean).length, goal: new Set(plan.map(p => p.day)).size };
}
