// The few Firebase calls the app needs: email login (Firebase Authentication) and saved records (Cloud Firestore), over plain HTTPS.
import type { Doc } from '../logic/sync';

export interface Conf { key: string; project: string; hosts: { auth: string; token: string; db: string } }
export interface User { uid: string; email: string; refresh: string; /** the email address was confirmed */ ok?: boolean; /** signed in with Google, so there is no password to ask for */ google?: boolean }
export interface Row { id: string; body: Doc | null; t: string }
export class CloudError extends Error { constructor(public code: string) { super(code); } }

type V = Record<string, any>;
export const enc = (x: unknown): V =>
  x === null || x === undefined ? { nullValue: null }
  : typeof x === 'boolean' ? { booleanValue: x }
  : typeof x === 'number' ? (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x })
  : typeof x === 'string' ? { stringValue: x }
  : Array.isArray(x) ? { arrayValue: { values: x.map(enc) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(x as object).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)])) } };
export const dec = (v: V): any =>
  'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? Number(v.doubleValue) : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue
  : 'arrayValue' in v ? (v.arrayValue.values ?? []).map(dec) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, dec(x as V)])) : null;

export function makeApi({ key, project, hosts }: Conf) {
  const root = `projects/${project}/databases/(default)/documents`;
  async function call(url: string, body: object | string, token?: string): Promise<any> {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const form = typeof body === 'string';
      const r = await fetch(url, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: form ? body : JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (r.ok && j) return j;
      const e = Array.isArray(j) ? j[0]?.error : j?.error;
      // login errors carry the code in "message", sometimes with an explanation after a colon; database errors in "status"
      throw new CloudError(String((token ? e?.status : e?.message) ?? 'HTTP_' + r.status).split(/[ :]/)[0]);
    } catch (e) { throw e instanceof CloudError ? e : new CloudError('NETWORK'); } finally { clearTimeout(timer); }
  }
  const auth = (what: string, body: object) => call(`${hosts.auth}/v1/accounts:${what}?key=${key}`, body);
  const session = (j: any) => ({ user: { uid: j.localId, email: j.email, refresh: j.refreshToken } as User, token: j.idToken as string, until: Date.now() + (Number(j.expiresIn) - 120) * 1000 });
  const path = (uid: string) => `${root}/users/${uid}`;
  return {
    signUp: async (email: string, password: string) => session(await auth('signUp', { email, password, returnSecureToken: true })),
    signIn: async (email: string, password: string) => session(await auth('signInWithPassword', { email, password, returnSecureToken: true })),
    google: async (token: string) => {
      const j = await auth('signInWithIdp', { postBody: `id_token=${encodeURIComponent(token)}&providerId=google.com`, requestUri: 'http://localhost', returnSecureToken: true });
      if (j.needConfirmation || !j.idToken) throw new CloudError('USE_PASSWORD'); // the address already has a password login
      const s = session(j); return { ...s, user: { ...s.user, ok: !!j.emailVerified, google: true } };
    },
    reset: (email: string) => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }),
    confirm: (idToken: string) => auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken }),
    confirmed: async (idToken: string) => !!(await auth('lookup', { idToken })).users?.[0]?.emailVerified,
    remove: (idToken: string) => auth('delete', { idToken }),
    async renew(refresh: string) {
      const j = await call(`${hosts.token}/v1/token?key=${key}`, `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}`);
      return { token: j.id_token as string, refresh: j.refresh_token as string, until: Date.now() + (Number(j.expires_in) - 120) * 1000 };
    },
    /** saves records; a deleted record leaves an empty marker so other phones delete it too */
    push: (uid: string, token: string, ops: [string, Doc | null][]) => call(`${hosts.db}/v1/${root}:commit`, {
      writes: ops.map(([id, body]) => ({ update: { name: `${path(uid)}/items/${id}`, fields: body ? { d: enc(body) } : { gone: { booleanValue: true } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] })),
    }, token),
    erase: (uid: string, token: string, ids: string[]) => call(`${hosts.db}/v1/${root}:commit`, { writes: ids.map(id => ({ delete: `${path(uid)}/items/${id}` })) }, token),
    /** everything that changed since `since` (an ISO time), oldest first */
    async pull(uid: string, token: string, since: string, page = 300): Promise<Row[]> {
      const out: Row[] = []; let after: V[] | null = null;
      for (;;) {
        const got: any[] = await call(`${hosts.db}/v1/${path(uid)}:runQuery`, { structuredQuery: {
          from: [{ collectionId: 'items' }], limit: page,
          where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN', value: { timestampValue: since || '2000-01-01T00:00:00Z' } } },
          orderBy: [{ field: { fieldPath: 't' }, direction: 'ASCENDING' }, { field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
          ...(after ? { startAt: { values: after, before: false } } : {}),
        } }, token);
        const docs = got.map(x => x.document).filter(Boolean);
        for (const d of docs) out.push({ id: d.name.split('/').pop(), body: d.fields.d ? dec(d.fields.d) : null, t: d.fields.t.timestampValue });
        if (docs.length < page) return out;
        const l = docs[docs.length - 1]; after = [{ timestampValue: l.fields.t.timestampValue }, { referenceValue: l.name }];
      }
    },
  };
}
export type Api = ReturnType<typeof makeApi>;
