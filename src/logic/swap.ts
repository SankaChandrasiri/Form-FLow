// Replacing one exercise by another that does the same job.
import { byId, EXERCISES, type Exercise } from '../data/exercises';
import { PATTERN } from '../data/tags';
import { candidates, DEFAULT_PREFS, startWeight } from './planner';
import type { ExerciseLog, PlanItem, Profile } from './types';
import { timed } from './workout';

export function swapOptions(id: string, prof: Profile, logs: ExerciseLog[], inDay: string[], n = 8): Exercise[] {
  const p = { ...DEFAULT_PREFS, ...prof.prefs }, pat = PATTERN[id], ex = byId(id)!;
  const list = pat ? candidates([pat], prof, p, logs, new Map(), [...new Set([...inDay, id])], 1) : [];
  if (list.length < 3) list.push(...EXERCISES.filter(e => e.id !== id && !inDay.includes(e.id) && !list.includes(e) && e.category !== 'warmup' && e.primary.some(m => ex.primary.includes(m)) && (!PATTERN[e.id] || candidates([PATTERN[e.id]], prof, p, logs, new Map(), [], 1).includes(e))));
  // nearest first: the most main muscles in common
  const same = (e: Exercise) => e.primary.filter(m => ex.primary.includes(m)).length;
  return list.map((e, i) => [same(e) * 3 - i * 0.4, e] as const).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
export function swapItem(it: PlanItem, to: Exercise, prof: Profile, logs: ExerciseLog[]): PlanItem {
  const from = byId(it.exerciseId)!, { weightKg: _w, reps, holdSec, repsList, ...rest } = it, out: PlanItem = { ...rest, exerciseId: to.id };
  if (to.mode === 'hold') out.holdSec = timed(from, it) ? holdSec : to.defaultHold ?? 30;
  else if (from.mode !== 'hold' && timed(from, it)) out.holdSec = holdSec;
  else { out.reps = reps ?? to.defaultReps ?? 10; if (repsList) out.repsList = repsList; const w = startWeight(to, prof, { ...DEFAULT_PREFS, ...prof.prefs }, logs, out.reps); if (w) out.weightKg = w; }
  return out;
}
