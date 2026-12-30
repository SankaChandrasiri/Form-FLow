import { byId } from '../src/data/exercises';
import { PROGRAMS } from '../src/data/programs';
import { HARD_ON, type Area } from '../src/data/tags';
import { build, firstSize, gearOf, recommend, sizesOf, toPlan } from '../src/logic/programs';
import { canDo, DEFAULT_PREFS, PLACE_GEAR } from '../src/logic/planner';
import { suggest } from '../src/logic/suggest';
import type { PlanItem, Prefs, Profile, SetLog } from '../src/logic/types';
import { amount, nextInCircuit, restAfter, startSets, timed } from '../src/logic/workout';
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const P = (x: Partial<Profile> = {}): Profile => ({ name: '', bodyweightKg: 70, level: 'intermediate', age: 30, ...x });
let n = 0; const uid = () => 'x' + n++; const prog = (id: string) => PROGRAMS.find(p => p.id === id)!;

ok(PROGRAMS.length === 24 && new Set(PROGRAMS.map(p => p.id)).size === 24, `${PROGRAMS.length} programs, no double ids`);
ok(PROGRAMS.every(p => p.days.every(d => d.blocks.every(b => ('circuit' in b ? b.circuit : [b]).every(m => byId(m.id))))), 'every exercise exists');
ok(PROGRAMS.every(p => p.days.length === p.week.length), 'every program has a weekday for each session');
const text = JSON.stringify(PROGRAMS).toLowerCase(); ok(!/holland|spider|marvel|thor\b|hemsworth|larson|bruce|schwarz|crossfit|cindy|murph|tabata|stronglifts|starting strength|reddit|nhs|captain/.test(text), 'no celebrity, film or brand names');

// every program × size × person
let runs = 0; const fails: string[] = [];
for (const p of PROGRAMS) for (const size of sizesOf(p)) for (const level of ['beginner', 'intermediate', 'advanced'] as const) for (const place of ['gym', 'home', 'outdoor', 'anywhere'] as const) for (const sore of [[], ['knees'], ['back', 'wrists'], ['shoulders']] as string[][]) for (const age of [16, 30, 70]) {
  const prefs: Prefs = { ...DEFAULT_PREFS, place, gear: PLACE_GEAR[place], sore, quiet: place === 'home' }, prof = P({ level, age, prefs }), b = build(p, size, prof, [], p.week); runs++;
  for (const d of b.days) for (const it of d.items) { const e = byId(it.exerciseId)!;
    if (!canDo(e, prefs.gear) || sore.some(a => HARD_ON[a as Area].has(e.id)) || !(it.sets > 0) || !(it.reps || it.holdSec) || (it.repsList && it.repsList.length !== it.sets)) fails.push(`${p.id} ${size} ${level} ${place} ${sore} ${e.id} ${JSON.stringify(it)}`); }
  if (b.days.some(d => new Set(d.items.map(i => i.exerciseId)).size !== d.items.length && p.id !== 'sun_flow')) fails.push(`${p.id} ${size} ${level} ${place} ${sore} double exercise`);
  if (place === 'gym' && !sore.length && age === 30 && b.days.some(d => d.items.length < Math.min(3, p.days[0].blocks.length))) fails.push(`${p.id} ${size} ${level} nearly empty`);
}
ok(!fails.length, `${runs} combinations fit equipment, sore areas and level ${fails.slice(0, 4).join(' | ')}`);

