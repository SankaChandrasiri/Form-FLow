// Weight / reps / hold suggestions from the user's own logs.
// Rules and where they come from (see docs/SOURCES.md):
//  • e1RM: mean of Epley and Brzycki, only from sets of ≤10 reps (Reynolds et al. 2006).
//  • Double progression inside a rep range; raise load once every set reaches the top of the range,
//    or after the "2-for-2" signal (2+ extra reps on the last set, two sessions running) (NSCA/CSCS guidance).
//  • Load steps: 2–10% (ACSM 2009), rounded to real plate/dumbbell steps; ~2.5 kg upper / 5 kg lower body.
//  • RPE autoregulation only for intermediate/advanced lifters (beginners misjudge RPE — Helms et al. 2016):
//    ≈2% per half point above target, +4% when the set felt far too easy (Helms et al. 2018).
//  • Stretch holds 10–30 s (30–60 s for older adults), ≥2–3 days/week (ACSM).
//  • Deload after two sessions below the rep range, re-entry after a 2-week break, start loads as a
//    fraction of body weight — app heuristics, flagged as such in the UI.
import type { Exercise } from '../data/exercises';
import type { ExerciseLog, Level, PlanItem, Profile, Suggestion } from './types';

export const epley = (w: number, r: number) => w * (1 + r / 30);
export const brzycki = (w: number, r: number) => (w * 36) / (37 - r);
/** estimated one-rep max, or undefined if the set is outside the formulas' useful range */
export function e1rm(w: number, r: number): number | undefined {
  if (!w || !r || r < 1 || r > 10) return undefined;
  if (r === 1) return w;
  return (epley(w, r) + brzycki(w, r)) / 2;
}

/** NSCA %1RM by reps table */
export const PCT_BY_REPS: Record<number, number> = { 1: 100, 2: 95, 3: 93, 4: 90, 5: 87, 6: 85, 7: 83, 8: 80, 9: 77, 10: 75, 12: 70 };

export function roundLoad(kg: number): number {
  if (kg <= 0) return 0;
  const step = kg < 10 ? 0.5 : kg < 25 ? 1 : 2.5;
  return Math.round(kg / step) * step;
}
/** next available load above w without overshooting the 10% cap where possible */
export function nextLoadUp(w: number, add: number): number {
  const x = w + add;
  const step = x < 10 ? 0.5 : x < 25 ? 1 : 2.5;
  const down = Math.floor(x / step + 1e-9) * step;
  return down > w ? down : Math.ceil(x / step) * step > w ? Math.ceil(x / step) * step : w + step;
}

const LEVEL_FACTOR: Record<Level, number> = { beginner: 1, intermediate: 1.5, advanced: 2 };
const isOlder = (p: Profile) => (p.age ?? 0) >= 65;

function stepFor(ex: Exercise, w: number) {
  // ~5 kg lower body, 2.5 kg upper body, 1 kg for light dumbbell work — capped at 10% of the load (ACSM 2–10%)
  const base = ex.region === 'lower' ? 5 : (ex.startRatio ?? 0.3) < 0.15 ? 1 : 2.5;
  return Math.min(base, Math.max(w * 0.1, 1));
}

const workingSets = (log: ExerciseLog) => log.sets.filter(s => s.done && (s.reps ?? 0) > 0);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function sanityWarning(ex: Exercise, weightKg: number | undefined, p: Profile): string | undefined {
  if (!weightKg || !ex.maxRatio || !p.bodyweightKg) return;
  if (weightKg > p.bodyweightKg * ex.maxRatio) {
    const per = ex.equipment.toLowerCase().includes('dumbbell') ? ' Enter the weight of one dumbbell.' : '';
    return `${weightKg} kg is unusually heavy for ${ex.name.toLowerCase()} at ${p.bodyweightKg} kg body weight — please double-check.${per}`;
  }
}

/** history: this exercise's logs, most recent first */
export function suggest(ex: Exercise, p: Profile, history: ExerciseLog[], plan?: Partial<PlanItem>, today = new Date().toISOString().slice(0, 10)): Suggestion {
  history = history.filter(l => !l.special);
  if (ex.mode === 'weighted') return suggestWeighted(ex, p, history, plan, today);
  if (ex.mode === 'reps') return suggestReps(ex, p, history, plan);
  return suggestHold(ex, p, history, plan);
}

