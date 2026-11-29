// tablive.js — objet [js tablive.js] du device.
// Détient l'état de la tablature, fait le lien avec Live (clips MIDI) et les
// fichiers, et envoie l'état à l'éditeur graphique (tabview.js).
//
// Sorties :
//   0 -> éditeur  : "state <json>"
//   1 -> statut   : "set <texte>"
//   2 -> menu d'accordage : "set <index>"
//
// Messages reçus (depuis le patch ou l'éditeur) :
//   init, tuning <index>, capo <n>, bars <n>, clear,
//   loadfile <chemin>, savefile <chemin>, writeclip, readclip,
//   edit_add <corde> <temps> <case>, edit_remove <corde> <temps>,
//   edit_fret <corde> <temps> <case>, edit_len <corde> <temps> <delta>

autowatch = 1;
inlets = 1;
outlets = 3;

var core = require("tabcore");

var STEP = 0.25;          // grille de l'éditeur : double croche
var BEATS_PER_BAR = 4;

var tuningPitches = core.TUNINGS[0].pitches.slice();
var capoValue = 0;
var barCount = 4;
var notes = [];

function status(msg) {
  outlet(1, "set", msg);
  post("TabGuitar: " + msg + "\n");
}

function send() {
  outlet(0, "state", JSON.stringify({
    notes: notes,
    labels: core.stringLabels(tuningPitches),
    strings: tuningPitches.length,
    bars: barCount,
    beatsPerBar: BEATS_PER_BAR,
    step: STEP
  }));
}

function fitBars() {
  var needed = Math.ceil(core.notesEnd(notes) / BEATS_PER_BAR - 1e-6);
  if (needed > barCount) barCount = Math.min(256, needed);
}

function init() {
  send();
  status("Prêt. Clique sur une corde pour poser une note.");
}

function loadbang() {
  send();
}

// --- Réglages ---------------------------------------------------------------

function tuning(index) {
  var t = core.TUNINGS[index];
  if (!t) return;
  var keep = [];
  for (var i = 0; i < notes.length; i++) if (notes[i].string <= t.pitches.length) keep.push(notes[i]);
  var dropped = notes.length - keep.length;
  notes = keep;
  tuningPitches = t.pitches.slice();
  send();
  status("Accordage " + t.name + (dropped ? " (" + dropped + " notes hors cordes supprimées)" : ""));
}

function capo(n) {
  capoValue = Math.max(0, Math.min(12, n | 0));
  status("Capo " + capoValue);
}

function bars(n) {
  barCount = Math.max(1, Math.min(256, n | 0));
  fitBars();
  send();
}

function clear() {
  notes = [];
  send();
  status("Tablature effacée");
}

// --- Édition (depuis tabview.js) -----------------------------------------------

function edit_add(string, time, fret) {
  core.editAdd(notes, string, time, fret, STEP);
  send();
  status("Note ajoutée : corde " + string + ", case " + fret + ", temps " + time + " (" + notes.length + " notes)");
}

function edit_remove(string, time) {
  core.editRemove(notes, string, time);
  send();
}

function edit_fret(string, time, fret) {
  core.editSetFret(notes, string, time, fret);
  send();
}

function edit_len(string, time, delta) {
  core.editLengthen(notes, string, time, delta, STEP);
  fitBars();
  send();
}

// --- Fichiers ---------------------------------------------------------------

function readText(path) {
  var f = new File(path, "read");
  if (!f.isopen) return null;
  var chunks = [];
  var guard = 0;
  while (f.position < f.eof && guard++ < 100000) {
    var chunk = f.readstring(4096);
    if (!chunk || !chunk.length) break;
    chunks.push(chunk);
  }
  f.close();
  return chunks.join("");
}

function writeText(path, text) {
  var f = new File(path, "write", "TEXT");
  if (!f.isopen) return false;
  f.eof = 0;
  for (var i = 0; i < text.length; i += 2048) f.writestring(text.substr(i, 2048));
  f.close();
  return true;
}

