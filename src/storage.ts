// Phone app: everything stays on the device.
import type { Handlers, Storage } from './storageTypes';
import { loadLocal, saveLocal } from './storageLocal';

let h: Handlers | null = null;
export const storage: Storage = {
  start(handlers) { h = handlers; loadLocal(handlers, 'device'); return () => { h = null; }; },
  save(s) { if (h) saveLocal(s, h); },
  useLocal() {},
};
