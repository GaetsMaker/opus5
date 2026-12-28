// Builds the add-on in its three forms, from the same calculator code:
//   dist/extension/ + dist/outil-pokecatch-firefox.xpi   Firefox: calculator in its own tab, battles in a Web Worker
//   dist/orion/     + dist/outil-pokecatch-orion.zip      Orion: everything on the game page, in a panel over the game
//   dist/outil-pokecatch.user.js                          the Orion version as a single userscript (Tampermonkey…)
// Sources:
//   src/shared/               calculator (calc-core.js), battle runner (calc-handler.js), styles,
//                             placing a team in the game (game-team.js), the buttons on the legendaries' pages
//                             (game-buttons.js)
//   src/firefox/, src/orion/  what differs between the two add-ons; icons/ the icons
//   vendor/pokecatch-sim/     battle engine (MIT), copied unchanged (two small additions at build time: patchEngine)
//   data/                     game data (pokecatch-sim), French names and places, Pokémon pictures (see data/SOURCES.md)
//   assets/items.json         the game's item pictures used as icons (packed by build/items.py)
//   assets/fonts/             the pixel font Jersey 15, the game's own (SIL Open Font License, see LICENSE-jersey.txt)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DIST = path.join(ROOT, 'dist');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ---------- data shared by both versions ----------
const game = JSON.parse(read('data/game-data.json'));

