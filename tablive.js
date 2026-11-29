// tablive.js — objet [js tablive.js] du device.
// Détient l'état de la tablature, fait le lien avec Live (clips MIDI) et les
// fichiers, et envoie l'état à l'éditeur graphique (tabview.js).
//
// Entrées :
//   0 <- messages du patch et de l'éditeur
//   1 <- octets MIDI bruts venant de [midiin] (pour déclencher bends et vibratos)
//
// Sorties :
//   0 -> éditeur  : "state <json>"
//   1 -> statut   : "set <texte>"
//   2 -> menu d'accordage : "set <index>"
//   3 -> [midiout] : octets MIDI de pitch bend
//
// Messages reçus (depuis le patch ou l'éditeur) :
//   init, tuning <index>, capo <n>, bars <n>, clear,
//   loadfile <chemin>, savefile <chemin>, writeclip, readclip,
//   edit_add <corde> <temps> <case>, edit_remove <corde> <temps>,
//   edit_fret <corde> <temps> <case>, edit_len <corde> <temps> <delta>,
//   edit_tech <corde> <temps> <index de technique>, bendrange <demi-tons>,
//   edit_chord <temps> <index d'accord> <case de base> <durée>,
//   edit_dur <corde> <temps> <durée>, dup_bar <mesure>

autowatch = 1;
inlets = 2;
outlets = 4;

var core = require("tabcore");

var STEP = 0.25;          // grille de l'éditeur : double croche
var BEATS_PER_BAR = 4;

var tuningPitches = core.TUNINGS[0].pitches.slice();
var capoValue = 0;
var barCount = 4;
var notes = [];
var bendRange = 2;        // plage de pitch bend de l'instrument, en demi-tons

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

function edit_add(string, time, fret, duration) {
  core.editAdd(notes, string, time, fret, duration > 0 ? duration : STEP);
  fitBars();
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

function edit_chord(time, index, baseFret, duration) {
  var error = core.editChord(notes, time, index, baseFret, duration > 0 ? duration : STEP, tuningPitches.length);
  if (error) { status(error); return; }
  fitBars();
  send();
  status("Accord " + core.CHORDS[index].name + " posé");
}

function edit_dur(string, time, duration) {
  core.editSetDuration(notes, string, time, duration);
  fitBars();
  send();
}

function dup_bar(bar) {
  bar = Math.max(0, bar | 0);
  notes = core.duplicateBar(notes, bar, BEATS_PER_BAR);
  if (barCount < bar + 2) barCount = bar + 2;
  send();
  status("Mesure " + (bar + 1) + " copiée dans la mesure " + (bar + 2));
}

function edit_tech(string, time, index) {
  core.editTechnique(notes, string, time, index);
  send();
  var t = core.TECHNIQUES[index];
  if (t) status("Technique : " + t.name);
}

function bendrange(n) {
  bendRange = Math.max(1, Math.min(48, n | 0));
  status("Plage de pitch bend : " + bendRange + " demi-tons (règle la même valeur sur l'instrument)");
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
  var liveNotes = core.renderLiveNotes(notes, tuningPitches, capoValue);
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

// --- Bends et vibratos joués en direct ----------------------------------------
// Les notes du clip passent par le device. Quand l'une d'elles correspond à une
// note de la tab marquée bend ou vibrato, on envoie une courbe de pitch bend
// vers l'instrument pendant sa durée. Le pitch bend agit sur tout le canal MIDI :
// dans un accord, toutes les notes sont affectées.

var midiStatus = 0;
var midiData = [];
var active = null;
var bendTask = null;
var lastBendValue = 8192;

function msg_int(b) {
  if (inlet !== 1) return;
  if (b >= 128) {
    midiStatus = b;
    midiData = [];
    return;
  }
  midiData.push(b);
  var type = midiStatus & 0xF0;
  if (type === 0x90 || type === 0x80) {
    if (midiData.length < 2) return;
    var pitch = midiData[0];
    var vel = midiData[1];
    midiData = [];
    if (type === 0x90 && vel > 0) onNoteOn(pitch, midiStatus & 0x0F);
  } else if (midiData.length >= 2 || type === 0xC0 || type === 0xD0) {
    midiData = [];
  }
}

function list() {
  if (inlet !== 1) return;
  for (var i = 0; i < arguments.length; i++) msg_int(arguments[i]);
}

function sendBend(semitones, channel) {
  var v = Math.round(8192 + semitones / bendRange * 8191);
  v = Math.max(0, Math.min(16383, v));
  if (v === lastBendValue) return;
  lastBendValue = v;
  outlet(3, 0xE0 + channel);
  outlet(3, v & 127);
  outlet(3, (v >> 7) & 127);
}

function stopBend() {
  if (bendTask) bendTask.cancel();
  bendTask = null;
  if (active) sendBend(0, active.channel);
  active = null;
}

function tickBend() {
  if (!active) return;
  var elapsed = (Date.now() - active.t0) / active.msPerBeat;
  if (elapsed >= active.note.duration) { stopBend(); return; }
  sendBend(core.bendAt(active.note, elapsed, active.msPerBeat), active.channel);
}

// Position de lecture (en noires) dans le clip qui joue sur cette piste.
function playingPosition() {
  var track = trackPath();
  if (!track) return null;
  var tr = new LiveAPI(track);
  var slot = parseInt(tr.get("playing_slot_index"), 10);
  if (slot >= 0) {
    var clip = new LiveAPI(track + " clip_slots " + slot + " clip");
    if (isValid(clip)) return parseFloat(clip.get("playing_position"));
  }
  var songTime = parseFloat(new LiveAPI("live_set").get("current_song_time"));
  var ids = tr.get("arrangement_clips") || [];
  for (var i = 0; i + 1 < ids.length; i += 2) {
    if (ids[i] !== "id") continue;
    var c = new LiveAPI("id " + ids[i + 1]);
    var startTime = parseFloat(c.get("start_time"));
    var endTime = parseFloat(c.get("end_time"));
    if (songTime < startTime - 0.01 || songTime >= endTime) continue;
    var pos = parseFloat(c.get("start_marker")) + (songTime - startTime);
    var loopStart = parseFloat(c.get("loop_start"));
    var loopEnd = parseFloat(c.get("loop_end"));
    if (parseInt(c.get("looping"), 10) === 1 && loopEnd > loopStart && pos >= loopEnd) {
      pos = loopStart + ((pos - loopStart) % (loopEnd - loopStart));
    }
    return pos;
  }
  return null;
}

function onNoteOn(pitch, channel) {
  if (!core.hasPitchBend(notes)) return;
  var pos;
  try {
    pos = playingPosition();
  } catch (e) {
    return;
  }
  if (pos === null || isNaN(pos)) return;
  var n = core.matchNote(notes, pitch, pos, tuningPitches, capoValue);
  if (!n) return;
  if (n.tech !== "b" && n.tech !== "~") {
    if (active) stopBend();
    return;
  }
  stopBend();
  var tempo = parseFloat(new LiveAPI("live_set").get("tempo")) || 120;
  var msPerBeat = 60000 / tempo;
  active = { note: n, channel: channel, msPerBeat: msPerBeat, t0: Date.now() - Math.max(0, pos - n.start) * msPerBeat };
  bendTask = new Task(tickBend, this);
  bendTask.interval = 10;
  bendTask.repeat();
}
