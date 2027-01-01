// BALSONS recruitment portal server. Needs Node.js 22.13 or newer and no other packages.
import http from 'node:http';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore, COLLECTIONS } from './store.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), PUB = join(ROOT, 'public');
const STATIC = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/logic.js': 'logic.js', '/trades.js': 'trades.js', '/reader.js': 'reader.js', '/app.js': 'app.js', '/local.js': 'local.js', '/sampler.js': 'sampler.js', '/free.js': 'free.js', '/ai.js': 'ai.js', '/config.js': 'config.js', '/cloud.js': 'cloud.js', '/extra.js': 'extra.js', '/questions.js': 'questions.js', '/browser.js': 'browser.js', '/manifest.webmanifest': 'manifest.webmanifest', '/icons/balsons-180.png': 'icons/balsons-180.png', '/icons/balsons-192.png': 'icons/balsons-192.png', '/icons/balsons-512.png': 'icons/balsons-512.png', '/icons/maskable-512.png': 'icons/maskable-512.png', '/logo.png': 'logo.png', '/pressshop.jpg': 'pressshop.jpg', '/vendor/pdf.min.js': 'vendor/pdf.min.js', '/vendor/pdf.worker.min.js': 'vendor/pdf.worker.min.js', '/vendor/mammoth.browser.min.js': 'vendor/mammoth.browser.min.js', '/login': 'login.html', '/login.js': 'login.js' };
const OPEN = new Set(['/login', '/login.js', '/style.css', '/logo.png', '/pressshop.jpg']), MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webmanifest: 'application/manifest+json' };
const KINDS = { 'application/pdf': b => b.subarray(0, 1024).includes('%PDF-'), 'image/png': b => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8, 'image/webp': b => b.subarray(8, 12).toString() === 'WEBP', 'text/plain': b => !b.includes(0) };
const CSP = "default-src 'self'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const bad = (code, status = 400) => Object.assign(new Error(code), { code, status });

