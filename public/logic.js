// BARI 2027 scoring and safety rules. No page code here, so the rules can be tested alone.
const BARI = {
  CRIT: [
    { k: 'tech', n: 'Technical skills', w: 25, c: '#00667a' },
    { k: 'trade', n: 'Relevant trade experience', w: 25, c: '#0097b2' },
    { k: 'qual', n: 'Qualification and certificates', w: 15, c: '#74c7d5' },
    { k: 'safety', n: 'Safety and site exposure', w: 10, c: '#e64646' },
    { k: 'growth', n: 'Service record and growth', w: 10, c: '#f3a3a3' }
  ],
  INT: { k: 'comm', n: 'Interview performance', w: 15, c: '#8a999e' },
  RESUME_MAX: 85,

  // Criterion points = weight * rating / 5. Stage % = points / stage max * 100. Never rounded here.
  points(w, r) { return (w * r) / 5; },
  rating(app, k) {
    const h = app.hrRatings && app.hrRatings[k];
    if (h && h.r != null) return h.r;
    return app.ratings && app.ratings[k] ? app.ratings[k].r : null;
  },
  resumeScore(app, weights) {
    let sum = 0; const parts = {};
    for (const c of BARI.CRIT) {
      const r = BARI.rating(app, c.k);
      if (r == null) return null;
      parts[c.k] = BARI.points(weights[c.k], r); sum += parts[c.k];
    }
    return { sum, parts, pct: (sum / BARI.RESUME_MAX) * 100 };
  },
  mustState(app, i) {
    const h = app.hrMust && app.hrMust[i];
    if (h) return h;
    return (app.must && app.must[i] && app.must[i].s) || 'not_stated';
  },
  // qualified | verify (a must-have is not stated) | below
  group(app, vac, score) {
    const st = (vac.musts || []).map((_, i) => BARI.mustState(app, i));
    if (st.includes('no') || score.pct + 1e-9 < vac.minScore) return 'below';
    return st.includes('not_stated') ? 'verify' : 'qualified';
  },
  cmp(a, b) {
    const d = (x, y) => Math.abs(x - y) < 1e-9 ? 0 : y - x;
    return d(a.score.pct, b.score.pct) || d(a.score.parts.tech, b.score.parts.tech) || d(a.score.parts.trade, b.score.parts.trade);
  },
  // rows: [{app, score}] for one vacancy
  rank(rows, vac) {
    const g = { qualified: [], verify: [], below: [] };
    for (const r of rows) g[BARI.group(r.app, vac, r.score)].push({ ...r, tie: false });
    for (const k in g) {
      g[k].sort((a, b) => BARI.cmp(a, b) || (a.app.cand < b.app.cand ? -1 : 1));
      g[k].forEach((r, i) => { const n = g[k][i + 1]; if (n && BARI.cmp(r, n) === 0) r.tie = n.tie = true; });
    }
    const top = g.qualified.slice(0, 10), rest = g.qualified.slice(10);
    const cut = top.length === 10 ? rest.filter(r => BARI.cmp(top[9], r) === 0) : [];
    return { top, rest, cutTie: cut, verify: g.verify, below: g.below };
  },
  // Final stage is out of 100 and uses interview ratings only.
  finalScore(questions, ratings, weights) {
    const all = [...BARI.CRIT.map(c => ({ ...c, w: weights[c.k] })), BARI.INT];
    let sum = 0; const parts = {}, missing = [];
    for (const c of all) {
      const rs = questions.filter(q => q.c === c.k).map(q => ratings[q.id]).filter(r => r != null);
      if (!rs.length) { missing.push(c.n); continue; }
      parts[c.k] = BARI.points(c.w, rs.reduce((a, b) => a + b, 0) / rs.length); sum += parts[c.k];
    }
    return { sum, parts, missing, pct: missing.length ? null : sum };
  },
  norm(s) { return String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); },
  found(ev, text) { const e = BARI.norm(ev); return e.length >= 3 && BARI.norm(text).includes(e); },
  phone(p) { const d = String(p || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; },
  // Personal details are taken out before scoring.
  redact(text, p) {
    let t = String(text || '');
    const names = [p && p.name, p && p.name_original].filter(Boolean).flatMap(n => String(n).split(/[\s.,]+/)).filter(x => x.length > 2);
    for (const n of new Set(names)) {
      const e = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      t = t.replace(new RegExp('(?<![\\p{L}\\p{M}])' + e + '(?![\\p{L}\\p{M}])', 'giu'), '[name]');
    }
    t = t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]').replace(/(?<!\d)(?:\+?91[\s-]*|0)?[6-9](?:\d{4}[\s-]?\d{5}|\d{2}[\s-]\d{3}[\s-]\d{4})(?!\d)/g, '[phone]');
    const lab = /(father|mother|husband|wife|spouse|guardian)['’]?s?\s*(name)?\s*[:\-–]|date\s+of\s+birth|\bd\.?o\.?b\b|\bage\s*[:\-–]?\s*\d|\b(gender|sex|marital\s+status|religion|caste|nationality)\b\s*[:\-–]|(?<![\p{L}\p{M}])(जन्म\s*(तिथि|तारीख|दिनांक)|जन्मतारीख|जन्मतिथि|पिता|वडिलांचे|वडील|लिंग|धर्म|जाति|जात|वैवाहिक|आयु|उम्र|वय)(?![\p{L}\p{M}])[^\n:]{0,20}[:\-–]/iu;
    return t.split('\n').map(l => l.length < 120 && lab.test(l) ? '[personal detail removed]' : l).join('\n');
  },
  // Government ID numbers are never kept: Aadhaar, PAN, passport.
  mask(t) {
    return String(t || '').replace(/\u200b/g, '')
      .replace(/(?<![\d+])\d{4}[ -]?\d{4}[ -]?\d{4}(?:[ -]?\d{4})?(?![\d])/g, m => /^91/.test(m.replace(/\D/g, '')) && m.replace(/\D/g, '').length === 12 ? m : '[ID hidden]')
      .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[ID hidden]').replace(/(passport[^\n]{0,20}?[\s:.]+)[A-Z]\s?\d{7}\b/gi, '$1[ID hidden]');
  },
  ym(v, now) { if (/present|till|current|now/i.test(v || '')) return now; const m = /^(\d{4})-(\d{1,2})$/.exec(v || ''); return m ? +m[1] * 12 + +m[2] - 1 : null; },
  // Years of work from the job dates, overlapping jobs counted once.
  worked(jobs, d = new Date()) {
    const now = d.getFullYear() * 12 + d.getMonth(), iv = (jobs || []).map(j => [B2(j.f, now), B2(j.t, now)]).filter(x => x[0] != null && x[1] != null && x[1] >= x[0]).sort((a, b) => a[0] - b[0]);
    let n = 0, end = -1, gap = 0; for (const [a, b] of iv) { const s = Math.max(a, end + 1); if (end >= 0 && a - end - 1 > gap) gap = a - end - 1; if (b >= s) n += b - s + 1; end = Math.max(end, b); }
    return { years: iv.length ? n / 12 : null, gap, idle: iv.length && !(jobs || []).some(j => B2(j.t, now) === now) ? Math.max(0, now - end) : 0, future: (jobs || []).some(j => B2(j.f, now) > now) };
  },
  // Fills each need with the best person: own trade first, then a second role ready now, then one after training.
  allocate(need, people) {
    const used = new Set(), fill = {}; for (const t in need) fill[t] = [];
    for (const how of ['own', 'now', 'training']) for (const t of Object.keys(need).sort((a, b) => need[a] - need[b])) {
      const c = people.filter(p => !used.has(p.id) && (how === 'own' ? p.trade === t : p.roles.some(r => r.t === t && r.ready === how))).sort((a, b) => b.ok - a.ok || b.pct - a.pct || (a.id < b.id ? -1 : 1));
      for (const p of c) { if (fill[t].length >= need[t]) break; fill[t].push({ id: p.id, how }); used.add(p.id); }
    }
    // If a need is still open, move someone who can do it and give their old place to a free person.
    const can = (p, t) => p.trade === t ? 'own' : p.roles.find(r => r.t === t)?.ready, rank = { now: 0, training: 1 };
    for (const t in need) while (fill[t].length < need[t]) {
      let best = null;
      for (const u in fill) if (u !== t) for (const x of fill[u]) {
        const p = people.find(y => y.id === x.id), h = can(p, t); if (!h || h === 'own') continue;
        const q = people.filter(y => !used.has(y.id) && can(y, u) === 'own').sort((m, n) => n.ok - m.ok || n.pct - m.pct)[0];
        if (q && (!best || rank[h] < rank[best.h])) best = { u, x, q, h };
      }
      if (!best) break;
      fill[best.u] = fill[best.u].filter(x => x !== best.x).concat({ id: best.q.id, how: 'own' }); fill[t].push({ id: best.x.id, how: best.h }); used.add(best.q.id);
    }
    return { fill, free: people.filter(p => !used.has(p.id)).map(p => p.id), short: Object.fromEntries(Object.keys(need).map(t => [t, Math.max(0, need[t] - fill[t].length)])) };
  },
  csv(rows) {
    const c = v => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    return '\ufeff' + rows.map(r => r.map(c).join(',')).join('\r\n');
  },
  vacTerms(v) { return JSON.stringify([v.title, v.dept, v.location, +v.openings, v.musts, v.skills, v.desc, +v.minExp, +v.maxSalary, +v.minScore, BARI.CRIT.map(c => +v.weights[c.k])]); },
  scoreKey(v) { return JSON.stringify([v.title, v.musts, v.skills, v.desc, +v.minExp]); },
  offerTerms(o) { return JSON.stringify([o.app, o.role, +o.salary, o.type, o.start]); }
};
const B2 = (v, n) => BARI.ym(v, n);
if (typeof module !== 'undefined') module.exports = BARI;
