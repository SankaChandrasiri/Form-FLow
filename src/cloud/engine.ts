// Accounts. Every change is written to the phone first and then sent to the database, so the app also works without internet.
// Each account has its own records on the phone and in the database; signing out takes them off the phone.
import { DEFAULT, diff, fromDocs, stable, toDocs, type Doc, type Docs, type State } from '../logic/sync';
import type { AccountState, Handlers } from '../storageTypes';
import { CloudError, type Api, type User } from './api';

export interface KV { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; del(k: string): Promise<void> }
interface Saved { docs: Docs; queue: Docs | Record<string, Doc | null>; cursor: string }
type Session = Awaited<ReturnType<Api['signIn']>>;

const GUEST = 'formflow:v1', USER = 'formflow.user', acct = (uid: string) => 'formflow:acct:' + uid;
/** codes that mean: this login no longer works, ask for the password again */
const LOGIN = ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'MISSING_REFRESH_TOKEN', 'INVALID_GRANT_TYPE'];

/** What to add to an account when someone who used the app without one signs in: their workouts always, their schedule only if the account has none. */
export function fromGuest(account: Docs, guest: Docs): Docs {
  const hasPlan = Object.keys(account).some(k => k.startsWith('plan-'));
  return Object.fromEntries(Object.entries(guest).filter(([k]) => !account[k] && (k.startsWith('log-') || k === 'profile' || !hasPlan)));
}

export class Cloud {
  private user: User | null = null;
  private token = ''; private until = 0;
  private data: Saved = { docs: {}, queue: {}, cursor: '' };
  private guest: State = DEFAULT;
  private running: Promise<void> | null = null; private again = false; private wantPull = false; private shown = false;
  private timer: ReturnType<typeof setTimeout> | null = null; private tries = 0;
  private writing: Promise<void> = Promise.resolve();
  private state: AccountState['state'] = 'saved';
  constructor(private api: Api, private kv: KV, private secret: KV, private h: Handlers, private guestAs: 'device' | 'browser' = 'device', private wait = 700) {}

  // ---- on the phone
  private write(k: string, v: string) { this.writing = this.writing.then(() => this.kv.set(k, v)).then(() => this.h.onSaved(true), () => this.h.onSaved(false)); return this.writing; }
  private keep() { return this.user ? this.write(acct(this.user.uid), JSON.stringify(this.data)) : Promise.resolve(); }
  private show() { this.shown = true; this.h.onState({ ...fromDocs(this.data.docs), owner: this.user!.uid }, 'cloud'); }
  private tell(state = this.state) { this.state = state; this.h.onAccount({ on: true, email: this.user?.email, confirmed: this.user?.ok, google: this.user?.google, state }); }

  async start() {
    let u: User | null = null;
    try { u = JSON.parse((await this.secret.get(USER)) ?? 'null'); } catch { /* unreadable: ask again */ }
    try { const raw = await this.kv.get(GUEST); if (raw) this.guest = { ...DEFAULT, ...JSON.parse(raw) }; } catch { /* missing or damaged */ }
    if (!u) { this.tell(); this.h.onState(this.guest, this.guestAs); return; }
    this.user = u; let had = false;
    try { const raw = await this.kv.get(acct(u.uid)); if (raw) { this.data = JSON.parse(raw); had = true; } } catch { /* fetched again below */ }
    this.tell('sending');
    if (had) this.show(); else this.h.onSlow();
    await this.sync(true);
  }

  save(s: State) {
    if ((s.owner ?? '') !== (this.user?.uid ?? '')) return; // a leftover from before signing in or out
    if (!this.user) { this.guest = s; this.write(GUEST, JSON.stringify(s)); return; }
    const next = toDocs(s), ops = diff(this.data.docs, next);
    if (!Object.keys(ops).length) return;
    this.data = { ...this.data, docs: next, queue: { ...this.data.queue, ...ops } };
    this.keep(); if (this.state !== 'login') this.tell('sending');
    this.later(this.wait);
  }

