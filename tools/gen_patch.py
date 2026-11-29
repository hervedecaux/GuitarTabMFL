"""Génère tabguitar.maxpat (le patch du device Max for Live).

Usage : python3 tools/gen_patch.py tabguitar.maxpat
Garder le patch généré par script évite d'éditer du JSON Max à la main ;
une fois dans Max, tu peux aussi le modifier visuellement et l'enregistrer.
"""
import json
import sys

TECHNIQUES = ["Aucune", "Hammer / Pull", "Slide", "Bend ½ ton", "Bend 1 ton", "Bend 1½ ton",
              "Bend 1 ton relâché", "Vibrato", "Palm mute", "Note morte"]
# Mêmes noms et même ordre que CHORDS dans tabcore.js
CHORDS = ["Note seule", "Do (C)", "Ré (D)", "Ré m (Dm)", "Mi (E)", "Mi m (Em)", "Fa (F)", "Sol (G)", "La (A)", "La m (Am)", "Si 7 (B7)", "Power corde 6", "Power corde 5", "Barré maj. corde 6", "Barré min. corde 6", "Barré maj. corde 5", "Barré min. corde 5"]
TUNINGS = ["Standard", "Drop D", "Demi-ton bas", "Un ton bas", "Drop C", "DADGAD",
           "Open G", "Open D", "Open E", "7 cordes", "Basse 4"]
boxes, lines = [], []


def box(id, **kw):
    b = {"id": id}
    b.update(kw)
    boxes.append({"box": b})
    return id


def obj(id, text, nin, nout, otypes, rect, **kw):
    return box(id, maxclass="newobj", text=text, numinlets=nin, numoutlets=nout,
               outlettype=otypes, patching_rect=rect, **kw)


def msg(id, text, rect, pres=None):
    kw = {"presentation": 1, "presentation_rect": pres} if pres else {}
    return box(id, maxclass="message", text=text, numinlets=2, numoutlets=1,
               outlettype=[""], patching_rect=rect, **kw)


def comment(id, text, rect, pres):
    return box(id, maxclass="comment", text=text, numinlets=1, numoutlets=0,
               patching_rect=rect, presentation=1, presentation_rect=pres)


def link(a, ao, b, bi):
    lines.append({"patchline": {"source": [a, ao], "destination": [b, bi]}})


def numbox(id, name, lo, hi, init, rect, pres):
    return box(id, maxclass="live.numbox", numinlets=1, numoutlets=2, outlettype=["", "float"],
               parameter_enable=1, patching_rect=rect, presentation=1, presentation_rect=pres,
               varname=name,
               saved_attribute_attributes={"valueof": {
                   "parameter_longname": name, "parameter_shortname": name,
                   "parameter_type": 1, "parameter_unitstyle": 0,
                   "parameter_mmin": lo, "parameter_mmax": hi,
                   "parameter_initial_enable": 1, "parameter_initial": [init]}})


# Moteur
obj("thisdev", "live.thisdevice", 1, 3, ["bang", "bang", ""], [20, 20, 90, 22])
msg("m_init", "init", [20, 50, 34, 22])
obj("js", "js tablive.js", 2, 4, ["", "", "", ""], [20, 330, 180, 22])
link("thisdev", 0, "m_init", 0)
link("m_init", 0, "js", 0)

# Éditeur graphique
box("view", maxclass="jsui", filename="tabview.js", numinlets=1, numoutlets=3, outlettype=["", "", ""],
    parameter_enable=0, patching_rect=[20, 400, 600, 124],
    presentation=1, presentation_rect=[2, 2, 600, 124])
link("js", 0, "view", 0)
link("view", 0, "js", 0)

# Rangée de boutons de cases 0 à 24
box("fretpad", maxclass="jsui", filename="fretpad.js", numinlets=1, numoutlets=1, outlettype=[""],
    parameter_enable=0, patching_rect=[20, 530, 600, 20],
    presentation=1, presentation_rect=[2, 128, 600, 20])
