// Opens the calculator tab (or brings an open one to the front) from the toolbar button or the game page,
// and passes the teams to put in the game from the calculator tab to the game's tab. Also runs the calculations asked by the
// buttons on the legendaries' pages.
'use strict';
const api = globalThis.browser ?? globalThis.chrome;

// req (optional): the legendary and tier to show, asked from its page in the game
async function openCalc(req) {
  try {
    // an open calculator tab answers true and focuses itself
    if ((await api.runtime.sendMessage({ type: 'focus-calc', req })) === true) return;
  } catch { /* no calculator tab open */ }
  await api.tabs.create({ url: api.runtime.getURL(`calc.html${req ? `#z=${req.zone},${req.foe || 0},${req.tier}` : ''}`) });
}

// ---------- the calculations asked by the buttons on the legendaries' pages (game-buttons.js) ----------
// The same calculator as the tab, with nothing drawn, loaded in this background page when first needed. Firefox unloads the
// page once it has been idle: it is loaded again the next time.
let headless = null;
const loadScript = (src) => new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = api.runtime.getURL(src);
  s.onload = ok;
  s.onerror = () => no(new Error(`${src} introuvable`));
  document.head.append(s);
});
function calculator() {
  headless ||= (async () => {
    await loadScript('engine.js');
    await loadScript('calc-core.js');
    const json = async (path) => (await fetch(api.runtime.getURL(path))).json();
    const get = async (k) => (await api.storage.local.get([k]))[k] || null;
    const app = await globalThis.PCECalc.start({
      root: document.createElement('div'),
      mode: 'page',
      headless: true,
      async loadAssets() { const [bundled, FR] = await Promise.all([json('data/game-data.json'), json('data/fr.json')]); return { bundled, FR, SPR: null }; },
      async readSave() { const s = await api.storage.local.get(['save', 'savedAt']); return s.save ? { raw: s.save, at: s.savedAt } : null; },
      readLend: () => get('lend'),
      createRunner: () => new Worker(api.runtime.getURL('worker.js')),
      version: api.runtime.getManifest().version,
      flavor: 'firefox',
    });
    if (!app) throw new Error('le calculateur n’a pas pu démarrer');
    return app;
  })().catch((e) => { headless = null; throw e; });
  return headless;
}
let lzSeq = 0;
const lzJobs = new Map(); // id → { p: progress, result, error }
function lzRun(what, req) {
  const id = `${Date.now()}-${++lzSeq}`;
  const j = {};
  lzJobs.set(id, j);
  calculator().then((app) => (what === 'best' ? app.game.best(req, (p) => { j.p = p; }) : app.game.mine(req)))
    .then((r) => { j.result = r; }, (e) => { j.error = String(e?.message || e); });
  return id;
}

// the game's tab, to send it the teams to put in the game (the most recent one the game page reported).
// Kept in storage.session, because this script is unloaded when idle.
let memTab = null;
const rememberTab = (id) => (api.storage.session ? api.storage.session.set({ gameTab: id }) : Promise.resolve((memTab = id)));
const gameTab = async () => (api.storage.session ? (await api.storage.session.get('gameTab')).gameTab ?? null : memTab);

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return undefined;
  if (msg.type === 'open-calc' || msg.type === 'game-here') {
    if (sender.tab) rememberTab(sender.tab.id);
    if (msg.type === 'open-calc') openCalc(msg.req);
    return undefined;
  }
  if (msg.type === 'lz-run') { sendResponse({ id: lzRun(msg.what, msg.req) }); return undefined; }
  if (msg.type === 'lz-ping') {
    const j = lzJobs.get(msg.id);
    if (j && (j.result || j.error)) lzJobs.delete(msg.id);
    sendResponse(j || { lost: true });
    return undefined;
  }
  if (msg.type === 'lz-cancel') { if (headless) headless.then((app) => app.game.cancel(), () => {}); return undefined; }
  if (msg.type === 'apply-team') {
    (async () => {
      const tab = await gameTab();
      if (tab == null) return { ok: false };
      try {
        const r = await api.tabs.sendMessage(tab, { type: 'apply-team', job: msg.job });
        if (!r || !r.ok) return { ok: false };
        const t = await api.tabs.update(tab, { active: true });
        if (t && api.windows) await api.windows.update(t.windowId, { focused: true });
        return { ok: true };
      } catch {
        return { ok: false }; // the tab was closed, or reloaded before the add-on was installed
      }
    })().then(sendResponse);
    return true; // answered later
  }
  return undefined;
});
api.action.onClicked.addListener(() => openCalc());
