// The plan maker. It runs on the phone: no server, no account, nothing leaves the device.
//
// Rules and where they come from (docs/SOURCES.md):
//  • Every major muscle group at least twice a week; muscle growth: about 10 sets per muscle per week;
//    strength: heavier loads, 2–3 sets per exercise; bodyweight and home training count (ACSM Position Stand, 2026).
//  • Warm-up: raise the pulse, loosen and wake up the joints the session uses, then lighter sets of the first lift.
//  • Which exercises suit which level, sore area or age is this app's own cautious choice (src/data/tags.ts).
import { EXERCISES, byId, type Category, type Exercise, type MuscleId } from '../data/exercises';
import { HARD_ON, IMPACT, PATTERN, SKILLED, type Area, type Pattern } from '../data/tags';
import { suggest } from './suggest';
import type { ExerciseLog, PlanItem, Prefs, Profile } from './types';
import { restFor } from './workout';

export type Gear = 'dumbbell' | 'kettlebell' | 'barbell' | 'rack' | 'bench' | 'pullup' | 'dip' | 'machine' | 'box';
export const GEAR: Record<Gear, string> = { dumbbell: 'Dumbbells', kettlebell: 'Kettlebell', barbell: 'Barbell', rack: 'Squat rack', bench: 'Bench', pullup: 'Pull-up bar', dip: 'Dip bars', machine: 'Cables & machines', box: 'Box or step' };
const ALL = Object.keys(GEAR) as Gear[];
/** what is usually there; the person can change it */
export const PLACE_GEAR: Record<Prefs['place'], Gear[]> = { gym: ALL, home: ['dumbbell'], outdoor: ['pullup', 'dip'], anywhere: [] };

/** equipment an exercise needs: every group must be met by at least one item in it */
export function needs(e: Exercise): Gear[][] {
  const s = e.equipment.toLowerCase(), out: Gear[][] = [];
  if (/optional|table or wall|bench or chair|resistance band/.test(s) && !/cable/.test(s)) return out;
  if (/dumbbell or kettlebell/.test(s)) out.push(['dumbbell', 'kettlebell']);
  else if (/dumbbell/.test(s)) out.push(['dumbbell']); else if (/kettlebell/.test(s)) out.push(['kettlebell']);
  if (/barbell/.test(s)) out.push(['barbell']);
  if (/rack/.test(s)) out.push(['rack']);
  if (/cable|machine|pec deck|45-degree|anchor/.test(s)) out.push(['machine']);
  else if (/bench or step/.test(s)) out.push(['bench', 'box']); else if (/bench/.test(s)) out.push(['bench']);
  if (/pull-up bar/.test(s)) out.push(['pullup']);
  if (/dip bars|parallettes/.test(s)) out.push(['dip']);
  if (/low bar or rings/.test(s)) out.push(['rack', 'dip']);
  if (/\bbox\b/.test(s)) out.push(['box']);
  return out;
}
export const canDo = (e: Exercise, gear: string[]) => needs(e).every(g => g.some(x => gear.includes(x)));

export const DEFAULT_PREFS: Prefs = { place: 'gym', gear: ALL, goal: 'muscle', days: [0, 2, 4], minutes: 45, styles: ['gym', 'calisthenics'], focus: [], sore: [] };
export const GOALS: Record<Prefs['goal'], [string, string]> = {
  muscle: ['Build muscle', 'Medium weights, 8 to 12 reps, more sets each week'],
  strength: ['Get stronger', 'Heavier weights, fewer reps, longer rests'],
  fitness: ['General fitness', 'Whole-body strength with some cardio'],
  weight: ['Lose fat', 'Strength to keep muscle, plus cardio. Food matters most'],
  mobility: ['Move better', 'Yoga, stretching and easy strength'],
};
export const FOCUS: Record<string, MuscleId[]> = { Chest: ['chest'], Back: ['lats', 'upperBack'], Shoulders: ['frontDelt', 'sideDelt', 'rearDelt'], Arms: ['biceps', 'triceps'], Core: ['abs', 'obliques'], Glutes: ['glutes'], Legs: ['quads', 'hamstrings', 'calves'] };
const FOCUS_SLOT: Record<string, Pattern[]> = { Chest: ['hpush', 'chest'], Back: ['hpull', 'vpull'], Shoulders: ['vpush', 'delts'], Arms: ['biceps', 'triceps'], Core: ['core', 'core'], Glutes: ['glute', 'hinge'], Legs: ['squat', 'lunge'] };

