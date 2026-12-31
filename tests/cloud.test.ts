// Accounts and syncing, against the stand-in server when it runs (scripts/cloud_server.mjs), otherwise only the parts that need no server.
import { dec, enc, makeApi } from '../src/cloud/api';
import { Cloud, fromGuest, sayError, type KV } from '../src/cloud/engine';
import { DEFAULT, stable, type State } from '../src/logic/sync';
import type { AccountState } from '../src/storageTypes';

let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const body = { a: 1, b: 2.5, c: 'x', d: null, e: [{ f: true }, { f: false }], g: { h: [] } };
ok(stable(dec(enc(body))) === stable(body), 'records keep their values in the database format');
ok(Object.keys(fromGuest({ 'plan-1': {}, profile: { x: 1 } }, { 'plan-2': {}, 'log-2': {}, profile: {} })).join() === 'log-2', 'signing in keeps the account schedule and adds the workouts');
ok(Object.keys(fromGuest({}, { 'plan-2': {}, 'log-2': {}, profile: {} })).length === 3, 'an empty account takes everything');

const H = process.env.CLOUD_TEST ?? '', nap = (ms: number) => new Promise(r => setTimeout(r, ms));
const mem = () => { const m = new Map<string, string>(); return { m, get: async k => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); }, del: async k => { m.delete(k); } } as KV & { m: Map<string, string> }; };
const api = makeApi({ key: 'demo', project: 'demo-formflow', hosts: { auth: H + '/identitytoolkit.googleapis.com', token: H + '/securetoken.googleapis.com', db: H } });
function phone(kv = mem(), secret = mem()) {
  const p = { kv, secret, s: DEFAULT as State, where: '', acc: { on: false, state: 'saved' } as AccountState, c: null as unknown as Cloud, edit(f: (s: State) => State) { p.s = f(p.s); p.c.save(p.s); } };
  p.c = new Cloud(api, kv, secret, { onState: (s, w) => { p.s = s; p.where = w; p.c.save(s); }, onSlow() {}, onSaved() {}, onAccount: a => { p.acc = a; } }, 'device', 10);
  return p;
}
const id = (n: number) => 'abcdefgh' + (1.76e12 + n).toString(36);
const plan = (n: number, exerciseId = 'plank') => ({ id: id(n), exerciseId, day: 0, sets: 3 }), log = (n: number) => ({ id: id(n), exerciseId: 'plank', date: '2026-12-2' + (n % 10), sets: [{ holdSec: 30, done: true }] });
const until = async (f: () => boolean, m: string) => { for (let i = 0; i < 100 && !f(); i++) await nap(50); ok(f(), m); };
const post = (p: string, b = '') => fetch(H + p, { method: 'POST', body: b });
const records = async (uid: string) => Object.entries(await (await post('/__db')).json() as Record<string, any>).filter(([k]) => k.includes(uid));
const fail = async (f: () => Promise<unknown>) => { try { await f(); return ''; } catch (e) { return (e as { code: string }).code; } };

