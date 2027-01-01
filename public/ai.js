// Shared by the web versions: the free reader without a key, Claude with a key, and downloads.
window.webKit = (real, line) => {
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
  addEventListener('DOMContentLoaded', () => { const me = document.querySelector('.me'); btn = document.createElement('button'); btn.className = 'signout'; btn.onclick = askKey; me.append(btn); const s = document.createElement('small'); s.id = 'where'; s.textContent = line; me.append(s); mark(); });
  const sample = makeSample(post); sample.free = () => !key; // without a key, free.js does the work here
  return { downloads, sample };
};