export interface Move { exerciseId: string; sets: number; reps?: number; holdSec?: number; weightKg?: number; slot: Pattern[]; why: string }
export interface DayPlan { day: number; title: string; moves: Move[]; minutes: number }
export interface Plan { days: DayPlan[]; notes: string[]; sets: Partial<Record<MuscleId, number>> }

type Slot = Pattern[];
const FULL: [string, Slot[]][] = [
  ['Full body A', [['squat'], ['hpush'], ['hpull', 'vpull'], ['hinge', 'glute'], ['core'], ['vpush', 'delts'], ['biceps'], ['calf']]],
  ['Full body B', [['hinge'], ['vpush', 'hpush'], ['vpull', 'hpull'], ['lunge', 'squat'], ['core'], ['chest', 'hpush'], ['triceps'], ['glute']]],
  ['Full body C', [['lunge', 'squat'], ['hpush'], ['hpull', 'vpull'], ['glute', 'hinge'], ['core'], ['delts', 'vpush'], ['calf'], ['biceps', 'triceps']]],
];
const UPPER: [string, Slot[]][] = [
  ['Upper body A', [['hpush'], ['hpull', 'vpull'], ['vpush', 'delts', 'hpush'], ['vpull', 'hpull'], ['biceps', 'core'], ['triceps', 'hpush'], ['delts', 'core'], ['chest', 'core']]],
  ['Upper body B', [['vpull', 'hpull'], ['vpush', 'hpush'], ['hpull', 'vpull', 'core'], ['hpush', 'chest'], ['triceps', 'hpush'], ['biceps', 'core'], ['delts', 'core'], ['core']]],
];
const LOWER: [string, Slot[]][] = [
  ['Lower body A', [['squat'], ['hinge', 'glute'], ['lunge', 'glute'], ['core'], ['calf'], ['glute'], ['core']]],
  ['Lower body B', [['hinge', 'glute'], ['lunge', 'squat'], ['glute'], ['core'], ['calf'], ['thigh', 'squat'], ['core']]],
];
const PUSH: [string, Slot[]] = ['Push: chest, shoulders, triceps', [['hpush'], ['vpush', 'delts', 'hpush'], ['chest', 'hpush'], ['delts', 'core'], ['triceps', 'hpush'], ['triceps', 'core'], ['core']]];
const PULL: [string, Slot[]] = ['Pull: back and biceps', [['vpull', 'hpull'], ['hpull', 'vpull', 'hinge'], ['hinge', 'core'], ['biceps', 'core'], ['delts', 'core'], ['forearm', 'traps', 'core'], ['core']]];
const FLOW: [string, Slot[]][] = [
  ['Mobility flow A', [['flow'], ['flow'], ['flow'], ['flow'], ['core'], ['flow'], ['stretch'], ['stretch'], ['stretch'], ['flow']]],
  ['Mobility flow B', [['flow'], ['flow'], ['glute'], ['flow'], ['flow'], ['stretch'], ['flow'], ['stretch'], ['stretch'], ['flow']]],
];

function split(p: Prefs): [string, Slot[]][] {
  const n = p.days.length;
  if (p.goal === 'mobility') return Array.from({ length: n }, (_, i) => FLOW[i % 2]);
  if (n <= 3) return FULL.slice(0, n);
  if (n === 4) return [UPPER[0], LOWER[0], UPPER[1], LOWER[1]];
  if (n === 5) return [UPPER[0], LOWER[0], PUSH, PULL, LOWER[1]];
  return [PUSH, PULL, LOWER[0], [PUSH[0] + ' (2)', PUSH[1]], [PULL[0] + ' (2)', PULL[1]], LOWER[1], FULL[0]].slice(0, n) as [string, Slot[]][];
}

