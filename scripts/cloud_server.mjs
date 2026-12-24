// A small stand-in for Google's servers, to test accounts on this computer (never part of the app).
// Email login goes to Google's own Auth emulator on :9099. The database part imitates the three Firestore calls the app makes,
// with the same rule as firebase/firestore.rules: people reach only their own records.
import http from 'node:http';
const db = new Map(); let down = false, last = 0; const PORT = Number(process.env.PORT ?? 8099);
const now = () => { last = Math.max(last + 1, Date.now()); return new Date(last).toISOString(); };
const uidOf = r => { try { const p = JSON.parse(Buffer.from((r.headers.authorization ?? '').split('.')[1], 'base64url')); return p.exp * 1000 > Date.now() ? p.user_id : null; } catch { return null; } };
http.createServer((q, r) => {
  const parts = []; q.on('data', c => parts.push(c)); q.on('end', async () => {
    const raw = Buffer.concat(parts).toString(), send = (c, j) => { r.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); r.end(JSON.stringify(j)); };
    if (q.method === 'OPTIONS') return send(200, {});
    if (q.url === '/__down') { down = raw === '1'; return send(200, {}); }
    if (q.url === '/__db') return send(200, Object.fromEntries(db));
    if (q.url === '/__oob') return send(200, await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-formflow/oobCodes')).json());
    if (down) return q.socket.destroy();
    if (/^\/(identitytoolkit|securetoken)/.test(q.url)) { const a = await fetch('http://127.0.0.1:9099' + q.url, { method: 'POST', headers: { 'content-type': q.headers['content-type'] }, body: raw }); return send(a.status, await a.json()); }
    const uid = uidOf(q), body = JSON.parse(raw || '{}'), no = () => send(403, { error: { code: 403, status: 'PERMISSION_DENIED', message: 'Missing or insufficient permissions.' } });
    if (!uid) return send(401, { error: { code: 401, status: 'UNAUTHENTICATED', message: 'x' } });
    const mine = `/documents/users/${uid}/items/`;
    if (q.url.endsWith(':commit')) {
      const t = now(); if (body.writes.length > 500 || body.writes.some(w => !(w.delete ?? w.update.name).includes(mine))) return no();
      for (const w of body.writes) { if (w.delete) db.delete(w.delete); else db.set(w.update.name, { name: w.update.name, fields: { ...w.update.fields, t: { timestampValue: t } } }); }
      return send(200, { commitTime: t });
    }
    if (q.url.endsWith(':runQuery')) {
      if (!q.url.includes(`/documents/users/${uid}:runQuery`)) return no();
      const s = body.structuredQuery, min = s.where.fieldFilter.value.timestampValue, k = d => d.fields.t.timestampValue + d.name, a = s.startAt?.values;
      const l = [...db.values()].filter(d => d.name.includes(mine) && Date.parse(d.fields.t.timestampValue) > Date.parse(min)).sort((x, y) => (k(x) < k(y) ? -1 : 1)).filter(d => !a || k(d) > a[0].timestampValue + a[1].referenceValue).slice(0, s.limit);
      return send(200, l.length ? l.map(document => ({ document, readTime: now() })) : [{ readTime: now() }]);
    }
    send(404, { error: { code: 404, status: 'NOT_FOUND' } });
  });
}).listen(PORT, () => console.log('stand-in on ' + PORT));