link("fretpad", 0, "view", 0)
link("view", 1, "fretpad", 0)

# Statut
obj("p_status", "prepend set", 1, 1, [""], [220, 360, 74, 22])
msg("status", "Prêt", [220, 580, 600, 22], [2, 150, 600, 16])
link("js", 1, "p_status", 0)
link("p_status", 0, "status", 0)

# Accordage
box("tuning", maxclass="live.menu", numinlets=1, numoutlets=3, outlettype=["", "", "float"],
    parameter_enable=1, patching_rect=[220, 20, 100, 15],
    presentation=1, presentation_rect=[662, 4, 96, 15], varname="Accordage",
    saved_attribute_attributes={"valueof": {
        "parameter_longname": "Accordage", "parameter_shortname": "Accordage",
        "parameter_type": 2, "parameter_enum": TUNINGS, "parameter_mmax": len(TUNINGS) - 1,
        "parameter_initial_enable": 1, "parameter_initial": [0]}})
obj("p_tuning", "prepend tuning", 1, 1, [""], [220, 50, 90, 22])
link("tuning", 0, "p_tuning", 0)
link("p_tuning", 0, "js", 0)
link("js", 2, "tuning", 0)
comment("c_tuning", "Accordage", [330, 20, 60, 18], [606, 2, 56, 18])

rows = [  # id, nom, min, max, valeur initiale, message, destination
    ("capo", "Capo", 0, 12, 0, "capo", "js"),
    ("bars", "Mesures", 1, 256, 4, "bars", "js"),
    ("viewbar", "Vue", 1, 256, 1, "viewbar", "view"),
]
for i, (id, name, lo, hi, init, sel, target) in enumerate(rows):
    y = 24 + i * 20
    numbox(id, name, lo, hi, init, [420 + i * 100, 20, 44, 15], [662, y, 44, 15])
    obj("p_" + id, "prepend " + sel, 1, 1, [""], [420 + i * 100, 50, 90, 22])
    link(id, 0, "p_" + id, 0)
    link("p_" + id, 0, target, 0)
    comment("c_" + id, name, [470 + i * 100, 20, 50, 18], [606, y - 2, 56, 18])

# Boutons : des messages cliquables, chacun suivi de [t b]
buttons = [  # id, libellé, position, action
    ("b_import", "Importer…", [606, 106, 74, 18], "opendialog"),
    ("b_export", "Exporter…", [684, 106, 74, 18], "savedialog"),
    ("b_write", "Vers le clip", [606, 128, 74, 18], "writeclip"),
    ("b_read", "Depuis le clip", [684, 128, 74, 18], "readclip"),
    ("b_clear", "Effacer", [606, 150, 74, 16], "clear"),
]
for i, (id, label, pres, action) in enumerate(buttons):
    x = 20 + i * 130
    msg(id, label, [x, 120, 90, 22], pres)
    obj("t_" + id, "t b", 1, 1, ["bang"], [x, 150, 30, 22])
    link(id, 0, "t_" + id, 0)
    if action == "opendialog":
        obj("dlg_open", "opendialog", 1, 2, ["", "bang"], [x, 180, 70, 22])
        obj("p_load", "prepend loadfile", 1, 1, [""], [x, 210, 100, 22])
        link("t_" + id, 0, "dlg_open", 0)
        link("dlg_open", 0, "p_load", 0)
        link("p_load", 0, "js", 0)
    elif action == "savedialog":
        obj("dlg_save", "savedialog", 1, 3, ["", "", ""], [x, 180, 70, 22])
        obj("p_save", "prepend savefile", 1, 1, [""], [x, 210, 100, 22])
        link("t_" + id, 0, "dlg_save", 0)
        link("dlg_save", 0, "p_save", 0)
        link("p_save", 0, "js", 0)
    else:
        msg("m_" + action, action, [x, 180, 70, 22])
        link("t_" + id, 0, "m_" + action, 0)
        link("m_" + action, 0, "js", 0)

