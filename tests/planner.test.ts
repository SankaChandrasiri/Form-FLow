import { EXERCISES, byId } from '../src/data/exercises';
import { HARD_ON, IMPACT, PATTERN, SKILLED } from '../src/data/tags';
import { canDo, DEFAULT_PREFS, makePlan, needs, PLACE_GEAR, rampSets, swap, toItems, warmupFor } from '../src/logic/planner';
import type { Prefs, Profile } from '../src/logic/types';
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const missing = EXERCISES.filter(e => e.category !== 'warmup' && !PATTERN[e.id]).map(e => e.id);
ok(!missing.length, 'every exercise has a movement type: ' + missing);
const ghosts = [...Object.keys(PATTERN), ...Object.values(HARD_ON).flatMap(s => [...s]), ...IMPACT, ...SKILLED].filter(i => !byId(i)); ok(!ghosts.length, 'no unknown ids in the tables: ' + ghosts);
ok(needs(byId('push_up')!).length === 0 && needs(byId('incline_push_up')!).length === 0 && needs(byId('pull_up')!)[0][0] === 'pullup' && needs(byId('goblet_squat')!)[0].length === 2 && needs(byId('barbell_squat')!).length === 2, 'equipment is read correctly');
const levels = ['beginner', 'intermediate', 'advanced'] as const, places = Object.keys(PLACE_GEAR) as Prefs['place'][], goals = ['muscle', 'strength', 'fitness', 'weight', 'mobility'] as const, sores = [[], ['knees'], ['back'], ['shoulders'], ['wrists'], ['knees', 'back'], ['knees', 'back', 'shoulders', 'wrists']];
let n = 0; const bad: string[] = []; let short = 0; const thin: Record<string, number> = {};
for (const level of levels) for (const place of places) for (const goal of goals) for (const age of [15, 30, 70]) for (const nd of [1, 2, 3, 4, 5, 6]) for (const minutes of [20, 30, 45, 60]) for (const sore of sores) {
  const prof: Profile = { name: '', bodyweightKg: 70, level, age }, p: Prefs = { ...DEFAULT_PREFS, place, gear: PLACE_GEAR[place], goal, days: [0, 1, 2, 3, 4, 5].slice(0, nd), minutes, sore, maxKg: place === 'home' ? 12 : undefined };
  const plan = makePlan(prof, p, [], n); n++; const key = `${level} ${place} ${goal} ${age} ${nd}d ${minutes}m ${sore}`;
  if (plan.days.length !== nd) bad.push('days ' + key);
  for (const d of plan.days) {
    if (d.moves.length < 3) { short++; thin[`${place} ${goal} ${sore}`] = (thin[`${place} ${goal} ${sore}`] ?? 0) + 1; if (!d.moves.length) bad.push('empty ' + key); }
    if (d.minutes > minutes + 5) bad.push(`long ${d.minutes} ` + key);
    if (new Set(d.moves.map(m => m.exerciseId)).size !== d.moves.length) bad.push('twice ' + key);
    for (const m of d.moves) { const e = byId(m.exerciseId)!;
      if (!canDo(e, p.gear)) bad.push(e.id + ' equipment ' + key); if (sore.some(a => HARD_ON[a as 'knees'].has(e.id))) bad.push(e.id + ' sore ' + key);
      if (IMPACT.has(e.id) && age === 70) bad.push(e.id + ' jump ' + key); if (SKILLED.has(e.id) && level !== 'advanced') bad.push(e.id + ' skill ' + key);
      if (e.mode === 'weighted' && !(m.weightKg! > 0)) bad.push(e.id + ' weight ' + key); if (place === 'home' && m.weightKg && m.weightKg > 12) bad.push(e.id + ' too heavy ' + key);
      if (age === 15 && e.mode === 'weighted' && m.reps! < 8) bad.push(e.id + ' young ' + key); }
    for (const w of warmupFor(d.moves.map(m => m.exerciseId), prof, sore)) { if (sore.some(a => HARD_ON[a as 'knees'].has(w.exerciseId))) bad.push('warm ' + w.exerciseId + key); if (needs(byId(w.exerciseId)!).length) bad.push('warm needs gear'); }
  } }
ok(!bad.length, `${n} different people: every plan fits their equipment, sore areas, age, level and time ${bad.slice(0, 4)}`); console.log('days with fewer than 3 exercises:', short, Object.entries(thin).sort((a, b) => b[1] - a[1]).slice(0, 5));
const prof: Profile = { name: '', bodyweightKg: 70, level: 'intermediate', age: 30 };
for (const [nm, p] of [['gym, 4 days, muscle', { ...DEFAULT_PREFS, days: [0, 1, 3, 4], minutes: 60 }], ['home, 3 days', { ...DEFAULT_PREFS, place: 'home' as const, gear: ['dumbbell'], minutes: 45, maxKg: 15 }]] as [string, Prefs][]) {
  const plan = makePlan(prof, p), big = ['chest', 'lats', 'quads', 'glutes', 'hamstrings'] as const; console.log(nm, big.map(b => `${b} ${plan.sets[b] ?? 0}`).join(', '));
  ok(big.every(b => (plan.sets[b] ?? 0) >= 4), nm + ': every big muscle group gets weekly work');
}
const plan = makePlan(prof, DEFAULT_PREFS), s = swap(plan, 0, 0, prof, DEFAULT_PREFS, [], []);
ok(!!s && s.exerciseId !== plan.days[0].moves[0].exerciseId && plan.days[0].moves[0].slot.includes(PATTERN[s.exerciseId]), 'swap gives another exercise of the same type');
ok(JSON.stringify(makePlan(prof, DEFAULT_PREFS)) === JSON.stringify(plan) && JSON.stringify(makePlan(prof, DEFAULT_PREFS, [], 2)) !== JSON.stringify(plan), 'same answers give the same plan; shuffle changes it');
let k = 0; ok(toItems(plan, () => 'x' + k++).every(i => i.sets > 0 && DEFAULT_PREFS.days.includes(i.day)), 'the plan becomes schedule items on the chosen days');
const w = warmupFor(['barbell_squat', 'deadlift', 'lunge'], prof), u = warmupFor(['bench_press', 'overhead_press', 'pull_up'], prof); console.log(w.map(x => x.exerciseId), u.map(x => x.exerciseId));
ok(w.length >= 4 && w.some(x => ['hip_circles', 'leg_swings'].includes(x.exerciseId)) && u.some(x => x.exerciseId.startsWith('arm_')) && warmupFor(['pigeon_pose'], prof).length === 0, 'warm-up matches the workout, and yoga needs none');
ok(JSON.stringify(rampSets(80, byId('barbell_squat'))) === '[{"kg":40,"reps":8},{"kg":60,"reps":4}]' && rampSets(8, byId('biceps_curl')).length === 0, 'lighter practice sets before heavy lifts only');
for (const d of plan.days) console.log(d.day, d.title, d.minutes + ' min:', d.moves.map(m => `${m.exerciseId} ${m.sets}x${m.reps ?? m.holdSec + 's'}${m.weightKg ? '@' + m.weightKg : ''}`).join(', '));
if (fails) { console.log(fails + ' failed'); process.exit(1); } else console.log('all passed');
