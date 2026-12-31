// Storage with accounts, used by the phone app and by a web build that is not on claude.ai.
import { AppState } from 'react-native';
import type { Auth, Handlers, Storage } from '../storageTypes';
import { makeApi } from './api';
import { HOSTS, KEY, PROJECT } from './config';
import { Cloud } from './engine';
import { googleOn, googleToken } from './google';
import { kv } from './kv';
import { secret } from './secret';

export function cloudStorage(guestAs: 'device' | 'browser'): Storage {
  let c: Cloud | null = null; const me = () => { if (!c) throw new Error('not started'); return c; };
  const auth: Auth = { signUp: (e, p) => me().signUp(e, p), signIn: (e, p) => me().signIn(e, p), reset: e => me().reset(e), confirm: () => me().confirm(), signOut: f => me().signOut(f), remove: async p => me().remove(p ?? await googleToken()), ...(googleOn ? { google: async () => me().google(await googleToken()) } : {}), syncNow: () => me().sync(true) };
  return {
    start(h: Handlers) {
      c = new Cloud(makeApi({ key: KEY, project: PROJECT, hosts: HOSTS }), kv, secret, h, guestAs); c.start();
      const sub = AppState.addEventListener('change', s => { if (s === 'active') c?.sync(true); });
      return () => { sub.remove(); c?.stop(); c = null; };
    },
    save: s => c?.save(s), useLocal() {}, auth,
  };
}