function applyTuning(pitches) {
  if (!pitches) return;
  tuningPitches = pitches.slice();
  var idx = core.tuningIndexOf(tuningPitches);
  if (idx >= 0) outlet(2, "set", idx);
}

function loadfile(path) {
  path = String(path);
  var lower = path.toLowerCase();
  if (/\.(gp|gp3|gp4|gp5|gpx)$/.test(lower)) {
    status("Guitar Pro : exporte d'abord en MusicXML (Fichier > Exporter > MusicXML)");
    return;
  }
  if (/\.mxl$/.test(lower)) {
    status("Fichier .mxl compressé : exporte en .musicxml non compressé");
    return;
  }
  var text = readText(path);
  if (text === null) { status("Impossible de lire " + path); return; }

  var warnings;
  var unplayable = 0;
  if (/<score-partwise|<score-timewise/.test(text)) {
    var xml = core.parseMusicXML(text);
    applyTuning(xml.tuning);
    capoValue = xml.capo || capoValue;
    var done = core.completeFrets(xml.notes, tuningPitches, capoValue);
    notes = done.notes;
    unplayable = done.unplayable.length;
    warnings = xml.warnings;
  } else {
    var tab = core.parseAsciiTab(text, { tuning: tuningPitches });
    applyTuning(tab.tuning);
    notes = tab.notes;
    warnings = tab.warnings;
  }
  fitBars();
  send();
  var msg = notes.length + " notes importées, accordage " + core.describeTuning(tuningPitches);
  if (unplayable) msg += ", " + unplayable + " notes injouables ignorées";
  if (warnings && warnings.length) msg += ". " + warnings[0];
  status(msg);
}

function savefile(path) {
  path = String(path);
  if (!/\.[a-z0-9]+$/i.test(path)) path += ".txt";
  var text = core.toAsciiTab(notes, tuningPitches, { length: barCount * BEATS_PER_BAR, capo: capoValue });
  if (writeText(path, text)) status("Tablature exportée : " + path);
  else status("Impossible d'écrire " + path);
}

// --- Live -------------------------------------------------------------------

