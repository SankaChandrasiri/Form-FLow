// Turns a ready-made program into schedule entries that fit the person: size, level, equipment and sore areas.
import { byId, type Exercise } from '../data/exercises';
import { HARD_ON, PATTERN, type Area } from '../data/tags';
import { PROGRAMS, type Block, type PMove, type Program, type Size } from '../data/programs';
import { allowed, candidates, DEFAULT_PREFS, needs, startWeight } from './planner';
import type { ExerciseLog, PlanItem, Profile } from './types';
import { minutes, restAfter } from './workout';

export const SIZES: Record<Size, string> = { starter: 'Starter', standard: 'Standard', full: 'Full' };
export const sizesOf = (p: Program): Size[] => (p.rounds || p.peak ? (p.rounds && p.rounds.full === p.rounds.standard ? ['starter', 'standard'] : ['starter', 'standard', 'full']) : ['starter', 'standard']);
/** very hard programs are not offered to people under 18 */
export const isYoung = (prof: Profile) => prof.age !== null && prof.age < 18;
/** the size to begin with; nobody starts on Full */
export const firstSize = (p: Program, prof: Profile): Size => (prof.level === 'beginner' || (p.hard && prof.level !== 'advanced') ? 'starter' : 'standard');

/** easier or simpler moves for the same job, easiest to get to first */
const EASIER: Record<string, string[]> = {
  pull_up: ['inverted_row', 'lat_pulldown', 'one_arm_row', 'db_bent_row', 'superman'], chin_up: ['inverted_row', 'lat_pulldown', 'one_arm_row', 'db_bent_row', 'superman'], inverted_row: ['one_arm_row', 'db_bent_row', 'seated_cable_row', 'superman'], scapular_pull_up: ['superman', 'bird_dog'],
  dip: ['bench_dip', 'incline_push_up', 'knee_push_up'], bench_dip: ['incline_push_up', 'knee_push_up'], push_up: ['knee_push_up', 'incline_push_up'], renegade_row: ['db_bent_row', 'one_arm_row', 'superman'], thruster: ['goblet_squat', 'bodyweight_squat', 'glute_bridge'],
  sit_up: ['crunch', 'dead_bug'], jump_squat: ['bodyweight_squat', 'march_in_place'], high_knees: ['march_in_place'], jumping_jack: ['march_in_place'], power_clean: ['kettlebell_deadlift', 'db_deadlift', 'glute_bridge'], hanging_knee_raise: ['captains_knee_raise', 'reverse_crunch', 'dead_bug'], lying_leg_raise: ['reverse_crunch', 'dead_bug'],
  bulgarian_split_squat: ['split_squat', 'reverse_lunge', 'glute_bridge'], incline_curl: ['biceps_curl'], chest_supported_row: ['db_bent_row', 'one_arm_row'], single_leg_rdl: ['dumbbell_rdl', 'glute_bridge'], romanian_deadlift: ['dumbbell_rdl', 'glute_bridge'], barbell_squat: ['goblet_squat', 'bodyweight_squat', 'glute_bridge'], deadlift: ['kettlebell_deadlift', 'db_deadlift', 'glute_bridge'],
  shoulder_taps: ['bear_hold', 'plank'], side_plank: ['heel_taps', 'dead_bug'], bear_crawl: ['bear_hold', 'march_in_place'], wall_sit: ['glute_bridge'], split_squat: ['glute_bridge', 'side_leg_raise'], bodyweight_squat: ['glute_bridge'], reverse_lunge: ['single_leg_bridge', 'glute_bridge'], mountain_climber: ['bear_hold', 'march_in_place'], single_leg_bridge: ['glute_bridge'],
};
/** in Starter these change even when the person could do the harder one */
const SOFTEN = new Set(['pull_up', 'chin_up', 'dip', 'push_up', 'renegade_row', 'thruster', 'jump_squat', 'power_clean', 'sit_up', 'bench_dip']);

export interface ProgramDay { day: number; title: string; items: Omit<PlanItem, 'id'>[]; minutes: number }
export interface Change { from: string; to: string | null }
export interface Built { days: ProgramDay[]; changes: Change[]; reps: number }

const fits = (e: Exercise, prof: Profile, sore: string[], prefs: typeof DEFAULT_PREFS) =>
  (PATTERN[e.id] ? allowed(e, prof, prefs) : !sore.some(a => HARD_ON[a as Area]?.has(e.id)));