const adv = P({ level: 'advanced' });
const full = build(prog('hero_ladder'), 'full', adv, [], [1]); ok(full.reps === 1500 && full.days[0].items[0].repsList!.length === 19 && Math.max(...full.days[0].items[0].repsList!) === 10, 'the full ladder is 1,500 reps, up to 10 and back');
ok(build(prog('hero_ladder'), 'starter', P(), [], [1]).reps === 135, 'the starter ladder is 135');
const hero = build(prog('hero_circuit'), 'full', adv, [], [0, 3]).days[0].items; ok(hero.map(i => i.exerciseId).join() === 'bear_crawl,shoulder_taps,thruster,renegade_row,push_up' && hero[0].holdSec === 60 && hero[2].reps === 20 && hero.every(i => i.sets === 4 && i.roundRest === 60), 'the full circuit is as published');
ok(build(prog('hero_circuit'), 'starter', P({ level: 'beginner' }), [], [0]).days[0].items.every(i => i.sets === 2 && (i.reps ?? 0) <= 20), 'its starter is 2 rounds with fewer reps');
ok(PROGRAMS.filter(p => p.hard).every(p => firstSize(p, P()) === 'starter') && PROGRAMS.every(p => (['beginner', 'intermediate', 'advanced'] as const).every(l => firstSize(p, P({ level: l })) !== 'full')), 'nobody starts on Full');
ok(build(prog('strength_5x5'), 'standard', P(), [], [0, 2, 4]).changes.length === 0 && build(prog('hero_circuit'), 'full', P({ level: 'beginner' }), [], [0], false).changes.length === 0, 'the original stays the original when asked');
const plan: PlanItem[] = toPlan(build(prog('superset_35'), 'standard', P(), [], [0, 3]), uid); ok(new Set(plan.map(i => i.circuit)).size === 6 && new Set(plan.map(i => i.id)).size === plan.length, 'each superset on each day is its own circuit');

// walking through a circuit
const day = plan.filter(i => i.day === 0), sets: Record<string, SetLog[]> = {}, seq: string[] = []; day.forEach(i => { sets[i.id] = startSets(i, suggest(byId(i.exerciseId)!, P(), [], i)); });
let at = 0; for (let k = 0; k < 18; k++) { const s = sets[day[at].id], r = s.findIndex(x => !x.done); seq.push(`${at}${r}`); s[r].done = true; at = nextInCircuit(day, at, sets); }
ok(seq.join(' ') === '00 10 01 11 02 12 20 30 21 31 22 32 40 50 41 51 42 52', 'circuits run round by round, then the next one starts'); ok(at === 5, 'and it stays on the last exercise at the end');
ok(sets[day[0].id].map(x => x.reps).join() === '5,5,7', 'each set has its own reps'); const ex = (i: number) => byId(day[i].exerciseId)!; ok(restAfter(day, 0, ex(0)) === 0 && restAfter(day, 1, ex(1)) === 120, 'rest only after each round');
// timed
const seven = toPlan(build(prog('seven_minutes'), 'standard', P(), [], [0]), uid), pu = seven.find(i => i.exerciseId === 'push_up')!; ok(timed(byId('push_up')!, pu) && startSets(pu, suggest(byId('push_up')!, P(), [], pu))[0].holdSec === 30 && startSets(pu, suggest(byId('push_up')!, P(), [], pu))[0].reps === undefined, 'push-ups can run by the clock'); ok(amount(pu, byId('push_up')!) === '2 × 30 s', 'and say so');
const log = { id: '1', exerciseId: 'push_up', date: '2026-12-01', sets: [{ reps: 1, done: true }], special: 'ladder' as const }; ok(suggest(byId('push_up')!, P(), [log]).action === 'start', 'a ladder does not lower the next goal');
ok(recommend(P({ level: 'beginner' }))[0].id === 'full_body_3' && recommend(P({ age: 70, level: 'beginner' }))[0].id === 'strong_steady' && recommend(P({ prefs: { ...DEFAULT_PREFS, place: 'anywhere' } }))[0].place === 'none', 'suggestions suit the person'); ok(recommend(P({ age: 16 })).every(p => !p.hard), 'very hard programs are hidden for under 18'); ok(gearOf(prog('hero_circuit')).join() === 'dumbbells', 'equipment is listed');
console.log(bad ? 'SOME FAILED' : 'all passed'); if (bad) process.exit(1);