export function makeServer(o) {
  const st = openStore(o.data), live = new Set(), tries = new Map();
  const tell = col => { for (const r of live) r.write(`data: ${col}\n\n`); };
  const body = (req, max) => new Promise((ok, no) => { const a = []; let n = 0; req.on('data', c => { n += c.length; if (n > max) { no(bad('too_large', 413)); req.destroy(); } else a.push(c); }); req.on('end', () => ok(Buffer.concat(a))); req.on('error', no); });
  const json = async (req, max = 1e6) => { if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw bad('invalid_argument'); try { return JSON.parse(await body(req, max)); } catch (e) { throw e.status ? e : bad('invalid_argument'); } };
  const send = (res, d, s = 200) => { res.writeHead(s, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(d)); };
  const cookie = req => /(?:^|;\s*)bal_session=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const path = p => { const m = /^([a-z]+)\/([\w.~:@+-]{1,200})$/.exec(p || ''); if (!m || !COLLECTIONS.includes(m[1])) throw bad('invalid_argument'); return [m[1], m[2]]; };
  const mayWrite = (role, c, id, del) => { if (c === 'approvals' && role !== 'admin') throw bad('invalid_argument', 403); if (c === 'log' && (del || st.get(c, id))) throw bad('invalid_argument', 403); if (c === 'handovers' && (del || st.get(c, id))) throw bad('invalid_argument', 403); };

  async function ai(req, res) {
    if (!o.key) throw bad('sampling_disabled', 503);
    const d = await json(req, 40e6), msgs = d.messages; if (!Array.isArray(msgs) || !msgs.length || msgs.length > 60) throw bad('invalid_request');
    const ctl = new AbortController(); res.on('close', () => { if (!res.writableEnded) ctl.abort(); });
    let r; try {
      r = await fetch(o.api + '/v1/messages', { method: 'POST', signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(290e3)]), headers: { 'content-type': 'application/json', 'x-api-key': o.key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: o.model, max_tokens: 16000, messages: msgs, ...(Array.isArray(d.tools) && d.tools.length ? { tools: d.tools.slice(0, 10).map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema })) } : {}) }) });
    } catch { if (ctl.signal.aborted) return; throw bad('upstream_error', 502); }
    if (!r.ok) { const why = await r.text().catch(() => ''); console.error('AI service answered', r.status, why.slice(0, 300)); throw bad(r.status === 429 || r.status === 529 ? 'rate_limited' : r.status === 401 || r.status === 403 ? 'sampling_disabled' : r.status === 413 ? 'prompt_too_large' : 'upstream_error', 502); }
    const a = await r.json(); send(res, { content: a.content, stop: a.stop_reason });
  }

  async function handle(req, res) {
    const u = new URL(req.url, 'http://x'), p = u.pathname, m = req.method;
    res.setHeader('content-security-policy', CSP); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer'); res.setHeader('x-frame-options', 'DENY');
    if (o.secure) res.setHeader('strict-transport-security', 'max-age=31536000');
    if (p === '/health') return send(res, { ok: true });
    if (!['GET', 'HEAD'].includes(m)) { const g = req.headers.origin; let same = false; try { same = !!g && new URL(g).host === req.headers.host; } catch {} if (!same) throw bad('forbidden', 403); }
    if (p === '/api/login' && m === 'POST') {
      const d = await json(req, 4000), role = d.role === 'admin' ? 'admin' : d.role === 'hr' ? 'hr' : '', k = role + '|' + req.socket.remoteAddress, t = tries.get(k) || { n: 0, until: 0 };
      if (t.until > Date.now()) throw bad('locked', 429);
      if (!role || typeof d.password !== 'string' || d.password.length > 200 || !st.check(role, d.password)) { t.n++; if (t.n >= 5) { t.n = 0; t.until = Date.now() + 15 * 6e4; } tries.set(k, t); st.audit(role || '?', 'login failed', req.socket.remoteAddress || ''); throw bad('wrong', 401); }
      tries.delete(k); const s = st.login(role); st.audit(role, 'login', ''); res.setHeader('set-cookie', `bal_session=${s}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${o.secure ? '; Secure' : ''}`); return send(res, { role });
    }
    const role = st.who(cookie(req));
    if (m === 'GET' && STATIC[p]) {
      if (!role && !OPEN.has(p)) { res.writeHead(302, { location: '/login' }); return res.end(); }
      const f = STATIC[p]; let b = await readFile(join(PUB, f)); if (f === 'index.html') b = b.toString().replace(/<script src="sampler\.js[^>]*><\/script>/, '$&\n<script src="local.js"></script>');
      res.writeHead(200, { 'content-type': MIME[f.split('.').pop()], 'cache-control': 'no-cache' }); return res.end(b);
    }
    if (!role) throw bad('not_granted', 401);
    if (p === '/api/me') return send(res, { role, ai: !!o.key });
    if (p === '/api/logout' && m === 'POST') { st.logout(cookie(req)); res.setHeader('set-cookie', 'bal_session=; Path=/; Max-Age=0'); return send(res, {}); }
    if (p === '/api/events') { res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write(': ok\n\n'); live.add(res); res.on('close', () => live.delete(res)); return; }
    if (p === '/api/list' && m === 'GET') { const c = u.searchParams.get('c'); if (!COLLECTIONS.includes(c)) throw bad('invalid_argument'); return send(res, st.list(c)); }
    if (p === '/api/doc') {
      const [c, id] = path(u.searchParams.get('p'));
      if (m === 'GET') return send(res, { data: st.get(c, id) });
      if (m === 'DELETE') { mayWrite(role, c, id, true); st.del(role, c, id); tell(c); return send(res, {}); }
      if (m === 'PUT') { const d = await json(req); if (!d || typeof d !== 'object' || Array.isArray(d)) throw bad('invalid_argument'); mayWrite(role, c, id); st.set(role, c, id, d); tell(c); return send(res, {}); }
    }
    if (p === '/api/assets' && m === 'POST') {
      const t = (req.headers['content-type'] || '').split(';')[0], b = await body(req, 32 * 2 ** 20); if (!KINDS[t] || !b.length || !KINDS[t](b)) throw bad('unsupported_type');
      const id = randomBytes(16).toString('hex'); await writeFile(st.file(id), b, { mode: 0o600 }); st.addAsset(id, t, b.length); st.audit(role, 'file stored', id); return send(res, { id, url: '/_blob/' + id, sizeBytes: b.length, contentType: t });
    }
    const am = /^\/(?:api\/assets|_blob)\/([0-9a-f]{32})$/.exec(p);
    if (am) { const a = st.asset(am[1]); if (!a) { if (m === 'DELETE') return send(res, { deleted: false }); throw bad('not_found', 404); }
      if (m === 'DELETE') { await rm(st.file(a.id), { force: true }); st.delAsset(a.id); st.audit(role, 'file deleted', a.id); return send(res, { deleted: true }); }
      if (m === 'GET') { res.writeHead(200, { 'content-type': a.type, 'cache-control': 'private, no-store', 'content-disposition': 'inline', 'content-security-policy': "sandbox; default-src 'none'" }); return res.end(await readFile(st.file(a.id))); } }
    if (p === '/api/reset' && m === 'POST') {
      if (role !== 'admin') throw bad('invalid_argument', 403); if ((await json(req, 1000)).confirm !== 'RESET') throw bad('invalid_argument');
      if (o.backups) try { st.backup(o.backups, 30, 'before-reset-' + Date.now()); } catch (e) { console.error('BACKUP FAILED, reset refused', e.message); throw bad('unavailable', 500); }
      for (const id of st.reset()) await rm(st.file(id), { force: true }); st.audit(role, 'reset', 'all records'); for (const c of COLLECTIONS) tell(c); return send(res, {});
    }
    if (p === '/api/ai' && m === 'POST') return await ai(req, res);
    throw bad('not_found', 404);
  }
  const server = http.createServer((req, res) => handle(req, res).catch(e => { if (!e.status) console.error(e); if (!res.headersSent) send(res, { code: e.status ? e.code : 'unavailable' }, e.status || 500); else res.end(); }));
  const beat = setInterval(() => { for (const r of live) r.write(': beat\n\n'); }, 25e3); beat.unref();
  const daily = () => { try { console.log('Backup written:', st.backup(o.backups)); } catch (e) { console.error('BACKUP FAILED', e.message); } };
  const day = o.backups ? setInterval(daily, 24 * 36e5) : null; day?.unref();
  return { server, store: st, daily, stop() { clearInterval(beat); clearInterval(day); for (const r of live) r.end(); server.close(); server.closeAllConnections(); st.close(); } };
}

export function settings(env = process.env) {
  return { data: resolve(ROOT, env.DATA_DIR || 'data'), backups: resolve(ROOT, env.BACKUP_DIR || 'backups'), key: env.ANTHROPIC_API_KEY || '', model: env.ANTHROPIC_MODEL || 'claude-sonnet-5-6', api: (env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, ''), secure: env.HTTPS === '1' };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const o = settings(), a = makeServer(o), port = +process.env.PORT || 8080, host = process.env.HOST || '127.0.0.1';
  for (const r of ['admin', 'hr']) if (!a.store.hasUser(r)) console.log(`No password yet for ${r}. Run: npm run password -- ${r}`);
  if (!o.key) console.log('ANTHROPIC_API_KEY is not set, so resumes cannot be read yet.');
  a.daily(); a.server.listen(port, host, () => console.log(`BALSONS recruitment portal: http://${host}:${port}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { a.stop(); process.exit(0); });
}
