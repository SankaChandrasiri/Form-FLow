// Phone app: with a database set up, each person can have an account; otherwise everything stays on the phone.
import { cloudOn } from './cloud/config';
import { cloudStorage } from './cloud';
import type { Handlers, Storage } from './storageTypes';
import { loadLocal, saveLocal } from './storageLocal';

let h: Handlers | null = null;
const phoneOnly: Storage = {
  start(handlers) { h = handlers; loadLocal(handlers, 'device'); return () => { h = null; }; },
  save(s) { if (h) saveLocal(s, h); },
  useLocal() {},
};
export const storage: Storage = cloudOn ? cloudStorage('device') : phoneOnly;