function cleanPath(api) {
  return String(api.path).replace(/"/g, "");
}

function isValid(api) {
  return api && parseInt(api.id, 10) !== 0;
}

function trackPath() {
  var dev = new LiveAPI("this_device");
  var m = /^(live_set (?:tracks|return_tracks) \d+)/.exec(cleanPath(dev));
  return m ? m[1] : null;
}

// Cible : le clip affiché dans la vue détail s'il est sur la piste du device,
// sinon le clip de cette piste dans la scène sélectionnée (créé si besoin).
function targetClip(create) {
  var track = trackPath();
  if (!track) return { error: "Le device doit être sur une piste MIDI" };

  var detail = new LiveAPI("live_set view detail_clip");
  if (isValid(detail) && cleanPath(detail).indexOf(track + " ") === 0) {
    return { clip: detail, created: false };
  }

  var scene = new LiveAPI("live_set view selected_scene");
  var sm = /scenes (\d+)/.exec(cleanPath(scene));
  if (!sm) return { error: "Aucune scène sélectionnée" };
  var slotPath = track + " clip_slots " + sm[1];
  var slot = new LiveAPI(slotPath);
  if (!isValid(slot)) return { error: "Emplacement de clip introuvable" };
  var created = false;
  if (parseInt(slot.get("has_clip"), 10) !== 1) {
    if (!create) return { error: "Aucun clip dans la scène sélectionnée de cette piste" };
    slot.call("create_clip", barCount * BEATS_PER_BAR);
    created = true;
  }
  return { clip: new LiveAPI(slotPath + " clip"), created: created };
}

function parseLiveNotes(raw) {
  if (raw === null || raw === undefined) return [];
  if (typeof raw === "object" && raw.notes) return raw.notes;
  var text = (raw instanceof Array) ? raw.join(" ") : String(raw);
  var obj = JSON.parse(text);
  return obj.notes || [];
}

function countClipNotes(clip, span) {
  try {
    return parseLiveNotes(clip.call("get_notes_extended", 0, 128, 0, span)).length;
  } catch (e) {
    post("TabGuitar: lecture de contrôle impossible : " + e + "\n");
    return -1;
  }
}

// Ajoute les notes au clip. Essaie l'API moderne (Live 11+) avec un objet JS,
// puis avec un Dict Max, puis l'ancienne API set_notes. Retourne la méthode
// qui a fonctionné, ou null.
function addNotes(clip, liveNotes, span) {
  var attempts = [
    ["add_new_notes (objet)", function () { clip.call("add_new_notes", { notes: liveNotes }); }],
    ["add_new_notes (Dict)", function () {
      var d = new Dict();
      d.parse(JSON.stringify({ notes: liveNotes }));
      clip.call("add_new_notes", "dictionary", d.name);
    }],
    ["set_notes", function () {
      clip.call("set_notes");
      clip.call("notes", liveNotes.length);
      for (var i = 0; i < liveNotes.length; i++) {
        var n = liveNotes[i];
        clip.call("note", n.pitch, n.start_time.toFixed(6), n.duration.toFixed(6), n.velocity, 0);
      }
      clip.call("done");
    }]
  ];
  for (var a = 0; a < attempts.length; a++) {
    try {
      attempts[a][1]();
    } catch (e) {
      post("TabGuitar: " + attempts[a][0] + " a échoué : " + e + "\n");
      continue;
    }
    var count = countClipNotes(clip, span);
    post("TabGuitar: " + attempts[a][0] + " -> " + count + " notes dans le clip\n");
    if (count !== 0) return attempts[a][0];
  }
  return null;
}

function writeclip() {
  if (!notes.length) { status("La tablature est vide : pose ou importe des notes avant d'écrire dans le clip"); return; }
  var t = targetClip(true);
  if (t.error) { status(t.error); return; }
  var clip = t.clip;
  post("TabGuitar: clip ciblé " + cleanPath(clip) + "\n");
  if (parseInt(clip.get("is_midi_clip"), 10) !== 1) { status("Le clip ciblé n'est pas un clip MIDI"); return; }
  var length = parseFloat(clip.get("length"));
  var span = Math.max(length, barCount * BEATS_PER_BAR, core.notesEnd(notes)) + 64;
  var liveNotes = core.toLiveNotes(notes, tuningPitches, capoValue);
  try {
    clip.call("remove_notes_extended", 0, 128, 0, span);
  } catch (e) {
    post("TabGuitar: remove_notes_extended a échoué : " + e + "\n");
  }
  var method = addNotes(clip, liveNotes, span);
  if (!method) { status("Live n'a accepté aucune note : ouvre la Max Console (Window > Max Console) et envoie-moi les lignes TabGuitar"); return; }
  var end = core.notesEnd(notes);
  var msg = liveNotes.length + " notes écrites dans " + (t.created ? "un nouveau clip" : "le clip \"" + clip.get("name") + "\"");
  if (end > length + 1e-6 && !t.created) msg += " (attention : des notes dépassent la fin du clip)";
  status(msg);
}

function readclip() {
  var t = targetClip(false);
  if (t.error) { status(t.error); return; }
  var clip = t.clip;
  if (parseInt(clip.get("is_midi_clip"), 10) !== 1) { status("Le clip ciblé n'est pas un clip MIDI"); return; }
  var length = parseFloat(clip.get("length"));
  var liveNotes;
  try {
    liveNotes = parseLiveNotes(clip.call("get_notes_extended", 0, 128, 0, length));
  } catch (e) {
    status("Erreur Live API : " + e);
    return;
  }
  var r = core.fromLiveNotes(liveNotes, tuningPitches, capoValue);
  notes = r.notes;
  barCount = Math.max(1, Math.ceil(length / BEATS_PER_BAR - 1e-6));
  fitBars();
  send();
  var msg = notes.length + " notes lues depuis \"" + clip.get("name") + "\"";
  if (r.unplayable.length) msg += ", " + r.unplayable.length + " injouables avec cet accordage";
  status(msg);
}