function suggestWeighted(ex: Exercise, p: Profile, h: ExerciseLog[], plan: Partial<PlanItem> | undefined, today: string): Suggestion {
  const older = isOlder(p);
  const [lo, hi] = older ? [10, 15] : ex.repRange ?? [8, 12];
  const sets = plan?.sets ?? ex.defaultSets;
  const targetRpe = plan?.targetRpe ?? (p.level === 'beginner' || older ? 7 : 8);
  const useRpe = p.level !== 'beginner';
  const last = h.find(l => workingSets(l).length > 0);

  if (!last) {
    const first = LEVEL_FACTOR[p.level] * (older ? 0.6 : 1) * (p.sex === 'female' ? (ex.region === 'upper' ? 0.65 : 0.8) : 1);
    const guess = roundLoad(p.bodyweightKg * (ex.startRatio ?? 0.3) * first);
    const w = plan?.weightKg ?? guess;
    return {
      sets, reps: plan?.reps ?? lo + Math.round((hi - lo) / 3), weightKg: w, targetRpe, action: 'start',
      reason: plan?.weightKg
        ? `First logged session: start with your planned ${w} kg and note how hard the last set felt.`
        : `First session: a cautious starting estimate (about ${Math.round((ex.startRatio ?? 0.3) * first * 100)}% of body weight). Stop 3+ reps short of failure and adjust.${/^barbell/i.test(ex.equipment) && w < 20 ? ' A standard bar weighs 20 kg: use a lighter fixed bar or dumbbells.' : ''}`,
      warning: sanityWarning(ex, w, p),
    };
  }

  const ws = workingSets(last);
  const w = Math.max(...ws.map(s => s.weightKg ?? 0));
  const top = ws.filter(s => (s.weightKg ?? 0) === w);
  const minReps = Math.min(...top.map(s => s.reps ?? 0));
  const lastSet = top[top.length - 1];
  const lastRpe = lastSet?.rpe;
  const est = Math.max(0, ...ws.map(s => e1rm(s.weightKg ?? 0, s.reps ?? 0) ?? 0)) || undefined;
  const targetReps = last.target?.reps ?? plan?.reps ?? lo;
  let out: Suggestion;

  // returning after a long break
  const gap = daysBetween(last.date, today);
  if (gap >= 14) {
    const nw = roundLoad(w * 0.9);
    return { sets, reps: lo, weightKg: nw, targetRpe, action: 'decrease', e1rm: est, reason: `${gap} days since you last did this. Ease back in about 10% lighter (${nw} kg).`, warning: sanityWarning(ex, nw, p) };
  }

  const prev = h.filter(l => l !== last && workingSets(l).length > 0)[0];
  const prevAtSame = prev && Math.max(...workingSets(prev).map(s => s.weightKg ?? 0)) === w;
  const twoForTwo = prevAtSame && (lastSet?.reps ?? 0) >= targetReps + 2 &&
    (workingSets(prev!).slice(-1)[0]?.reps ?? 0) >= (prev!.target?.reps ?? targetReps) + 2;

  if (minReps >= hi || twoForTwo) {
    const nw = nextLoadUp(w, stepFor(ex, w));
    out = { sets, reps: lo, weightKg: nw, targetRpe, action: 'increase', e1rm: est,
      reason: minReps >= hi ? `All sets reached ${hi} reps at ${w} kg — add weight and restart at ${lo} reps.` : `Two sessions with 2+ extra reps on your last set — time to go up.` };
    if (useRpe && lastRpe !== undefined && lastRpe >= 9.5) {
      out = { ...out, weightKg: w, reps: hi, action: 'hold', reason: `You hit ${hi} reps, but it felt near-maximal (RPE ${lastRpe}). Repeat ${w} kg once more before adding weight.` };
    }
  } else if (minReps < lo) {
    const prevMin = prevAtSame ? Math.min(...workingSets(prev!).map(s => s.reps ?? 0)) : Infinity;
    if (prevMin < lo) {
      const nw = roundLoad(w * 0.9);
      out = { sets, reps: lo, weightKg: nw, targetRpe, action: 'deload', e1rm: est, reason: `Below ${lo} reps at ${w} kg two sessions running. Drop about 10% to ${nw} kg and build back up.` };
    } else {
      out = { sets, reps: lo, weightKg: w, targetRpe, action: 'hold', e1rm: est, reason: `You got ${minReps} reps (goal ${lo}–${hi}). Stay at ${w} kg and aim for ${lo} on every set.` };
    }
  } else {
    const nr = Math.min(hi, minReps + 1);
    out = { sets, reps: nr, weightKg: w, targetRpe, action: 'hold', e1rm: est, reason: `Within your ${lo}–${hi} range. Keep ${w} kg and add a rep: ${nr} per set. Add weight when all sets reach ${hi}.` };
  }

  // RPE autoregulation (intermediate / advanced only)
  if (useRpe && lastRpe !== undefined && out.action === 'hold' && out.weightKg) {
    const diff = lastRpe - targetRpe;
    if (diff >= 1) {
      const pct = Math.min(8, Math.round(diff * 2) * 2);
      const nw = roundLoad(out.weightKg * (1 - pct / 100));
      if (nw < out.weightKg) out = { ...out, weightKg: nw, action: 'decrease', reason: `Last set felt like RPE ${lastRpe} vs your target ${targetRpe}. Trim about ${pct}% to ${nw} kg.` };
    } else if (diff <= -2) {
      const nw = roundLoad(out.weightKg * 1.04);
      if (nw > out.weightKg) out = { ...out, weightKg: nw, action: 'increase', reason: `Last set felt easy (RPE ${lastRpe}, target ${targetRpe}). Add about 4%: ${nw} kg.` };
    }
  }
  return { ...out, warning: sanityWarning(ex, out.weightKg, p) };
}