const LV = { beginner: 0, intermediate: 1, advanced: 2 } as const;
/** small, repeatable shuffle, so the same choices give the same plan until "Shuffle" is pressed */
const noise = (id: string, seed: number) => { let h = 2166136261 ^ seed; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; };

export function allowed(e: Exercise, prof: Profile, p: Prefs): boolean {
  const age = prof.age ?? 30, lv = LV[prof.level];
  return PATTERN[e.id] !== undefined && canDo(e, p.gear) && !p.sore.some(a => HARD_ON[a as Area]?.has(e.id))
    && LV[e.level ?? 'beginner'] <= lv && !(SKILLED.has(e.id) && lv < 2)
    && !(IMPACT.has(e.id) && (age >= 60 || p.quiet))
    && !(age >= 65 && SKILLED.has(e.id));
}

function dose(e: Exercise, prof: Profile, p: Prefs, main: boolean): Pick<Move, 'sets' | 'reps' | 'holdSec'> {
  const beginner = prof.level === 'beginner', older = (prof.age ?? 30) >= 65, young = (prof.age ?? 30) < 18;
  let sets = p.goal === 'muscle' ? (beginner ? 3 : main ? 4 : 3) : p.goal === 'strength' ? (main && !beginner ? 4 : 3) : p.goal === 'mobility' ? 1 : main ? 3 : 2;
  if (p.days.length <= 3 || p.minutes < 45) sets = Math.min(sets, 3); // more exercises instead of a fourth set
  if (p.minutes <= 20) sets = Math.min(sets, 2);
  const pat = PATTERN[e.id];
  if (e.mode === 'hold') return { sets: pat === 'flow' || pat === 'stretch' ? (p.goal === 'mobility' && e.perSide ? 1 : 2) : sets, holdSec: older && pat === 'stretch' ? 45 : e.defaultHold ?? 30 };
  const [lo, hi] = e.repRange ?? [8, 12];
  if (e.mode === 'reps') return { sets, reps: e.defaultReps ?? lo };
  if (p.goal === 'strength' && main && !older && !young && !beginner && lo <= 8) return { sets, reps: Math.max(5, lo) };
  if (older || young) return { sets, reps: Math.max(10, lo) };
  return { sets, reps: p.goal === 'strength' ? Math.max(5, lo) : Math.min(hi, Math.max(lo, beginner || p.goal === 'muscle' ? (lo < 8 ? 8 : 10) : 12)) };
}

export const moveMinutes = (m: Pick<Move, 'exerciseId' | 'sets' | 'reps' | 'holdSec'>, p?: Prefs) => {
  const e = byId(m.exerciseId)!, work = e.mode === 'hold' ? m.holdSec ?? 30 : (m.reps ?? 10) * 3.5;
  return (m.sets * (work * (e.perSide ? 2 : 1) + restFor(e, p)) + 30) / 60;
};