// French names, types and places (data/pokemon-fr.json), French move names from PokeAPI (data/move-names.csv)
const { poke, types: TYPE_FR, where } = JSON.parse(read('data/pokemon-fr.json'));
const rows = read('data/move-names.csv').trim().split('\n').slice(1).map((l) => l.split(','));
const enById = new Map(rows.filter((r) => r[1] === '9').map((r) => [r[0], r[2]]));
const frById = new Map(rows.filter((r) => r[1] === '5').map((r) => [r[0], r[2]]));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const frByNorm = new Map([...enById].map(([id, en]) => [norm(en), frById.get(id)]).filter(([, fr]) => fr));
const MOVE_FIX = { 'vice-grip': 'Force Poigne', 'hyperspace-fury': 'Furie Dimension' }; // PokeAPI: spelt "Vise Grip"; no French name
const moves = {};
let missing = 0;
for (const key of Object.keys(game.moves)) {
  let fr = MOVE_FIX[key] || frByNorm.get(norm(key));
  if (!fr) {
    const m = /^(.*)-(\w+)$/.exec(key); // variants such as judgment-fairy
    const baseFr = m && frByNorm.get(norm(m[1]));
    fr = baseFr && TYPE_FR[m[2]] ? `${baseFr} (${TYPE_FR[m[2]]})` : null;
  }
  if (!fr) { missing++; fr = key.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '); }
  moves[key] = fr;
}
const gameText = JSON.stringify(game);
const frText = JSON.stringify({ poke, moves, types: TYPE_FR, where });

// version and changes, read by the add-on to tell the player a newer version exists (dist/version.json)
// (build/config.json: the GitHub repository the add-on is published from)
const { repo: SITE, branch: BRANCH } = JSON.parse(read('build/config.json'));
const RAW = `https://raw.githubusercontent.com/${SITE}/${BRANCH}/dist/`;
const PAGE = `https://github.com/${SITE}`;
const VERSION = JSON.parse(read('src/orion/manifest.json')).version;
const changes = JSON.parse(read('src/changes.json'));
if (changes[0].version !== VERSION) throw new Error(`src/changes.json starts with ${changes[0].version}, the manifests say ${VERSION}`);
const sprText = read('data/sprite-sheet.json');
JSON.parse(sprText);
// Small additions to the engine, in the built copy only:
// - the league battle (simulateLeagueGym), used by the Fabrique de bonbons, where the HP left after a battle carry to
//   the next one: a Pokémon may start with less HP (startHp), and the result gives the HP each one has left (hpLeft);
// - the game's rule for friends' Pokémon: one borrowed Pokémon at most in a team (validateTeam and canAdd).
// Nothing else changes; vendor/pokecatch-sim/engine.js itself stays as published.
function patchEngine(src) {
  const swap = (from, to) => {
    const n = src.split(from).length - 1;
    if (n !== 1) throw new Error(`engine patch: ${n} matches for ${JSON.stringify(from.slice(0, 60))}`);
    src = src.replace(from, to);
  };
  swap(`          hpMult: src.hpMult || 1,
          hp: mh,
          _maxHp: mh,
          _lv: lv,
          _st: st,
          _types: DEX[src.id].types,
          _dmg: compiled.dmg.filter((x) => x.lv <= lv),
          _sts: compiled.sts.filter((x) => x.lv <= lv),
          _slotIdx: idx,`, `          hpMult: src.hpMult || 1,
          hp: src.startHp != null ? Math.max(0, Math.min(mh, src.startHp)) : mh,
          _maxHp: mh,
          _lv: lv,
          _st: st,
          _types: DEX[src.id].types,
          _dmg: compiled.dmg.filter((x) => x.lv <= lv),
          _sts: compiled.sts.filter((x) => x.lv <= lv),
          _slotIdx: idx,`);
  swap(`        survivors: live.length,
        enemiesLeft,
        meter,
      };`, `        survivors: live.length,
        enemiesLeft,
        meter,
        hpLeft: allies.map((a) => Math.max(0, a.hp)),
      };`);
  // the game lets a team borrow one Pokémon from a friend at most (a Pokémon with "lent" set): the team rules
  // (validateTeam) and the team search (canAdd) count them
  swap(`      return { ok: errors.length === 0, errors, legends, megas };`,
    `      if (teamMons.filter((x) => x && x.lent).length > 1) errors.push('每支队伍最多借用 1 只好友的宝可梦');
      return { ok: errors.length === 0, errors, legends, megas };`);
  for (const k of ['elite', 'true']) {
    swap(`      function canAdd(team, item) {
        if (team.length >= teamSize) return false;
        const k = speciesKey(item.mon, ${k});`, `      function canAdd(team, item) {
        if (team.length >= teamSize) return false;
        if (item.mon.lent && team.some((t) => t.mon.lent)) return false;
        const k = speciesKey(item.mon, ${k});`);
  }
  return src;
}
const engineSrc = patchEngine(read('vendor/pokecatch-sim/engine.js'));
const handlerSrc = read('src/shared/calc-handler.js');
// icons: the game's item pictures, one sheet; <i class="it it-NAME"></i> shows the item NAME (see build/items.py).
// On the game page (the 🧮 button, the banner), "__PCE_ICON:NAME__" becomes the data: URL of that icon alone.
const items = JSON.parse(read('assets/items.json'));
const withIcons = (src) => src.replace(/__PCE_ICON:([\w-]+)__/g, (m, n) => {
  if (!items.one[n]) throw new Error(`icon ${n} is not in assets/items.json "one"`);
  return items.one[n];
});
// (the picture is in a declaration of its own, without var(): a declaration with var() is read again for every icon)
const itemsCss = `.it{background-image:url(${items.url})}\n`
  + `.it{--s:20px;display:inline-block;flex:none;width:var(--s);height:var(--s);vertical-align:-5px;margin-right:.15em;`
  + `background-repeat:no-repeat;background-position:0 0;background-size:calc(${items.cols} * var(--s)) calc(${items.rows} * var(--s));image-rendering:pixelated}\n`
  + Object.entries(items.pos).map(([n, [c, r]]) => `.it-${n}{background-position:calc(${-c} * var(--s)) calc(${-r} * var(--s))}`).join('\n') + '\n';
// the font: declared in the page (in Orion, the panel is in a shadow root, where @font-face is not read)
const fontB64 = fs.readFileSync(path.join(ROOT, 'assets/fonts/jersey-15-latin-400-normal.woff2')).toString('base64');
// (one weight only, and the browser's made-up bold fills the 6, 8 and 9: bold text is the same letters, a little larger)
const fontFace = (weight, size) => `@font-face{font-family:'PCE Jersey';font-style:normal;font-weight:${weight};font-display:swap;size-adjust:${size}%;`
  + `src:url(data:font/woff2;base64,${fontB64}) format('woff2');`
  + 'unicode-range:U+20-7E,U+A0-A3,U+A5,U+A7-AB,U+AE-B0,U+B4,U+B6-B8,U+BA-BB,U+BF-FF,U+131,U+152-153,U+2C6,U+2DA,U+2DC,U+300-301,U+303-304,U+308,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+20AC,U+2122,U+2212}\n';
const fontCss = fontFace('400 500', 114) + fontFace('600 800', 125);
const fontLicense = read('assets/fonts/LICENSE-jersey.txt');
const coreSrc = read('src/shared/calc-core.js').replaceAll('__PCE_RAW__', RAW).replaceAll('__PCE_PAGE__', PAGE);
const gameTeamSrc = withIcons(read('src/shared/game-team.js'));
const gameButtonsSrc = withIcons(read('src/shared/game-buttons.js'));
const cssText = itemsCss + read('src/shared/calc.css');
const licenseText = read('vendor/pokecatch-sim/LICENSE');

// ---------- helpers ----------
const fixed = new Date('2026-01-01T00:00:00Z');
function fresh(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}
function put(dir, name, content) {
  const p = path.join(dir, name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}
function copyIcons(dir) {
  fs.cpSync(path.join(ROOT, 'icons'), path.join(dir, 'icons'), { recursive: true });
}
// zip with files in a fixed order and a fixed date, so that rebuilds give the same file
function zipDir(dir, out) {
  const files = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d).sort()) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p); else files.push(path.relative(dir, p));
    }
  };
  walk(dir);
  for (const f of files) fs.utimesSync(path.join(dir, f), fixed, fixed);
  fs.rmSync(out, { force: true });
  execFileSync('zip', ['-q', '-X', '-D', '-9', out, ...files], { cwd: dir });
  return files.length;
}
const kb = (p) => `${(fs.statSync(p).size / 1024).toFixed(0)} KB`;

