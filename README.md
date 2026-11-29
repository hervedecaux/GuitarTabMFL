# TabGuitar : device Max for Live pour composer en tablature

Prototype de device MIDI pour Ableton Live 12 Suite (Mac). Tu écris ou importes une tablature, le device la convertit en notes MIDI dans un clip de la piste, et il sait aussi relire un clip MIDI pour l'afficher en tablature avec un doigté jouable.

## Ce que fait la version 0.1

- **Éditeur de tablature** à la souris, de 4 à 7 cordes.
- **Accordages** : Standard, Drop D, demi-ton et un ton plus bas, Drop C, DADGAD, Open G, Open D, Open E, 7 cordes, basse 4 cordes. Plus le **capodastre** (0 à 12).
- **Import** de tablatures texte (le format ASCII des sites de tabs) et de fichiers **MusicXML** non compressés (`.musicxml` / `.xml`). L'accordage est déduit du fichier quand il y figure (étiquettes `D|` d'une tab ASCII, `<staff-tuning>` en MusicXML).
- **Export** en tablature texte, relisible par l'import.
- **Vers le clip** : écrit la tablature dans le clip de la piste (le clip ouvert dans la vue détail s'il est sur cette piste, sinon celui de la scène sélectionnée, créé s'il n'existe pas). Les notes existantes du clip sont remplacées.
- **Depuis le clip** : lit un clip MIDI et calcule un doigté. Les accords reçoivent des cordes distinctes et la suite des positions limite les déplacements de la main gauche. Les notes impossibles à jouer avec l'accordage choisi sont signalées.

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
| Clic sur une corde vide | Pose une note avec la case du réglage **Case** |
| Clic sur une note puis glisser vers le haut ou le bas | Change la case |
| Double-clic ou Alt+clic | Supprime la note |
| Maj+clic / Cmd+clic | Allonge / raccourcit la note d'une double croche |
| Réglage **Vue** | Première mesure affichée (défilement) |
| Réglage **Mesures** | Longueur de la tablature |

La grille de l'éditeur est la double croche. Une note posée sonne une double croche ; allonge-la avec Maj+clic.

Pour les tabs texte trouvées sur internet, une colonne de caractères vaut 1/8 de noire (une triple croche) et les barres de mesure ne comptent pas dans le temps. Les tabs ASCII n'ont pas de rythme précis, donc le résultat est approximatif. Une ligne `# tabguitar: beatsPerColumn=0.25` dans le fichier change cette valeur (0.25 = une colonne par double croche). Les fichiers exportés par le device contiennent déjà cette ligne et se relisent exactement.

## Architecture

| Fichier | Rôle |
|---|---|
| `tabcore.js` | Moteur pur, sans Max ni Live : accordages, import ASCII et MusicXML, export ASCII, placement des doigtés (Viterbi sur les formes d'accord), opérations d'édition. |
| `tablive.js` | Objet `[js]` : état de la tablature, fichiers (objet `File`), Live API (`get_notes_extended`, `remove_notes_extended`, `add_new_notes`, `create_clip`). |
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
- Les techniques (h, p, b, /, ~) sont lues dans les tabs ASCII mais pas encore rendues en MIDI.
- Le clavier n'est pas géré dans l'éditeur, car Live garde le focus clavier.

## Pistes pour la suite

1. Rendre les techniques en MIDI : bend et slide en pitch bend, palm mute et ghost notes en vélocité ou en articulation.
2. Lire directement les fichiers Guitar Pro 5 et 7 (`.gp5` est binaire, `.gp` est une archive zip contenant du XML).
3. Exporter en MusicXML, pour ouvrir le résultat dans Guitar Pro ou MuseScore.
4. Ajouter un mode « suivi » qui affiche la tablature du clip pendant la lecture, avec la position de lecture.
5. Ajouter une règle de jouabilité réglable : écart maximal des doigts, cases préférées, position imposée.
