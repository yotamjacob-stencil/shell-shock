/* Cloud save for the hosted app.
   - Every player gets a save code (like KQ7MP-2XH9D-WZ4RT) on first visit, kept on the device.
   - The game still saves to the device every 15s; this copies that save to Vercel Blob every 10 minutes
     of play and when the app is closed or hidden (at most every 3 minutes), to stay inside
     Vercel's free Blob allowance (2,000 writes a month on Hobby).
   - The save with the most progress (lifetime dust) always wins: on start, a cloud copy that is further along
     (the same code played on another device) is loaded, and the server refuses to let an old tab overwrite it.
   - Settings → "Cloud code" shows the code; "Load code" moves a save onto this device. */
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  const KEY = 'shellshock_save_v2', IDK = 'shellshock_cloud_code', SEENK = 'shellshock_cloud_seen';
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const CODE = /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/;
  const newCode = () => { const r = crypto.getRandomValues(new Uint8Array(15)); let s = ''; r.forEach((v, i) => { s += ABC[v % ABC.length]; if (i === 4 || i === 9) s += '-'; }); return s; };
  const info = raw => { try { const o = JSON.parse(raw); return { last: o.last || 0, progress: o.allDust || 0 }; } catch (e) { return { last: 0, progress: 0 }; } };

  let code = localStorage.getItem(IDK);
  if (!CODE.test(code || '')) { code = newCode(); localStorage.setItem(IDK, code); }
  const EVERY = 10 * 60e3, HIDE_GAP = 3 * 60e3;
  let seen = Number(localStorage.getItem(SEENK)) || 0, dirty = true, state = 'idle', busy = false, pushedAt = 0;
  const markSeen = t => { seen = t; try { localStorage.setItem(SEENK, String(t)); } catch (e) { } };

  async function push(closing) {
    const data = localStorage.getItem(KEY); if (!data || busy) return;
    const { last, progress } = info(data); if (last <= seen) { dirty = false; return; }
    const body = JSON.stringify({ id: code, last, progress, data });
    if (closing && body.length > 60000) return; // browsers cap keepalive requests at 64 KB
    busy = true; pushedAt = Date.now();
    try {
      const r = await fetch('/api/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: !!closing });
      if (r.ok) { markSeen(last); dirty = false; state = 'saved'; }
      else if (r.status === 409) { state = 'behind'; dirty = false; if (!closing && !document.hidden) { busy = false; const rec = await pull(code); if (rec && rec.data) return apply(rec, null, true); } }
      else state = 'error';
    } catch (e) { state = 'offline'; }
    busy = false;
  }
  async function pull(c) {
    const r = await fetch('/api/load?id=' + encodeURIComponent(c), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('cloud ' + r.status);
    return r.json();
  }
  function apply(rec, c, note) {
    window.__noSave = true; // stop the running game from writing over what we just loaded
    if (note) try { sessionStorage.setItem('shellshock_cloud_note', '1'); } catch (e) { }
    if (c) localStorage.setItem(IDK, c);
    localStorage.setItem(KEY, rec.data); markSeen(rec.last);
    location.reload();
  }

  // a newer save in the cloud (same code used on another device) wins on start
  (async function start() {
    try {
      const rec = await pull(code);
      if (rec && rec.data) {
        // another device with this code got further: continue from there
        const local = localStorage.getItem(KEY);
        if (!local || (rec.progress || 0) > info(local).progress) return apply(rec, null, true);
      }
    } catch (e) { state = 'offline'; }
    push();
    try { if (sessionStorage.getItem('shellshock_cloud_note')) { sessionStorage.removeItem('shellshock_cloud_note'); setTimeout(() => { if (typeof toast === 'function') toast('<b>Cloud save loaded</b>Picked up your progress from another device.', 'egg'); }, 1500); } } catch (e) { }
  })();
  const due = gap => dirty && Date.now() - pushedAt >= gap;
  setInterval(() => { if (due(EVERY)) push(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && due(HIDE_GAP)) push(true); });
  window.addEventListener('pagehide', () => { if (due(HIDE_GAP)) push(true); });
  window.addEventListener('online', () => push());

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.CLOUD = {
    code: () => code,
    changed() { dirty = true; },
    // hard reset: start a brand-new cloud save (the old one stays under the old code)
    forget() { code = newCode(); localStorage.setItem(IDK, code); markSeen(0); dirty = true; },
    showCode() {
      const note = { saved: 'Last cloud save worked.', offline: 'You seem to be offline. It will save when you are back online.', error: 'The last cloud save failed. It will try again.' }[state] || '';
      showModal('Cloud save', `<p>Your progress is saved to the cloud automatically.</p>
        <p>To play on another device, open the game there, go to <b>Settings → Load code</b> and enter:</p>
        <p style="font-family:var(--pxfont);font-size:13px;color:var(--gold);text-align:center;letter-spacing:1px;user-select:all">${esc(code)}</p>
        <p style="color:var(--dim)">Keep this code private. Anyone with it can load your egg.${note ? '<br>' + note : ''}</p>`,
        [['Copy code', () => { try { navigator.clipboard.writeText(code); toast('<b>Code copied!</b>', 'scroll'); } catch (e) { } }], ['Close', null, 'sec']]);
    },
    askLoad() {
      showModal('Load a cloud save', `<p>Enter the code from your other device. Your progress on <b>this</b> device will be replaced.</p>
        <input id="cloudIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX" maxlength="17"
          style="width:100%;font:16px var(--pxfont);padding:10px;margin-top:6px;background:#120c24;color:var(--gold);border:2px solid var(--hi);text-transform:uppercase;letter-spacing:1px">`,
        [['Load', async () => {
          const c = ((document.getElementById('cloudIn') || {}).value || '').trim().toUpperCase().replace(/\s+/g, '');
          if (!CODE.test(c)) return showModal('Hmm', '<p>That code doesn\'t look right. It should look like <b>KQ7MP-2XH9D-WZ4RT</b>.</p>');
          try {
            const rec = await pull(c);
            if (!rec || !rec.data) return showModal('Not found', '<p>No save with that code yet. On the other device, open Settings → Cloud code and check it.</p>');
            apply(rec, c);
          } catch (e) { showModal('Offline', '<p>Couldn\'t reach the cloud. Check your connection and try again.</p>'); }
        }], ['Cancel', null, 'sec']]);
      setTimeout(() => { const i = document.getElementById('cloudIn'); if (i) i.focus(); }, 50);
    },
  };
})();
