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
  const db = { doc, collection: c => ({ ...query(c), doc: id => doc(c + '/' + (id || crypto.randomUUID())), add: async d => { const r = doc(c + '/' + crypto.randomUUID()); await r.set(d); return r; } }) };

  const shrink = async b => { // the longest side is at most 1568 pixels
    const i = await createImageBitmap(b), s = Math.min(1, 1568 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
    return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.toDataURL('image/jpeg', .88).split(',')[1] } };
  };
  const text = c => c.filter(x => x.type === 'text').map(x => x.text).join('');
  async function sample(input, o = {}) {
    const turns = typeof input === 'string' ? [{ role: 'user', content: input }] : input, msgs = [];
    for (const t of turns) { const l = msgs.at(-1); if (l?.role === t.role) l.content.push({ type: 'text', text: t.content }); else msgs.push({ role: t.role, content: [{ type: 'text', text: t.content }] }); }
    if (o.images) { const im = []; for (const b of [].concat(o.images)) im.push(await shrink(b)); msgs.at(-1).content.unshift(...im); }
    const tools = (o.tools || []).map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } })); let all = '';
    for (let n = 0; n < 8; n++) {
      const r = await call('/api/ai', J('POST', { messages: msgs, ...(tools.length && n < 7 || n ? { tools } : {}) }, o.signal)), t = text(r.content); if (t) { all += (all ? '\n\n' : '') + t; o.onText?.({ text: all, delta: t }); }
      if (r.stop === 'refusal') throw { code: 'refused' };
      if (r.stop !== 'tool_use') { if (!all.trim()) throw { code: 'empty_completion' }; return { text: all, last: t, truncated: r.stop === 'max_tokens' }; }
      msgs.push({ role: 'assistant', content: r.content }); const res = [];
      for (const u of r.content.filter(x => x.type === 'tool_use')) { let out, err = false; try { out = await o.tools.find(x => x.name === u.name).execute(u.input || {}, { signal: o.signal }); } catch (e) { out = 'Error: ' + (e.message || e.code); err = true; } res.push({ type: 'tool_result', tool_use_id: u.id, is_error: err, content: (typeof out === 'string' ? out : JSON.stringify(out)).slice(0, 32000) }); }
      msgs.push({ role: 'user', content: res });
    }
    return { text: all || 'I could not finish this. Please ask for less at a time.', last: all, truncated: true };
  }
  sample.json = async (i, o) => { const r = await sample(i, o), t = r.last.trim(), f = /```(?:json)?\s*([\s\S]*?)```/.exec(t)?.[1], a = t.search(/[{[]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); for (const x of [t, f, a >= 0 ? t.slice(a, z + 1) : '']) if (x) try { return JSON.parse(x); } catch {} throw { code: 'invalid_json', text: t }; };
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 8, maxInputBytes: 20e6, mediaTypes: ['image/jpeg', 'image/png', 'image/webp'] }, tools: { maxCount: 10 } });

  const me = call('/api/me'), caps = {
    db: async () => db, user: async () => { const r = (await me).role; return { isOwner: async () => r === 'admin', canEdit: async () => true }; }, sample: async () => (await me).ai ? sample : null,
    assets: async () => ({ upload: (b, o = {}) => call('/api/assets', { method: 'POST', headers: { 'content-type': o.type || b.type }, body: b }), delete: id => call('/api/assets/' + id, { method: 'DELETE' }) }),
    downloads: async () => ({ save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return { status: 'saved' }; } })
  };
  addEventListener('DOMContentLoaded', () => { const b = document.createElement('button'); b.className = 'signout'; b.textContent = 'Sign out'; b.onclick = async () => { await call('/api/logout', { method: 'POST' }).catch(() => {}); location.href = '/login'; }; document.querySelector('.me').append(b); });
  return { use: n => caps[n] ? caps[n]() : Promise.resolve(null) };
})();
