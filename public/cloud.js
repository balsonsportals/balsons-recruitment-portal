// Shared database mode: Admin and HR sign in and see the same live records on every device.
// It starts only when config.js names a database. The database itself enforces who may read and change what (cloud/setup.sql).
if (!window.claude && window.BALSONS_CLOUD?.url) window.claude = (() => {
  const { url, key } = BALSONS_CLOUD, base = url.trim().replace(/\/+$/, ''), real = window.fetch.bind(window), kit = webKit(real, 'Shared database');
  const role = k => { try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { return ''; } };
  const unsafe = /^sb_secret_/.test(key) || role(key) === 'service_role', $ = s => document.querySelector(s), dom = new Promise(ok => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ok) : ok());
  const where = t => { const e = $('#where'); if (e && e.textContent !== t) e.textContent = t; };

  // ---------- signing in ----------
  const SK = 'balsons-session'; let ses = null, gate = null;
  const store = () => { try { return localStorage.getItem(SK) ? localStorage : sessionStorage; } catch { return null; } };
  const load = () => { try { return JSON.parse(store().getItem(SK)); } catch { return null; } };
  const keep = (s, stay) => { ses = s; try { const t = stay === undefined ? store() : stay ? localStorage : sessionStorage; localStorage.removeItem(SK); sessionStorage.removeItem(SK); if (s) t.setItem(SK, JSON.stringify(s)); } catch {} };
  const auth = async (p, body, token) => { let r; try { r = await real(base + '/auth/v1/' + p, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) }); } catch { throw { code: 'unavailable' }; } if (!r.ok) throw { code: r.status === 429 ? 'locked' : r.status >= 500 ? 'unavailable' : 'wrong' }; return r.status === 204 ? {} : r.json(); };
  const made = a => ({ at: a.access_token, rt: a.refresh_token, until: Date.now() + (a.expires_in || 3600) * 1000, mail: a.user?.email || '' });
  const lock = f => navigator.locks ? navigator.locks.request('balsons-session', f) : f(); // one tab renews at a time
  const token = async force => {
    ses ||= load(); if (!ses) { await signIn(); return ses.at; } if (!force && ses.until - Date.now() > 60000) return ses.at; const was = ses.rt;
    try { await lock(async () => { const now = load(); if (now && now.rt !== was) { ses = now; return; } keep(made(await auth('token?grant_type=refresh_token', { refresh_token: was }))); }); }
    catch (e) { if (e.code !== 'wrong') throw e; keep(null); await signIn(); } return ses.at;
  };
  // ---------- making logins: with the one-time link for the first Admin, or by a signed-in Admin ----------
  const LOGIN = { not_allowed: 'This setup link was already used or has ended.', bad_email: 'Check the email address.', weak_password: 'Use at least 10 characters, and a password that is hard to guess.', not_yourself: 'Use Change my password for your own login.' };
  const makeLogin = async (d, t) => { let r; try { r = await real(base + '/functions/v1/logins', { method: 'POST', headers: { apikey: key, 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(d) }); } catch { throw { code: 'unavailable' }; } if (!r.ok) { const c = (await r.json().catch(() => ({}))).code; throw { code: 'login', text: LOGIN[c] || 'The login could not be saved. Try again.' }; } };
  const setup = async code => {
    const d = document.createElement('div'); d.className = 'signin'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Create the Admin login');
    d.innerHTML = '<form><img src="logo.png" alt="BALSONS"><h1>Create your Admin login</h1><p>Choose the email and password you will use here. This link works once.</p><label>Your email<input name="email" type="email" autocomplete="username" required></label><label>New password<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="72" required></label><label>Same password again<input name="again" type="password" autocomplete="new-password" required></label><p class="bad" role="alert"></p><button class="go">Create login and open the portal</button><small>At least 10 characters. Write it down in a safe place. Do not reuse your email password.</small></form><div class="pic"></div>';
    document.body.append(d); d.querySelector('input').focus();
    await new Promise(ok => { const f = d.querySelector('form'), m = f.querySelector('.bad'), b = f.querySelector('button'); f.onsubmit = async e => { e.preventDefault(); m.textContent = ''; if (f.password.value !== f.again.value) return m.textContent = 'The two passwords are not the same.'; b.disabled = true; try { const email = f.email.value.trim(), password = f.password.value; await makeLogin({ code, email, password }); keep(made(await auth('token?grant_type=password', { email, password })), false); ok(); } catch (x) { m.textContent = x.text || 'The database cannot be reached. Try again in a minute.'; b.disabled = false; } }; });
    history.replaceState(null, '', location.pathname + location.search); d.remove();
  };
  const signIn = () => gate ||= (async () => {
    await dom; const sc = /^#setup=([\w-]{24,100})$/.exec(location.hash)?.[1]; if (sc && !unsafe) { await setup(sc); gate = null; return; } const d = document.createElement('div'); d.className = 'signin'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Sign in');
    d.innerHTML = `<form><img src="logo.png" alt="BALSONS"><h1>Recruitment desk</h1>${unsafe ? '<p class="bad" role="alert"><b>A secret key is in config.js.</b> Remove it, make a new one in Supabase, and use the publishable key. The portal will not start.</p>' : '<label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><label class="check"><input name="stay" type="checkbox"> Keep me signed in on this device</label><p class="bad" role="alert"></p><button class="go">Sign in</button><small>Your Admin gives access. Do not stay signed in on a shared computer.</small>'}</form><div class="pic"></div>`;
    document.body.append(d); d.querySelector('[name=email]')?.focus(); if (unsafe) return new Promise(() => {});
    await new Promise(ok => { const f = d.querySelector('form'), m = f.querySelector('.bad'), b = f.querySelector('button'); f.onsubmit = async e => {
      e.preventDefault(); b.disabled = true; m.textContent = '';
      try { const s = made(await auth('token?grant_type=password', { email: f.email.value.trim(), password: f.password.value })); const r = await real(base + '/rest/v1/rpc/my_role', { method: 'POST', headers: { apikey: key, authorization: 'Bearer ' + s.at, 'content-type': 'application/json' }, body: '{}' }); if (r.status === 404) throw { code: 'setup' }; if (!r.ok) throw { code: 'unavailable' }; const who = await r.json(); if (!who) { auth('logout', {}, s.at).catch(() => {}); throw { code: 'no_staff' }; } if (me && me !== who + '|' + s.mail) { keep(s, f.stay.checked); return location.reload(); } me = who + '|' + s.mail; keep(s, f.stay.checked); ok(); }
      catch (x) { m.textContent = { wrong: 'The email or password is wrong.', locked: 'Too many attempts. Wait a few minutes and try again.', no_staff: 'This login has no access yet. Ask the Admin to add you.', setup: 'The database is not set up yet. Run cloud/setup.sql in Supabase.' }[x.code] || 'The database cannot be reached. Check the internet. A free database is paused after a week without use: the Admin can start it again at supabase.com.'; f.password.value = ''; b.disabled = false; }
    }; });
    d.remove(); gate = null;
  })();
  let me = '';
  const signOut = async () => { const t = ses; keep(null); if (t) await auth('logout', {}, t.at).catch(() => {}); location.reload(); };
  dom.then(() => { const b = document.createElement('button'); b.className = 'signout'; b.textContent = 'Sign out'; b.onclick = signOut; $('.me').append(b); });

  // ---------- requests ----------
  async function call(path, o = {}, raw) {
    for (let n = 0; ; n++) {
      const t = await token(n > 0); let r; try { r = await real(base + path, { ...o, headers: { apikey: key, authorization: 'Bearer ' + t, ...o.headers } }); } catch { where('Offline. Nothing is being saved'); throw { code: 'unavailable' }; }
      if (r.status === 401 && n === 0) continue; if (r.ok) { where('Shared database'); return raw ? r : r.status === 204 ? null : r.json(); }
      const e = await r.json().catch(() => ({})); if (r.status === 401) { keep(null); continue; }
      throw { code: r.status === 409 && (e.code === 'PT409' || e.message === 'conflict') ? 'conflict' : e.code === '23505' ? 'conflict' : r.status === 404 && e.code === 'PT404' ? 'no_user' : e.code === '42501' || r.status === 403 || r.status === 400 ? 'invalid_argument' : r.status === 413 || /storage.*(?:full|exceed)|quota/i.test(e.message || '') ? 'quota_exceeded' : 'unavailable' };
    }
  }
  const rpc = (f, d) => call('/rest/v1/rpc/' + f, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d || {}) });

  // ---------- records: only changes since the last look are fetched ----------
  const cache = {}, since = {}, subs = new Map(), chain = new Map(), freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }), many = l => ({ docs: l.map(([id, x]) => snap(id, x.data)), size: l.length, empty: !l.length, metadata: { fromCache: false, hasPendingWrites: false } });
  const fire = c => { const s = many([...cache[c]]); for (const f of subs.get(c) || []) f(s); };
  let line = Promise.resolve(); const sync = cols => line = line.catch(() => {}).then(async () => { // one look at a time
    const fresh = cols.filter(c => !cache[c]); for (const c of fresh) { cache[c] = new Map(); since[c] = 0; }
    const hit = new Set(fresh), low = Math.min(...cols.map(c => since[c])); let from = low;
    try { for (;;) { const l = await call(`/rest/v1/docs?select=col,id,data,seq,gone&col=in.(${cols.join(',')})&seq=gt.${from}&order=seq.asc&limit=400`); for (const r of l) { if (r.seq <= since[r.col]) continue; if (r.gone) cache[r.col].delete(r.id); else if (!(cache[r.col].get(r.id)?.seq > r.seq)) cache[r.col].set(r.id, { data: freeze(r.data), seq: r.seq }); hit.add(r.col); } if (l.length < 400) { const end = l.at(-1)?.seq; if (end) for (const c of cols) since[c] = Math.max(since[c], end); break; } from = l.at(-1).seq; } }
    catch (e) { for (const c of fresh) delete cache[c]; throw e; }
    return hit;
  });
  let pt; const poll = async () => { clearTimeout(pt); const cols = [...subs.keys()]; if (cols.length) try { const h = await sync(cols); for (const c of cols) if (h.has(c) || late.delete(c)) fire(c); } catch {} clearTimeout(pt); pt = setTimeout(poll, document.hidden ? 20000 : 4000); }, late = new Set();
  const kick = () => { clearTimeout(pt); pt = setTimeout(poll, 60); }; document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); addEventListener('online', kick);
  const doc = p => { const c = p.split('/')[0], id = p.slice(c.length + 1), turn = f => { const r = (chain.get(p) || Promise.resolve()).catch(() => {}).then(f); chain.set(p, r); r.finally(() => chain.get(p) === r && chain.delete(p)).catch(() => {}); return r; }; return {
    id, path: p, get: async () => { const l = await call(`/rest/v1/docs?select=data&col=eq.${c}&id=eq.${encodeURIComponent(id)}&gone=is.false`); return snap(id, l[0] && freeze(l[0].data)); },
    set: d => { const data = JSON.parse(JSON.stringify(d), (k, v) => typeof v === 'string' ? v.replace(/\u0000/g, '').toWellFormed?.() ?? v.replace(/\u0000/g, '') : v); return turn(async () => { try { const s = await rpc('put_doc', { c, i: id, d: data, base: cache[c] && c !== 'log' ? cache[c].get(id)?.seq ?? 0 : null }); if (cache[c]) cache[c].set(id, { data: freeze(data), seq: s }); } catch (e) { if (subs.has(c)) { late.add(c); kick(); } throw e; } /* show what is really saved */ }); },
    delete: () => turn(async () => { await rpc('del_doc', { c, i: id }); cache[c]?.delete(id); if (subs.has(c)) { late.add(c); kick(); } }) }; };
  const query = (c, by, dir, n) => ({ orderBy: (f, d = 'asc') => query(c, f, d, n), limit: k => query(c, by, dir, k),
    get: async () => { if (c === 'log' && by) return many((await call(`/rest/v1/docs?select=id,data&col=eq.log&gone=is.false&order=seq.${dir}&limit=${n || 100}`)).map(r => [r.id, { data: freeze(r.data) }])); await sync([c]); let l = [...cache[c]]; if (by) l.sort((a, b) => (a[1].data[by] > b[1].data[by] ? 1 : -1) * (dir === 'desc' ? -1 : 1)); return many(n ? l.slice(0, n) : l); },
    onSnapshot: f => { if (!subs.has(c)) subs.set(c, new Set()); subs.get(c).add(f); late.add(c); kick(); return () => subs.get(c).delete(f); } });
  const db = { shared: true, doc, collection: c => ({ ...query(c), doc: id => doc(c + '/' + (id || crypto.randomUUID())), add: async d => { const r = doc(c + '/' + crypto.randomUUID()); await r.set(d); return r; } }), nextNo: k => rpc('next_no', { k }), ids: async c => { const o = []; for (let n = 0; ; n += 1000) { const l = await call(`/rest/v1/docs?select=id&col=eq.${c}&gone=is.false&order=id&limit=1000&offset=${n}`); o.push(...l.map(r => r.id)); if (l.length < 1000) return o; } },
    reset: async () => { const files = await rpc('reset_all', { word: 'RESET' }); for (const c in cache) { delete cache[c]; } for (let i = 0; i < files.length; i += 100) await call('/storage/v1/object/resumes', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefixes: files.slice(i, i + 100) }) }); kick(); } };

  // ---------- original files: private, opened only with a staff login ----------
  const assets = { upload: async (b, o = {}) => { const id = crypto.randomUUID().replaceAll('-', ''), type = (o.type || b.type).split(';')[0]; await call('/storage/v1/object/resumes/' + id, { method: 'POST', headers: { 'content-type': type, 'cache-control': 'no-store' }, body: b }); return { id, url: '/_blob/' + id, sizeBytes: b.size, contentType: type }; }, delete: async id => { await call('/storage/v1/object/resumes', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefixes: [id] }) }); return { deleted: true }; } };
  window.fetch = async (u, o) => { if (!String(u).startsWith('/_blob/')) return real(u, o); try { return await call('/storage/v1/object/authenticated/resumes/' + encodeURIComponent(String(u).slice(7)), {}, true); } catch { return new Response('', { status: 404 }); } };

  // ---------- records that an earlier version saved only in this browser ----------
  const old = f => new Promise((ok, no) => { const r = indexedDB.open('balsons-recruitment', 1); let born = false; r.onupgradeneeded = () => { born = true; r.transaction.abort(); }; r.onerror = () => born ? ok(null) : no({ code: 'unavailable' }); r.onsuccess = () => { const q = f(r.result); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => { r.result.close(); no({ code: 'unavailable' }); }; }; });
  const local = {
    keys: () => old(d => d.transaction('docs').objectStore('docs').getAllKeys()),
    list: async () => { const k = await old(d => d.transaction('docs').objectStore('docs').getAllKeys()); if (!k) return []; const out = []; for (const x of k) out.push([x, await old(d => d.transaction('docs').objectStore('docs').get(x))]); return out; },
    file: id => old(d => d.transaction('files').objectStore('files').get(id)),
    clear: () => new Promise((ok, no) => { const r = indexedDB.deleteDatabase('balsons-recruitment'); r.onsuccess = ok; r.onerror = r.onblocked = () => no({ code: 'unavailable' }); })
  };
  const people = { add: async (email, password, r) => makeLogin({ email, password, role: r }, await token()), password: async pw => { const r = await real(base + '/auth/v1/user', { method: 'PUT', headers: { apikey: key, authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) }).catch(() => { throw { code: 'unavailable' }; }); if (!r.ok) { const c = (await r.json().catch(() => ({}))).error_code; throw { code: 'login', text: c === 'same_password' ? 'That is your present password. Choose another.' : c === 'reauthentication_needed' ? 'Sign out, sign in again, then change the password.' : LOGIN.weak_password }; } }, list: () => rpc('staff_list'), set: (mail, r) => rpc('staff_set', { mail, new_role: r }) };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  const ready = (async () => { if (/^#setup=/.test(location.hash)) { keep(null); await signIn(); } await token(); if (!me) { const r = await rpc('my_role'); if (!r) { keep(null); await signIn(); } else me = r + '|' + ses.mail; } })();
  const caps = { db, assets, downloads: kit.downloads, sample: kit.sample, user: { isOwner: async () => me.startsWith('admin|'), canEdit: async () => true }, local, people };
  return { use: async n => { await ready; return caps[n] || null; } };
})();
