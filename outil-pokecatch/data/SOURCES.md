# D'où viennent ces données

| Fichier | Contenu | Origine |
|---|---|---|
| `game-data.json` | règles et données du jeu | [pokecatch-sim](https://github.com/nukoahgnay/pokecatch-sim), licence MIT (texte dans `vendor/pokecatch-sim/LICENSE`) |
| `move-names.csv` | noms des attaques, anglais et français | [PokéAPI](https://github.com/PokeAPI/pokeapi) (voir sa licence dans son dépôt) |
| `pokemon-fr.json` | noms français, types, lieux de capture | noms : PokéAPI ; lieux : [PokeCatch Online Guide](https://github.com/eeeeeeeedison/pokecatch-online-guide), traduits |
| `sprite-sheet.json` | images des Pokémon | images du jeu, prises dans le même guide |

Pokémon et les noms associés sont des marques de Nintendo, Game Freak et Creatures.

Pour les mettre à jour : `node build/import-data.mjs DOSSIER` (le script dit quels fichiers mettre dans `DOSSIER`).
