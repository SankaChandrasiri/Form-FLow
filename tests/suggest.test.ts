import { suggest, e1rm, roundLoad, weeklySetsByMuscle } from '../src/logic/suggest';
import { byId } from '../src/data/exercises';
import type { ExerciseLog, Profile } from '../src/logic/types';

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
const P: Profile = { name: 'T', bodyweightKg: 70, level: 'beginner', age: 30 };
const I: Profile = { ...P, level: 'intermediate' };
const log = (id: string, date: string, sets: [number, number, number?][], reps?: number): ExerciseLog =>
  ({ id: date + id, exerciseId: id, date, sets: sets.map(([w, r, rpe]) => ({ weightKg: w, reps: r, rpe, done: true })), target: { reps } });

ok(Math.abs(e1rm(100, 5)! - 114.4) < 0.5, 'e1RM 100x5 ≈ 114 (Epley 116.7 / Brzycki 112.5)');
ok(e1rm(50, 15) === undefined, 'no e1RM above 10 reps');
ok(roundLoad(33.4) === 32.5 && roundLoad(7.3) === 7.5 && roundLoad(13.6) === 14, 'rounding to plate steps');

const curl = byId('biceps_curl')!, squat = byId('barbell_squat')!, bench = byId('bench_press')!;
// the user's example: biceps curl 50 kg, 3 sets
const s0 = suggest(curl, P, [], { sets: 3, weightKg: 50 });
ok(s0.sets === 3 && s0.weightKg === 50 && !!s0.warning, 'manual 50 kg curl kept but flagged: ' + s0.warning);
const s1 = suggest(squat, P, [], {}, '2026-12-17');
ok(s1.action === 'start' && s1.weightKg === 27.5, 'beginner squat start ≈ 0.4×BW → ' + s1.weightKg);
const s2 = suggest(squat, P, [log('barbell_squat', '2026-12-15', [[40, 12], [40, 12], [40, 12]])], {}, '2026-12-17');
ok(s2.action === 'increase' && s2.weightKg === 42.5 && s2.reps === 8, 'top of range → +~5% (capped by 10%): ' + s2.weightKg + ' ' + s2.reason);
const s3 = suggest(bench, P, [log('bench_press', '2026-12-15', [[40, 10], [40, 9], [40, 9]])], {}, '2026-12-17');
ok(s3.action === 'hold' && s3.reps === 10 && s3.weightKg === 40, 'in range → add a rep: ' + s3.reason);
const s4 = suggest(bench, P, [log('bench_press', '2026-12-15', [[40, 6], [40, 5]]), log('bench_press', '2026-12-12', [[40, 7], [40, 6]])], {}, '2026-12-17');
ok(s4.action === 'deload' && s4.weightKg === 35, 'two misses → ~−10% (to plate step): ' + s4.weightKg);
const s5 = suggest(bench, I, [log('bench_press', '2026-12-15', [[60, 10], [60, 9, 9.5]])], {}, '2026-12-17');
ok(s5.action === 'decrease' && s5.weightKg! < 60, 'intermediate RPE 9.5 vs 8 → trim: ' + s5.reason);
const s5b = suggest(bench, P, [log('bench_press', '2026-12-15', [[60, 10], [60, 9, 9.5]])], {}, '2026-12-17');
ok(s5b.weightKg === 60, 'beginner RPE ignored for load');
const s6 = suggest(bench, P, [log('bench_press', '2026-11-20', [[60, 10]])], {}, '2026-12-17');
ok(s6.action === 'decrease' && s6.weightKg === 55, 'after 27-day break → ~−10%');
const pu = byId('push_up')!;
const s7 = suggest(pu, P, [log('push_up', '2026-12-15', [[0, 10], [0, 10], [0, 11]], 10)], {}, '2026-12-17');
ok(s7.action === 'increase' && s7.reps === 11, 'push-ups +1 rep: ' + s7.reps);
const s8 = suggest(pu, P, [log('push_up', '2026-12-15', [[0, 20], [0, 21], [0, 20]], 20)], {}, '2026-12-17');
ok(s8.action === 'harder', 'push-ups 20+ → harder variation: ' + s8.reason);
const st = suggest(byId('hamstring_stretch')!, { ...P, age: 70 }, []);
ok(st.holdSec === 45, 'older adult stretch hold 45 s');
const vol = weeklySetsByMuscle([log('bench_press', '2026-12-15', [[40, 10], [40, 10], [40, 10]])], byId, '2026-12-17');
ok(vol.chest === 3 && vol.triceps === 1.5, 'weekly sets per muscle');
if (fails) { console.log(fails + ' failed'); process.exit(1); } else console.log('all passed');