  // ---- with the database
  private later(ms: number) { if (this.timer) clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = null; this.sync(); }, ms); }
  /** sends what is waiting; with pull, also fetches what other phones changed */
  sync(pull = false): Promise<void> {
    if (pull) this.wantPull = true;
    if (this.running) { this.again = true; return this.running; }
    this.running = (async () => {
      do {
        this.again = false; const u = this.user; if (!u) break;
        try {
          await this.send(u);
          if (this.wantPull) { this.wantPull = false; try { await this.fetchNew(u); } catch (e) { this.wantPull = true; throw e; } }
          if (this.user !== u) break;
          if (pull && !u.ok) await this.look(u);
          this.tries = 0; this.tell(Object.keys(this.data.queue).length ? 'sending' : 'saved');
          if (Object.keys(this.data.queue).length) this.again = true;
        } catch (e) {
          if (this.user !== u) break;
          const code = (e as CloudError).code;
          if (LOGIN.includes(code)) { this.tell('login'); break; }
          if (code === 'UNAUTHENTICATED') this.until = 0; // the pass ran out early: get a new one next time
          this.tell(code === 'NETWORK' ? 'offline' : 'problem');
          this.later(Math.min(5000 * 2 ** this.tries++, 120000)); break;
        }
      } while (this.again);
    })().finally(() => { this.running = null; });
    return this.running;
  }
  private async pass(u: User) {
    if (this.token && Date.now() < this.until) return this.token;
    const r = await this.api.renew(u.refresh);
    this.token = r.token; this.until = r.until;
    if (r.refresh && r.refresh !== u.refresh) { u.refresh = r.refresh; await this.secret.set(USER, JSON.stringify(u)); }
    return r.token;
  }
  /** has the confirmation link been opened? */
  private async look(u: User) { try { if (await this.api.confirmed(await this.pass(u))) { u.ok = true; await this.secret.set(USER, JSON.stringify(u)); } } catch { /* asked again next time */ } }
  async confirm() { if (this.user) await this.api.confirm(await this.pass(this.user)); }
  private async send(u: User) {
    for (;;) {
      const ops = Object.entries(this.data.queue).slice(0, 200) as [string, Doc | null][];
      if (!ops.length) return;
      await this.api.push(u.uid, await this.pass(u), ops);
      if (this.user !== u) return;
      const queue = { ...this.data.queue };
      for (const [id, body] of ops) if (queue[id] === body) delete queue[id]; // unless it changed again meanwhile
      this.data = { ...this.data, queue }; await this.keep();
    }
  }
  private async fetchNew(u: User) {
    // look back two minutes more, so a record that was being saved during the last look is not missed
    const since = this.data.cursor ? new Date(Date.parse(this.data.cursor) - 120000).toISOString() : '';
    const rows = await this.api.pull(u.uid, await this.pass(u), since);
    if (this.user !== u) return;
    const docs = { ...this.data.docs }; let cursor = this.data.cursor;
    for (const r of rows) { if (r.t > cursor) cursor = r.t; if (r.id in this.data.queue) continue; if (r.body) docs[r.id] = r.body; else delete docs[r.id]; }
    const changed = stable(docs) !== stable(this.data.docs);
    this.data = { ...this.data, docs, cursor }; await this.keep();
    if (changed || !this.shown) this.show();
  }

  // ---- what the person can do
  private async enter(s: Session, data: Saved) {
    this.data = data; this.user = s.user; this.token = s.token; this.until = s.until; this.tries = 0;
    await this.keep(); await this.secret.set(USER, JSON.stringify(s.user));
    this.guest = DEFAULT; await this.kv.del(GUEST);
    this.show(); this.tell('sending'); this.sync();
  }
  async signUp(email: string, password: string) {
    const s = await this.api.signUp(email.trim(), password), docs = toDocs(this.guest);
    await this.enter(s, { docs, queue: { ...docs }, cursor: '' });
    this.api.confirm(s.token).catch(() => {}); // training goes on while the email is not confirmed
  }
  async signIn(email: string, password: string) {
    await this.come(await this.api.signIn(email.trim(), password));
  }
  /** the same button makes a new account and opens an old one */
  async google(token: string) { await this.come(await this.api.google(token)); }
  private async come(s: Session) {
    if (this.user) { // the login had expired: carry on with what is on the phone
      if (this.user.uid !== s.user.uid) throw new CloudError('OTHER_ACCOUNT');
      this.user = s.user; this.token = s.token; this.until = s.until; this.tries = 0; await this.secret.set(USER, JSON.stringify(s.user));
      this.tell('sending'); this.sync(true); return;
    }
    const docs: Docs = {}; let cursor = '';
    for (const r of await this.api.pull(s.user.uid, s.token, '')) { if (r.body) docs[r.id] = r.body; if (r.t > cursor) cursor = r.t; }
    const add = fromGuest(docs, toDocs(this.guest));
    await this.enter(s, { docs: { ...docs, ...add }, queue: { ...add }, cursor });
  }
  async reset(email: string) {
    // the same answer whether or not the address has an account, so nobody can test who uses the app
    try { await this.api.reset(email.trim()); } catch (e) { if ((e as CloudError).code !== 'EMAIL_NOT_FOUND') throw e; }
  }
  private async leave() {
    const u = this.user; if (this.timer) clearTimeout(this.timer); this.timer = null;
    this.user = null; this.token = ''; this.data = { docs: {}, queue: {}, cursor: '' }; this.guest = DEFAULT; this.wantPull = false; this.shown = false;
    await this.writing; await this.secret.del(USER); if (u) await this.kv.del(acct(u.uid)); await this.kv.del(GUEST);
    this.tell('saved'); this.h.onState(DEFAULT, this.guestAs);
  }
  /** signs out; stops with UNSENT when changes have not reached the database yet, unless `force` */
  async signOut(force = false) {
    if (!force && Object.keys(this.data.queue).length) { await this.sync(); if (Object.keys(this.data.queue).length) throw new CloudError('UNSENT'); }
    await this.leave();
  }
  /** deletes the records first, then the login; the password (or Google) is asked again because this cannot be undone */
  async remove(proof: string) {
    const u = this.user; if (!u) return;
    const s = u.google ? await this.api.google(proof) : await this.api.signIn(u.email, proof);
    if (s.user.uid !== u.uid) throw new CloudError('OTHER_ACCOUNT');
    if (this.timer) clearTimeout(this.timer); if (this.running) await this.running;
    for (const wave of [0, 1]) { // the second look catches records without a time or saved a moment ago
      const ids = (await this.api.pull(u.uid, s.token, '')).map(r => r.id); if (wave && !ids.length) break;
      for (let i = 0; i < ids.length; i += 200) await this.api.erase(u.uid, s.token, ids.slice(i, i + 200));
    }
    await this.api.remove(s.token); await this.leave();
  }
  stop() { if (this.timer) clearTimeout(this.timer); this.user = null; }
}