async function live() {
  const mail = 'a' + Date.now() + '@example.com', other = 'b' + Date.now() + '@example.com';
  const A = phone(); await A.c.start(); ok(A.where === 'device' && A.acc.on && !A.acc.email, 'starts without an account');
  A.edit(s => ({ ...s, onboarded: true, profile: { ...s.profile, name: 'Asha' }, plan: [plan(1)], logs: [log(2)] }));
  await A.c.signUp(mail, 'correct horse'); ok(A.where === 'cloud' && A.acc.email === mail && A.s.plan.length === 1, 'sign-up keeps what was entered before');
  await until(() => A.acc.state === 'saved', 'and saves it in the database'); const uid = A.s.owner!; ok((await records(uid)).length === 3, 'as three records');
  ok(!A.kv.m.has('formflow:v1'), 'the copy without an account is gone'); ok(![...A.kv.m.values()].some(v => v.includes('horse')) && ![...A.secret.m.values()].some(v => v.includes('horse')), 'the password is not kept anywhere');
  ok((await fail(() => A.c.signIn('x', 'y'))) !== '', 'a wrong email is refused'); const e2 = await fail(() => phone().c.signUp(mail, 'whatever12')); ok(e2 === 'EMAIL_EXISTS' && sayError({ code: e2 }).includes('already'), 'the same email cannot sign up twice');
  const B = phone(); await B.c.start(); ok(/INVALID/.test(await fail(() => B.c.signIn(mail, 'wrong password'))), 'a wrong password is refused');
  B.edit(s => ({ ...s, onboarded: true, plan: [plan(5, 'pushup')], logs: [log(6)] }));
  await B.c.signIn(mail, 'correct horse'); ok(B.s.profile.name === 'Asha' && B.s.plan.length === 1 && B.s.plan[0].id === id(1) && B.s.logs.length === 2, 'a second phone gets the plan, and its own workouts are added');
  await until(() => B.acc.state === 'saved', 'second phone saved'); await A.c.sync(true); ok(A.s.logs.length === 2, 'the first phone sees them');
  await A.edit(s => ({ ...s, plan: [] })); await until(() => A.acc.state === 'saved', 'deleting is saved'); await B.c.sync(true); ok(B.s.plan.length === 0, 'and reaches the other phone'); ok(!JSON.stringify((await records(uid)).find(([k]) => k.includes('plan-'))).includes('plank'), 'a deleted record leaves no content behind');
  // no internet
  await post('/__down', '1'); A.edit(s => ({ ...s, plan: [plan(7)] })); await until(() => A.acc.state === 'offline', 'works without internet'); ok(sayError({ code: await fail(() => A.c.signOut()) }) !== '' && A.where === 'cloud', 'signing out with unsent changes is stopped');
  const A2 = phone(A.kv, A.secret); A.c.stop(); await A2.c.start(); ok(A2.s.plan.length === 1 && A2.s.owner === uid, 'opening the app offline shows everything');
  await post('/__down', '0'); await A2.c.sync(true); ok(A2.acc.state === 'saved' && (await records(uid)).some(([k, v]) => k.includes(id(7)) && v.fields.d), 'and it is sent when the internet is back');
  // confirming the email
  const codes = (await (await post('/__oob')).json() as any).oobCodes.filter((o: any) => o.email === mail && o.requestType === 'VERIFY_EMAIL'); ok(codes.length >= 1 && !A2.acc.confirmed, 'sign-up sends a link to confirm the email'); await fetch(codes[codes.length - 1].oobLink); await A2.c.sync(true); ok(A2.acc.confirmed === true, 'and the app notices when it was opened');
  // edited on both phones
  B.edit(s => ({ ...s, profile: { ...s.profile, name: 'B' } })); A2.edit(s => ({ ...s, logs: [log(8), ...s.logs] })); await nap(600); await B.c.sync(true); await A2.c.sync(true); ok(A2.s.profile.name === 'B' && B.s.logs.length === 3 && B.s.plan.length === 1, 'changes on two phones both survive');
  // many records come in pages
  A2.edit(s => ({ ...s, logs: [...Array.from({ length: 450 }, (_, i) => log(100 + i)), ...s.logs] })); await until(() => A2.acc.state === 'saved', '450 workouts are sent'); const C = phone(); await C.c.start(); await C.c.signIn(mail, 'correct horse'); ok(C.s.logs.length === 453, 'and all arrive on a new phone');
  // another person on the same phone
  await C.c.signOut(); ok(!C.acc.email && C.s.logs.length === 0 && ![...C.kv.m.values()].some(v => v.includes('plank')) && C.secret.m.size === 0, 'signing out leaves nothing on the phone');
  await C.c.signUp(other, 'another pass'); ok(C.s.logs.length === 0 && C.s.owner !== uid, 'the next person starts empty');
  const s2 = await api.signIn(other, 'another pass'); ok((await fail(() => api.pull(uid, s2.token, ''))) === 'PERMISSION_DENIED', 'and cannot read the first person');
  // Google
  const card = (sub: string, email: string) => JSON.stringify({ sub, email, email_verified: true }), gm = 'g' + mail, G = phone(); await G.c.start(); await G.c.google(card('s' + gm, gm)); ok(G.acc.email === gm && G.acc.google === true && G.acc.confirmed === true, 'Google makes an account that is already confirmed');
  G.c.save({ ...G.s, logs: [{ id: 'gl1', exerciseId: 'plank', date: '2026-01-01', sets: [{ holdSec: 30, done: true }] }] }); await G.c.sync(); await G.c.signOut();
  await G.c.google(card('s' + gm, gm)); ok(G.s.logs.length === 1, 'and brings the workouts back'); ok((await fail(() => G.c.remove(card('x' + gm, 'x' + gm)))) === 'OTHER_ACCOUNT' && G.s.logs.length === 1, 'another Google account cannot delete it');
  await G.c.remove(card('s' + gm, gm)); ok(!G.acc.email, 'the same one can'); G.c.stop();
  // erase, reset, delete
  B.c.save({ ...DEFAULT }); ok(B.s.logs.length > 0 && Object.keys(B.s).length > 0 && (await records(uid)).length > 400, 'a leftover empty screen does not erase an account');
  await B.c.reset(mail); await B.c.reset('nobody' + mail); const oob = await (await post('/__oob')).json() as any; ok(oob.oobCodes.some((o: any) => o.email === mail), 'reset sends an email, and an unknown address gives the same answer');
  ok(/INVALID/.test(await fail(() => B.c.remove('nope nope'))) && (await records(uid)).length > 400, 'deleting needs the right password'); await B.c.remove('correct horse'); ok((await records(uid)).length === 0 && !B.acc.email, 'deleting removes every record'); ok((await fail(() => api.signIn(mail, 'correct horse'))) !== '', 'and the login');
  const D = phone(A2.kv, A2.secret); A2.c.stop(); await D.c.start(); ok(D.acc.state === 'login', 'another phone is asked to sign in again');
  D.c.stop(); C.c.stop(); B.c.stop();
}
(async () => { if (H) await live(); else console.log('(live part skipped: set CLOUD_TEST)'); if (fails) process.exit(1); console.log('all passed'); process.exit(0); })();
