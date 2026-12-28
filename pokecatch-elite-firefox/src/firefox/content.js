// Runs on the game page: copies the game's save (browser storage of the page, key "gachamon-save-v1")
// into the add-on's own storage, adds a small 🧮 button that opens the calculator, and puts in the game the teams
// sent from the calculator (game-team.js). On a legendary's page, shows the team's win rate and a button to put the best team in
// place (game-buttons.js).
// The save never leaves the browser.
(() => {
  'use strict';
  if (window.top !== window || document.getElementById('pce-host')) return;
  const api = globalThis.browser ?? globalThis.chrome;
  const KEY = 'gachamon-save-v1';
  let last = '';

  // the friends' Pokémon read on the game page (game-team.js, PCELend), copied the same way
  let lastLend = '';
  async function syncLend() {
    let lend = null;
    try { lend = localStorage.getItem('pce-lend'); } catch { /* storage blocked */ }
    if (!lend || lend === lastLend) return;
    try { await api.storage.local.set({ lend }); lastLend = lend; } catch { /* retried at the next sync */ }
  }
  document.addEventListener('pce-lend', syncLend);
  // the game's schedule of the day (key "pokecatch.dayfile": the Méga of the week, the Fabrique's type, the Pokéblocs
  // boss), copied the same way: the calculator picks the day's boss from it
  let lastDay = '';
  async function syncDay() {
    let day = null;
    try { day = localStorage.getItem('pokecatch.dayfile'); } catch { /* storage blocked */ }
    if (!day || day === lastDay || day.length > 200000) return;
    try { await api.storage.local.set({ dayfile: day }); lastDay = day; } catch { /* retried at the next sync */ }
  }

  async function sync() {
    syncLend();
    syncDay();
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
    if (!raw) return false;
    if (raw === last) return true;
    try {
      await api.storage.local.set({ save: raw, savedAt: Date.now(), from: location.host });
      last = raw;
      return true;
    } catch {
      return false;
    }
  }

  const host = document.createElement('div');
  host.id = 'pce-host';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    button{position:fixed;left:10px;bottom:10px;z-index:2147483646;width:40px;height:40px;border-radius:12px;border:0;
      background:rgba(43,89,195,.92);color:#fff;font-size:21px;line-height:40px;padding:0;cursor:pointer;
      box-shadow:0 4px 14px rgba(0,0,0,.35)}
    button:hover{background:#2b59c3}
    .tip{position:fixed;left:58px;bottom:16px;z-index:2147483646;background:#1d2433;color:#fff;border-radius:8px;
      padding:5px 9px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:none}
    button:hover + .tip{display:block}
    button img{display:block;width:30px;height:30px;margin:5px;image-rendering:pixelated}
  </style><button type="button" aria-label="Calculateur Élite"><img src="__PCE_ICON:vs-recorder__" alt=""></button><span class="tip">Calculateur Élite : meilleure équipe avec ta boîte</span>`;
  root.querySelector('button').addEventListener('click', async () => {
    const ok = await sync();
    if (!ok) {
      alert('Calculateur Élite : la sauvegarde du jeu est introuvable sur cette page. Lance une partie, attends quelques secondes, puis réessaie.');
      return;
    }
    api.runtime.sendMessage({ type: 'open-calc' });
  });
  (document.body || document.documentElement).appendChild(host);

  // keep the copy fresh while playing
  setTimeout(sync, 4000);
  setInterval(sync, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sync(); else api.runtime.sendMessage({ type: 'game-here' }).catch(() => {});
  });

  // a team chosen in the calculator, to put in the game (game-team.js)
  api.runtime.sendMessage({ type: 'game-here' }).catch(() => {});
  // ---------- the buttons on the legendaries' pages (game-buttons.js) ----------
  // The calculation runs in the add-on's background page, never on the game's page. It is asked how far it is a few times a
  // second: that also keeps the background page awake (Firefox unloads it after 30 s without messages).
  const ask = (msg) => api.runtime.sendMessage(msg);
  let job = null;
  async function calc(what, req, onProgress) {
    if (!(await sync())) return { ok: false, why: 'save' };
    const { id } = await ask({ type: 'lz-run', what, req });
    if (what === 'best') job = id;
    for (;;) {
      await new Promise((r) => setTimeout(r, what === 'best' ? 300 : 120));
      const s = await ask({ type: 'lz-ping', id });
      if (!s || s.lost) throw new Error('le calcul s’est arrêté, réessaie');
      if (s.error) throw new Error(s.error);
      if (s.result) return s.result;
      if (onProgress && s.p) onProgress(s.p);
    }
  }
  let lzOn = true;
  const buttons = globalThis.PCEGameButtons.start({
    enabled: () => lzOn,
    mine: (req) => calc('mine', req),
    best: (req, onProgress) => calc('best', req, onProgress),
    cancel: () => { ask({ type: 'lz-cancel', id: job }).catch(() => {}); },
    place: (team) => globalThis.PCEGameTeam.start(team, { auto: true }),
    details: (req) => { ask({ type: 'open-calc', req }); },
  });
  const setLz = (v) => { lzOn = v !== 'off'; buttons.refresh(); };
  api.storage.local.get(['lz']).then((s) => setLz(s.lz)).catch(() => {});
  api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.lz) setLz(ch.lz.newValue); });

  api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg?.type !== 'apply-team') return undefined;
    globalThis.PCEGameTeam.start(msg.job);
    sendResponse({ ok: true });
    return undefined;
  });
})();