/** best exercises for a slot, best first */
export function candidates(slot: Pattern[], prof: Profile, p: Prefs, logs: ExerciseLog[], used: Map<string, number>, inDay: string[], seed: number): Exercise[] {
  const day = inDay.map(i => byId(i)!), known = new Set(logs.map(l => l.exerciseId));
  const focus = new Set(p.focus.flatMap(f => FOCUS[f] ?? []));
  const score = (e: Exercise) => {
    const w = e.mode === 'weighted';
    let s = 10 - 6 * slot.indexOf(PATTERN[e.id]);
    if (p.styles.includes(e.category)) s += 3;
    if (e.category === 'yoga' || e.category === 'stretch') s += p.styles.includes(e.category) ? 2 : 0;
    if (w && (p.goal === 'muscle' || p.goal === 'strength')) s += 2.5;
    if (p.goal === 'strength' && /barbell/i.test(e.equipment)) s += LV[prof.level] ? 2 : 0;
    if (LV[e.level ?? 'beginner'] === LV[prof.level]) s += 1.2;
    if (w && /^barbell/i.test(e.equipment) && start(e, prof, p) < 15) s -= 5; // an empty bar would be too heavy
    if (w && p.maxKg && start(e, prof, p) > p.maxKg) s -= 4;
    if (e.mode !== 'weighted' && LV[prof.level] === 2 && e.level === 'beginner' && !['flow', 'stretch', 'core'].includes(PATTERN[e.id])) s -= 2.5;
    s += e.primary.filter(m => focus.has(m)).length ? 1.5 : 0;
    s += known.has(e.id) ? 0.6 : 0;
    s -= 4.5 * (used.get(e.id) ?? 0);
    s -= day.filter(d => d.primary.some(m => e.primary.includes(m))).length * 0.8;
    if ((prof.age ?? 30) >= 65 && ['tree_pose', 'calf_raise', 'step_up', 'bird_dog', 'warrior_3', 'leg_press', 'seated_cable_row', 'chest_press_machine'].includes(e.id)) s += 2; // balance and steady machines
    return s + noise(e.id, seed) * 2.6;
  };
  return EXERCISES.filter(e => slot.includes(PATTERN[e.id]) && !inDay.includes(e.id) && allowed(e, prof, p)).map(e => [score(e), e] as const).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

const start = (e: Exercise, prof: Profile, p: Prefs) => suggest(e, prof, []).weightKg ?? 0;
export function startWeight(e: Exercise, prof: Profile, p: Prefs, logs: ExerciseLog[], reps?: number): number | undefined {
  if (e.mode !== 'weighted') return undefined;
  const w = suggest(e, prof, logs.filter(l => l.exerciseId === e.id).sort((a, b) => (a.date < b.date ? 1 : -1)), { reps }).weightKg;
  if (!w) return w;
  const free = /dumbbell|kettlebell/i.test(e.equipment), real = logs.some(l => l.exerciseId === e.id) ? w : free ? (w < 3 ? Math.max(1, Math.round(w * 2) / 2) : Math.round(w)) : Math.max(/^barbell$|^barbell,/i.test(e.equipment) && e.region === 'lower' ? 20 : 2.5, Math.round(w / 2.5) * 2.5);
  return p.maxKg && free ? Math.min(real, p.maxKg) : real;
}
const WHY: Partial<Record<Pattern, string>> = { squat: 'Main leg exercise', hinge: 'Back of the legs and hips', lunge: 'One leg at a time', hpush: 'Pushing strength', vpush: 'Shoulder strength', hpull: 'Balances the pushing', vpull: 'Back width and grip', core: 'Holds the middle steady', calf: 'Lower legs', biceps: 'Front of the arms', triceps: 'Back of the arms', delts: 'Rounds out the shoulders', chest: 'Extra chest work', glute: 'Hip strength', thigh: 'Extra thigh work', forearm: 'Grip', traps: 'Upper back', cardio: 'Gets the heart working', flow: 'Mobility and balance', stretch: 'Loosens tight areas' };

export function toMove(e: Exercise, slot: Pattern[], prof: Profile, p: Prefs, logs: ExerciseLog[], main: boolean): Move {
  const d = dose(e, prof, p, main), w = startWeight(e, prof, p, logs, d.reps);
  return { exerciseId: e.id, ...d, ...(w ? { weightKg: w } : {}), slot, why: WHY[PATTERN[e.id]] ?? '' };
}

export const warmupMinutes = (minutes: number) => (minutes <= 20 ? 3 : 5);

export function makePlan(prof: Profile, p: Prefs, logs: ExerciseLog[] = [], seed = 1): Plan {
  const used = new Map<string, number>(), notes: string[] = [], sets: Plan['sets'] = {};
  const days = split(p).map(([title, slots], di): DayPlan => {
    const budget = p.minutes - warmupMinutes(p.minutes), moves: Move[] = []; let t = 0;
    const list = [...slots];
    p.focus.forEach((f, k) => { const s = FOCUS_SLOT[f]; if (s) list.splice(3 + k, 0, [s[di % s.length], s[(di + 1) % s.length]]); });
    if (p.goal === 'weight' || p.goal === 'fitness') list.splice(Math.min(4, list.length), 0, ['cardio', 'core']);
    if (p.goal !== 'mobility' && (p.styles.includes('yoga') || p.styles.includes('stretch'))) list.splice(5, 0, [p.styles.includes('stretch') ? 'stretch' : 'flow', 'flow', 'stretch']);
    for (const slot of [...list, ...list.filter(s => ['core', 'flow', 'stretch', 'glute'].includes(s[0]))]) {
      const best = candidates(slot, prof, p, logs, used, moves.map(m => m.exerciseId), seed + di * 97)[0];
      if (!best) continue;
      const m = toMove(best, slot, prof, p, logs, moves.length < 3), min = moveMinutes(m, p);
      if (t + min > budget * 1.06) { if (moves.length >= 3) { if (t > budget * .8) break; else continue; } m.sets = Math.max(1, m.sets - 1); }
      if (t + moveMinutes(m, p) > budget * 1.2) continue;
      moves.push(m); t += moveMinutes(m, p); used.set(best.id, (used.get(best.id) ?? 0) + 1);
      if (t > budget * .95) break;
    }
    // calm things last: holds and stretches after the strength work, corpse pose at the very end
    const rank = (m: Move) => { const q = PATTERN[m.exerciseId]; return m.exerciseId === 'corpse_pose' ? 9 : q === 'stretch' ? 5 : q === 'flow' && p.goal !== 'mobility' ? 4 : q === 'cardio' ? 3 : q === 'core' && p.goal !== 'mobility' ? 2 : 0; };
    moves.sort((a, b) => rank(a) - rank(b));
    for (const m of moves) { const e = byId(m.exerciseId)!; if (['flow', 'stretch'].includes(PATTERN[e.id])) continue; for (const x of e.primary) sets[x] = (sets[x] ?? 0) + m.sets; for (const x of e.secondary) sets[x] = (sets[x] ?? 0) + m.sets / 2; }
    return { day: [...p.days].sort((a, b) => a - b)[di], title, moves, minutes: Math.round((t + warmupMinutes(p.minutes)) / 5) * 5 };
  });
  if (p.goal !== 'mobility') {
    if (p.days.length === 1) notes.push('One day a week is a good start. Two or more days train each muscle twice, which works better.');
    const pull = days.some(d => d.moves.some(m => ['hpull', 'vpull'].includes(PATTERN[m.exerciseId])));
    if (!pull) notes.push('There is no pulling exercise that fits. A pull-up bar or one dumbbell would let the plan train your back.');
  }
  if (p.goal === 'weight') notes.push('Exercise helps you keep muscle while losing fat. Losing weight itself depends mostly on food.');
  if ((prof.age ?? 30) >= 65) notes.push('Jumps are left out and the weights start lighter. Hold a wall for the balance exercises.');
  if ((prof.age ?? 30) < 18) notes.push('Weights stay light with 10 or more reps. Train with a coach or an adult who knows the lifts.');
  if (p.sore.length) notes.push(`Exercises that load your ${p.sore.join(' and ')} hard are left out. If the pain is new, strong or lasting, see a doctor or physiotherapist first.`);
  if (prof.level === 'beginner' && p.goal === 'strength') notes.push('As a beginner you get stronger with 5 to 10 reps too, so the plan starts there while you learn the lifts.');
  return { days, notes, sets };
}

/** another exercise for the same place in the plan */
export function swap(plan: Plan, di: number, mi: number, prof: Profile, p: Prefs, logs: ExerciseLog[], skip: string[]): Move | null {
  const d = plan.days[di], m = d.moves[mi], used = new Map<string, number>(); plan.days.forEach(x => x.moves.forEach(y => used.set(y.exerciseId, (used.get(y.exerciseId) ?? 0) + 1)));
  const c = candidates(m.slot, prof, p, logs, used, d.moves.map(x => x.exerciseId), 5).find(e => !skip.includes(e.id));
  return c ? toMove(c, m.slot, prof, p, logs, mi < 3) : null;
}

export const toItems = (plan: Plan, id: () => string): PlanItem[] => plan.days.flatMap(d => d.moves.map(m => ({ id: id(), exerciseId: m.exerciseId, day: d.day, sets: m.sets, reps: m.reps, holdSec: m.holdSec, weightKg: m.weightKg })));

// ───────────────────────── warm-up ─────────────────────────
export interface WarmStep { exerciseId: string; seconds: number; note: string }
const REGION: [MuscleId[], string[]][] = [
  [['quads', 'glutes', 'hamstrings', 'adductors', 'hipFlexors'], ['hip_circles', 'leg_swings', 'squat_to_stand', 'side_leg_swings', 'knee_hugs', 'straight_leg_kicks', 'greatest_stretch', 'marching_bridge']],
  [['calves'], ['ankle_rocks']],
  [['chest', 'frontDelt', 'sideDelt', 'triceps'], ['arm_circles', 'arm_swings', 'scapular_push_up', 'shoulder_rolls', 'inchworm']],
  [['lats', 'upperBack', 'rearDelt', 'traps', 'biceps'], ['shoulder_rolls', 'thread_needle', 'arm_swings', 'cat_cow']],
  [['abs', 'obliques', 'lowerBack'], ['cat_cow', 'bird_dog', 'torso_twists']],
  [['forearms'], ['wrist_circles']],
];
/** 3 to 5 minutes matched to the muscles of the session: pulse first, then the joints it uses */
export function warmupFor(ids: string[], prof: Profile, sore: string[] = [], quiet = false, minutes = 5): WarmStep[] {
  const ex = ids.map(i => byId(i)!).filter(Boolean); if (!ex.length || ex.every(e => ['flow', 'stretch'].includes(PATTERN[e.id]))) return [];
  const ok = (i: string) => !sore.some(a => HARD_ON[a as Area]?.has(i)) && !(IMPACT.has(i) && (quiet || (prof.age ?? 30) >= 60 || prof.level === 'beginner'));
  const load: Partial<Record<MuscleId, number>> = {}; ex.forEach((e, i) => e.primary.forEach(m => { load[m] = (load[m] ?? 0) + (i < 3 ? 2 : 1); }));
  const regions = REGION.map(([m, l]) => [m.reduce((s, x) => s + (load[x] ?? 0), 0), l.filter(ok)] as const).filter(r => r[0] > 0 && r[1].length).sort((a, b) => b[0] - a[0]);
  const n = minutes <= 3 ? 3 : 5, out: WarmStep[] = [], raise = ['jumping_jack', 'butt_kicks', 'march_in_place'].find(ok) ?? 'march_in_place';
  out.push({ exerciseId: raise, seconds: 60, note: 'Easy pace, until you feel warmer' });
  for (let k = 0; out.length <= n && k < 4; k++) for (const [, l] of regions) if (l[k] && out.length <= n && !out.some(o => o.exerciseId === l[k])) out.push({ exerciseId: l[k], seconds: byId(l[k])!.perSide ? 50 : 35, note: byId(l[k])!.perSide ? 'Switch sides halfway' : 'Slow and smooth' });
  return out;
}
/** lighter practice sets before the first heavy lift */
export function rampSets(weightKg: number | undefined, e: Exercise | undefined): { kg: number; reps: number }[] {
  if (!e || !weightKg || weightKg < 15 || e.mode !== 'weighted') return [];
  const r = (x: number) => Math.max(/^barbell/i.test(e.equipment) ? Math.min(20, weightKg) : 1, Math.round(x / 2.5) * 2.5);
  const a = { kg: r(weightKg * .5), reps: 8 }, b = { kg: r(weightKg * .75), reps: 4 };
  return a.kg >= weightKg ? [] : b.kg > a.kg && b.kg < weightKg ? [a, b] : [a];
}
