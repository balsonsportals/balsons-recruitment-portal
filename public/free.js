// Free reader: reads resumes on this computer with fixed rules and open-source text recognition (Tesseract).
// No AI company, key or payment, and no resume leaves the browser. It is simpler than Claude, so people must check its results.
const FREE = (() => {
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, जान: 1, जन: 1, फर: 2, फेब: 2, मार: 3, अप्र: 4, एप्र: 4, मई: 5, मे: 5, जून: 6, जुल: 7, अग: 8, ऑग: 8, सित: 9, सप्: 9, अक्: 10, ऑक्: 10, नव: 11, नोव: 11, दिस: 12, डिस: 12 };
  const mk = Object.keys(MON).sort((a, b) => b.length - a.length).join('|');
  const DT = `(?:(?:19|20)\\d{2}-(?:0[1-9]|1[0-2])(?![\\d-])|(?:${mk})[a-z]*\\s?\\d{1,2}\\s?[,.]\\s?(?:19|20)\\d{2}|(?:\\d{1,2}(?:st|nd|rd|th)?[\\s/.,-]{0,3})?(?:${mk})[\\p{L}\\p{M}]{0,9}[\\s.,'’/-]{0,3}(?:(?:19|20)\\d{2}|\\d{2}(?!\\d))|\\d{1,2}\\s?[/.-]\\s?\\d{1,2}\\s?[/.-]\\s?(?:(?:19|20)\\d{2}|\\d{2}(?!\\d))|\\d{1,2}\\s?[/.-]\\s?(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
  const NOW = `(?:till\\s*(?:date|now|today)|to\\s*date|present|current(?:ly)?|continu\\w*|ongoing|working\\s*now|onwards?|now|today|अभी\\s*तक|अब\\s*तक|वर्तमान|आजपर्यंत|आतापर्यंत|सध्या)`;
  const RANGE = () => new RegExp(`(?<![\\d/.])(${DT})\\s*(?:[-–—~|]+|\\bto\\b|\\btill\\b|\\buntil\\b|से|ते)\\s*(?:[-–—]|to\\b|till?\\b)?\\s*(${DT}|${NOW})`, 'giu');
  const SINCE = () => new RegExp(`(?:since|from|w\\.?e\\.?f\\.?|joined)\\s*:?\\s*(${DT})`, 'giu');
  const ym = s => {
    s = s.toLowerCase().trim(); if (new RegExp('^' + NOW, 'iu').test(s)) return 'present';
    const y4 = /(?:19|20)\d{2}/.exec(s)?.[0], nums = s.match(/\d+/g) || []; let y = y4 ? +y4 : nums.length ? 2000 + +nums.at(-1) : 0, m = 0; const iso = /^(\d{4})-(\d\d)$/.exec(s); if (iso) return s;
    const w = new RegExp(`(${mk})`, 'iu').exec(s); if (w) m = MON[w[1]]; else if (nums.length === 3) { m = +nums[1]; if (m > 12) m = +nums[0]; } else if (nums.length === 2) m = +nums[0];
    return y > 1960 && y < 2100 && m >= 1 && m <= 12 ? y + '-' + String(m).padStart(2, '0') : null;
  };
  const ROLE = /\b(?:(?:sr|jr|senior|junior|asst|assistant|deputy|chief|site|project|maintenance|mechanical|electrical|production|quality|fire|safety|hse|ehs|she|qa|qc|store|cnc|hydra|eot|trainee|graduate|apprentice)[\s.&/-]+){0,4}(?:safety|hse|ehs|engineer|officer|supervisor|steward|technician|fitter|electrician|welder|fabricator|rigger|operator|driver|store\s?keeper|inspector|foreman|helper|manager|accountant|clerk|executive|trainer|trainee|apprentice|intern|lead|in-?charge|coordinator|executive|advisor)\b(?:\s*(?:officer|engineer|supervisor|trainee|intern|lead|steward|manager|executive|inspector|advisor|in-?charge))?|फिटर|वेल्डर|इलेक्ट्रीशियन|ड्राइवर|चालक|सुपरवाइज़?र|पर्यवेक्षक|मदतनीस|हेल्पर/iu;
  const FIRM = /\b(?:pvt|private|ltd|limited|llp|inc|company|co\.|corporation|infra\w*|construct\w*|projects?|engineering|engineers|enterprises?|industr\w+|services|solutions|steel|power|cement|group|contractors?|builders|associates|works|ventures|technologies|l&t|tata|adani|jsw|ntpc|bhel|ongc)\b/i;
  const EDU = /\b(?:b\.?\s?tech|b\.?\s?e\b|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|b\.?\s?a\b|m\.?\s?a\b|mba|bca|mca|bba|i\.?\s?t\.?\s?i\b|diploma|pdis|adis|degree|graduat\w*|bachelor|master|matric\w*|intermediate|higher\s*secondary|high\s*school|secondary|10\s?th|12\s?th|ssc|hsc|10\s*\+\s*2|polytechnic|nebosh|university|board|cgpa)\b|आईटीआई|आयटीआय|डिप्लोमा|पदवी|पदविका|दहावी|बारावी|दसवीं|बारहवीं|स्नातक/iu;
  const CERT = /\b(?:certif\w*|licen[cs]e|iosh|nebosh|osha|iso\s?-?\s?\d{4,5}|first[\s-]?aid\w*|fire\s*fight\w*\s*(?:course|training)|training\s+(?:on|in)|asnt|ndt\s*level)\b|प्रमाणपत्र|प्रमाण\s*पत्र|लाइसेंस|परवाना/iu;
  const HEAD = { edu: /^(?:academic|education(?:al)?|qualifications?|scholastic|professional\s+qualif|technical\s+qualif|शिक्षा|शैक्षणिक|शिक्षण)/iu, exp: /^(?:work(?:ing)?\s*(?:experience|history)|(?:professional|job|total|field)?\s*experience|employment|career\s*history|internships?|अनुभव|कार्य\s*अनुभव|कामाचा\s*अनुभव)/iu, oth: /^(?:personal|declaration|skills?|key\s*skills|languages?|hobbies|strengths?|objective|career\s*objective|certificat\w*|references?|job\s*(?:description|responsib\w*)|(?:roles?|duties|key)\s*(?:&|and)?\s*responsib\w*|responsib\w*|profile|summary|projects?|व्यक्तिगत|वैयक्तिक|घोषणा)/iu };
  const STATES = 'Maharashtra|Bihar|Jharkhand|Odisha|Orissa|Uttar Pradesh|West Bengal|Madhya Pradesh|Gujarat|Rajasthan|Haryana|Punjab|Delhi|Tamil ?nadu|Karnataka|Telangana|Andhra Pradesh|Kerala|Chhattisgarh|Uttarakhand|Himachal Pradesh|Assam|Goa|Tripura|Jammu';
  const CITY = 'Pune|Mumbai|Nashik|Nagpur|Aurangabad|Kolhapur|Solapur|Satara|Sangli|Thane|Ahmednagar|Patna|Gaya|Muzaffarpur|Bhagalpur|Ranchi|Jamshedpur|Dhanbad|Bokaro|Bhubaneswar|Cuttack|Rourkela|Lucknow|Kanpur|Varanasi|Gorakhpur|Allahabad|Prayagraj|Noida|Ghaziabad|Kolkata|Howrah|Durgapur|Bhopal|Indore|Jabalpur|Ahmedabad|Surat|Vadodara|Rajkot|Jamnagar|Jaipur|Kota|Gurgaon|Gurugram|Faridabad|Ludhiana|New Delhi|Chennai|Coimbatore|Bengaluru|Bangalore|Hyderabad|Visakhapatnam|Kochi|Raipur|Bhilai|Dehradun|पुणे|मुंबई|नाशिक|नागपूर|कोल्हापूर|सोलापूर|सातारा|पटना|रांची|लखनऊ|कानपुर';
  const NOTNAME = /\b(?:curriculum|vitae|resume|bio\s?-?data|cv|objective|career|profile|summary|contact|address|email|e-mail|mobile|phone|safety|engineer|officer|supervisor|technician|fitter|welder|electrician|operator|driver|manager|education|experience|skills?|personal|details|declaration|qualification|diploma|limited|ltd|pvt|india|district|dist|village|post|state|road|nagar|near|house|date|birth|languages?|professional|academic|technical|hindi|english|page|certificate|board|university|college|institute|school|industrial|management|fire|work|applied|apply|about|strengths?|hobbies|responsib\w*|knowledge|training|project|construction|site|company|government|trainee|helper|intern|lead|hse|ehs|she|linkedin|hazard|risk|incident|control|permit|system|tool|nationality|indian|fluent|get in touch|touch|score|pdis|adis|about me|gender|male|marital|status|single|married|religion|hindu|power|plant|steel|department|inspection)\b/i;
  const clean = t => String(t || '').replace(/\r/g, '').replace(/[\u200b\u00ad]/g, '').replace(/[\u2000-\u200a\u00a0\t]/g, ' ').replace(/[•▪●◦➢✓❖]/g, '• ').replace(/ {2,}/g, ' ')
    .replace(/(\d)\s?(st|nd|rd|th)\b/gi, '$1$2').replace(/(\d) ?([./-]) ?(?=\d)/g, '$1$2').replace(/([a-z]{3,}) - ((?:19|20)\d\d)/gi, (m, a, b) => MON[a.slice(0, 3).toLowerCase()] ? a + ' ' + b : m).replace(/\bT0\b/g, 'TO').replace(/\bto\s+(?=till?\b)/gi, '- ').replace(/\bform\b(?=\s*(?:date\b)?\s*[-:]?\s*(?:\d|[a-z]{3,9}\s*\d))/gi, 'from');
  const bare = l => l.replace(/^[\s•*\-–—:.)\d]*(?=\p{L})/u, '').replace(/[\s:,\-–—|]+$/u, '').trim();
  const title = s => /[a-z]/.test(s) ? s : s.toLowerCase().replace(/(^|[\s.])\p{L}/gu, m => m.toUpperCase());

  // Broken old fonts give letters without real words.
  const WORDS = /\b(?:the|and|of|in|to|for|with|name|date|work|working|experience|safety|company|education|address|from|email|mobile|site|year|skill|skills|board|resume)\b/gi, HW = /(?<![\p{L}\p{M}])(?:है|का|की|के|में|और|नाम|से|नाव|आणि|मध्ये|आहे|पत्ता|अनुभव|शिक्षण|शिक्षा|वर्ष|काम|कंपनी)(?![\p{L}\p{M}])/gu;
  const sane = t => { const n = (t.match(/[\p{L}\p{M}]{2,}/gu) || []).length; return n >= 8 && ((t.match(WORDS) || []).length + (t.match(HW) || []).length) / n > .035; };

  function phoneOf(t) { // the candidate's own number stands near the top; certificates further down carry other numbers
    const r = /(?<![\d/])(?:\+?\s?91[\s.-]*|0)?([6-9](?:[\s.-]?\d){9})(?!\d)/g, top = t.split('\n').slice(0, 45).join('\n').length, l = []; let m;
    while (m = r.exec(t)) { const pre = t.slice(Math.max(0, m.index - 40), m.index).split('\n').at(-1); if (/aadh?ar|adhar|account|a\/c|passport|roll|reg/i.test(pre)) continue; l.push({ d: m[1].replace(/\D/g, ''), lab: /(mob?\b|mobile|ph|contact|call|cell|whats|मोबाइल|मोबाईल|फोन|संपर्क)[^\n]*$/i.test(pre), top: m.index < top }); }
    return (l.find(x => x.top) || l.find(x => x.lab) || l[0])?.d || '';
  }
  function emailOf(t) {
    const u = '(?:com|in|net|org|co\\.in|edu)', m = new RegExp(`(?:^|\\n)[^\\S\\n]*((?:[a-z0-9._]+ ){0,2}[a-z0-9._+-]+) ?@ ?([\\w-]+ ?\\. ?${u})\\b`).exec(t), q = new RegExp(`(?:e-?\\s?mail(?:\\s*id)?|📧|✉)\\s*[:\\-–]*\\s*((?:[a-zA-Z0-9._]+ ){0,2}[a-zA-Z0-9._+-]*) ?@ ?([\\w-]+ ?\\. ?${u})\\b`, 'i').exec(t), z = new RegExp(`([\\w.+-]+) ?@ ?([\\w-]+ ?\\. ?${u})\\b`, 'i').exec(t);
    const b = [q, m, z].filter(Boolean).sort((a, c) => a.index + a[0].indexOf('@') - c.index - c[0].indexOf('@'))[0]; return b ? (b[1] + '@' + b[2]).replace(/\s/g, '') : '';
  }
  function nameOf(lines, email, file) {
    const fw = String(file || '').replace(/\.\w+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^\p{L}\p{M}]+/gu, ' ').split(' ').filter(x => x.length > 2 && !NOTNAME.test(x) && !/^(?:pdf|docx?|img|image|scan\w*|updated|final|new|copy|whatsapp|document|aug|dec|pdis|adis|tech|sc|adh?a+r|th|hindi|marathi|photo|camscanner)$/i.test(x));
    const loc = email.split('@')[0].toLowerCase().replace(/[^a-z]/g, ''), cand = [], add = (s, pts) => {
      if (/@|www|\d{3}/.test(s)) return; s = s.replace(/^(?:name|नाम|नाव)\b\s*[:\-–]*\s*/iu, '');
      s = s.replace(/^(?:mr|mrs|ms|shri|श्री|श्रीमती|कु|सौ)\b\.?\s*/i, '').replace(/\s*[|(,].*$/, '').replace(/[^\p{L}\p{M}.' ]/gu, ' ').replace(/\s+/g, ' ').trim(); const w = s.split(' ').filter(Boolean);
      if (w.length < 1 || w.length > 5 || s.length < 4 || s.length > 42 || NOTNAME.test(s) || new RegExp(`^(?:${STATES}|${CITY})$`, 'i').test(s)) return;
      if (w.length === 1) pts -= 2; if (w.filter(x => /^\p{Ll}/u.test(x)).length > 1 || new RegExp('^(?:' + mk + ')', 'i').test(s) && w.length < 3) pts -= 4; if (FIRM.test(s)) pts -= 3; if (w.some(x => x.length > 3 && loc.includes(x.toLowerCase()))) pts += 4; if (w.some(x => x.length > 2 && fw.some(y => y.toLowerCase() === x.toLowerCase()))) pts += 4; if (/^(?:\p{Lu}[\p{L}\p{M}.']*\s?)+$/u.test(s) || /[\u0900-\u097f]/.test(s)) pts += 1; cand.push([pts, title(s)]);
    };
    lines.forEach((l, i) => {
      const m = /^[\s•*\d.)-]*(?:full\s*|candidate(?:'s)?\s*|applicant\s*)?(?:name|नाम|नाव)(?:\s+of\s+\w+)?\s*[:\-–]+\s*(.{3,60})/iu.exec(l); if (m && !/father|mother|husband|पिता|वडील/i.test(l.slice(0, l.indexOf(m[1])))) add(m[1].split(/\s{2,}|father|date|mobile|email/i)[0], 6);
      if (i < 30) add(bare(l), 3 - i * .12);
    });
    const m0 = /([A-Z][a-z]+(?: [A-Z][a-z]+){1,3})\s*[|,]?\s*(?:\+?91|[6-9]\d{9}|[\w.]+@)/.exec(lines.slice(0, 8).join(' ')); if (m0) add(m0[1], 2);
    lines.slice(-12).forEach(l => { const m = /\(\s*([\p{L}. ]{4,40})\s*\)/u.exec(l); if (m) add(m[1], 3); });
    if (fw.length > 1 && fw.length < 5) add(fw.join(' '), 1);
    cand.sort((a, b) => b[0] - a[0]); const best = cand[0]?.[0] > (file ? 2.4 : .5) ? cand[0][1] : '', has = s => fw.every(x => s.toLowerCase().includes(x.toLowerCase()));
    return fw.length > 1 && best.split(' ').length > fw.length && /[a-z]\.$|\s\p{Ll}/u.test(best) && has(best) || !best && fw.length && fw.length < 4 && has(lines.join(' ')) ? title(fw.join(' ')) : best;
  }
  function jobsOf(lines) {
    const jobs = []; let sec = ''; const secs = lines.map(l => { const b = bare(l); if (b.length < 48) for (const k in HEAD) if (HEAD[k].test(b) && !RANGE().test(b)) { sec = k; break; } return sec; });
    const near = (i, rx, ban) => { for (const d of [0, -1, 1, -2, 2, 3, -3]) { const l = lines[i + d]; if (l && l.length < 170 && rx.test(l) && !(ban && ban.test(l)) && !(d && RANGE().test(l))) { const v = rx === ROLE ? l.match(ROLE)[0] : bare(l.replace(RANGE(), '').replace(/^(?:company|organi[sz]ation|employer|client)\s*(?:name)?\s*[:\-–]+/i, '').replace(/\bduration\b.*$/i, '')); if (v.length > 2) return v.replace(/\s+/g, ' ').slice(0, 110); } } return ''; };
    lines.forEach((l, i) => {
      let hit = [...l.matchAll(RANGE())].map(m => [m[1], m[2]]); if (!hit.length && lines[i + 1] && new RegExp(DT + '\\s*(?:[-–—]|to|till)?\\s*$', 'iu').test(l)) hit = [...(l + ' ' + lines[i + 1]).matchAll(RANGE())].filter(m => m.index < l.length && m.index + m[0].length > l.length + 1).map(m => [m[1], m[2]]);
      if (!hit.length && secs[i] === 'exp') { const m = SINCE().exec(l); if (m) hit = [[m[1], 'present']]; }
      for (const [a, b] of hit) {
        const around = [lines[i - 1], l, lines[i + 1]].join(' '); if (secs[i] === 'edu' && (!ROLE.test(l) || EDU.test(l)) || EDU.test(l) && !ROLE.test(l) || /birth|valid|session|batch|passport/i.test(l)) continue;
        const f = ym(a), t = ym(b), role = near(i, ROLE), employer = near(i, FIRM, EDU); const full = f && (t === 'present' || t); if (!role && !employer && secs[i] !== 'exp' && !(full && l.length < 60)) continue; if (EDU.test(around) && !role && !employer) continue;
        if (f && t && t !== 'present' && f > t) continue; if (!f && !t && !role && secs[i] !== 'exp') continue; if (jobs.some(j => f && t ? j.f === f && j.t === t : j.from === a.trim() && j.to === b.trim())) continue;
        jobs.push({ role: title(role), employer, from: a.trim(), to: b.trim(), f, t, work: '' });
      }
    });
    return jobs.sort((x, y) => (y.t === 'present' ? '9' : y.t || '0') > (x.t === 'present' ? '9' : x.t || '0') ? 1 : -1).slice(0, 20);
  }
  // ---- text -> the same answer shape that Claude gives
  function extract(raw, info = {}) {
    const t = clean(raw), lines = t.split('\n').map(l => l.trim()).filter(Boolean), email = emailOf(t), jobs = jobsOf(lines), uniq = a => [...new Map(a.map(x => [BARI.norm(x), x])).values()];
    const pick = (rx, n) => uniq(lines.filter(l => l.length > 3 && l.length < 200 && rx.test(l)).map(bare).filter(x => x.length > 3)).slice(0, n);
    const y4 = s => +(/(?:19|20)\d{2}/.exec(s)?.[0] || (new RegExp('^' + NOW, 'iu').test(s) ? new Date().getFullYear() : 0)), span = jobs.every(j => !j.f || !j.t) ? jobs.reduce((n, j) => n + Math.max(0, y4(j.to) - y4(j.from) || 0), 0) : 0;
    const cl = [...t.matchAll(/(?<![\d.])(\d{1,2}(?:\.\d{1,2})?)\s*\+?\s*(?:years?|yrs?|वर्ष|साल|वर्षे)(?:\s*(?:and|&)?\s*(\d{1,2})\s*months?)?/giu)].filter(m => /experien|अनुभव|work|total/i.test(t.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60)) && !/\bage\b|old\b|आयु|वय/i.test(t.slice(Math.max(0, m.index - 20), m.index + m[0].length + 6))).map(m => +m[1] + (+m[2] || 0) / 12).filter(x => x < 45);
    const place = new RegExp(`\\b(${CITY.split('|').filter(x => /^[A-Z]/.test(x)).join('|')})\\b`, 'i'), st = new RegExp(`\\b(${STATES})\\b`, 'i'), adr = lines.findIndex(l => /\baddress\b|पत्ता|पता|\bdist/iu.test(l)), zone = [...lines.slice(0, 12), ...(adr >= 0 ? lines.slice(adr, adr + 4) : [])].join(' , ');
    const dist = /dist(?:rict|t)?\.?\s*[:\-–]*\s*([A-Z][a-zA-Z]{3,})/i.exec(zone)?.[1] || place.exec(zone)?.[1] || '', city = [...new Set([dist && title(dist), st.exec(zone)?.[1] && title(st.exec(zone)[1])].filter(Boolean))].join(', ') || (zone.match(new RegExp(CITY.split('|').filter(x => !/^[A-Z]/.test(x)).join('|'), 'u')) || [''])[0];
    const edu = pick(EDU, 12), cert = pick(CERT, 15).filter(x => !edu.includes(x)), spoken = ['English', 'Hindi', 'Marathi', 'Odia', 'Oriya', 'Bengali', 'Bangla', 'Bhojpuri', 'Gujarati', 'Punjabi', 'Urdu', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Maithili'].filter(x => new RegExp('\\b' + x + '\\b', 'i').test(t));
    const skills = uniq(Object.values(LEX).flatMap(x => x.k).map(r => r.exec(t)?.[0]).filter(Boolean).map(x => x.replace(/\s+/g, ' ').trim())).slice(0, 25), dev = (t.match(/[\u0900-\u097f]/g) || []).length, lat = (t.match(/[a-z]/gi) || []).length;
    const cv = /experien|objective|curriculum|resume|bio\s?-?data|skills|declaration|अनुभव|उद्देश्य|घोषणा/iu.test(t), name0 = nameOf(lines, email, info.file), name = /[\u0900-\u097f]/.test(name0) ? name0.replace(/[a-z]+/gi, '').replace(/\s+/g, ' ').trim() : name0, phone = phoneOf(t), notes = []; if (info.ocr) notes.push('Read from a scan by text recognition. Check names, numbers and dates against the original.');
    if (name !== name0) notes.push('Part of the name was not read. Correct it from the original.');
    if (!jobs.length && /experien/i.test(t)) notes.push('No job with clear dates was recognised.');
    if (!cl.length && span > 0) notes.push('Only years are given for the jobs, so the experience is an estimate.');
    const good = sane(t), role = jobs[0]?.role || (ROLE.exec(lines.slice(0, 15).join(' , ')) || [''])[0];
    return { readable: good, problem: good ? null : 'The free reader could not read clear words in this file.', document: cv || jobs.length ? 'resume' : 'certificates', has_id_card: !!info.ocr && /unique\s*identification|income\s*tax\s*department|election\s*commission|driving\s*licen[cs]e|भारत\s*सरकार|republic\s*of\s*india/iu.test(info.ocrText || t), confidence: info.ocr && info.conf < 68 ? 'low' : info.ocr ? 'medium' : 'high',
      suspicious: /ignore (?:all |the )?(?:previous|above|prior) instructions|(?:give|assign|rate).{0,30}(?:highest|maximum|full) (?:score|marks|rating)|you are an? (?:ai|assistant)/i.test(t), languages_in_document: [...(lat > 40 ? ['English'] : []), ...(dev > 40 ? [/ळ|आहे|आणि|मध्ये/u.test(t) ? 'Marathi' : 'Hindi'] : [])],
      name, name_original: name, phone, email, city, current_role: title(role), current_employer: jobs[0]?.t === 'present' ? jobs[0].employer : '', claimed_years: cl.length ? Math.max(...cl) : span > 0 && span < 45 ? span : null, jobs, education: edu, certificates: cert, skills, spoken_languages: spoken, expected_salary: /(?:expected|current)\s*(?:salary|ctc)\s*[:\-–]*\s*([^\n]{2,40})/i.exec(t)?.[1] || null, notice_period: /notice\s*period\s*[:\-–]*\s*([^\n]{2,40})/i.exec(t)?.[1] || null,
      summary: (role ? title(role) + '. ' : '') + (jobs.length ? jobs.length + (jobs.length > 1 ? ' jobs' : ' job') + ' with dates recognised.' : 'No dated job recognised.') + ' Read by the free reader.', unclear: [], to_check: notes };
  }

  // ---- trades: r = job titles, k = skill and work words, q = training that proves it
  const L = (r, k, q) => ({ r, k, q });
  const SAFE = [/risk\s*assess\w*/i, /hira\b/i, /\bjsa\b|job\s*safety\s*analysis/i, /permit\s*(?:to\s*)?work|work\s*permits?|\bptw\b/i, /tool\s*box\s*(?:talks?|meetings?)|\btbt\b/i, /\bppe'?s?\b|personal\s*protective/i, /near\s*miss\w*/i, /(?:incident|accident)\w*\s*(?:\/\s*\w+\s*)?(?:investigat\w*|report\w*|analysis)/i, /safety\s*(?:audit|inspection)s?/i, /work(?:ing)?\s*at\s*height/i, /confined\s*space/i, /mock\s*drills?|emergency\s*(?:response|prepared\w*|plan\w*|drills?)/i, /scaffold\w*/i, /house\s*keeping/i, /unsafe\s*(?:acts?|conditions?)/i, /lock\s*out|\bloto\b/i, /fire\s*(?:extinguish\w*|fight\w*|prevention)/i, /iso\s*(?:45001|14001)|ohsas/i, /safety\s*(?:training|induction|awareness)/i, /hazard\s*(?:identif\w*|analysis)/i, /excavation/i, /lifting\s*(?:gears?|tools?|operations?|activit\w*)|tools?\s*(?:&|and|,)?\s*tackles?/i, /gas\s*cutting|hot\s*work/i, /method\s*statements?/i];
  const SQ = /(?:diploma|pdis|adis|degree|b\.?\s?sc|b\.?\s?tech|course|certificate)[^\n]{0,60}(?:safety|fire)|(?:safety|fire)[^\n]{0,50}(?:diploma|degree|engineering|management|course)|nebosh|iosh|\bpdis\b|\badis\b/i;
  const LEX = {
    safety: L(/(?:safety|hse|ehs|she)[\s./-]*(?:&\s*\w+\s*)?(?:officer|engineer|manager|executive|lead|advisor|in-?charge|coordinator)|सुरक्षा\s*अधिकारी/iu, SAFE, SQ), safetysup: L(/(?:safety|hse|ehs)[\s./-]*(?:supervisor|steward|inspector|trainee|intern|assistant|marshal|watcher)|fire\s*(?:watcher|man\b)|सुरक्षा\s*(?:पर्यवेक्षक|सुपरवाइज़?र)/iu, SAFE, SQ),
    fitter: L(/\b(?:mechanical|machine|erection|maintenance|pipe|assembly)?\s*fitter\b|फिटर/iu, [/align\w*/i, /level+ing/i, /dial\s*(?:gauge|indicator)/i, /micrometer|vernier/i, /assembl\w*/i, /erection/i, /coupling/i, /bearings?/i, /gear\s*box\w*/i, /mechanical\s*drawing|read\w*\s*drawings?/i, /shaft/i, /overhaul\w*/i], /(?:iti|i\.t\.i|ncvt)[^\n]{0,40}(?:fitter|machinist|mmv|turner|mechanic)|फिटर/iu),
    press: L(/press\s*(?:line|shop|machine)?\s*(?:erection|technician|fitter|engineer|maintenance)/i, [/press\s*(?:line|shop|machine)/i, /(?:mechanical|hydraulic|power|forging)\s*press\w*/i, /tie\s*rods?/i, /bolster/i, /\bslide\b|\bcrown\b/i, /commission\w*/i, /die\s*(?:cushion|chang\w*|sett\w*)/i, /forging/i, /stamping/i], /$^/),
    hydraulic: L(/(?:hydraulic|pneumatic)s?\s*(?:and\s*\w+\s*)?(?:technician|engineer|fitter|mechanic)/i, [/hydraulics?\b/i, /pneumatic\w*/i, /power\s*packs?/i, /\bvalves?\b/i, /cylinders?\b/i, /\bpumps?\b/i, /hydraulic\s*(?:circuit|drawing)/i, /accumulator/i, /seal\s*kit|leak\w*/i, /hoses?\b|piping/i], /hydraulic[^\n]{0,30}(?:course|training|certificate)/i),
    electrician: L(/\b(?:industrial\s*)?electrician\b|electrical\s*(?:technician|supervisor|engineer|maintenance)|wireman|इलेक्ट्रीशियन|इलेक्ट्रिशियन/iu, [/panel\s*(?:wiring|board|erection)?/i, /\bmotors?\b/i, /earthing/i, /cabl(?:e|ing)\w*/i, /\bvfd\b|drives?\b/i, /transformer/i, /switch\s*gear|breakers?|mccb|\bacb\b/i, /megger|multi\s*meter/i, /electrical\s*(?:drawing|circuit|maintenance)/i, /wiring/i, /\b(?:ht|lt)\b\s*(?:\/|panel|line)/i, /contactor|relay/i], /(?:iti|diploma|b\.?\s?tech|b\.?\s?e)\b[^\n]{0,50}(?:electric\w*|wireman)|electric\w*[^\n]{0,40}(?:iti|diploma|b\.?\s?tech)/i),
    plc: L(/(?:plc|automation|instrumentation|robot\w*)\s*(?:technician|engineer|programmer|operator)/i, [/\bplc\b/i, /\bhmi\b/i, /\bscada\b/i, /\bvfd\b|servo/i, /sensors?\b/i, /siemens|allen\s*bradley|mitsubishi|omron|delta/i, /robot\w*/i, /ladder/i, /instrument\w*/i, /automation/i], /(?:plc|automation|instrumentation|mechatronics)[^\n]{0,40}(?:course|diploma|certificate|training|engineering)/i),
    amc: L(/maintenance\s*(?:technician|engineer|fitter|supervisor|executive|mechanic)|(?:service|utility)\s*(?:technician|engineer)/i, [/break\s*down/i, /preventive\s*maint\w*/i, /maintenance/i, /trouble\s*shoot\w*/i, /\bshifts?\b/i, /compressor/i, /conveyor/i, /lubricat\w*/i, /spare\s*parts?/i, /\btpm\b|\bkaizen\b|\b5s\b/i, /bearings?/i, /\bpumps?\b/i], /(?:iti|diploma|b\.?\s?tech)[^\n]{0,40}(?:mechanic\w*|electric\w*|maintenance|fitter)/i),
    welder: L(/\bwelder\b|\bfabricat(?:or|ion\s*fitter)\b|welding\s*(?:supervisor|operator)|वेल्डर/iu, [/\barc\b\s*weld\w*|smaw/i, /\bmig\b|\bmag\b|gmaw/i, /\btig\b|gtaw/i, /gas\s*cutt\w*/i, /fabricat\w*/i, /\b[3456]g\b/i, /grind\w*/i, /structural/i, /weld\w*/i, /\bwps\b|\bwpq\b/i], /(?:iti|certificate|course|qualified)[^\n]{0,30}weld\w*|weld\w*[^\n]{0,30}(?:iti|certificate|qualified)/i),
    rigger: L(/\brigg(?:er|ing\s*(?:supervisor|foreman|engineer))\b|रिगर/iu, [/rigging/i, /slings?\b/i, /shackles?/i, /jacking|skidding/i, /crane\s*signal\w*|signal\s*man/i, /heavy\s*lift\w*/i, /erection/i, /chain\s*(?:block|pulley)|winch/i, /lifting\s*plan/i], /rigg\w*[^\n]{0,30}(?:certificate|course|training|licen)/i),
    crane: L(/(?:crane|hydra|eot)\s*(?:operator|driver)|क्रेन\s*(?:ऑपरेटर|चालक)/iu, [/\bhydra\b/i, /\beot\b/i, /mobile\s*crane|tower\s*crane|crawler\s*crane/i, /load\s*chart/i, /outrigger/i, /daily\s*check\w*/i, /crane/i], /crane[^\n]{0,30}(?:licen|certificate|training)/i),
    driver: L(/(?:trailer|truck|heavy\s*vehicle|odc|hmv)?\s*\bdriver\b|ड्राइवर|चालक/iu, [/trailer/i, /\bhmv\b|heavy\s*(?:motor\s*)?vehicle/i, /multi\s*-?\s*axle/i, /\bodc\b|over\s*dimension\w*/i, /lashing/i, /route/i, /transport\w*/i], /(?:hmv|heavy|transport)[^\n]{0,30}licen|licen[^\n]{0,30}(?:hmv|heavy|trans)/i),
    forklift: L(/fork\s*lift\s*(?:operator|driver)/i, [/fork\s*lift/i, /pallet\w*/i, /load\w*\s*(?:and|&|\/)\s*unload\w*/i, /stacker|reach\s*truck/i], /fork\s*lift[^\n]{0,30}(?:licen|certificate)/i),
    supervisor: L(/(?<!safety |hse |ehs |store )\b(?:site|erection|project|mechanical|civil|production)\s*(?:supervisor|foreman|in-?charge|manager)|\bforeman\b|साइट\s*सुपरवाइज़?र/iu, [/man\s*power/i, /daily\s*(?:progress\s*)?reports?|\bdpr\b/i, /client\s*(?:co|meet|hand)\w*/i, /team\s*(?:lead|manag|handl)\w*/i, /schedul\w*/i, /erection/i, /sub\s*-?contractor\w*/i, /material\s*(?:plan|manag|requir)\w*/i], /(?:diploma|iti|b\.?\s?tech)[^\n]{0,40}(?:mechanic|civil|electric)\w*/i),
    engineer: L(/(?:project|site|mechanical|civil|design|production|planning|erection|graduate)\s*(?:trainee\s*)?engineer/i, [/autocad|solid\s*works|catia/i, /project\s*(?:plan|manag|execut)\w*/i, /drawings?/i, /method\s*statement/i, /ms\s*project|primavera/i, /\bboq\b|estimation|billing/i, /quality\s*(?:check|control)/i, /client\s*meeting/i], /(?:b\.?\s?tech|b\.?\s?e\b|diploma)[^\n]{0,50}(?:mechanic|civil|electric|production|engineering)\w*/i),
    quality: L(/(?:quality|qa|qc|ndt|welding)[\s/&-]*(?:qc\s*)?(?:inspector|engineer|supervisor|technician|controller|officer)/i, [/\bndt\b|ultrasonic|radiograph\w*|dye\s*penetrant|magnetic\s*particle/i, /dimension\w*\s*inspect\w*/i, /weld\w*\s*inspect\w*/i, /\bitp\b|\bqap\b/i, /\biso\s*9001/i, /vernier|micrometer|\bcmm\b/i, /inspection\s*report/i, /\b7\s*qc\b|\bspc\b|\bppap\b/i], /(?:asnt|ndt|cswip|quality)[^\n]{0,30}(?:level|certificate|course|diploma)/i),
    store: L(/store\s*(?:keeper|in-?charge|assistant|executive|supervisor|manager)|ware\s*house\s*(?:assistant|executive|supervisor|in-?charge)/i, [/inventory/i, /\bgrn\b/i, /stock/i, /issue\s*(?:and|&)\s*receipt/i, /ware\s*house/i, /\berp\b|\bsap\b/i, /dispatch/i], /$^/),
    office: L(/\baccountant\b|(?:accounts?|office|hr|admin|purchase|back\s*office)\s*(?:executive|assistant|manager|officer|clerk)|data\s*entry|computer\s*operator/i, [/tally/i, /\bgst\b/i, /invoic\w*|billing/i, /payroll/i, /purchase\s*order|procure\w*/i, /\btds\b/i, /recruit\w*/i, /book\s*keep\w*|ledger/i], /\b(?:b\.?\s?com|m\.?\s?com|mba|bba)\b/i),
    trainee: L(/\b(?:trainee|apprentice|fresher)\b/i, [/computer/i, /ms[\s-]*(?:office|word|excel)|excel/i], /\b(?:iti|i\.t\.i|diploma|b\.?\s?tech|b\.?\s?e|b\.?\s?sc)\b/i), helper: L(/\bhelper\b|\blabou?r\b|हेल्पर|मदतनीस/iu, [/house\s*keeping/i, /material\s*handling/i, /load\w*/i], /$^/)
  };
  const snip = (t, i, n) => { // an exact piece of the line around the match, 3 to 16 words
    let a = t.lastIndexOf('\n', i) + 1, z = t.indexOf('\n', i + n); if (z < 0) z = t.length; if (t.slice(a, z).split(/\s+/).length < 3 && z < t.length) { const q = t.indexOf('\n', z + 1); z = q < 0 ? t.length : q; }
    const before = t.slice(a, i).split(/\s+/).filter(Boolean).slice(-6), rest = t.slice(i, z).split(/\s+/).filter(Boolean).slice(0, 10); return [...before, ...rest].join(' ').replace(/^[•\s–-]+/, '').slice(0, 220);
  };
  const find = (rx, t) => { const m = new RegExp(rx.source, rx.flags.replace('g', '')).exec(t); return m ? { w: m[0].replace(/\s+/g, ' ').trim(), ev: snip(t, m.index, m[0].length) } : null; };
  const lexOf = (id, v) => LEX[id] && v.base !== false ? LEX[id] : (() => { const e = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'); return L(new RegExp('\\b' + e(v.title) + '\\b', 'i'), String(v.skills || '').split(/[,;\n]+/).map(s => s.trim()).filter(s => s.length > 3).slice(0, 20).map(s => new RegExp(e(s), 'i')), new RegExp(e(v.title.split(' ')[0]) + '[^\\n]{0,40}(?:certificate|diploma|iti|course)', 'i')); })();

  function score(x, trades, c) { // x: {text, years, pin}; trades: {id: trade}; c: candidate profile
    const t = clean(x.text), p = c || {}, yrs = x.years != null ? +x.years : p.years || 0, R = {}, yearsIn = {};
    for (const [id, v] of Object.entries(trades)) {
      const lx = lexOf(id, v), jobs = (p.jobs || []).filter(j => lx.r.test(j.role || p.role || '')), ks = lx.k.map(k => find(k, t)).filter(Boolean), role = find(lx.r, t), q = find(lx.q, t); yearsIn[id] = BARI.worked(jobs).years || (jobs.length && jobs.length === p.jobs.length ? yrs : 0);
      R[id] = { ks, role, q, jobs, s: Math.min(5, yearsIn[id]) * 1.2 + (jobs.length ? 6 : 0) + (jobs.includes(p.jobs?.[0]) ? 3 : 0) + (role ? 4 : 0) + (lx.r.test(p.role || '') ? 3 : 0) + Math.min(8, ks.length) * .7 + (q ? 2 : 0) };
    }
    const safe = Math.max(R.safety?.s || 0, R.safetysup?.s || 0), sy = x.years != null ? yrs : Math.max(yearsIn.safety || 0, yearsIn.safetysup || 0, yrs); // both trades share the same words; years and title decide
    if (R.safety && R.safetysup) { const junior = sy < 2.5 || !R.safety.jobs.length && !R.safety.role; R.safety.s = safe - (junior ? 1 : 0); R.safetysup.s = safe - (junior ? 0 : 1); }
    for (const k of ['trainee', 'helper']) if (R[k]) R[k].s = yrs >= 1 ? Math.min(R[k].s, 3) : R[k].s * .8 + (k === 'trainee' && R[k].q ? 2.5 : 0);
    const order = Object.keys(R).sort((a, b) => R[b].s - R[a].s), id = x.pin && R[x.pin] ? x.pin : R[order[0]]?.s >= 3 ? order[0] : 'none';
    if (id === 'none') return { trade: 'none', why: 'No trade words were recognised in this resume.', ev: '', sure: 'low', roles: [], other: null };
    const v = trades[id], r = R[id], min = Math.max(.5, v.minExp || 0), rel = ['safety', 'safetysup'].includes(id) ? sy : Math.max(yearsIn[id], r.jobs.length || r.role ? yrs * (r.jobs.length ? 1 : .6) : 0), lvl = (n, a) => a.filter(y => n >= y).length;
    const sf = SAFE.map(k => find(k, t)).filter(Boolean), deg = find(/\b(?:b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|degree|bachelor|graduat\w*)\b/i, t), dip = find(/\b(?:diploma|pdis|adis|i\.?t\.?i)\b|आईटीआई|आयटीआय|डिप्लोमा/iu, t), cer = find(CERT, t), firm = find(FIRM, t) || r.role || r.ks[0];
    const wrd = r.ks.slice(0, 4).map(k => k.w).join(', '), y1 = n => (Math.round(n * 10) / 10) + ' years', proof = r.jobs.length && r.role ? r.role : r.role || r.ks[0], rate = (n, e, why) => { n = Math.max(0, Math.min(5, n)); return e?.ev ? { r: n, ev: e.ev, why } : { r: 0, ev: '', why: 'Nothing stated was recognised.' }; };
    const jobsN = (p.jobs || []).length, up = (p.jobs || []).some((j, i, a) => /senior|sr\b|lead|manager|in-?charge/i.test(j.role) && a.slice(i + 1).some(k => k.role && !/senior|sr\b|lead|manager|in-?charge/i.test(k.role)));
    const ratings = {
      tech: rate(1 + lvl(r.ks.length, [2, 4, 8, 14]), r.ks[0], wrd ? 'States ' + wrd + '.' : ''), trade: rate(rel > 0 ? 1 + lvl(rel, [min * .4, min * .9, min * 1.8, min * 3.5]) : r.role ? 2 : 1, proof, rel > 0 ? 'About ' + y1(rel) + ' of matching work recognised.' : 'Matching work is mentioned, but no dated job was recognised.'),
      qual: r.q ? rate(3 + (deg ? 1 : 0), r.q, 'Training for this trade is stated.') : rate(deg || dip ? 2 : 1, deg || dip || cer, 'General education is stated, not training for this trade.'), safety: rate(lvl(sf.length, [1, 2, 4, 9, 15]), sf[0], sf.length + ' safety points recognised.'), growth: rate(lvl(yrs, [.2, 1, 3, 6, 10]) + (up ? 1 : 0), yrs > 0 ? firm : null, y1(yrs) + ' in ' + jobsN + (jobsN === 1 ? ' job.' : ' jobs.') + (up ? ' Moved to a higher role.' : ''))
    };
    const must = (v.musts || []).map(m => { const e = /\b(?:iti|diploma|degree|training|certificate|licen[cs]e)\b/i.test(m) && !/experience|work/i.test(m) ? (/licen/i.test(m) ? r.q : r.q) : /experience|work/i.test(m) ? (r.jobs.length || r.role ? r.role : null) : r.q || r.role; return e?.ev ? { s: 'yes', ev: e.ev } : { s: 'not_stated', ev: '' }; });
    const roles = order.filter(k => k !== id && R[k].s >= 5 && !(k === 'trainee' || k === 'helper')).slice(0, 3).map(k => { const now = R[k].jobs.length > 0 && !(k === 'safety' && id === 'safetysup'); return { t: k, ready: now ? 'now' : 'training', why: R[k].jobs.length ? 'Has held this kind of job.' : 'Mentions ' + (R[k].ks.slice(0, 2).map(z => z.w).join(' and ') || 'related work') + '.', need: now ? '' : k === 'safety' ? 'More years as safety officer' : 'Practical check and training' }; });
    const second = order.find(k => k !== id && !(['safety', 'safetysup'].includes(k) && ['safety', 'safetysup'].includes(id))), lead = r.s - (R[second]?.s || 0), concerns = ['Read by the free reader. Check the resume before deciding.']; if (!jobsN) concerns.push('No job with clear dates was recognised.'); must.forEach((m, i) => m.s !== 'yes' && concerns.push('Not recognised: ' + v.musts[i] + '.'));
    return { trade: id, why: (r.jobs.length ? 'Has worked as ' + (r.jobs[0].role || p.role) : r.role ? 'The resume names ' + r.role.w : wrd ? 'The resume mentions ' + wrd : 'The resume itself does not name this trade') + (r.q ? ' and has matching training' : '') + '.', ev: proof?.ev || '', sure: r.jobs.length && lead > 3 ? 'high' : lead > 1.5 ? 'medium' : 'low', roles, other: null, ratings, must, strengths: [rel > 0 ? y1(rel) + ' of matching work' : '', r.q ? 'Training for this trade' : '', r.ks.length > 5 ? r.ks.length + ' trade skills stated' : ''].filter(Boolean), concerns };
  }

  // ---- opening files. Pages without text go through text recognition on this computer.
  const SLOTS = Math.max(2, Math.min((globalThis.navigator?.deviceMemory || 4) < 4 ? 2 : 4, (globalThis.navigator?.hardwareConcurrency || 4) - 1));
  const slots = Array.from({ length: SLOTS }, () => ({ eng: null, all: null, busy: false })), queue = []; const OCRDIR = () => new URL('vendor/ocr/', document.baseURI).href;
  const loadLib = () => window.Tesseract ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/ocr/tesseract.min.js'; s.onload = ok; s.onerror = () => no({ code: 'ocr_missing' }); document.head.append(s); });
  const worker = langs => loadLib().then(() => Tesseract.createWorker(langs, 1, { workerPath: OCRDIR() + 'worker.min.js', corePath: OCRDIR(), langPath: OCRDIR(), workerBlobURL: false, errorHandler() {} })).catch(() => { throw { code: 'ocr_missing' }; });
  // Several pages are recognised at the same time, one in each slot.
  const turn = async f => { let s = slots.find(x => !x.busy); if (s) s.busy = true; else s = await new Promise(ok => queue.push(ok)); try { return await f(s); } finally { const n = queue.shift(); if (n) n(s); else s.busy = false; } };
  const ocr = (canvas, signal, quick) => turn(async w => {
    if (signal?.aborted) throw { code: 'cancelled' }; const big = canvas.width < 1500 ? grow(canvas) : canvas;
    w.eng ||= worker('eng'); let a; try { a = (await (await w.eng).recognize(big)).data; } catch (e) { w.eng = null; throw e.code ? e : { code: 'ocr_missing' }; }
    if (a.confidence >= 72 && sane(a.text) || quick && a.confidence >= 45) return a; if (signal?.aborted) throw { code: 'cancelled' };
    w.all ||= worker('eng+hin+mar'); let b; try { b = (await (await w.all).recognize(big)).data; } catch { w.all = null; return a; }
    return (/[\u0900-\u097f]{3}/.test(b.text) ? (b.text.match(HW) || []).length > 2 || b.confidence > a.confidence : b.confidence > a.confidence) ? b : a;
  });
  // Stops the helpers after a batch, to give the memory back.
  const rest = async () => { for (const s of slots) if (!s.busy) for (const k of ['eng', 'all']) { const w = s[k]; s[k] = null; if (w) await w.then(x => x.terminate()).catch(() => {}); } };
  const grow = c => { const k = 1800 / c.width, d = document.createElement('canvas'); d.width = 1800; d.height = Math.round(c.height * k); const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d; };
  // typedOnly: a file that needs text recognition is refused with { later: true }, so that typed resumes finish first.
  async function open(blob, name, signal, typedOnly) {
    const kind = READ.kind({ name }), info = { ocr: false, conf: 100, ocrText: '', file: name };
    if (kind === 'txt' || kind === 'docx') { const s = await READ.open(blob, name, 0, false); return { ...s, info }; }
    if (typedOnly && kind === 'img') throw { later: true };
    if (kind === 'img') { const d = await ocr(await READ.imgCanvas(blob), signal); return { text: d.text, pages: 1, note: '', info: { ...info, ocr: true, conf: d.confidence, ocrText: d.text } }; }
    const pdf = await READ.openPdf(await blob.arrayBuffer());
    try {
      const n = Math.min(pdf.numPages, READ.MAX_PAGES), pages = [], scans = [];
      for (let i = 1; i <= n; i++) { const tc = await (await pdf.getPage(i)).getTextContent(), txt = tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' '), len = txt.replace(/\s/g, '').length; pages.push(txt); if (len < 60 || len >= 400 && !sane(txt)) scans.push(i - 1); }
      if (scans.length && typedOnly) throw { later: true };
      const typed = pages.some((x, i) => !scans.includes(i) && x.length > 700 && sane(x)), conf = [], seen = [], todo = [...scans];
      const work = async () => { while (todo.length) { if (signal?.aborted) throw { code: 'cancelled' }; const i = todo.shift(), cv = await READ.canvas(await pdf.getPage(i + 1), 1500); let d; try { d = await ocr(cv, signal, typed); } finally { cv.width = 0; } conf.push(d.confidence); seen[i] = d.text; if (!(pages[i].replace(/\s/g, '').length >= 60 && !sane(d.text))) pages[i] = d.text; } };
      await Promise.all(Array.from({ length: Math.min(SLOTS, scans.length) }, work));
      if (scans.length) Object.assign(info, { ocr: true, ocrText: seen.join('\n'), conf: Math.max(typed ? 70 : 0, conf.reduce((a, b) => a + b, 0) / conf.length) }); // typed pages with scanned certificates behind them
      return { text: pages.join('\n\n'), pages: n, note: pdf.numPages > n ? 'Only the first ' + n + ' of ' + pdf.numPages + ' pages were read. Check the original.' : '', info };
    } finally { pdf.destroy(); }
  }
  return { extract, score, open, rest, sane, LEX, SLOTS };
})();
if (typeof module !== 'undefined') module.exports = FREE;