# Technique de la note sélectionnée
box("technique", maxclass="live.menu", numinlets=1, numoutlets=3, outlettype=["", "", "float"],
    parameter_enable=1, patching_rect=[640, 20, 110, 15],
    presentation=1, presentation_rect=[764, 20, 110, 15], varname="Technique",
    saved_attribute_attributes={"valueof": {
        "parameter_longname": "Technique", "parameter_shortname": "Technique",
        "parameter_type": 2, "parameter_enum": TECHNIQUES, "parameter_mmax": len(TECHNIQUES) - 1,
        "parameter_initial_enable": 1, "parameter_initial": [0]}})
obj("p_tech", "prepend tech", 1, 1, [""], [640, 50, 80, 22])
link("technique", 0, "p_tech", 0)
link("p_tech", 0, "view", 0)
comment("c_tech", "Technique", [640, 0, 160, 18], [764, 2, 110, 18])

numbox("bendrange", "Plage bend", 1, 48, 2, [760, 20, 44, 15], [826, 42, 44, 15])
obj("p_bendrange", "prepend bendrange", 1, 1, [""], [760, 50, 110, 22])
link("bendrange", 0, "p_bendrange", 0)
link("p_bendrange", 0, "js", 0)
comment("c_bendrange", "Plage bend", [810, 20, 170, 18], [764, 40, 60, 18])
comment("c_bendhint", "en demi-tons, même valeur que sur l'instrument", [810, 40, 170, 18], [764, 60, 112, 40])

# Le défilement à la molette met à jour le réglage "Vue"
link("view", 2, "viewbar", 0)

# Accord posé en un clic
box("chord", maxclass="live.menu", numinlets=1, numoutlets=3, outlettype=["", "", "float"],
    parameter_enable=1, patching_rect=[880, 20, 110, 15],
    presentation=1, presentation_rect=[662, 84, 96, 15], varname="Accord",
    saved_attribute_attributes={"valueof": {
        "parameter_longname": "Accord", "parameter_shortname": "Accord",
        "parameter_type": 2, "parameter_enum": CHORDS, "parameter_mmax": len(CHORDS) - 1,
        "parameter_initial_enable": 1, "parameter_initial": [0]}})
obj("p_chord", "prepend chord", 1, 1, [""], [880, 50, 86, 22])
link("chord", 0, "p_chord", 0)
link("p_chord", 0, "view", 0)
comment("c_chord", "Accord", [880, 0, 60, 18], [606, 82, 56, 18])

# Dupliquer la mesure
msg("b_dup", "Dupliquer mesure", [880, 120, 100, 22], [764, 106, 110, 18])
obj("t_b_dup", "t b", 1, 1, ["bang"], [880, 150, 30, 22])
msg("m_dupbar", "dupbar", [880, 180, 50, 22])
link("b_dup", 0, "t_b_dup", 0)
link("t_b_dup", 0, "m_dupbar", 0)
link("m_dupbar", 0, "view", 0)

# MIDI : le jeu passe jusqu'à l'instrument ; le device y ajoute le pitch bend
obj("midiin", "midiin", 1, 1, ["int"], [700, 300, 46, 22])
obj("midiout", "midiout", 1, 0, [], [700, 380, 52, 22])
link("midiin", 0, "midiout", 0)
link("midiin", 0, "js", 1)
link("js", 3, "midiout", 0)

patcher = {"patcher": {
    "fileversion": 1,
    "appversion": {"major": 8, "minor": 6, "revision": 0, "architecture": "x64", "modernui": 1},
    "classnamespace": "box",
    "rect": [100, 100, 1000, 640],
    "openinpresentation": 1,
    "default_fontsize": 10.0,
    "default_fontface": 0,
    "default_fontname": "Arial",
    "gridonopen": 1,
    "gridsize": [8.0, 8.0],
    "devicewidth": 880.0,
    "description": "Éditeur de tablature guitare : import/export, lecture/écriture des clips MIDI",
    "boxes": boxes,
    "lines": lines,
}}

with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(patcher, f, indent=1, ensure_ascii=False)
