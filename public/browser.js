// Frontend-only mode: no server. Records and files stay in this browser on this computer.
// It starts only when neither Claude nor the BALSONS server has provided storage already.
if (!window.claude) window.claude = (() => {
  const idb = new Promise((ok, no) => { const r = indexedDB.open('balsons-recruitment', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no({ code: 'unavailable' }); });
  const tx = async (store, mode, f) => { const d = await idb; return new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onabort = t.onerror = () => no({ code: t.error?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unavailable' }); }); };
  navigator.storage?.persist?.().catch(() => {});
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  // Keys and records are read in ONE transaction. Two separate reads could pair a key with the next person's record while files were being added.
  const list = async c => { const range = IDBKeyRange.bound(c + '/', c + '/\uffff'); let k, v; await tx('docs', 'readonly', s => { k = s.getAllKeys(range); return v = s.getAll(range); }); return k.result.map((x, i) => ({ id: x.slice(c.length + 1), data: v.result[i] })); };
  const many = l => ({ docs: l.map(x => snap(x.id, x.data)), size: l.length, empty: !l.length, metadata: { fromCache: false, hasPendingWrites: false } });
  const subs = new Map(), wait = new Map(), bus = 'BroadcastChannel' in window ? new BroadcastChannel('balsons-recruitment') : null;
  const pull = c => { if (!subs.has(c) || wait.has(c)) return; wait.set(c, setTimeout(async () => { wait.delete(c); const n = ver[c], s = many(await list(c)); if (n !== ver[c]) return pull(c); for (const f of subs.get(c)) f(s); }, 40)); }; // a list that a newer save has overtaken is read again
  const ver = {}, changed = c => { ver[c] = (ver[c] || 0) + 1; pull(c); bus?.postMessage(c); }; if (bus) bus.onmessage = e => { ver[e.data] = (ver[e.data] || 0) + 1; pull(e.data); };
  const doc = p => { const c = p.split('/')[0], id = p.slice(c.length + 1); return { id, path: p, get: async () => snap(id, await tx('docs', 'readonly', s => s.get(p))), set: async d => { await tx('docs', 'readwrite', s => s.put(JSON.parse(JSON.stringify(d)), p)); changed(c); }, delete: async () => { await tx('docs', 'readwrite', s => s.delete(p)); changed(c); } }; };
  const query = (c, by, dir, n) => ({ orderBy: (f, d = 'asc') => query(c, f, d, n), limit: k => query(c, by, dir, k), get: async () => { const l = await list(c); if (by) l.sort((a, b) => (a.data[by] > b.data[by] ? 1 : a.data[by] < b.data[by] ? -1 : 0) * (dir === 'desc' ? -1 : 1)); return many(n ? l.slice(0, n) : l); }, onSnapshot: f => { if (!subs.has(c)) subs.set(c, new Set()); subs.get(c).add(f); pull(c); return () => subs.get(c).delete(f); } });
  const reset = async () => { for (const k of await tx('docs', 'readonly', s => s.getAllKeys())) if (!k.startsWith('vacancies/') && !k.startsWith('approvals/vac_')) await tx('docs', 'readwrite', s => s.delete(k)); await tx('files', 'readwrite', s => s.clear()); for (const c of subs.keys()) changed(c); };
  const db = { reset, doc, collection: c => ({ ...query(c), doc: id => doc(c + '/' + (id || crypto.randomUUID())), add: async d => { const r = doc(c + '/' + crypto.randomUUID()); await r.set(d); return r; } }) };

  const real = window.fetch.bind(window);
  window.fetch = async (u, o) => { if (!String(u).startsWith('/_blob/')) return real(u, o); const b = await tx('files', 'readonly', s => s.get(String(u).slice(7))); return b ? new Response(b) : new Response('', { status: 404 }); };
  const assets = { upload: async (b, o = {}) => { const id = crypto.randomUUID().replaceAll('-', ''), type = o.type || b.type; await tx('files', 'readwrite', s => s.put(new Blob([b], { type }), id)); return { id, url: '/_blob/' + id, sizeBytes: b.size, contentType: type }; }, delete: async id => { await tx('files', 'readwrite', s => s.delete(id)); return { deleted: true }; } };
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return { status: 'saved' }; } };

  // The AI key is typed by the person and kept only in this tab's memory. It is gone after a reload.
  let key = '', asking = null;
  const askKey = () => asking ||= new Promise(ok => {
    const d = document.createElement('dialog'); d.className = 'keybox'; d.innerHTML = '<form method="dialog"><h2>Add Claude AI, optional</h2><p>The free reader already reads resumes, picks trades, scores and writes questions on this computer. It also answers simple questions in Ask AI. It costs nothing and sends no resume out.</p><p>Claude understands difficult resumes and free questions better. It needs an Anthropic API key, which is billed to you.</p><label>API key<input type="password" autocomplete="off" id="aiKey"></label><small>It stays in this tab only and is forgotten when you close or reload the page. Use it only on your own computer.</small><div class="row"><button class="go" value="ok">Connect</button><button value="no">Not now</button></div></form>';
    document.body.append(d); d.showModal(); d.onclose = () => { const v = d.returnValue === 'ok' ? d.querySelector('input').value.trim() : ''; d.remove(); asking = null; if (v) key = v; mark(); ok(!!v); };
  });
  const post = async (body, signal) => {
    if (!key && !await askKey()) throw { code: 'no_key' };
    let r; try { r = await real('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 16000, ...body }) }); } catch (e) { throw { code: e.name === 'AbortError' ? 'cancelled' : 'upstream_error' }; }
    if (!r.ok) { if (r.status === 401 || r.status === 403) { key = ''; mark(); throw { code: 'no_key' }; } throw { code: r.status === 429 || r.status === 529 ? 'rate_limited' : r.status === 413 ? 'prompt_too_large' : 'upstream_error' }; }
    const a = await r.json(); return { content: a.content, stop: a.stop_reason };
  };
  let btn; const mark = () => { if (btn) btn.textContent = key ? 'Claude AI connected' : 'Free reader is on'; };
  addEventListener('DOMContentLoaded', () => { btn = document.createElement('button'); btn.className = 'signout'; btn.onclick = askKey; document.querySelector('.me').append(btn); const s = document.createElement('small'); s.textContent = 'Records stay in this browser'; document.querySelector('.me').append(s); mark(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  const ai = makeSample(post); ai.free = () => !key; // without a key, free.js does the work here
  const caps = { db, assets, downloads, sample: ai, user: { isOwner: async () => true, canEdit: async () => true } };
  return { use: async n => { if (n === 'db') await idb; return caps[n] || null; } };
})();
