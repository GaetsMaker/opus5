// Refreshes data/ from the sources it was made from (only needed when the game's data change):
//   node build/import-data.mjs SOURCES
// SOURCES is a folder with game-data.json (pokecatch-sim), move_names.csv (PokeAPI), addon-data.json (French names and
// places, made from the community guide) and sprite-sheet.json (the Pokémon pictures in one sheet).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = process.argv[2];
if (!SRC) { console.error('usage: node build/import-data.mjs SOURCES'); process.exit(1); }
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const put = (f, t) => { fs.writeFileSync(path.join(OUT, f), t); console.log(`${f} ${(t.length / 1024).toFixed(0)} KB`); };

put('game-data.json', JSON.stringify(JSON.parse(read('game-data.json'))));
// moves: the English and French names only (languages 9 and 5)
const [head, ...rows] = read('move_names.csv').trim().split('\n');
put('move-names.csv', [head, ...rows.filter((r) => ['5', '9'].includes(r.split(',')[1]))].join('\n') + '\n');
// Pokémon: French names, French type names, and where to find each one (a few places, how a legendary is met, what it
// evolves from)
const addon = JSON.parse(read('addon-data.json'));
const poke = {};
for (const [id, p] of Object.entries(addon.poke)) poke[id] = p[0];
const tr = (t) => (t == null ? '' : addon.fr?.[t] ?? t);
const where = {};
for (const d of addon.dex || []) {
  const w = {};
  if (d.where?.length) w.w = d.where.slice(0, 3).map(tr);
  if (d.where?.length > 3) w.more = d.where.length - 3;
  if (d.legend) w.l = tr(d.legend);
  if (d.from) w.f = [d.from[0], tr(d.from[1]).replace(/\bN\.(\d+)/, 'niveau $1')];
  if (d.catch) w.c = d.catch;
  if (Object.keys(w).length) where[d.id] = w;
}
put('pokemon-fr.json', JSON.stringify({ poke, types: addon.typeFr || {}, where }));
const spr = read('sprite-sheet.json');
JSON.parse(spr);
put('sprite-sheet.json', spr);
