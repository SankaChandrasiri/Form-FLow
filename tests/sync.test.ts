import { DEFAULT, diff, fromDocs, overlay, stable, toDocs, type State } from '../src/logic/sync';

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
const id = (n: number) => 'abcdefgh' + (1.76e12 + n).toString(36);
const s: State = {
  onboarded: true, profile: { name: 'S', bodyweightKg: 70, level: 'beginner', age: null, figure: 'female' },
  plan: [{ id: id(1), exerciseId: 'biceps_curl', day: 0, sets: 3, weightKg: 50, notes: undefined }, { id: id(2), exerciseId: 'plank', day: 0, sets: 3 }],
  logs: [{ id: id(9), exerciseId: 'plank', date: '2026-12-23', sets: [] }, { id: id(8), exerciseId: 'biceps_curl', date: '2026-12-23', sets: [{ weightKg: 50, reps: 8, done: true }] }, { id: id(3), exerciseId: 'plank', date: '2026-12-20', sets: [] }],
};
ok(stable(fromDocs(toDocs(s))) === stable(JSON.parse(JSON.stringify(s))), 'state survives saving and loading, in order');
ok(Object.keys(toDocs(DEFAULT)).length === 0, 'nothing is written before the user starts');
ok(!fromDocs({}).onboarded, 'empty account shows the welcome screen');
ok(Object.keys(diff(toDocs(s), toDocs(s))).length === 0, 'no change, no write');
const t = { ...s, plan: [s.plan[1]], logs: [{ ...s.logs[0], date: '2026-12-22' }, ...s.logs.slice(1)] };
const d = diff(toDocs(s), toDocs(t));
ok(Object.keys(d).length === 2 && d['plan-' + id(1)] === null && !!d['log-' + id(9)], 'only the changed and removed records are written');
ok(stable(overlay(toDocs(s), Object.entries(d))) === stable(toDocs(t)), 'unsaved changes stay on top of what arrives');
ok(Object.values(diff(toDocs(s), toDocs(DEFAULT))).every(v => v === null), 'erase all deletes every record');
if (fails) process.exit(1);
console.log('all passed');
