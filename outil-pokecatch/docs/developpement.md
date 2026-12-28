# Pour les développeurs

```
src/shared/               calculateur (calc-core.js), simulation des combats (calc-handler.js), styles (calc.css),
                          placement d'une équipe dans le jeu (game-team.js), boutons sur les pages des légendaires
                          (game-buttons.js)
src/firefox/              version Firefox : onglet du calculateur, Worker, script de la page du jeu, page d'arrière-plan
                          (calculs demandés par les boutons du jeu), manifest
src/orion/                version Orion et script : panneau sur la page du jeu (overlay.js), manifest
src/changes.json          nouveautés de chaque version (dist/version.json, lu par l'annonce de mise à jour)
data/                     données du jeu, noms français, images des Pokémon (origine : data/SOURCES.md)
assets/items.json         images des objets du jeu utilisées comme icônes, en une planche (build/items.py)
assets/fonts/             police Jersey 15 (OFL) et sa licence
icons/                    icônes de l'extension
vendor/pokecatch-sim/     moteur de combat (MIT), copié tel quel (petits ajouts à la construction) : voir SOURCE.md
build/                    build.mjs (construction), config.json (dépôt de publication), import-data.mjs, items.py
dist/                     les fichiers à installer, et version.json
```

`node build/build.mjs` reconstruit les trois versions dans `dist/` (il faut Node et la commande `zip`, rien d'autre à installer).

## Publier une nouvelle version

1. Augmente `version` dans `src/orion/manifest.json` et `src/firefox/manifest.json`.
2. Ajoute la version et ses nouveautés en haut de `src/changes.json`.
3. Lance `node build/build.mjs`, puis envoie tout, `dist/` compris : les joueurs sont prévenus à la prochaine ouverture (au plus tard
   12 heures après), et le script se met à jour tout seul.

L'adresse des mises à jour vient de `build/config.json` : si le dépôt change de nom ou de propriétaire, corrige-la et reconstruis.

## Bon à savoir

- Au démarrage, le calculateur télécharge la dernière version des données de pokecatch-sim ; sans réseau, il prend celles de `data/`.
- Nombre de calculs en même temps : 3 si l'appareil annonce au moins 6 cœurs, sinon 2. Pour le forcer (1 à 4), mets `pce-par` dans le
  stockage local de la page du jeu (par exemple `localStorage.setItem('pce-par', '1')` dans la console).
- Les icônes : `python3 -I build/items.py DOSSIER`, à partir des images d'objets du jeu copiées dans `DOSSIER/items/` et `DOSSIER/ui/`.
- Vérification : `npx web-ext lint -s dist/extension` et `npx web-ext lint -s dist/orion` (0 erreur ; les avertissements `innerHTML`
  portent sur du texte échappé).