function suggestReps(ex: Exercise, p: Profile, h: ExerciseLog[], plan?: Partial<PlanItem>): Suggestion {
  const sets = plan?.sets ?? ex.defaultSets;
  const [, hi] = ex.repRange ?? [8, 20];
  const last = h.find(l => workingSets(l).length > 0);
  const base = plan?.reps ?? ex.defaultReps ?? 10;
  if (!last) {
    const r = p.level === 'beginner' ? Math.max(3, Math.round(base * 0.8)) : base;
    return { sets, reps: r, action: 'start', targetRpe: 7, weightKg: plan?.weightKg, reason: `First session: aim for ${r} clean reps per set${ex.easier ? `. Too hard? Use the easier version: ${ex.easier.toLowerCase()}` : ''}.` };
  }
  const ws = workingSets(last);
  const minReps = Math.min(...ws.map(s => s.reps ?? 0));
  const target = last.target?.reps ?? base;
  const rpe = ws[ws.length - 1]?.rpe;
  if (minReps >= hi && ex.harder) {
    return { sets, reps: Math.max(3, Math.round(hi / 2)), action: 'harder', targetRpe: 8, reason: `You can do ${hi}+ reps on every set. Progress to: ${ex.harder}.` };
  }
  if (minReps >= target) {
    const add = rpe !== undefined && rpe <= 6 ? 2 : 1;
    const r = Math.min(hi, minReps + add);
    return { sets, reps: r, action: 'increase', targetRpe: 8, weightKg: plan?.weightKg, reason: `All sets hit ${target}. Go for ${r} reps per set.` };
  }
  if (minReps <= target - 3 && ex.easier) {
    return { sets, reps: target, action: 'hold', targetRpe: 8, reason: `${minReps} reps on your hardest set (goal ${target}). Finish the set with the easier version: ${ex.easier.toLowerCase()}.` };
  }
  return { sets, reps: target, action: 'hold', targetRpe: 8, weightKg: plan?.weightKg, reason: `Keep the goal at ${target} reps until every set gets there.` };
}

function suggestHold(ex: Exercise, p: Profile, h: ExerciseLog[], plan?: Partial<PlanItem>): Suggestion {
  const older = isOlder(p);
  if (ex.category === 'stretch') {
    const hold = plan?.holdSec ?? (older ? 45 : 30);
    return { sets: plan?.sets ?? Math.max(2, ex.defaultSets), holdSec: hold, action: 'hold',
      reason: `Hold ${hold} s to mild tension, no bouncing${ex.perSide ? ', each side' : ''}. ${older ? '30–60 s suits older adults. ' : ''}Stretch at least 2–3 days a week.` };
  }
  const sets = plan?.sets ?? ex.defaultSets;
  const last = h.find(l => l.sets.some(s => s.done && (s.holdSec ?? 0) > 0));
  const base = plan?.holdSec ?? ex.defaultHold ?? 30;
  if (!last) return { sets, holdSec: base, action: 'start', reason: `Start with ${base} s${ex.perSide ? ' per side' : ''}, breathing steadily.` };
  const done = last.sets.filter(s => s.done);
  const minHold = Math.min(...done.map(s => s.holdSec ?? 0));
  const target = last.target?.holdSec ?? base;
  const rpe = done[done.length - 1]?.rpe;
  const cap = ex.category === 'yoga' ? 60 : 90;
  if (minHold >= target && (rpe === undefined || rpe <= 7)) {
    if (target >= cap && ex.harder) return { sets, holdSec: Math.round(cap / 2), action: 'harder', reason: `You hold ${cap} s comfortably — try: ${ex.harder}.` };
    const nh = Math.min(cap, target + (ex.category === 'yoga' ? 5 : 10));
    return { sets, holdSec: nh, action: nh > target ? 'increase' : 'hold', reason: nh > target ? `Every hold reached ${target} s comfortably. Try ${nh} s.` : `Keep ${target} s; focus on alignment and breathing.` };
  }
  return { sets, holdSec: target, action: 'hold', reason: `Keep the goal at ${target} s until every set gets there with good form.` };
}

/** Weekly working sets per muscle (primary = 1, secondary = 0.5) over the 7 days ending today */
export function weeklySetsByMuscle(logs: ExerciseLog[], lookup: (id: string) => Exercise | undefined, today = new Date().toISOString().slice(0, 10)) {
  const out: Record<string, number> = {};
  for (const l of logs) {
    const d = daysBetween(l.date, today);
    if (d < 0 || d > 6) continue;
    const ex = lookup(l.exerciseId);
    if (!ex || ex.category === 'stretch' || ex.category === 'yoga') continue;
    const n = l.sets.filter(s => s.done).length;
    for (const m of ex.primary) out[m] = (out[m] ?? 0) + n;
    for (const m of ex.secondary) out[m] = (out[m] ?? 0) + n * 0.5;
  }
  return out;
}
