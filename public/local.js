// Gives the portal pages storage, files and AI from this server. Inside Claude the same pages use Claude's own.
if (!window.claude) window.claude = (() => {
  const call = async (url, o = {}) => {
    let r; try { r = await fetch(url, o); } catch (e) { throw e.name === 'AbortError' ? { code: 'cancelled' } : { code: 'unavailable', message: 'offline' }; }
    if (r.status === 401) { location.href = '/login'; throw { code: 'not_granted' }; }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw { code: d.code || 'unavailable', message: d.code || '' }; return d;
  };
  const J = (method, d, signal) => ({ method, signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) });
  const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const snap = (id, d) => ({ id, exists: d != null, data: () => d == null ? undefined : d, metadata: { fromCache: false, hasPendingWrites: false } });
  const many = l => ({ docs: l.map(x => snap(x.id, freeze(x.data))), size: l.length, empty: !l.length, metadata: { fromCache: false, hasPendingWrites: false } });
  const subs = new Map(), busy = new Set(), again = new Set();
  const pull = async c => { if (busy.has(c)) return again.add(c); busy.add(c); try { const s = many(await call('/api/list?c=' + c)); for (const f of subs.get(c) || []) f(s); } catch { setTimeout(() => pull(c), 4000); } finally { busy.delete(c); if (again.delete(c)) pull(c); } };
  let es; const listen = () => { if (es) return; es = new EventSource('/api/events'); let lost = false; es.onmessage = e => subs.has(e.data) && pull(e.data); es.onerror = () => { lost = true; }; es.onopen = () => { if (lost) { lost = false; for (const c of subs.keys()) pull(c); } }; };
  const doc = p => ({ id: p.split('/').pop(), path: p, get: async () => snap(p.split('/').pop(), freeze((await call('/api/doc?p=' + encodeURIComponent(p))).data)), set: async d => { await call('/api/doc?p=' + encodeURIComponent(p), J('PUT', d)); }, delete: async () => { await call('/api/doc?p=' + encodeURIComponent(p), { method: 'DELETE' }); } });
  const query = (c, by, dir, n) => ({ orderBy: (f, d = 'asc') => query(c, f, d, n), limit: k => query(c, by, dir, k), get: async () => { let l = await call('/api/list?c=' + c); if (by) l.sort((a, b) => (a.data[by] > b.data[by] ? 1 : a.data[by] < b.data[by] ? -1 : 0) * (dir === 'desc' ? -1 : 1)); return many(n ? l.slice(0, n) : l); }, onSnapshot: f => { if (!subs.has(c)) subs.set(c, new Set()); subs.get(c).add(f); listen(); pull(c); return () => subs.get(c).delete(f); } });
  const db = { reset: () => call('/api/reset', J('POST', { confirm: 'RESET' })), doc, collection: c => ({ ...query(c), doc: id => doc(c + '/' + (id || crypto.randomUUID())), add: async d => { const r = doc(c + '/' + crypto.randomUUID()); await r.set(d); return r; } }) };

  const sample = makeSample((d, signal) => call('/api/ai', J('POST', d, signal)));

  const me = call('/api/me'), caps = {
    db: async () => db, user: async () => { const r = (await me).role; return { isOwner: async () => r === 'admin', canEdit: async () => true }; }, sample: async () => (await me).ai ? sample : null,
    assets: async () => ({ upload: (b, o = {}) => call('/api/assets', { method: 'POST', headers: { 'content-type': o.type || b.type }, body: b }), delete: id => call('/api/assets/' + id, { method: 'DELETE' }) }),
    downloads: async () => ({ save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return { status: 'saved' }; } })
  };
  addEventListener('DOMContentLoaded', () => { const b = document.createElement('button'); b.className = 'signout'; b.textContent = 'Sign out'; b.onclick = async () => { await call('/api/logout', { method: 'POST' }).catch(() => {}); location.href = '/login'; }; document.querySelector('.me').append(b); });
  return { use: n => caps[n] ? caps[n]() : Promise.resolve(null) };
})();
