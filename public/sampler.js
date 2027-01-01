// Talks to Claude in the shape the portal pages expect. post(body, signal) returns { content, stop }.
window.makeSample = post => {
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
      const r = await post({ messages: msgs, ...(tools.length ? { tools } : {}) }, o.signal), t = text(r.content); if (t) { all += (all ? '\n\n' : '') + t; o.onText?.({ text: all, delta: t }); }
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
  return sample;
};
