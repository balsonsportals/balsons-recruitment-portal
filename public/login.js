document.getElementById('f').addEventListener('submit', async e => {
  e.preventDefault(); const m = document.getElementById('m'), p = document.getElementById('p'); m.textContent = '';
  try { const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: document.getElementById('r').value, password: p.value }) }); if (r.ok) return location.replace('/'); m.textContent = r.status === 429 ? 'Too many tries. Wait 15 minutes.' : 'The password is not correct.'; } catch { m.textContent = 'The server cannot be reached.'; }
  p.value = ''; p.focus();
});