export function build(p: Program, size: Size, prof: Profile, logs: ExerciseLog[], week: number[], fit = true, tag = ''): Built {
  const prefs = { ...DEFAULT_PREFS, ...prof.prefs }, changes = new Map<string, Change>(); let reps = 0;
  const days = [...week].sort((a, b) => a - b).map((day, di): ProgramDay => {
    const d = p.days[di % p.days.length], items: Omit<PlanItem, 'id'>[] = [], ids = (b: Block) => ('circuit' in b ? b.circuit : [b]).map(m => m.id), used = new Set(d.blocks.flatMap(ids));
    const pick = (id: string): string | null => {
      let to = id; const e = byId(id)!, soft = size === 'starter' && p.group !== 'classic' && SOFTEN.has(id);
      if (!fit && !soft) return id;
      const ok = (x: string) => !used.has(x) && fits(byId(x)!, prof, prefs.sore, prefs);
      if (soft || (fit && !fits(e, prof, prefs.sore, prefs))) {
        const next = (EASIER[id] ?? []).find(x => (fit ? ok(x) : !used.has(x))) ?? (fit && PATTERN[id] ? candidates([PATTERN[id]], prof, prefs, logs, new Map(), [...used], 1)[0]?.id : undefined);
        if (next) to = next; else if (!fits(e, prof, prefs.sore, prefs)) { changes.set(id, { from: id, to: null }); return null; }
      }
      if (to !== id) { used.add(to); changes.set(id, { from: id, to }); }
      return to;
    };
    const put = (m: PMove, sets: number, more: Partial<PlanItem>) => {
      const id = pick(m.id); if (!id) return; const e = byId(id)!, was = byId(m.id)!, k = p.scale?.[size] ?? 1;
      const list = m.list && m.list.length > 1 ? m.list.slice(0, sets) : p.peak && m.list ? Array.from({ length: sets }, (_, i) => m.list![0] * (Math.min(i, sets - 1 - i) + 1)) : undefined;
      const item: Omit<PlanItem, 'id'> = { exerciseId: id, day, sets, program: p.id, rest: m.rest, ...more };
      // a hold stays a hold; reps become seconds only when the new move is a hold
      let n = m.reps ? Math.max(Math.min(5, m.reps), Math.round((m.reps * k) / (k < 1 ? 1 : 1))) : undefined;
      if (n && was.perSide !== e.perSide && e.perSide && !was.perSide && n > 12) n = Math.round(n / 2);
      if (e.mode === 'hold') item.holdSec = m.hold ? Math.max(10, Math.round((m.hold * k) / 5) * 5) : 20;
      else if (m.hold) item.holdSec = Math.max(10, Math.round((m.hold * k) / 5) * 5);
      else if (list) { item.repsList = list; item.reps = Math.max(...list); } else item.reps = n;
      if (e.mode === 'weighted') { const w = startWeight(e, prof, prefs, logs, item.reps); if (w) item.weightKg = more.circuit && (item.reps ?? 0) >= 10 ? Math.max(1, Math.round(w * .65)) : w; }
      reps += (e.perSide ? 2 : 1) * (list ? list.reduce((a, b) => a + b, 0) : item.holdSec ? 0 : (item.reps ?? 0) * sets);
      items.push(Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined)) as Omit<PlanItem, 'id'>);
    };
    d.blocks.forEach((b, bi) => {
      if (!('circuit' in b)) { put(b, size === 'starter' ? Math.min(b.sets, 2) : b.sets, {}); return; }
      const rounds = p.peak ? 2 * p.peak[size] - 1 : p.rounds?.[size] ?? (size === 'starter' ? Math.min(2, b.rounds) : b.rounds);
      b.circuit.forEach(m => put(m, rounds, { circuit: `${p.id}.${di}.${bi}${tag}`, roundRest: b.roundRest }));
    });
    const list = items.map((it, i) => { const ex = byId(it.exerciseId)!; return { ex, sets: it.sets, item: it as PlanItem, rest: restAfter(items as PlanItem[], i, ex) }; });
    return { day, title: d.title, items, minutes: minutes(list) };
  });
  return { days, changes: [...changes.values()], reps: Math.round(reps / Math.max(1, days.length)) };
}

export const toPlan = (b: Built, id: () => string): PlanItem[] => b.days.flatMap(d => d.items.map(it => ({ ...it, id: id() })));

/** equipment for the program as written, in plain words */
export function gearOf(p: Program): string[] {
  const out = new Set<string>(); const name: Record<string, string> = { dumbbell: 'dumbbells', kettlebell: 'kettlebell', barbell: 'barbell', rack: 'squat rack', bench: 'bench', pullup: 'pull-up bar', dip: 'dip bars', machine: 'gym machines', box: 'box or step' };
  p.days.forEach(d => d.blocks.forEach(b => ('circuit' in b ? b.circuit : [b]).forEach(m => needs(byId(m.id)!).forEach(g => { if (!g.some(x => out.has(name[x]))) out.add(name[g[0]]); }))));
  return [...out];
}
export const programById = (id?: string) => PROGRAMS.find(p => p.id === id);
/** programs that suit the person, best first */
export function recommend(prof: Profile): Program[] {
  const lv = { beginner: 0, intermediate: 1, advanced: 2 }, f = prof.prefs, me = lv[prof.level];
  const score = (p: Program) => {
    let x = 0; const gap = lv[p.level] - me; x -= gap > 0 ? gap * 4 : -gap; if (p.hard) x -= 1; if (p.group === 'classic') x += 1.5; if (p.id === 'ppl_3' || p.id === 'body_part_5') x -= 2; // each muscle only once a week
    const place = f?.place ?? 'gym'; x += place === 'gym' ? (p.place === 'gym' ? 2 : 0) : place === 'home' ? (p.place === 'dumbbells' ? 2 : p.place === 'none' ? 1 : p.place === 'gym' ? -4 : -1) : place === 'outdoor' ? (p.place === 'bar' ? 3 : p.place === 'none' ? 1 : -4) : p.place === 'none' ? 3 : -4;
    x -= Math.abs(p.week.length - (f?.days.length ?? 3)) * .7;
    if (f) { if (f.goal === 'mobility') x += p.group === 'gentle' ? 3 : -2; if (f.goal === 'strength' && /5/.test(p.name) && p.group === 'classic') x += 2; if (f.goal === 'weight' && p.group === 'short') x += 1.5; if (f.minutes <= 20) x += p.group === 'short' || p.group === 'focus' ? 2 : -1; }
    if ((prof.age ?? 30) >= 65) x += p.id === 'strong_steady' ? 8 : p.group === 'gentle' ? 3 : -2;
    return x + (p.id === 'full_body_3' ? .5 : 0);
  };
  return PROGRAMS.filter(p => !(p.hard && isYoung(prof))).sort((a, b) => score(b) - score(a));
}
