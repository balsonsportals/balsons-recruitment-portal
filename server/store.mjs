// Records, people and sessions in one SQLite file. Original resumes are kept as files beside it.
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, existsSync, readdirSync, copyFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const COLLECTIONS = ['vacancies', 'candidates', 'applications', 'approvals', 'questions', 'interviews', 'offers', 'handovers', 'plan', 'learn', 'texts', 'log'];
const sha = t => createHash('sha256').update(t).digest('hex');

export function openStore(dir) {
  mkdirSync(join(dir, 'assets'), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'recruitment.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, body TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(col,id));
    CREATE TABLE IF NOT EXISTS users(role TEXT PRIMARY KEY CHECK(role IN ('admin','hr')), salt TEXT NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, role TEXT NOT NULL, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, type TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS audit(n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, role TEXT NOT NULL, op TEXT NOT NULL, path TEXT NOT NULL);`);
  const q = Object.fromEntries(Object.entries({
    list: 'SELECT id, body FROM docs WHERE col=? ORDER BY id', get: 'SELECT body FROM docs WHERE col=? AND id=?',
    set: 'INSERT INTO docs(col,id,body,at) VALUES(?,?,?,?) ON CONFLICT(col,id) DO UPDATE SET body=excluded.body, at=excluded.at', del: 'DELETE FROM docs WHERE col=? AND id=?',
    audit: 'INSERT INTO audit(at,role,op,path) VALUES(?,?,?,?)', user: 'SELECT * FROM users WHERE role=?', putUser: 'INSERT INTO users(role,salt,hash) VALUES(?,?,?) ON CONFLICT(role) DO UPDATE SET salt=excluded.salt, hash=excluded.hash',
    session: 'INSERT INTO sessions VALUES(?,?,?)', who: 'SELECT role FROM sessions WHERE token=? AND until>?', out: 'DELETE FROM sessions WHERE token=?', outAll: 'DELETE FROM sessions WHERE role=?', stale: 'DELETE FROM sessions WHERE until<?',
    asset: 'SELECT * FROM assets WHERE id=?', addAsset: 'INSERT INTO assets VALUES(?,?,?,?)', delAsset: 'DELETE FROM assets WHERE id=?'
  }).map(([k, v]) => [k, db.prepare(v)]));
  const blank = { salt: '00', hash: '00'.repeat(64) };
  return {
    dir, close: () => db.close(),
    list: c => q.list.all(c).map(r => ({ id: r.id, data: JSON.parse(r.body) })),
    get: (c, id) => { const r = q.get.get(c, id); return r ? JSON.parse(r.body) : null; },
    set(role, c, id, d) { q.set.run(c, id, JSON.stringify(d), Date.now()); q.audit.run(Date.now(), role, 'set', c + '/' + id); },
    del(role, c, id) { q.del.run(c, id); q.audit.run(Date.now(), role, 'delete', c + '/' + id); },
    audit: (role, op, path) => q.audit.run(Date.now(), role, op, path),
    setPassword(role, pw) { const salt = randomBytes(16).toString('hex'); q.putUser.run(role, salt, scryptSync(pw, salt, 64).toString('hex')); q.outAll.run(role); },
    hasUser: role => !!q.user.get(role),
    check(role, pw) { const u = q.user.get(role), x = u || blank; const ok = timingSafeEqual(scryptSync(pw, x.salt, 64), Buffer.from(x.hash, 'hex')); return !!u && ok; },
    login(role, hours = 12) { const t = randomBytes(32).toString('base64url'); q.stale.run(Date.now()); q.session.run(sha(t), role, Date.now() + hours * 36e5); return t; },
    who: t => t ? q.who.get(sha(t), Date.now())?.role || null : null,
    logout: t => t && q.out.run(sha(t)),
    asset: id => q.asset.get(id), file: id => join(dir, 'assets', id),
    addAsset: (id, type, size) => q.addAsset.run(id, type, size, Date.now()), delAsset: id => q.delAsset.run(id),
    // Everything except the trade list. Passwords and the audit table stay. Returns the files to remove.
    reset() { const f = db.prepare('SELECT id FROM assets').all().map(r => r.id); db.exec("BEGIN; DELETE FROM docs WHERE NOT (col='vacancies' OR (col='approvals' AND id LIKE 'vac\\_%' ESCAPE '\\')); DELETE FROM assets; COMMIT;"); return f; },
    // One consistent copy of the records each day, and every original file once.
    backup(to, keep = 30, label = '') {
      mkdirSync(join(to, 'assets'), { recursive: true, mode: 0o700 });
      const n = new Date(), name = `recruitment-${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}${label ? '-' + label : ''}.sqlite`, f = join(to, name);
      if (existsSync(f)) rmSync(f); db.exec(`VACUUM INTO '${f.replaceAll("'", "''")}'`);
      for (const a of readdirSync(join(dir, 'assets'))) if (!existsSync(join(to, 'assets', a))) copyFileSync(join(dir, 'assets', a), join(to, 'assets', a));
      for (const a of readdirSync(join(to, 'assets'))) if (!existsSync(join(dir, 'assets', a)) && Date.now() - statSync(join(to, 'assets', a)).mtimeMs > keep * 864e5) rmSync(join(to, 'assets', a)); // deleted files leave the backup after the same 30 days
      const old = readdirSync(to).filter(x => /^recruitment-[\d-]+(?:before-reset-\d+)?\.sqlite$/.test(x)).sort().slice(0, -keep); for (const o of old) rmSync(join(to, o)); return f;
    }
  };
}
