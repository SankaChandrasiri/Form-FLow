// Web page: with a database set up and outside claude.ai, people sign in as in the phone app. Otherwise it saves to the viewer's private space on claude.ai when the page is opened there, otherwise to this browser.
import { diff, fromDocs, overlay, stable, toDocs, type Doc, type Docs, type State } from './logic/sync';
import { cloudOn } from './cloud/config';
import { cloudStorage } from './cloud';
import type { Handlers, Storage } from './storageTypes';
import { loadLocal, saveLocal } from './storageLocal';

let h: Handlers | null = null;
let mode: 'none' | 'account' | 'browser' = 'none';
let col: any = null;
let last: Docs = {};
const queue = new Map<string, Doc | null>();
let busy = false;
let stop: (() => void) | null = null;

async function flush() {
  if (busy) return;
  busy = true;
  while (queue.size && col) {
    const [id, body] = queue.entries().next().value as [string, Doc | null];
    try {
      if (body) await col.doc(id).set(body); else await col.doc(id).delete();
      if (queue.get(id) === body) queue.delete(id); // unless it changed again meanwhile
      if (!queue.size) h?.onSaved(true);
    } catch {
      h?.onSaved(false);
      await new Promise(r => setTimeout(r, 4000 + Math.random() * 2000));
    }
  }
  busy = false;
}

function local() {
  if (mode !== 'none' || !h) return;
  mode = 'browser'; stop?.(); stop = null;
  loadLocal(h, 'browser');
}

async function connect() {
  const claude = (window as any).claude;
  if (!claude?.use) return local();
  const slow = setTimeout(() => { if (mode === 'none') h?.onSlow(); }, 10000);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user ? await user.id() : null;
    if (!id) { clearTimeout(slow); return local(); }
    if (mode !== 'none') return;
    col = db.collection('data/users/' + id);
    stop = col.onSnapshot((snap: any) => {
      if (snap.metadata.fromCache || mode === 'browser') return; // only trust what the store has confirmed
      clearTimeout(slow);
      const remote: Docs = {};
      for (const d of snap.docs) remote[d.id] = d.data();
      const now = overlay(remote, queue);
      const first = mode === 'none';
      mode = 'account';
      if (!first && stable(now) === stable(last)) return;
      last = now;
      h?.onState(fromDocs(now), 'account');
    }, () => { clearTimeout(slow); if (mode === 'none') local(); else h?.onSaved(false); });
  } catch { clearTimeout(slow); local(); }
}

const onClaude: Storage = {
  start(handlers) { h = handlers; connect(); return () => { stop?.(); stop = null; h = null; mode = 'none'; }; },
  save(s: State) {
    if (mode === 'browser' && h) { saveLocal(s, h); return; }
    if (mode !== 'account') return;
    const next = toDocs(s);
    const ops = Object.entries(diff(last, next));
    if (!ops.length) return;
    last = next;
    for (const [k, v] of ops) { queue.delete(k); queue.set(k, v); }
    flush();
  },
  useLocal: local,
};
export const storage: Storage = cloudOn && !(window as any).claude ? cloudStorage('browser') : onClaude;
