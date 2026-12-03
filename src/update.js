/* Keeps an installed app (home-screen icon) up to date without reinstalling.
   Each build has an id; /version.json always holds the newest one. When the app is opened or comes
   back to the foreground, and every 5 minutes while playing, it checks. If a newer build is live, it
   saves and reloads: instantly when returning to the app, after a short notice mid-game. */
(function () {
  window.__BUILD = '__BUILD__';
  window.__APP = { version: '__VERSION__', date: '__DATE__', build: '__BUILD__' };
  if (!/^https?:$/.test(location.protocol)) return;
  let reloading = false;
  function reload(now) {
    if (reloading) return; reloading = true;
    const go = () => { try { if (typeof save === 'function') save(); } catch (e) { } location.reload(); };
    if (now) return go();
    try { if (typeof toast === 'function') toast('<b>Update ready!</b>Reloading with the newest version…', 'egg'); } catch (e) { }
    setTimeout(go, 4000);
  }
  async function check(returning) {
    try {
      const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = await r.json();
      if (!v.build || v.build === window.__BUILD) return;
      // never loop: reload at most once per new build in a session (in case a cache still serves the old page)
      if (sessionStorage.getItem('shellshock_reloaded_for') === v.build) return;
      sessionStorage.setItem('shellshock_reloaded_for', v.build);
      reload(returning);
    } catch (e) { /* offline: try again later */ }
  }
  if ('serviceWorker' in navigator) addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
    }).catch(() => { });
  });
  addEventListener('load', () => setTimeout(() => check(true), 3000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(true); });
  setInterval(() => { if (!document.hidden) check(false); }, 5 * 60e3);
})();
