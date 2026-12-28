# Outil Poke'Catch

**La meilleure équipe contre chaque légendaire, directement dans [Poke'Catch](https://pokecatch-online.app).**

Outil gratuit et **non officiel**, en français. Il lit ta boîte tout seul, simule des milliers de combats, te donne ton
% de victoire et place l'équipe pour toi.

![Le bouton dans le jeu, les meilleures équipes et les Pokémon à monter en priorité](docs/images/apercu.png)

- **Dans le jeu** : tes chances de victoire sur la page de chaque légendaire, et un bouton qui met la meilleure équipe.
- **Les meilleures équipes** avec tes Pokémon, en normal, en Élite I à V et en Élite chromatique.
- **Qui monter en priorité** : le rang ou le niveau qui te fait gagner le plus de %.
- **L'équipe idéale** parmi tous les Pokémon du jeu, et ceux qu'il te reste à attraper.
- **Les événements** : Raid Méga, Arceus, Fabrique de bonbons, boss des Pokéblocs.
- **Ton Pokédex chromatique** : quoi attraper, et où.

**Sommaire** : [Installer](#installer) · [Premiers pas](#premiers-pas) · [Tout ce que l'outil sait faire](#tout-ce-que-loutil-sait-faire) ·
[Problèmes et questions](#problèmes-et-questions) · [Vie privée](#vie-privée) · [Crédits](#crédits)

## Installer

Choisis selon ton appareil :

| Ton appareil | Ce qu'il te faut | Télécharger |
|---|---|---|
| **iPhone, iPad** | le navigateur [Orion](https://apps.apple.com/app/id1484498200) (gratuit) | [**Fichier pour Orion**](https://github.com/samueldelagrange30-maker/Outil-PokeCatch/raw/main/dist/outil-pokecatch-orion.zip) |
| **Ordinateur** (Chrome, Edge, Firefox…) | l'extension [Tampermonkey](https://www.tampermonkey.net/) (gratuite) | [**Script**](https://raw.githubusercontent.com/samueldelagrange30-maker/Outil-PokeCatch/main/dist/outil-pokecatch.user.js) |
| **Android** | Firefox et l'extension [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) | [**Script**](https://raw.githubusercontent.com/samueldelagrange30-maker/Outil-PokeCatch/main/dist/outil-pokecatch.user.js) |
| **Mac avec Orion** | Orion | [**Fichier pour Orion**](https://github.com/samueldelagrange30-maker/Outil-PokeCatch/raw/main/dist/outil-pokecatch-orion.zip) |

Sur téléphone, les extensions ne marchent en général pas dans l'icône du jeu ajoutée à l'écran d'accueil : ouvre le jeu dans le
navigateur. Connecte-toi à ton compte dans le jeu pour y retrouver ta partie.

### iPhone et iPad, avec Orion

1. Installe [Orion](https://apps.apple.com/app/id1484498200) depuis l'App Store.
2. Dans Orion, touche le lien [**Fichier pour Orion**](https://github.com/samueldelagrange30-maker/Outil-PokeCatch/raw/main/dist/outil-pokecatch-orion.zip)
   et télécharge-le. **Ne le décompresse pas.** Range-le sur l'iPhone (app Fichiers, « Sur mon iPhone »), pas dans iCloud Drive.
3. Dans Orion, ouvre le menu, puis **Extensions**. Touche **+**, puis **Installer depuis un fichier**, et choisis
   `outil-pokecatch-orion.zip`. Les noms des menus changent un peu selon la version d'Orion.
4. Ouvre [pokecatch-online.app](https://pokecatch-online.app) dans Orion. S'il demande d'autoriser l'extension sur ce site, accepte.

Le fichier est grisé, ou rien ne se passe ? Dans Orion, installe plutôt l'extension Tampermonkey ou Violentmonkey, puis ouvre le lien
[**Script**](https://raw.githubusercontent.com/samueldelagrange30-maker/Outil-PokeCatch/main/dist/outil-pokecatch.user.js).

Tu préfères **Safari** ? Installe l'app gratuite [Userscripts](https://apps.apple.com/app/id1463298887), active-la dans
Réglages, Safari, Extensions. Ouvre ensuite le lien **Script** dans Safari, puis l'extension Userscripts : elle propose de l'installer.

### Ordinateur : Chrome, Edge, Opera, Brave, Firefox

1. Installe l'extension [Tampermonkey](https://www.tampermonkey.net/) (ou Violentmonkey).
2. **Sauf dans Firefox** : fais un clic droit sur l'icône de Tampermonkey, puis **Gérer l'extension**, et active
   **Autoriser les scripts utilisateur**. Si tu ne vois pas cette option, active le **Mode développeur** sur la page des extensions
   ([aide de Tampermonkey](https://www.tampermonkey.net/faq.php?q=Q209)).
3. Ouvre le lien [**Script**](https://raw.githubusercontent.com/samueldelagrange30-maker/Outil-PokeCatch/main/dist/outil-pokecatch.user.js) :
   Tampermonkey affiche une page, clique sur **Installer**.
4. Ouvre [pokecatch-online.app](https://pokecatch-online.app), ou recharge la page s'il était déjà ouvert.

### Android

Chrome pour Android n'accepte pas les extensions. Installe **Firefox**, puis dans Firefox l'extension
[Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/). Ouvre le lien
[**Script**](https://raw.githubusercontent.com/samueldelagrange30-maker/Outil-PokeCatch/main/dist/outil-pokecatch.user.js), touche **Installer**, puis ouvre le jeu dans Firefox.

<details>
<summary><b>Firefox sur ordinateur : la version « module » (.xpi)</b></summary>

Dans cette version, le calculateur s'ouvre dans son propre onglet :
[**Fichier pour Firefox**](https://github.com/samueldelagrange30-maker/Outil-PokeCatch/raw/main/dist/outil-pokecatch-firefox.xpi).

Le fichier n'est pas signé par Mozilla, donc Firefox normal refuse de le garder. Le script ci-dessus est plus simple. Sinon :

- **pour l'essayer** : ouvre `about:debugging#/runtime/this-firefox`, clique sur **Charger un module complémentaire temporaire…** et
  choisis le fichier. Il reste jusqu'à la fermeture de Firefox ;
- **pour le garder** (Firefox Developer Edition, Nightly ou ESR) : dans `about:config`, mets `xpinstall.signatures.required` à `false`,
  puis dans `about:addons`, roue dentée, **Installer un module depuis un fichier…**.

</details>

### Mettre à jour

- **Script** : ton gestionnaire de scripts installe les nouvelles versions tout seul.
- **Orion et module Firefox** : l'outil affiche « Nouvelle version disponible » avec le lien. Retire l'ancienne version et installe le
  nouveau fichier. Tes réglages et tes résultats sont gardés.

### Désinstaller

Supprime l'extension (ou le script dans Tampermonkey). Ta partie n'est pas touchée.

## Premiers pas

*Les images montrent une boîte d'exemple, sur une page de test qui imite celle du jeu.*

### 1. Directement dans le jeu

Ouvre la page d'un légendaire, en normal ou en Élite. L'outil ajoute ses boutons sous ton équipe :

<table>
<tr>
<td width="50%"><img src="docs/images/jeu-avant.png" alt="Page d'un légendaire avec les boutons de l'outil, numérotés" width="360"></td>
<td width="50%"><img src="docs/images/jeu-apres.png" alt="La même page, avec la meilleure équipe placée" width="360"></td>
</tr>
<tr><td align="center"><b>Avant</b></td><td align="center"><b>Après</b></td></tr>
</table>

1. **Ton % de victoire** avec l'équipe en place. Il se calcule tout seul, et change quand tu changes d'équipe ou d'Élite.
2. **Mettre la meilleure équipe** : l'outil cherche dans ta boîte (de 10 secondes à une minute environ), puis place l'équipe à ta place.
3. **Détails** : ouvre le calculateur sur ce légendaire.
4. **Le bouton flottant** : ouvre le calculateur, depuis n'importe quelle page du jeu. Fais-le glisser s'il te gêne.

**Le combat n'est jamais lancé tout seul** : c'est toi qui touches « Affronter ».

### 2. Avec le calculateur

<table>
<tr>
<td width="50%"><img src="docs/images/calculateur.png" alt="Le calculateur, avec ses parties numérotées" width="360"></td>
<td width="50%"><img src="docs/images/resultats.png" alt="La meilleure équipe contre Mewtwo Élite II, 96,3 % de victoire" width="360"></td>
</tr>
<tr><td align="center"><b>Choisir</b></td><td align="center"><b>Résultat</b></td></tr>
</table>

1. **Les 4 onglets** : Légendaires, Progresser, Événements, Outils.
2. **Relire ta boîte**, si tu as joué depuis l'ouverture.
3. **Fermer** : un calcul en cours continue pendant que tu joues.
4. **Choisis le légendaire**.
5. **Choisis la difficulté**, puis descends et touche **Calculer les meilleures équipes**.

Sous une équipe, **Mettre cette équipe dans le jeu** ouvre la page du légendaire et place les 6 Pokémon.

Sur ordinateur, c'est la même chose en plus large :

![Le calculateur sur ordinateur](docs/images/ordinateur.png)

## Tout ce que l'outil sait faire

Voici l'essentiel. Chaque partie est expliquée en détail dans le **[guide complet](docs/guide-complet.md)**.

### Voir toutes les Élites d'un coup

**Toutes les Élites de ce légendaire** calcule la meilleure équipe et le % pour chaque Élite, et te dit laquelle tenter ensuite.

**Tous mes légendaires d'un coup** classe tes légendaires du plus facile au plus difficile. Compte quelques minutes ; tu peux
fermer le panneau et continuer à jouer.

<img src="docs/images/toutes-elites.png" alt="Tableau des Élites I à V contre Mewtwo" width="300">

Pour lire les résultats :

- **R3 (compte 2,1)** : en Élite, un rang au-dessus du numéro de l'Élite ne compte que pour 1/10 ;
- **± 1,5** : la marge d'erreur du %, car les combats ont une part de hasard ;
- **l'étoile** : ton Pokémon est chromatique.

### Savoir qui monter en priorité

Onglet **Progresser**, puis **Trouver qui monter en priorité**. L'outil essaie chaque amélioration possible et rejoue
1 000 combats : tu vois combien de points de % chaque rang ou niveau te rapporte.

**Rang par rang** détaille un Pokémon jusqu'au rang 5 : ses stats, la meilleure équipe avec lui et ton % à chaque étape.

<img src="docs/images/qui-monter.png" alt="Liste des Pokémon à monter, avec le gain de chacun" width="300">

### Trouver l'équipe idéale

Onglet **Progresser**, puis **Équipe idéale** : la meilleure équipe parmi **tous les Pokémon du jeu**, même ceux que tu n'as pas,
avec le bon goût pour chacun. L'outil indique ceux que tu as déjà.

**Quels Pokémon aller chercher** te dit lesquels feraient le plus monter ton %, et où les trouver.

<img src="docs/images/equipe-ideale.png" alt="L'équipe idéale contre Mewtwo Élite III, parmi tous les Pokémon du jeu" width="300">

### Préparer les événements

<table>
<tr>
<td width="33%"><img src="docs/images/raid-mega.png" alt="Raid Méga légendaire" width="250"></td>
<td width="33%"><img src="docs/images/arceus.png" alt="Arceus, world boss" width="250"></td>
<td width="33%"><img src="docs/images/fabrique.png" alt="Fabrique de bonbons" width="250"></td>
</tr>
<tr>
<td valign="top"><b>Raid Méga</b> : la Méga de la semaine, tes étapes et la meilleure équipe.</td>
<td valign="top"><b>Arceus</b> : tes 3 attaques du bouclier et l'équipe de capture.</td>
<td valign="top"><b>Fabrique de bonbons</b> et <b>boss des Pokéblocs</b> : l'équipe qui va le plus loin, avec le type ou le boss du jour.</td>
</tr>
</table>

### Compléter ton Pokédex chromatique et trier ta boîte

<table>
<tr>
<td width="50%"><img src="docs/images/pokedex-chromatique.png" alt="Pokédex chromatique" width="300"></td>
<td width="50%"><img src="docs/images/ma-boite.png" alt="Ma boîte" width="300"></td>
</tr>
<tr>
<td valign="top"><b>Pokédex chromatique</b> : choisis un Pokémon, vois le bonus de sa région et ce qu'il te manque. <b>Y aller</b> ouvre dans le jeu le lieu où le trouver.</td>
<td valign="top"><b>Ma boîte</b> : les vraies stats de tous tes Pokémon, et leur force contre le légendaire choisi.</td>
</tr>
</table>

### Emprunter un Pokémon à un ami

L'outil essaie aussi les Pokémon que tes amis te prêtent, un seul par équipe comme dans le jeu. Ouvre une fois l'onglet
« Prêtés par tes amis » dans l'équipe d'un légendaire pour qu'il les connaisse.

## Problèmes et questions

**Je ne vois ni les boutons, ni le bouton flottant.**
Recharge la page du jeu. Vérifie que l'extension est activée et autorisée sur `pokecatch-online.app`. Sur Chrome ou Edge, vérifie
l'étape 2 de l'installation. Sur téléphone, joue dans le navigateur, pas dans l'application de l'écran d'accueil.

**« Il me faut ta sauvegarde ».**
Lance ta partie, attends quelques secondes, puis relis ta boîte avec le bouton en haut du calculateur.

**Le calcul est long.**
De 10 secondes à une minute, c'est normal, et un peu plus sur un vieux téléphone. Sur iPhone, il se met en pause si tu changes d'application.

**J'ai 90 % et j'ai perdu.**
C'est possible : à 90 %, on perd une fois sur dix. Le % vient de simulations qui suivent les règles du jeu. Après une grosse mise à
jour du jeu, il peut être décalé le temps que les données suivent.

**Les boutons me gênent.**
Dans le calculateur : **Outils**, **Ma boîte**, décoche « Boutons sur les pages des légendaires ».

**Est-ce autorisé par le jeu ?**
Le site du jeu ne publie pas de règle sur les extensions (vérifié en décembre 2026) : ni accord, ni interdiction. Le jeu sanctionne les
parties modifiées et coupe la connexion aux outils qui surchargent son serveur. Cet outil ne modifie pas ta sauvegarde, n'appelle pas
le serveur du jeu et ne lance aucun combat. En revanche, il ouvre des pages et place ton équipe à ta place, quand tu le lui demandes.
En cas de doute, demande sur le Discord du jeu : tu utilises l'outil sous ta responsabilité.

**Sur quels appareils a-t-il été essayé ?**
Dans le vrai jeu : sur iPhone, avec Orion. Sur ordinateur et dans Firefox, il a seulement été essayé sur
une page de test qui imite le jeu, et pas encore avec Tampermonkey, Android ni Safari. Dis-nous si ça marche chez toi.

**Il y a un bug, ou j'ai une idée.**
Ouvre une [issue](https://github.com/samueldelagrange30-maker/Outil-PokeCatch/issues) : dis quel appareil et quel navigateur tu utilises, avec une capture si possible.
Cette page est publique : ne montre pas d'informations personnelles.

## Vie privée

- Ta sauvegarde est lue sur la page du jeu et **reste dans ton navigateur**. Elle n'est envoyée nulle part.
- Pas de compte, pas de publicité, pas de statistiques d'utilisation.
- L'outil ne se connecte qu'à GitHub, pour lire deux fichiers publics : les données du jeu à jour, et le numéro de la dernière version de l'outil.

## Crédits

- Moteur de combat et données du jeu : [pokecatch-sim](https://github.com/nukoahgnay/pokecatch-sim) (licence MIT).
- Lieux de capture : [PokeCatch Online Guide](https://github.com/eeeeeeeedison/pokecatch-online-guide), guide de la communauté.
- Noms français des attaques : [PokéAPI](https://github.com/PokeAPI/pokeapi).
- Police : [Jersey](https://github.com/scfried/soft-type-jersey) (licence SIL Open Font License 1.1).
- Images des Pokémon et des objets : celles du jeu (Pokémon Showdown, Smogon Sprite Project, PokeRogue, PokéSprite, Icon Dex).

Pokémon et les noms associés sont des marques de Nintendo, Game Freak et Creatures. Cet outil est un projet de fan gratuit, sans lien
avec eux ni avec l'équipe de Poke'Catch.

Pour modifier l'outil ou le construire toi-même : [docs/developpement.md](docs/developpement.md).