// ---------- Firefox ----------
const FF = path.join(DIST, 'extension');
fresh(FF);
fs.cpSync(path.join(ROOT, 'src/firefox'), FF, { recursive: true });
put(FF, 'manifest.json', read('src/firefox/manifest.json').replaceAll('__PCE_PAGE__', PAGE));
put(FF, 'content.js', withIcons(read('src/firefox/content.js')));
put(FF, 'LICENSE-jersey.txt', fontLicense);
copyIcons(FF);
put(FF, 'engine.js', engineSrc);
put(FF, 'calc-handler.js', handlerSrc);
put(FF, 'calc-core.js', coreSrc);
put(FF, 'game-team.js', gameTeamSrc);
put(FF, 'game-buttons.js', gameButtonsSrc);
put(FF, 'calc.css', fontCss + cssText);
put(FF, 'LICENSE-pokecatch-sim.txt', licenseText);
put(FF, 'data/game-data.json', gameText);
put(FF, 'data/fr.json', frText);
put(FF, 'data/sprites.json', sprText);
const XPI = path.join(DIST, 'outil-pokecatch-firefox.xpi');
const nFF = zipDir(FF, XPI);

// ---------- Orion ----------
// The data are kept as text and parsed only when the calculator is first opened, so the game loads as fast as before.
const workerSrc = `${engineSrc}\n;\n${handlerSrc}\n;\n(() => {\n  const handle = self.PCECalcHandler(self.PCBossEngine);\n  self.onmessage = ({ data }) => handle(data, (out) => self.postMessage(out));\n})();\n`;
const dataJsFor = (flavor) => '// Generated by build/build.mjs: game data (pokecatch-sim), French names, sprites, styles and the battle Worker, as text.\n'
  + `globalThis.__PCE_ASSETS = {\n  game: ${JSON.stringify(gameText)},\n  fr: ${JSON.stringify(frText)},\n  spr: ${JSON.stringify(sprText)},\n`
  + `  css: ${JSON.stringify(cssText)},\n  font: ${JSON.stringify(fontCss)},\n  worker: ${JSON.stringify(workerSrc)},\n  version: ${JSON.stringify(VERSION)},\n  flavor: ${JSON.stringify(flavor)},\n};\n`;
