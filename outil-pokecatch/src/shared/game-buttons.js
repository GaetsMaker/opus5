// The add-on's buttons on the game's own pages: a small bar on the page of a legendary (Normal and Élite), under its team.
//   - the win rate of the current team against this legendary, at the level on display;
//   - "Mettre la meilleure équipe": searches the player's box, puts the team found in place (game-team.js) and shows its
//     win rate. The fight itself is never started.
// PCEGameButtons.start(env) with env = {
//   mine(req)              -> the current team's win rate      } see "game" in calc-core.js; req = { zone, foe, tier }
//   best(req, onProgress)  -> the best team for this legendary }
//   cancel()                  stops the search
//   place(job)             -> puts a team in place (PCEGameTeam.start)
//   details(req)              opens the calculator on this legendary
//   enabled()              -> false: the player switched the buttons off
// }
// Returns { refresh() }, to call when the setting changes.
//
// The game redraws this page by comparing it node by node with its new content: whatever it does not know at the end of an
// element is taken away, and a known tag would be reused. So the bar is the last child of the team's block, under a tag name
// of its own, and it is put back as soon as the page has been redrawn. Its content lives in a shadow root (the game's
// styles and code do not touch it) and uses the game's font and colours.
'use strict';
globalThis.PCEGameButtons = (() => {
  const TAG = 'pce-lz';
  const FOUND_MS = 10 * 60 * 1000; // a team found while the player was elsewhere can be put in place for 10 minutes
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 63 %, and 4,2 % under 10 % (the results are within 3 points)
  const pct = (w) => { const v = w * 100; return `${v > 0 && v < 9.95 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`; };
  const tone = (w) => (w >= 0.75 ? 'g' : w >= 0.5 ? 'y' : w >= 0.25 ? 'o' : 'r');
  const WHY = {
    save: 'Je ne trouve pas ta sauvegarde : attends quelques secondes, puis réessaie.',
    boss: 'Je n’ai pas encore les données de ce légendaire.',
    none: 'Aucune équipe possible avec les Pokémon de ton PC contre ce légendaire.',
  };

  const CSS = `:host{display:block;margin-top:var(--s3,12px);font:inherit;color:var(--text,#eef1f8)}
    .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .go{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:8px;min-width:240px;min-height:44px;padding:4px 14px 4px 10px;border-radius:12px;
      background:#2b59c3;color:#fff;box-shadow:inset 0 -3px rgba(0,0,0,.28);text-align:left}
    .go:hover:not([disabled]){filter:brightness(1.12)}
    .go[disabled]{cursor:default}
    .go i{position:absolute;inset:0 auto 0 0;width:0;background:#2fbf71;opacity:.55;transition:width .3s}
    .go img{position:relative;width:26px;height:26px;image-rendering:pixelated;flex:none}
    .go span{position:relative}
    .me{flex:1 1 120px;line-height:1.2}
    .me b{font-weight:inherit;padding:1px 8px;border-radius:999px;color:#11151f;white-space:nowrap}
    .g{background:#4cc96a}.y{background:#ffcb05}.o{background:#ff9d45}.r{background:#ff7a7a}
    .side{display:inline-flex;gap:8px}
    .lk{min-height:36px;padding:2px 10px;border-radius:10px;border:2px solid var(--line,#333a52);background:var(--panel-2,#252a3d)}
    .note{margin:8px 0 0;line-height:1.25;color:var(--text-2,var(--muted,#9aa3bb))}
    .note.ok{color:var(--text,#eef1f8)}.note.bad{color:#ff7a7a}
    .note b{font-weight:inherit;color:var(--text,#eef1f8)}
    [hidden]{display:none!important}`;

  let env = null;
  const states = new Map(); // zone|tier → what its bar shows; the element is kept and put back when the page is redrawn
  let rating = false;
  let running = null; // the bar whose search is going on

  function make(req) {
    const el = document.createElement(TAG);
    const sh = el.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>${CSS}</style><div class="row">
      <button type="button" class="go"><i></i><img src="__PCE_ICON:vs-recorder__" alt=""><span class="gt"></span></button>
      <span class="me" role="status"></span>
      <span class="side"><button type="button" class="lk stop" hidden>Arrêter</button><button type="button" class="lk more" hidden>Détails</button></span></div>
      <p class="note" role="status" hidden></p>`;
    // the game's own taps and swipes must not see these
    for (const ev of ['click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup']) el.addEventListener(ev, (e) => e.stopPropagation());
    const st = { req, el, sh, phase: 'idle', pct: 0, mine: null, sig: null, rated: null, tries: 0, note: null, found: null, panel: false };
    sh.querySelector('.go').addEventListener('click', () => go(st));
    sh.querySelector('.stop').addEventListener('click', () => { if (running === st) env.cancel(); });
    sh.querySelector('.more').addEventListener('click', () => env.details(st.req));
    return st;
  }

  function draw(st) {
    const $ = (s) => st.sh.querySelector(s);
    const busy = st.phase !== 'idle';
    const go = $('.go');
    go.disabled = busy || (!!running && running !== st);
    $('.go i').style.width = st.phase === 'run' ? `${Math.max(3, st.pct)}%` : '0';
    $('.gt').textContent = st.phase === 'run' ? `Recherche… ${Math.round(st.pct)} %` : st.phase === 'place' ? 'Placement de l’équipe…'
      : st.found ? `Mettre l’équipe trouvée (${pct(st.found.win)})` : 'Mettre la meilleure équipe';
    go.title = 'Cherche dans ta boîte l’équipe qui a le plus de chances de gagner ici, et la met en place. Le combat n’est pas lancé.';
    $('.stop').hidden = st.phase !== 'run';
    $('.more').hidden = busy || !st.panel;
    const m = st.mine;
    const me = $('.me');
    if (!m) me.textContent = !busy && st.rated === null && st.sig ? 'Chances de victoire : calcul…' : '';
    else {
      me.innerHTML = `${m.adv ? 'Ton équipe d’aventure' : 'Ton équipe'} : <b class="${tone(m.win)}">${pct(m.win)}</b> de victoire`;
      me.title = `Sur ${m.runs || 1000} combats simulés (± ${Math.max(1, Math.round((m.margin || 0) * 100))} points)`;
    }
    const note = $('.note');
    let n = st.note;
    // (no win rate yet: on the way, the search only plays a few battles per team, and its figures are too good)
    if (st.phase === 'run') n = { t: 'J’essaie des centaines d’équipes de ta boîte. La meilleure se placera toute seule.' };
    else if (!n && m && m.win < 0.1 && m.hp) n = { t: `Le boss garde en moyenne ${Math.round(m.hp * 100)} % de ses PV.` };
    note.hidden = !n || st.phase === 'place';
    note.className = `note ${n?.c || ''}`;
    note.innerHTML = n ? n.t : '';
  }

  // ---------- the team on display ----------
  const teamOf = (btn) => [...btn.querySelectorAll('.lz-mon')].filter((x) => !x.classList.contains('free') && !x.classList.contains('lz-away'));
  const idsOf = (btn) => teamOf(btn).map((x) => Number(x.querySelector('img[data-id]')?.dataset.id));
  const sigOf = (btn) => teamOf(btn).map((x) => { const i = x.querySelector('img[data-id]'); return `${i?.dataset.id}:${i?.getAttribute('src')}:${x.textContent.trim()}`; }).join('|') || 'vide';
  const sameIds = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
  const buttonOf = (st) => (st.el.isConnected ? st.el.parentElement.querySelector('[data-lz-team]') : null);
  const visible = (st) => !!buttonOf(st) && st.el.getClientRects().length > 0;

  function reqOf(btn) {
    const zone = Number(btn.dataset.lzTeam);
    if (!Number.isFinite(zone)) return null;
    const foe = Number(btn.closest('.mp-det')?.querySelector('[data-lz-elite]')?.dataset.lzElite) || null;
    return { zone, foe, tier: btn.dataset.lzChroma ? 6 : Number(btn.dataset.lzTier) || 0 };
  }

  // puts the bars where they belong; called each time the page has been redrawn
  function paint() {
    const keep = new Set();
    if (env.enabled()) {
      for (const btn of document.querySelectorAll('.lz-team > [data-lz-team]')) {
        const req = reqOf(btn);
        if (!req) continue;
        const key = `${req.zone}|${req.foe || ''}|${req.tier}`;
        let st = states.get(key);
        if (!st) states.set(key, (st = make(req)));
        if (keep.has(st.el)) continue;
        keep.add(st.el);
        if (st.el.parentElement !== btn.parentElement || st.el.nextSibling) btn.parentElement.append(st.el);
        const sig = sigOf(btn);
        if (sig !== st.sig) {
          st.sig = sig;
          st.rated = null;
          st.mine = null;
          st.tries = 0;
          st.at = Date.now() + 500; // let the page settle (and the game write its save)
          if (st.phase === 'idle' && st.note?.sig !== sig) st.note = null;
          draw(st);
        }
      }
    }
    for (const el of document.querySelectorAll(TAG)) if (!keep.has(el)) el.remove();
  }

  // the current team's win rate, once the page has been on screen for a moment
  async function rateNext() {
    if (rating || document.hidden) return;
    const now = Date.now();
    const st = [...states.values()].find((x) => x.phase === 'idle' && x.rated === null && now >= (x.at || 0) && visible(x));
    if (!st) return;
    rating = true;
    const sig = st.sig;
    try {
      const r = await env.mine(st.req);
      const btn = buttonOf(st);
      if (st.sig !== sig) return; // the team changed meanwhile: rated again
      st.panel = !!r.panel;
      if (!r.ok) {
        // a legendary this version does not know: no bar at all
        if (r.why === 'save' && st.tries++ < 5) { st.at = Date.now() + 3000; return; }
        st.rated = sig;
        st.mine = null;
        if (r.why === 'boss') st.el.style.display = 'none'; else st.note = { t: esc(WHY[r.why] || ''), sig };
      } else if (r.lost) {
        st.rated = sig;
        st.mine = null;
        st.note = { t: 'Ton équipe contient un Pokémon prêté que je ne connais pas encore : ouvre « Prêtés par tes amis » dans la fenêtre de l’équipe pour que je le lise.', sig };
      } else if (btn && !r.adv && !sameIds(r.ids, idsOf(btn)) && st.tries++ < 4) {
        st.at = Date.now() + 1200; // the game has not written this team in its save yet
        return;
      } else {
        st.rated = sig;
        st.mine = r.win == null || (btn && !r.adv && !sameIds(r.ids, idsOf(btn))) ? null : r;
      }
      draw(st);
    } catch {
      st.rated = sig;
      st.mine = null;
      draw(st);
    } finally {
      rating = false;
    }
  }

  // ---------- the best team ----------
  async function go(st) {
    if (running) return;
    running = st;
    for (const x of states.values()) if (x !== st) draw(x);
    const before = st.mine;
    st.note = null;
    try {
      let r = st.found && Date.now() - st.found.at < FOUND_MS ? st.found : null;
      st.found = null;
      if (!r) {
        st.phase = 'run';
        st.pct = 0;
        draw(st);
        r = await env.best(st.req, (p) => {
          st.pct = Math.max(st.pct, Math.min(100, p.pct || 0));
          draw(st);
        });
      }
      st.phase = 'idle';
      if (r.stopped) return;
      if (!r.ok) { st.note = { t: esc(WHY[r.why] || 'Le calcul n’a pas abouti : réessaie.'), c: 'bad', sig: st.sig }; return; }
      st.panel = !!r.panel;
      const was = r.mine || before;
      if (r.mine) { st.mine = r.mine; st.rated = st.sig; }
      if (r.same || r.keep) {
        st.note = { t: r.same ? '✓ Ta meilleure équipe est déjà en place.' : `✓ Je ne trouve pas mieux : garde ton équipe (la meilleure autre fait ${pct(r.win)}).`, c: 'ok', sig: st.sig };
        return;
      }
      if (!visible(st) || document.hidden) {
        // the player went elsewhere meanwhile: the team waits here
        st.found = { ...r, at: Date.now() };
        st.note = { t: `Équipe trouvée : <b>${pct(r.win)}</b> de victoire${was ? ` (la tienne : ${pct(was.win)})` : ''}.`, c: 'ok', sig: st.sig };
        return;
      }
      st.phase = 'place';
      draw(st);
      const p = await env.place(r.job);
      await new Promise((ok) => setTimeout(ok, 350)); // the page is redrawn with the new team
      paint();
      st.phase = 'idle';
      const btn = buttonOf(st);
      const done = p?.ok && !p.missing?.length;
      if (done && btn && sameIds(r.ids, idsOf(btn))) {
        st.sig = sigOf(btn);
        st.rated = st.sig;
        st.mine = { win: r.win, hp: r.hp, runs: r.runs, margin: r.margin };
      }
      const lent = r.lent ? ` <b>${esc(r.lent.mon)}</b> est prêté par ${esc(r.lent.by)} : dès une victoire, il est pris jusqu’à demain.` : '';
      const left = (x) => `${Math.round((x.hp || 0) * 100)} %`;
      const gain = r.win < 0.005 // no team of this box wins here yet: what is left of the boss tells the progress
        ? ` : aucune équipe de ta boîte ne gagne encore ici, mais le boss finit à <b>${left(r)}</b> de ses PV${was && was.win < 0.005 && was.hp ? ` au lieu de ${left(was)}` : ''}`
        : was && Math.abs(was.win - r.win) >= 0.005 ? ` : ${pct(was.win)} → <b>${pct(r.win)}</b>` : '';
      if (done) st.note = { t: `✓ Meilleure équipe en place${gain}.${lent}`, c: 'ok', sig: st.sig };
      else if (p?.ok) st.note = { t: `${p.placed.length} Pokémon sur ${r.job.mons.length} en place : ${p.missing.map((m) => `<b>${esc(m.name)}</b>`).join(', ')} ${p.missing.length > 1 ? 'n’ont pas pu être ajoutés' : 'n’a pas pu être ajouté'}.`, c: 'bad', sig: st.sig };
      else { st.found = { ...r, at: Date.now() }; st.note = { t: 'L’équipe n’a pas été placée.', c: 'bad', sig: st.sig }; }
    } catch (e) {
      st.phase = 'idle';
      st.note = { t: `Le calcul a échoué : ${esc(e?.message || e)}`, c: 'bad', sig: st.sig };
    } finally {
      running = null;
      if (st.phase === 'run') st.phase = 'idle';
      for (const x of states.values()) draw(x);
    }
  }

  function start(e) {
    env = e;
    let root = null;
    const seen = new MutationObserver(paint);
    const look = () => {
      const now = document.querySelector('#map-root');
      if (now !== root) {
        seen.disconnect();
        root = now;
        if (root) seen.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-lz-team', 'data-lz-tier', 'data-lz-chroma'] });
      }
      paint();
      rateNext();
    };
    setInterval(look, 500);
    look();
    return { refresh: paint };
  }

  return { start };
})();
