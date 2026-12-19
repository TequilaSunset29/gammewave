# GammeWave 🌅🎹🎸

Une appli pour apprendre les **gammes** et les **modes**, en couleurs, au piano et à la guitare.
Elle fonctionne **sans serveur et sans Internet** : c'est une appli web installable (PWA).
Tout reste sur le téléphone (réglages, étoiles, son du micro).

## Ce qu'on peut faire

| Espace | Contenu |
|---|---|
| 🔎 **Découvrir** | Choisir une note de départ et une gamme. On la voit sur le clavier ou le manche, sur la portée, et en escalier (tons et demi-tons). Ses « cousines » (mêmes notes) et ses « voisines » (une note change) sont proposées. |
| 🌈 **Les modes** | *Même maison* : l'échelle de lumière, du lydien au locrien, où une seule note descend à chaque marche. *Mêmes notes* : les 7 modes d'une gamme majeure, chacun avec une autre maison. |
| 🔀 **Les chemins** | Le chemin des mineures (majeure → mélodique → harmonique → naturelle), les cousines relatives, vers la pentatonique, vers le blues, le tour des quintes complet (quintes ou quartes, majeures ou mineures, jusqu'au bouclage enharmonique), et une comparaison libre de deux gammes. |
| 🧭 **Le cercle** | Cercle des quintes interactif, armures, relatives, et la note qui change d'une case à l'autre. Au niveau avancé, une **vue experte** : armures et nouvelle altération, enharmonies, anneau des accords diminués, accords de la tonalité (I à vii°, avec septièmes), modes, dominantes secondaires, substitution tritonique, homonyme et notes communes. |
| 🎶 **Les accords** | Progressions d'accords en « arbre vivant » : l'accord en cours au centre, les prochains possibles en cercles reliés par des traits (épais = courant, pointillé = audacieux), couleurs Repos / Élan / Tension / Prêté, une phrase qui explique chaque lien, le collier de la progression joué en boucle (tempo, plaqué ou arpégé), le doigté guitare ou piano. Au piano, les **renversements proches** : chaque accord est joué dans la position où la main bouge le moins (notes communes gardées, petits pas), avec l'accord précédent en fantôme, le mouvement de chaque voix et une basse main gauche en option. Grands classiques à suivre (pop, années 50, ii–V–I, blues 12 mesures, cadence andalouse…). En avancé : accords de 7e, dominantes secondaires et accords empruntés. |
| 🎮 **Jouer** | Complète la gamme, L'intrus, À l'oreille, Construis la gamme (sur le clavier ou la guitare), Quelle note a changé ? Chaque jeu a plusieurs niveaux et donne jusqu'à 3 étoiles. |
| 🎤 **Mon instrument** | Accordeur et « Joue la gamme » : l'appli écoute l'instrument au micro et valide chaque note, sans connexion. |

À la guitare, la **méthode CAGED** montre la gamme forme par forme (C, A, G, E, D) avec l'accord qui sert de repère, ou les 5 formes enchaînées le long du manche.

Réglages : notes **Do Ré Mi** ou **C D E**, **piano** ou **guitare**, **clé de sol** ou **clé de fa**, noms sous la portée, niveau **débutant** ou **avancé** (degrés, intervalles, gammes en plus), volume.

## Installer sur un téléphone Android

1. Ouvrir l'adresse de l'appli dans Chrome (une fois, avec Internet).
2. Menu **⋮**, puis **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
3. L'icône GammeWave apparaît. Ensuite, l'appli marche même en mode avion.

Adresse publique : **https://tequilasunset29.github.io/gammewave/** (GitHub Pages, en HTTPS, nécessaire pour l’installation et le micro).

## Développer

Aucune dépendance et aucune compilation : HTML, CSS et JavaScript (modules ES).

```powershell
python tools/serve.py
```

L'appli s'ouvre ensuite sur http://localhost:8765. En local, le cache hors-ligne est désactivé pour voir tout de suite les modifications ; ajouter `?sw` à l'adresse pour le tester.

Tests (Node 18 ou plus) :

```powershell
node tests/theory.test.mjs
```

```powershell
node tests/pitch.test.mjs
```

```powershell
node tests/tour.test.mjs
```

```powershell
node tests/progressions.test.mjs
```

**Publier une mise à jour** : changer `VERSION` dans `sw.js`, sinon les téléphones garderont l'ancienne version en cache.

## Organisation

```
index.html, manifest.webmanifest, sw.js   page, installation, hors-ligne
css/style.css                             thème synthwave pastel
js/theory.js      notes, orthographe des gammes, modes, comparaisons, armures
js/progressions.js  accords d'une tonalité, enchaînements, classiques, doigtés
js/audio.js       sons de piano et de guitare fabriqués par le téléphone
js/pitch.js       détection de hauteur au micro (algorithme YIN)
js/render/        clavier, manche, portée, escalier, cercle des quintes, arbre d'accords, diagramme d'accord (SVG)
js/screens/       les écrans de l'appli
tests/            tests de théorie et de détection de hauteur
tools/            serveur local, génération des icônes
```
