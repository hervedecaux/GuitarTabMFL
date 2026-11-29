# TabGuitar : device Max for Live pour composer en tablature

Prototype de device MIDI pour Ableton Live 12 Suite (Mac). Tu écris ou importes une tablature, le device la convertit en notes MIDI dans un clip de la piste, et il sait aussi relire un clip MIDI pour l'afficher en tablature avec un doigté jouable.

## Ce que fait la version 0.1

- **Éditeur de tablature** à la souris, de 4 à 7 cordes.
- **Accordages** : Standard, Drop D, demi-ton et un ton plus bas, Drop C, DADGAD, Open G, Open D, Open E, 7 cordes, basse 4 cordes. Plus le **capodastre** (0 à 12).
- **Import** de tablatures texte (le format ASCII des sites de tabs) et de fichiers **MusicXML** non compressés (`.musicxml` / `.xml`). L'accordage est déduit du fichier quand il y figure (étiquettes `D|` d'une tab ASCII, `<staff-tuning>` en MusicXML).
- **Export** en tablature texte, relisible par l'import.
- **Vers le clip** : écrit la tablature dans le clip de la piste (le clip ouvert dans la vue détail s'il est sur cette piste, sinon celui de la scène sélectionnée, créé s'il n'existe pas). Les notes existantes du clip sont remplacées.
- **Depuis le clip** : lit un clip MIDI et calcule un doigté. Les accords reçoivent des cordes distinctes et la suite des positions limite les déplacements de la main gauche. Les notes impossibles à jouer avec l'accordage choisi sont signalées.

- **Techniques de jeu** : hammer-on / pull-off, slide, bend (½, 1 et 1½ ton, avec ou sans relâché), vibrato, palm mute et note morte. Elles sont lues dans les tabs ASCII (`5h7`, `5p3`, `5/7`, `7b9`, `7b9r7`, `5~`, `x`) et en MusicXML, et elles sont réécrites à l'export ASCII. Voir [Techniques](#techniques).

Guitar Pro (`.gp`, `.gp5`, `.gpx`) n'est pas lu directement : dans Guitar Pro, fais **Fichier > Exporter > MusicXML**, puis importe ce fichier.

## Installation

1. Copie le dossier `guitar-tab-m4l` où tu veux le garder, par exemple dans `~/Music/Ableton/User Library/Presets/MIDI Effects/Max MIDI Effect/TabGuitar/`.
2. Dans Live, glisse un **Max MIDI Effect** (Browser > Max for Live) sur une piste MIDI qui contient un instrument (une guitare de Live ou un sampler, par exemple).
3. Clique sur le bouton **Edit** du device pour ouvrir l'éditeur Max.
4. Dans Max : **File > Open** puis ouvre `tabguitar.maxpat`. Sélectionne tout (Cmd+A), copie (Cmd+C), reviens dans la fenêtre du device, supprime les objets présents par défaut et colle (Cmd+V).
5. Toujours dans l'éditeur du device, ouvre l'inspecteur du patch (**View > Patcher Inspector**, ou Cmd+Maj+I avec rien de sélectionné) et coche **Open in Presentation**. Le copier-coller ne transporte que les objets, pas ce réglage : sans lui, Live affiche le haut du patch d'édition au lieu de l'interface.
6. Enregistre le device (**File > Save As…**) sous `TabGuitar.amxd`, **dans le même dossier** que `tablive.js`, `tabview.js` et `tabcore.js`.
7. Ferme l'éditeur. Le device s'affiche en vue présentation.

Si la console Max affiche `js: can't find file tablive.js`, ajoute le dossier dans **Options > File Preferences** de Max. Pour partager le device ou le déplacer, utilise **Freeze Device** : cela intègre les fichiers `.js` dans le `.amxd`.

## Utilisation de l'éditeur

| Geste | Effet |
|---|---|
| Clic sur un bouton de case (0 à 24, sous la tablature) | Choisit la case des prochaines notes, et change la case de la note sélectionnée |
| Clic sur un bouton de durée (1/16, 1/8, 1/4, 1/2, 1) | Choisit la durée des prochaines notes, et change la durée de la note sélectionnée |
| Menu **Accord**, puis clic dans la tablature | Pose l'accord entier au temps cliqué. Les formes « Power », « Barré » sont mobiles : leur position vient du bouton de case choisi (Barré maj. corde 6 + case 3 = Sol barré). « Note seule » revient à la saisie note par note. |
| Bouton **Dupliquer mesure** | Copie la mesure de la note sélectionnée (ou la première mesure affichée) dans la mesure suivante |
| Molette de la souris | Fait défiler les mesures |
| Clic sur une corde vide | Pose une note avec la case choisie |
| Clic sur une note puis glisser vers le haut ou le bas | Change la case |
| Double-clic ou Alt+clic | Supprime la note |
| Maj+clic / Cmd+clic | Allonge / raccourcit la note d'une double croche |
| Clic sur une note, puis choix dans le menu **Technique** | Applique la technique à la note sélectionnée (contour blanc). « Aucune » l'enlève. |
| Réglage **Vue** | Première mesure affichée (suit aussi la molette) |
| Réglage **Mesures** | Longueur de la tablature |

La grille de l'éditeur est la double croche. Une note posée prend la durée choisie dans les boutons de durée ; Maj+clic et Cmd+clic l'allongent ou la raccourcissent d'une double croche. Les formes d'accord sont prévues pour une guitare à 6 cordes, quel que soit l'accordage.

Pour les tabs texte trouvées sur internet, une colonne de caractères vaut 1/8 de noire (une triple croche) et les barres de mesure ne comptent pas dans le temps. Les tabs ASCII n'ont pas de rythme précis, donc le résultat est approximatif. Une ligne `# tabguitar: beatsPerColumn=0.25` dans le fichier change cette valeur (0.25 = une colonne par double croche). Les fichiers exportés par le device contiennent déjà cette ligne et se relisent exactement.

## Techniques

| Technique | Ce que fait le device |
|---|---|
| Hammer-on / pull-off | La note est tenue jusqu'à la suivante sur la même corde, et la suivante est jouée plus doucement (legato). |
| Slide | Des notes de passage chromatiques sont ajoutées jusqu'à la note suivante sur la même corde, et l'arrivée est jouée legato. |
| Palm mute | Vélocité réduite et note raccourcie de moitié. |
| Note morte | Note très courte à vélocité 35. |
| Bend, vibrato | Joués en **pitch bend** pendant la lecture (voir ci-dessous). Les notes du clip ne changent pas. |

Hammer, slide, palm mute et note morte sont écrits directement dans les notes du clip par « Vers le clip ». Après une modification de technique, clique à nouveau sur « Vers le clip ».

**Bend et vibrato** : les notes du clip passent par le device avant d'atteindre l'instrument. Quand une note jouée correspond à une note de la tab marquée bend ou vibrato (même hauteur, même position dans le clip), le device envoie une courbe de pitch bend pendant la durée de la note. Le bend monte pendant le premier quart de la note puis reste tenu ; le bend relâché redescend entre la moitié et les trois quarts de la note. Pour que la hauteur soit juste :
- place le device **avant** l'instrument sur la piste ;
- règle **Plage bend** sur la même valeur que la plage de pitch bend de l'instrument (2 demi-tons par défaut dans la plupart des instruments ; un bend d'1½ ton demande une plage d'au moins 3).

Le pitch bend MIDI agit sur tout le canal : si une autre note sonne en même temps qu'un bend, elle est bendée aussi. Le bend n'est pas enregistré dans le clip, il n'existe que pendant la lecture à travers le device.

## Architecture

| Fichier | Rôle |
|---|---|
| `tabcore.js` | Moteur pur, sans Max ni Live : accordages, import ASCII et MusicXML, export ASCII, placement des doigtés (Viterbi sur les formes d'accord), opérations d'édition. |
| `tablive.js` | Objet `[js]` : état de la tablature, fichiers (objet `File`), Live API (`get_notes_extended`, `remove_notes_extended`, `add_new_notes`, `create_clip`). |
| `fretpad.js` | Objet `[jsui]` : rangée de boutons de cases 0 à 24. |
| `tabview.js` | Objet `[jsui]` : dessin (mgraphics) et édition à la souris. Il envoie les éditions à `tablive.js`, qui lui renvoie l'état complet en JSON. |
| `tabguitar.maxpat` | Le patch du device, généré par `tools/gen_patch.py`. |
| `tests/` | Tests Node. `tablive.test.js` simule Max et Live avec de faux objets `outlet`, `File` et `LiveAPI`. |

Le code chargé par Max est en ES5, car l'objet `[js]` de Max ne connaît ni `let`, ni `const`, ni les fonctions fléchées.

Lancer les tests :

```sh
node tests/tabcore.test.js
node tests/tablive.test.js
```

Régénérer le patch après une modification de `tools/gen_patch.py` :

```sh
python3 tools/gen_patch.py tabguitar.maxpat
```

## Limites connues

- Le prototype n'a été testé qu'en dehors de Live, avec des faux objets Max/Live. Le comportement réel de la Live API et de l'interface reste à vérifier dans Live 12.
- Les boutons sont de simples messages cliquables, pas des `live.text`.
- Le pitch bend s'applique à tout le canal MIDI, donc aux autres notes qui sonnent en même temps.
- « Depuis le clip » ne retrouve pas les techniques, et les notes de passage d'un slide y redeviennent des notes ordinaires.
- Le palm mute n'a pas de notation ASCII standard : il est lu en MusicXML et réglable dans l'éditeur, mais il n'est pas écrit à l'export ASCII.
- Le clavier n'est pas géré dans l'éditeur, car Live garde le focus clavier.

## Pistes pour la suite

1. Jouer chaque corde sur son propre canal MIDI (style MPE), pour que les bends n'affectent que leur corde.
2. Lire directement les fichiers Guitar Pro 5 et 7 (`.gp5` est binaire, `.gp` est une archive zip contenant du XML).
3. Exporter en MusicXML, pour ouvrir le résultat dans Guitar Pro ou MuseScore.
4. Ajouter un mode « suivi » qui affiche la tablature du clip pendant la lecture, avec la position de lecture.
5. Ajouter une règle de jouabilité réglable : écart maximal des doigts, cases préférées, position imposée.