const overlaySrc = withIcons(read('src/orion/overlay.js'));
const OR = path.join(DIST, 'orion');
fresh(OR);
put(OR, 'manifest.json', read('src/orion/manifest.json').replaceAll('__PCE_PAGE__', PAGE));
copyIcons(OR);
put(OR, 'engine.js', engineSrc);
put(OR, 'calc-handler.js', handlerSrc);
put(OR, 'calc-core.js', coreSrc);
put(OR, 'data.js', dataJsFor('orion'));
put(OR, 'game-team.js', gameTeamSrc);
put(OR, 'game-buttons.js', gameButtonsSrc);
put(OR, 'overlay.js', overlaySrc);
put(OR, 'LICENSE-pokecatch-sim.txt', licenseText);
put(OR, 'LICENSE-jersey.txt', fontLicense);
const ZIP = path.join(DIST, 'outil-pokecatch-orion.zip');
const nOR = zipDir(OR, ZIP);

// ---------- userscript ----------
const manifest = JSON.parse(read('src/orion/manifest.json'));
const header = [
  '// ==UserScript==',
  `// @name         ${manifest.name}`,
  '// @namespace    pokecatch-guide', // unchanged since the add-on's first name: script managers know a script by it
  `// @version      ${manifest.version}`,
  "// @description  Outil non officiel pour Poke'Catch : lit ta boîte, trouve la meilleure équipe contre chaque légendaire et la place dans le jeu.",
  `// @homepageURL  ${PAGE}`,
  `// @supportURL   ${PAGE}/issues`,
  ...manifest.content_scripts[0].matches.map((m) => `// @match        ${m}`),
  `// @updateURL    ${RAW}outil-pokecatch.user.js`,
  `// @downloadURL  ${RAW}outil-pokecatch.user.js`,
  '// @grant        none',
  '// @run-at       document-idle',
  '// @noframes',
  '// ==/UserScript==',
  '',
  '/* Contient le moteur de combat pokecatch-sim (https://github.com/nukoahgnay/pokecatch-sim), sous licence MIT :',
  ...licenseText.trim().split('\n').map((l) => ` * ${l}`.trimEnd()),
  ' *',
  ' * Contient la police Jersey 15, sous licence SIL Open Font License 1.1 :',
  ...fontLicense.trim().split('\n').map((l) => ` * ${l}`.trimEnd()),
  ' */',
  '',
].join('\n');
// "module" is hidden so that the engine always registers itself as a global
const USER = path.join(DIST, 'outil-pokecatch.user.js');
fs.writeFileSync(USER, `${header}(function () {\n  var module;\n${engineSrc}\n;\n${handlerSrc}\n;\n${coreSrc}\n;\n${dataJsFor('userscript')}\n;\n${gameTeamSrc}\n;\n${gameButtonsSrc}\n;\n${overlaySrc}\n})();\n`);

fs.writeFileSync(path.join(DIST, 'version.json'), JSON.stringify({
  version: VERSION,
  files: { orion: RAW + 'outil-pokecatch-orion.zip', firefox: RAW + 'outil-pokecatch-firefox.xpi', userscript: RAW + 'outil-pokecatch.user.js' },
  changes: changes.slice(0, 8),
}, null, 2) + '\n');

console.log(`data: game ${game.meta?.version} · ${Object.keys(poke).length} names · ${Object.keys(moves).length} moves (${missing} without French name)`);
console.log(`firefox: ${nFF} files · ${path.relative(ROOT, XPI)} ${kb(XPI)}`);
console.log(`orion: ${nOR} files · ${path.relative(ROOT, ZIP)} ${kb(ZIP)}`);
console.log(`userscript: ${path.relative(ROOT, USER)} ${kb(USER)}`);