export const sayError = (e: unknown) => ({
  NETWORK: 'No connection. Check your internet and try again.',
  EMAIL_EXISTS: 'This email already has an account. Sign in instead.',
  INVALID_LOGIN_CREDENTIALS: 'The email or password is not right.', INVALID_PASSWORD: 'The email or password is not right.', EMAIL_NOT_FOUND: 'The email or password is not right.',
  INVALID_EMAIL: 'This email address does not look right.', MISSING_EMAIL: 'Enter your email address.',
  WEAK_PASSWORD: 'Choose a longer password.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Choose a stronger password.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes, or reset your password.',
  USER_DISABLED: 'This account has been switched off.',
  OPERATION_NOT_ALLOWED: 'Email login is not switched on for this app yet.', CONFIGURATION_NOT_FOUND: 'Login is not set up for this app yet.',
  USE_PASSWORD: 'This email already has a FormFlow password. Sign in with your email and password.',
  NO_GOOGLE_ACCOUNT: 'There is no Google account on this phone. Add one in the phone settings, or use your email.',
  GOOGLE_FAILED: 'Google sign-in did not work. Try again, or use your email.', INVALID_IDP_RESPONSE: 'Google sign-in did not work. Try again, or use your email.',
  OTHER_ACCOUNT: 'That is a different account. Sign out first, then sign in with it.',
} as Record<string, string>)[(e as CloudError)?.code] ?? 'Something went wrong. Try again in a moment.';
