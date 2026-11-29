// tabcore.js
// Moteur de tablature : accordages, conversion corde/case <-> hauteur MIDI,
// import ASCII et MusicXML, export ASCII, placement automatique des doigtés,
// opérations d'édition.
//
// Aucune dépendance à Max ni à Live : ce fichier est testé avec Node
// (voir tests/tabcore.test.js) et chargé dans Max par require("tabcore").
// Écrit volontairement en ES5, car l'objet [js] de Max ne comprend pas
// let/const, les fonctions fléchées ni les template strings.
//
// Modèle d'une note de tablature :
//   { string: 1..n (1 = corde la plus aiguë, ligne du haut de la tab),
//     fret: 0..24 (relative au capodastre, comme sur une tab),
//     start: temps de départ en noires (beats),
//     duration: durée en noires,
//     velocity: 1..127,
//     tech: technique optionnelle ("h", "p", "b", "/", "\\", "~", ...) }

var NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
var PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var EPS = 1e-6;
var MAX_FRET = 24;

// Accordages, de la corde 1 (aiguë) à la corde n (grave), en hauteurs MIDI.
var TUNINGS = [
  { name: "Standard", pitches: [64, 59, 55, 50, 45, 40] },
  { name: "Drop D", pitches: [64, 59, 55, 50, 45, 38] },
  { name: "Demi-ton bas", pitches: [63, 58, 54, 49, 44, 39] },
  { name: "Un ton bas", pitches: [62, 57, 53, 48, 43, 38] },
  { name: "Drop C", pitches: [62, 57, 53, 48, 43, 36] },
  { name: "DADGAD", pitches: [62, 57, 55, 50, 45, 38] },
  { name: "Open G", pitches: [62, 59, 55, 50, 43, 38] },
  { name: "Open D", pitches: [62, 57, 54, 50, 45, 38] },
  { name: "Open E", pitches: [64, 59, 56, 52, 47, 40] },
  { name: "7 cordes", pitches: [64, 59, 55, 50, 45, 40, 35] },
  { name: "Basse 4", pitches: [43, 38, 33, 28] }
];

// Hauteurs de référence par nombre de cordes, pour deviner l'octave
// des étiquettes d'une tab ASCII (e|, B|, ...).
var REFERENCE_BY_COUNT = { 4: [43, 38, 33, 28], 6: [64, 59, 55, 50, 45, 40], 7: [64, 59, 55, 50, 45, 40, 35] };

function noteName(pitch) {
  return NOTE_NAMES[((pitch % 12) + 12) % 12];
}

function parseNoteName(label) {
  var m = /^([A-Ga-g])([#b]?)$/.exec(label);
  if (!m) return null;
  var pc = PITCH_CLASS[m[1].toUpperCase()];
  if (m[2] === "#") pc += 1;
  if (m[2] === "b") pc -= 1;
  return (pc + 12) % 12;
}

// Étiquettes de cordes pour l'affichage : e B G D A E
function stringLabels(tuning) {
  var labels = [];
  for (var i = 0; i < tuning.length; i++) labels.push(noteName(tuning[i]));
  if (labels.length > 1 && labels[0] === labels[labels.length - 1]) labels[0] = labels[0].toLowerCase();
  return labels;
}

function tuningIndexOf(pitches) {
  for (var i = 0; i < TUNINGS.length; i++) {
    var t = TUNINGS[i].pitches;
    if (t.length !== pitches.length) continue;
    var same = true;
    for (var j = 0; j < t.length; j++) if (t[j] !== pitches[j]) { same = false; break; }
    if (same) return i;
  }
  return -1;
}

function describeTuning(pitches) {
  var idx = tuningIndexOf(pitches);
  if (idx >= 0) return TUNINGS[idx].name;
  var names = [];
  for (var i = pitches.length - 1; i >= 0; i--) names.push(noteName(pitches[i]));
  return names.join("");
}

function pitchOf(string, fret, tuning, capo) {
  return tuning[string - 1] + (capo || 0) + fret;
}

// Déduit l'accordage des étiquettes (de haut en bas). null si impossible.
function labelsToTuning(labels, fallback) {
  var n = labels.length;
  var ref = (fallback && fallback.length === n) ? fallback : REFERENCE_BY_COUNT[n];
  if (!ref) return null;
  var out = [];
  for (var i = 0; i < n; i++) {
    var pc = parseNoteName(labels[i]);
    if (pc === null) return null;
    var d = (((pc - ref[i]) % 12) + 12) % 12;
    if (d > 6) d -= 12;
    out.push(ref[i] + d);
  }
  return out;
}

function sortNotes(notes) {
  notes.sort(function (a, b) {
    if (Math.abs(a.start - b.start) > EPS) return a.start - b.start;
    return a.string - b.string;
  });
  return notes;
}

function notesEnd(notes) {
  var end = 0;
  for (var i = 0; i < notes.length; i++) end = Math.max(end, notes[i].start + notes[i].duration);
  return end;
}

// ---------------------------------------------------------------------------
// Import ASCII
// ---------------------------------------------------------------------------

var TAB_BODY = /^[-0-9|hpbrstxX\/\\~^()<>.=*+ ]+$/;

function splitTabLine(line) {
  var m = /^\s*([A-Ga-g][#b]?)?\s*([|:])?(.*)$/.exec(line);
  if (!m) return null;
  if (!m[1] && !m[2]) {
    // Pas d'étiquette ni de barre : la ligne entière doit être du corps de tab.
    m = [line, null, null, line.replace(/^\s+/, "")];
  }
  var body = m[3].replace(/\s+$/, "");
  if (!TAB_BODY.test(body)) return null;
  var dashes = body.replace(/[^-]/g, "").length;
  if (dashes < 3) return null;
  return { label: m[1] || null, body: body.replace(/ /g, "-") };
}

function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

// Parse une tablature texte. Une colonne de caractères = beatsPerColumn noires
// (0.125 par défaut, soit une triple croche ; c'est le format écrit par
// toAsciiTab). Une ligne "# tabguitar: beatsPerColumn=0.25" change cette valeur.
function parseAsciiTab(text, opts) {
  opts = opts || {};
  var bpc = opts.beatsPerColumn || 0.125;
  var header = /beatsPerColumn\s*=\s*([0-9.]+)/.exec(text);
  if (header && !opts.beatsPerColumn) bpc = parseFloat(header[1]);

  var lines = text.split(/\r?\n/);
  var blocks = [];
  var current = [];
  for (var i = 0; i <= lines.length; i++) {
    var parsed = i < lines.length ? splitTabLine(lines[i]) : null;
    if (parsed) {
      current.push(parsed);
    } else {
      if (current.length >= 4 && current.length <= 8) blocks.push(current);
      current = [];
    }
  }

  var tuning = null;
  var warnings = [];
  if (blocks.length) {
    var labels = [];
    var allLabelled = true;
    for (var l = 0; l < blocks[0].length; l++) {
      if (!blocks[0][l].label) allLabelled = false;
      labels.push(blocks[0][l].label);
    }
    if (allLabelled) tuning = labelsToTuning(labels, opts.tuning);
    if (!tuning) {
      if (opts.tuning && opts.tuning.length === blocks[0].length) tuning = opts.tuning.slice();
      else if (REFERENCE_BY_COUNT[blocks[0].length]) tuning = REFERENCE_BY_COUNT[blocks[0].length].slice();
      else tuning = TUNINGS[0].pitches.slice();
    }
  }

  var notes = [];
  var offset = 0;
  for (var b = 0; b < blocks.length; b++) {
    var block = blocks[b];
    if (block.length !== tuning.length) {
      warnings.push("Système " + (b + 1) + " ignoré : " + block.length + " cordes au lieu de " + tuning.length);
      continue;
    }
    var width = 0;
    for (var s = 0; s < block.length; s++) width = Math.max(width, block[s].body.length);

    // Index temporel de chaque colonne, en sautant les colonnes de barre de mesure.
    var timeIndex = [];
    var count = 0;
    for (var c = 0; c < width; c++) {
      var allBar = true;
      for (s = 0; s < block.length; s++) {
        if (block[s].body.charAt(c) !== "|") { allBar = false; break; }
      }
      timeIndex.push(allBar ? -1 : count);
      if (!allBar) count++;
    }

    var blockNotes = [];
    for (s = 0; s < block.length; s++) {
      var body = block[s].body;
      c = 0;
      while (c < body.length) {
        var ch = body.charAt(c);
        if (isDigit(ch) || ch === "x" || ch === "X") {
          var txt = ch;
          if (isDigit(ch) && isDigit(body.charAt(c + 1)) && parseInt(ch + body.charAt(c + 1), 10) <= MAX_FRET) {
            txt += body.charAt(c + 1);
          }
          var note = {
            string: s + 1,
            fret: isDigit(ch) ? parseInt(txt, 10) : 0,
            start: offset + Math.max(0, timeIndex[c]) * bpc,
            duration: 0,
            velocity: 100
          };
          if (!isDigit(ch)) note.tech = "x";
          c += txt.length;
          var after = body.charAt(c);
          if (after === "b" && note.tech !== "x") {
            // 7b9 : bend de la case 7 jusqu'à la hauteur de la case 9 ; 7b9r7 : puis relâché
            c++;
            var target = /^\d{1,2}/.exec(body.substr(c));
            note.tech = "b";
            note.bend = target ? Math.max(1, parseInt(target[0], 10) - note.fret) : 2;
            if (target) c += target[0].length;
            if (body.charAt(c) === "r") {
              note.release = true;
              c++;
              var back = /^\d{1,2}/.exec(body.substr(c));
              if (back) c += back[0].length;
            }
          } else if (after && /[hps\/\\~]/.test(after) && note.tech !== "x") {
            note.tech = after === "s" ? "/" : after;
          }
          blockNotes.push(note);
        } else {
          c++;
        }
      }
    }

    // Une note dure jusqu'à l'attaque suivante (toutes cordes confondues).
    var blockEnd = offset + count * bpc;
    var onsets = [];
    for (var k = 0; k < blockNotes.length; k++) onsets.push(blockNotes[k].start);
    onsets.sort(function (x, y) { return x - y; });
    for (k = 0; k < blockNotes.length; k++) {
      var next = blockEnd;
      for (var o = 0; o < onsets.length; o++) {
        if (onsets[o] > blockNotes[k].start + EPS) { next = onsets[o]; break; }
      }
      blockNotes[k].duration = Math.max(bpc, next - blockNotes[k].start);
      notes.push(blockNotes[k]);
    }
    offset = blockEnd;
  }

  return { notes: sortNotes(notes), tuning: tuning || (opts.tuning || TUNINGS[0].pitches).slice(), length: offset, warnings: warnings };
}

// ---------------------------------------------------------------------------
// Export ASCII
// ---------------------------------------------------------------------------

function repeatChar(ch, n) {
  var s = "";
  for (var i = 0; i < n; i++) s += ch;
  return s;
}

function techniqueSuffix(n) {
  if (n.tech === "b") {
    var bend = Math.round(n.bend || 2);
    return "b" + (n.fret + bend) + (n.release ? "r" + n.fret : "");
  }
  if (n.tech === "h" || n.tech === "p" || n.tech === "/" || n.tech === "\\" || n.tech === "~") return n.tech;
  return "";
}

function toAsciiTab(notes, tuning, opts) {
  opts = opts || {};
  var beatsPerBar = opts.beatsPerBar || 4;
  var barsPerLine = opts.barsPerLine || 4;
  var colsPerBeat = 8; // 1 colonne = 1/32, un nombre à 2 chiffres tient dans une double croche
  var totalBeats = Math.max(opts.length || 0, notesEnd(notes), beatsPerBar);
  var bars = Math.ceil(totalBeats / beatsPerBar - EPS);
  var colsPerBar = beatsPerBar * colsPerBeat;

  var grid = [];
  for (var s = 0; s < tuning.length; s++) {
    grid.push([]);
    for (var c = 0; c < bars * colsPerBar; c++) grid[s].push("-");
  }
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (n.string < 1 || n.string > tuning.length) continue;
    var col = Math.round(n.start * colsPerBeat);
    var row = grid[n.string - 1];
    var txt = n.tech === "x" ? "x" : String(n.fret);
    for (var k = 0; k < txt.length; k++) {
      if (col + k < row.length) row[col + k] = txt.charAt(k);
    }
    // Le suffixe de technique n'est écrit que sur des colonnes libres,
    // pour ne pas décaler les notes suivantes.
    var suffix = techniqueSuffix(n);
    var free = true;
    for (k = 0; k < suffix.length; k++) {
      if (col + txt.length + k >= row.length || row[col + txt.length + k] !== "-") { free = false; break; }
    }
    if (free) {
      for (k = 0; k < suffix.length; k++) row[col + txt.length + k] = suffix.charAt(k);
    }
  }

  var labels = stringLabels(tuning);
  var labelWidth = 0;
  for (s = 0; s < labels.length; s++) labelWidth = Math.max(labelWidth, labels[s].length);

  var out = [];
  out.push("# tabguitar: beatsPerColumn=" + (1 / colsPerBeat));
  out.push("# accordage: " + describeTuning(tuning) + (opts.capo ? ", capo " + opts.capo : ""));
  out.push("");
  for (var first = 0; first < bars; first += barsPerLine) {
    var last = Math.min(bars, first + barsPerLine);
    for (s = 0; s < tuning.length; s++) {
      var line = labels[s] + repeatChar(" ", labelWidth - labels[s].length) + "|";
      for (var bar = first; bar < last; bar++) {
        line += grid[s].slice(bar * colsPerBar, (bar + 1) * colsPerBar).join("") + "|";
      }
      out.push(line);
    }
    out.push("");
  }
  return out.join("\n");
}

// ---------------------------------------------------------------------------
// Import MusicXML (non compressé : .musicxml / .xml)
// ---------------------------------------------------------------------------

function tagText(xml, tag) {
  var m = new RegExp("<" + tag + "\\b[^>]*>([\\s\\S]*?)</" + tag + ">").exec(xml);
  return m ? m[1].replace(/^\s+|\s+$/g, "") : null;
}

function hasTag(xml, tag) {
  return new RegExp("<" + tag + "(\\s|>|/)").test(xml);
}

function xmlPitch(xml) {
  var step = tagText(xml, "step");
  var octave = tagText(xml, "octave");
  if (step === null || octave === null) return null;
  var alter = parseFloat(tagText(xml, "alter") || "0");
  return (parseInt(octave, 10) + 1) * 12 + PITCH_CLASS[step.toUpperCase()] + Math.round(alter);
}

function readXmlTechnique(inner, note) {
  if (/<hammer-on\b[^>]*type="start"/.test(inner)) note.tech = "h";
  else if (/<pull-off\b[^>]*type="start"/.test(inner)) note.tech = "p";
  else if (/<(slide|glissando)\b[^>]*type="start"/.test(inner)) note.tech = "/";
  var alter = tagText(inner, "bend-alter");
  if (alter !== null) {
    note.tech = "b";
    note.bend = Math.abs(parseFloat(alter)) || 2;
    if (/<release\b/.test(inner)) note.release = true;
  }
  if (/<wavy-line\b[^>]*type="start"|<vibrato\b/.test(inner) && !note.tech) note.tech = "~";
  if (/palm[ -]?mute|P\.M\./i.test(inner)) note.tech = "pm";
  if (/<notehead\b[^>]*>\s*x\s*</.test(inner)) note.tech = "x";
}

function parseMusicXML(xml) {
  var warnings = [];
  var parts = xml.match(/<part\b[^>]*>[\s\S]*?<\/part>/g) || [];
  if (!parts.length) return { notes: [], tuning: null, capo: 0, length: 0, warnings: ["Aucune partie trouvée dans le fichier MusicXML"] };
  var part = parts[0];
  for (var p = 0; p < parts.length; p++) {
    if (/<fret>/.test(parts[p])) { part = parts[p]; break; }
  }
  if (parts.length > 1) warnings.push(parts.length + " parties dans le fichier, seule la partie de guitare (ou la première) est importée");

  // Accordage : <staff-tuning line="1"> est la corde la plus grave.
  var tuning = null;
  var re = /<staff-tuning\b[^>]*line="(\d+)"[^>]*>([\s\S]*?)<\/staff-tuning>/g;
  var m;
  var lines = [];
  while ((m = re.exec(part)) !== null) {
    var step = tagText(m[2], "tuning-step");
    var octave = tagText(m[2], "tuning-octave");
    if (step === null || octave === null) continue;
    var alter = parseFloat(tagText(m[2], "tuning-alter") || "0");
    lines.push({ line: parseInt(m[1], 10), pitch: (parseInt(octave, 10) + 1) * 12 + PITCH_CLASS[step.toUpperCase()] + Math.round(alter) });
  }
  if (lines.length) {
    lines.sort(function (a, b) { return b.line - a.line; });
    tuning = [];
    for (var i = 0; i < lines.length; i++) tuning.push(lines[i].pitch);
  }
  var capoText = tagText(part, "capo");
  var capo = capoText ? parseInt(capoText, 10) : 0;

  var divisions = 1;
  var cursor = 0;
  var lastStart = 0;
  var notes = [];
  // Les temps sont comptés en noires depuis le début du morceau : les
  // divisions peuvent changer d'une mesure à l'autre.
  var measureStart = 0;
  var measureEnd = 0;
  var measures = part.match(/<measure\b[^>]*>[\s\S]*?<\/measure>/g) || [];
  var token = /<(note|backup|forward|divisions)\b[^>]*>([\s\S]*?)<\/\1>/g;
  for (var mi = 0; mi < measures.length; mi++) {
   measureStart = measureEnd;
   cursor = measureStart;
   token.lastIndex = 0;
   while ((m = token.exec(measures[mi])) !== null) {
    var kind = m[1];
    var inner = m[2];
    if (kind === "divisions") { divisions = parseFloat(inner) || 1; continue; }
    var dur = parseFloat(tagText(inner, "duration") || "0") / divisions;
    if (kind === "backup") { cursor -= dur; continue; }
    if (kind === "forward") { cursor += dur; measureEnd = Math.max(measureEnd, cursor); continue; }
    if (hasTag(inner, "grace")) continue;
    var isChord = hasTag(inner, "chord");
    var start = isChord ? lastStart : cursor;
    if (!isChord) { lastStart = cursor; cursor += dur; }
    measureEnd = Math.max(measureEnd, cursor);
    if (hasTag(inner, "rest")) continue;
    var pitch = xmlPitch(inner);
    if (pitch === null) continue;
    var startBeats = start;
    var durBeats = dur;

    if (/<tie\b[^>]*type="stop"/.test(inner)) {
      var merged = false;
      for (var j = notes.length - 1; j >= 0; j--) {
        var prev = notes[j];
        if (prev.pitch === pitch && Math.abs(prev.start + prev.duration - startBeats) < 1e-3) {
          prev.duration += durBeats;
          merged = true;
          break;
        }
      }
      if (merged) continue;
    }

    var note = { pitch: pitch, start: startBeats, duration: durBeats, velocity: 100 };
    var str = tagText(inner, "string");
    var fret = tagText(inner, "fret");
    if (str !== null && fret !== null) {
      note.string = parseInt(str, 10);
      note.fret = parseInt(fret, 10);
    }
    readXmlTechnique(inner, note);
    notes.push(note);
   }
  }

  // Les exports Guitar Pro / MuseScore dupliquent souvent les notes entre la
  // portée classique et la portée de tablature : on dédoublonne.
  var seen = {};
  var unique = [];
  for (i = 0; i < notes.length; i++) {
    var key = notes[i].start.toFixed(4) + ":" + notes[i].pitch;
    if (seen.hasOwnProperty(key)) {
      if (notes[i].fret !== undefined && unique[seen[key]].fret === undefined) unique[seen[key]] = notes[i];
      continue;
    }
    seen[key] = unique.length;
    unique.push(notes[i]);
  }
  return { notes: unique, tuning: tuning, capo: capo, length: notesEnd(unique), warnings: warnings };
}

// ---------------------------------------------------------------------------
// Placement automatique des doigtés (hauteur MIDI -> corde/case)
// ---------------------------------------------------------------------------

function copyTechnique(from, to) {
  if (from.tech) to.tech = from.tech;
  if (from.bend) to.bend = from.bend;
  if (from.release) to.release = true;
  return to;
}

function shapeCost(shape) {
  var fretted = [];
  for (var i = 0; i < shape.length; i++) if (shape[i].f > 0) fretted.push(shape[i].f);
  if (!fretted.length) return { cost: 0, center: null };
  var min = Math.min.apply(null, fretted);
  var max = Math.max.apply(null, fretted);
  var span = max - min;
  var spanCost = span <= 3 ? span * 0.5 : (span <= 5 ? 1.5 + (span - 3) * 3 : 100);
  var sum = 0;
  for (i = 0; i < fretted.length; i++) sum += fretted[i];
  var center = sum / fretted.length;
  return { cost: spanCost + center * 0.08, center: center };
}

function shapesFor(pitches, tuning, capo, maxFret) {
  var results = [];
  var used = [];
  var cur = [];
  function rec(i) {
    if (results.length >= 500) return;
    if (i === pitches.length) { results.push(cur.slice()); return; }
    for (var s = 0; s < tuning.length; s++) {
      if (used[s]) continue;
      var f = pitches[i] - tuning[s] - capo;
      if (f < 0 || f > maxFret) continue;
      used[s] = true;
      cur.push({ s: s, f: f, p: pitches[i] });
      rec(i + 1);
      cur.pop();
      used[s] = false;
    }
  }
  rec(0);
  var scored = [];
  for (var k = 0; k < results.length; k++) {
    var sc = shapeCost(results[k]);
    scored.push({ shape: results[k], cost: sc.cost, center: sc.center });
  }
  scored.sort(function (a, b) { return a.cost - b.cost; });
  return scored.slice(0, 40);
}

// Transforme des notes {pitch, start, duration, velocity} en notes de tab.
// Les accords (notes simultanées) reçoivent des cordes distinctes, et la
// suite des positions minimise les déplacements de la main gauche.
function assignFrets(pitchNotes, tuning, opts) {
  opts = opts || {};
  var capo = opts.capo || 0;
  var maxFret = opts.maxFret || 22;
  var sorted = pitchNotes.slice().sort(function (a, b) { return a.start - b.start || b.pitch - a.pitch; });

  var groups = [];
  for (var i = 0; i < sorted.length; i++) {
    var g = groups[groups.length - 1];
    if (g && Math.abs(g.start - sorted[i].start) < 1e-3) g.notes.push(sorted[i]);
    else groups.push({ start: sorted[i].start, notes: [sorted[i]] });
  }

  var unplayable = [];
  var layers = [];
  for (i = 0; i < groups.length; i++) {
    var gnotes = groups[i].notes.slice().sort(function (a, b) { return b.pitch - a.pitch; });
    while (gnotes.length > tuning.length) unplayable.push(gnotes.pop());
    var cands = [];
    while (gnotes.length) {
      var pitches = [];
      for (var k = 0; k < gnotes.length; k++) pitches.push(gnotes[k].pitch);
      cands = shapesFor(pitches, tuning, capo, maxFret);
      if (cands.length) break;
      // Accord injouable tel quel : on retire la note la plus difficile à placer.
      var worst = 0;
      var worstOptions = Infinity;
      for (k = 0; k < gnotes.length; k++) {
        var options = 0;
        for (var s = 0; s < tuning.length; s++) {
          var f = gnotes[k].pitch - tuning[s] - capo;
          if (f >= 0 && f <= maxFret) options++;
        }
        if (options < worstOptions) { worstOptions = options; worst = k; }
      }
      unplayable.push(gnotes.splice(worst, 1)[0]);
    }
    if (cands.length) layers.push({ notes: gnotes, cands: cands });
  }

  // Viterbi sur la suite des accords.
  var best = [];
  for (i = 0; i < layers.length; i++) {
    best.push([]);
    for (var j = 0; j < layers[i].cands.length; j++) {
      var cand = layers[i].cands[j];
      if (i === 0) { best[i].push({ cost: cand.cost, from: -1, center: cand.center }); continue; }
      var bestCost = Infinity;
      var bestFrom = 0;
      var bestCenter = cand.center;
      for (var q = 0; q < best[i - 1].length; q++) {
        var prev = best[i - 1][q];
        var move = (cand.center !== null && prev.center !== null) ? Math.abs(cand.center - prev.center) * 0.6 : 0;
        var total = prev.cost + cand.cost + move;
        if (total < bestCost) {
          bestCost = total;
          bestFrom = q;
          bestCenter = cand.center !== null ? cand.center : prev.center;
        }
      }
      best[i].push({ cost: bestCost, from: bestFrom, center: bestCenter });
    }
  }

  var result = [];
  if (layers.length) {
    var last = layers.length - 1;
    var idx = 0;
    for (j = 1; j < best[last].length; j++) if (best[last][j].cost < best[last][idx].cost) idx = j;
    for (i = last; i >= 0; i--) {
      var shape = layers[i].cands[idx].shape;
      for (k = 0; k < shape.length; k++) {
        var src = null;
        for (var n = 0; n < layers[i].notes.length; n++) {
          if (layers[i].notes[n].pitch === shape[k].p && !layers[i].notes[n]._used) { src = layers[i].notes[n]; break; }
        }
        src._used = true;
        result.push(copyTechnique(src, { string: shape[k].s + 1, fret: shape[k].f, start: src.start, duration: src.duration, velocity: src.velocity || 100 }));
      }
      idx = best[i][idx].from;
    }
    for (i = 0; i < sorted.length; i++) delete sorted[i]._used;
  }
  return { notes: sortNotes(result), unplayable: unplayable };
}

// Notes MusicXML : garde la corde/case quand le fichier la fournit,
// calcule le doigté pour les autres.
function completeFrets(notes, tuning, capo) {
  var withFret = [];
  var without = [];
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (n.string !== undefined && n.fret !== undefined && n.string >= 1 && n.string <= tuning.length) {
      withFret.push(copyTechnique(n, { string: n.string, fret: n.fret, start: n.start, duration: n.duration, velocity: n.velocity || 100 }));
    } else {
      without.push(n);
    }
  }
  var assigned = assignFrets(without, tuning, { capo: capo });
  return { notes: sortNotes(withFret.concat(assigned.notes)), unplayable: assigned.unplayable };
}

// ---------------------------------------------------------------------------
// Conversion avec les notes de Live
// ---------------------------------------------------------------------------

function toLiveNotes(notes, tuning, capo) {
  var out = [];
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (n.string < 1 || n.string > tuning.length) continue;
    var pitch = pitchOf(n.string, n.fret, tuning, capo);
    if (pitch < 0 || pitch > 127) continue;
    out.push({ pitch: pitch, start_time: n.start, duration: n.duration, velocity: n.velocity || 100 });
  }
  return out;
}

function fromLiveNotes(liveNotes, tuning, capo) {
  var pitchNotes = [];
  for (var i = 0; i < liveNotes.length; i++) {
    var n = liveNotes[i];
    if (n.mute) continue;
    pitchNotes.push({ pitch: n.pitch, start: n.start_time, duration: n.duration, velocity: Math.round(n.velocity || 100) });
  }
  return assignFrets(pitchNotes, tuning, { capo: capo });
}

// ---------------------------------------------------------------------------
// Édition
// ---------------------------------------------------------------------------

function noteIndexAt(notes, string, time) {
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (n.string === string && time >= n.start - EPS && time < n.start + n.duration - EPS) return i;
  }
  return -1;
}

function nextStartOnString(notes, string, time) {
  var next = Infinity;
  for (var i = 0; i < notes.length; i++) {
    if (notes[i].string === string && notes[i].start > time + EPS) next = Math.min(next, notes[i].start);
  }
  return next;
}

function editAdd(notes, string, time, fret, duration) {
  var i = noteIndexAt(notes, string, time);
  if (i >= 0 && Math.abs(notes[i].start - time) < EPS) {
    notes[i].fret = fret;
    return notes;
  }
  if (i >= 0) notes[i].duration = time - notes[i].start; // coupe la note qui sonnait
  var d = Math.min(duration, nextStartOnString(notes, string, time) - time);
  notes.push({ string: string, fret: fret, start: time, duration: d, velocity: 100 });
  return sortNotes(notes);
}

function editRemove(notes, string, time) {
  var i = noteIndexAt(notes, string, time);
  if (i >= 0) notes.splice(i, 1);
  return notes;
}

function editSetFret(notes, string, time, fret) {
  var i = noteIndexAt(notes, string, time);
  if (i >= 0) notes[i].fret = Math.max(0, Math.min(MAX_FRET, fret));
  return notes;
}

function editLengthen(notes, string, time, delta, minDuration) {
  var i = noteIndexAt(notes, string, time);
  if (i < 0) return notes;
  var n = notes[i];
  var limit = nextStartOnString(notes, string, n.start) - n.start;
  n.duration = Math.max(minDuration || 0.125, Math.min(limit, n.duration + delta));
  return notes;
}

// ---------------------------------------------------------------------------
// Techniques de jeu
// ---------------------------------------------------------------------------

// Ordre identique au menu "Technique" du device.
var TECHNIQUES = [
  { name: "Aucune" },
  { name: "Hammer / Pull", tech: "h" },
  { name: "Slide", tech: "/" },
  { name: "Bend ½ ton", tech: "b", bend: 1 },
  { name: "Bend 1 ton", tech: "b", bend: 2 },
  { name: "Bend 1½ ton", tech: "b", bend: 3 },
  { name: "Bend 1 ton relâché", tech: "b", bend: 2, release: true },
  { name: "Vibrato", tech: "~" },
  { name: "Palm mute", tech: "pm" },
  { name: "Note morte", tech: "x" }
];

function techniqueLabel(n) {
  if (n.tech === "b") {
    var b = n.bend || 2;
    var txt = b === 1 ? "½" : (b === 2 ? "1" : (b % 2 === 0 ? String(b / 2) : Math.floor(b / 2) + "½"));
    return "b" + txt + (n.release ? "r" : "");
  }
  if (n.tech === "pm") return "PM";
  if (n.tech === "x") return "";
  return n.tech || "";
}

function editTechnique(notes, string, time, index) {
  var i = noteIndexAt(notes, string, time);
  var t = TECHNIQUES[index];
  if (i < 0 || !t) return notes;
  var n = notes[i];
  delete n.tech;
  delete n.bend;
  delete n.release;
  if (t.tech) n.tech = t.tech;
  if (t.bend) n.bend = t.bend;
  if (t.release) n.release = true;
  return notes;
}

function nextNoteOnString(sorted, index) {
  var n = sorted[index];
  for (var j = index + 1; j < sorted.length; j++) {
    if (sorted[j].string === n.string && sorted[j].start > n.start + EPS) return sorted[j];
  }
  return null;
}

// Notes MIDI à écrire dans le clip, techniques comprises :
//   note morte  -> vélocité 35, très courte
//   palm mute   -> vélocité x0.75, durée divisée par deux
//   hammer/pull -> note tenue jusqu'à la suivante, suivante jouée plus doucement
//   slide       -> notes de passage chromatiques jusqu'à la note suivante
// Bend et vibrato ne changent pas les notes : le device les joue en pitch bend.
function renderLiveNotes(notes, tuning, capo) {
  var sorted = sortNotes(notes.slice());
  var legato = [];
  var out = [];
  for (var i = 0; i < sorted.length; i++) {
    var n = sorted[i];
    if (n.string < 1 || n.string > tuning.length) continue;
    var pitch = pitchOf(n.string, n.fret, tuning, capo);
    if (pitch < 0 || pitch > 127) continue;
    var vel = n.velocity || 100;
    if (legato[i]) vel = Math.round(vel * 0.7);
    var dur = n.duration;
    var next = nextNoteOnString(sorted, i);
    var nextIndex = next ? sorted.indexOf(next) : -1;

    if (n.tech === "x") {
      vel = 35;
      dur = Math.min(dur, 0.125);
    } else if (n.tech === "pm") {
      vel = Math.round(vel * 0.75);
      dur = Math.max(0.0625, Math.min(dur * 0.5, 0.5));
    } else if ((n.tech === "h" || n.tech === "p") && next) {
      dur = next.start - n.start;
      legato[nextIndex] = true;
    } else if ((n.tech === "/" || n.tech === "\\") && next) {
      var gap = next.start - n.start;
      var steps = Math.abs(next.fret - n.fret) - 1;
      legato[nextIndex] = true;
      if (steps > 0) {
        var windowBeats = Math.min(gap * 0.5, 0.5);
        dur = gap - windowBeats;
        var dir = next.fret > n.fret ? 1 : -1;
        var each = windowBeats / steps;
        for (var k = 1; k <= steps; k++) {
          out.push({ pitch: pitch + dir * k, start_time: n.start + dur + (k - 1) * each, duration: each, velocity: Math.round(vel * 0.5) });
        }
      } else {
        dur = gap;
      }
    }
    out.push({ pitch: pitch, start_time: n.start, duration: dur, velocity: vel });
  }
  out.sort(function (a, b) { return a.start_time - b.start_time || a.pitch - b.pitch; });
  return out;
}

// Décalage de hauteur, en demi-tons, d'une note jouée depuis elapsed noires.
function bendAt(n, elapsed, msPerBeat) {
  var x = n.duration > 0 ? elapsed / n.duration : 1;
  if (n.tech === "b") {
    var amount = n.bend || 2;
    if (!n.release) return x < 0.25 ? amount * x / 0.25 : amount;
    if (x < 0.25) return amount * x / 0.25;
    if (x < 0.5) return amount;
    if (x < 0.75) return amount * (1 - (x - 0.5) / 0.25);
    return 0;
  }
  if (n.tech === "~") {
    if (x < 0.15) return 0;
    var seconds = elapsed * msPerBeat / 1000;
    return 0.3 * Math.sin(2 * Math.PI * 5.5 * seconds);
  }
  return 0;
}

function hasPitchBend(notes) {
  for (var i = 0; i < notes.length; i++) if (notes[i].tech === "b" || notes[i].tech === "~") return true;
  return false;
}

// Retrouve la note de tab qui correspond à une note MIDI jouée à la
// position pos (en noires) du clip.
function matchNote(notes, pitch, pos, tuning, capo) {
  var best = null;
  var bestDist = Infinity;
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (pitchOf(n.string, n.fret, tuning, capo) !== pitch) continue;
    if (pos < n.start - 0.1 || pos >= n.start + Math.max(n.duration, 0.1)) continue;
    var d = Math.abs(pos - n.start);
    if (d < bestDist) { bestDist = d; best = n; }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Saisie rapide : durées, accords, duplication de mesure
// ---------------------------------------------------------------------------

// Durées proposées par les boutons, en noires.
var DURATIONS = [
  { name: "1/16", beats: 0.25 },
  { name: "1/8", beats: 0.5 },
  { name: "1/4", beats: 1 },
  { name: "1/2", beats: 2 },
  { name: "1", beats: 4 }
];

// Formes d'accord pour 6 cordes, de la corde 6 (grave) à la corde 1.
// null = corde non jouée. Les formes "movable" sont décalées de la case
// choisie dans la rangée de boutons (la case 0 de la forme devient cette case).
// L'ordre est celui du menu "Accord" du device.
var CHORDS = [
  { name: "Note seule" },
  { name: "Do (C)", frets: [null, 3, 2, 0, 1, 0] },
  { name: "Ré (D)", frets: [null, null, 0, 2, 3, 2] },
  { name: "Ré m (Dm)", frets: [null, null, 0, 2, 3, 1] },
  { name: "Mi (E)", frets: [0, 2, 2, 1, 0, 0] },
  { name: "Mi m (Em)", frets: [0, 2, 2, 0, 0, 0] },
  { name: "Fa (F)", frets: [1, 3, 3, 2, 1, 1] },
  { name: "Sol (G)", frets: [3, 2, 0, 0, 0, 3] },
  { name: "La (A)", frets: [null, 0, 2, 2, 2, 0] },
  { name: "La m (Am)", frets: [null, 0, 2, 2, 1, 0] },
  { name: "Si 7 (B7)", frets: [null, 2, 1, 2, 0, 2] },
  { name: "Power corde 6", frets: [0, 2, 2, null, null, null], movable: true },
  { name: "Power corde 5", frets: [null, 0, 2, 2, null, null], movable: true },
  { name: "Barré maj. corde 6", frets: [0, 2, 2, 1, 0, 0], movable: true },
  { name: "Barré min. corde 6", frets: [0, 2, 2, 0, 0, 0], movable: true },
  { name: "Barré maj. corde 5", frets: [null, 0, 2, 2, 2, 0], movable: true },
  { name: "Barré min. corde 5", frets: [null, 0, 2, 2, 1, 0], movable: true }
];

// Pose un accord entier au temps donné. Retourne un message d'erreur ou null.
function editChord(notes, time, index, baseFret, duration, stringCount) {
  var chord = CHORDS[index];
  if (!chord || !chord.frets) return "Choisis un accord dans le menu";
  if (stringCount !== 6) return "Les formes d'accord sont prévues pour 6 cordes";
  var base = chord.movable ? (baseFret || 0) : 0;
  for (var i = 0; i < chord.frets.length; i++) {
    if (chord.frets[i] === null) continue;
    var fret = chord.frets[i] + base;
    if (fret > MAX_FRET) return "Accord trop haut sur le manche";
  }
  for (i = 0; i < chord.frets.length; i++) {
    var string = 6 - i;
    if (chord.frets[i] === null) {
      // corde non jouée : on retire une note qui commencerait au même temps
      var j = noteIndexAt(notes, string, time);
      if (j >= 0 && Math.abs(notes[j].start - time) < EPS) notes.splice(j, 1);
      continue;
    }
    editAdd(notes, string, time, chord.frets[i] + base, duration);
  }
  return null;
}

function editSetDuration(notes, string, time, duration) {
  var i = noteIndexAt(notes, string, time);
  if (i < 0) return notes;
  var n = notes[i];
  n.duration = Math.max(0.0625, Math.min(duration, nextStartOnString(notes, string, n.start) - n.start));
  return notes;
}

// Copie la mesure bar (comptée depuis 0) dans la mesure suivante, en
// remplaçant ce qui s'y trouvait.
function duplicateBar(notes, bar, beatsPerBar) {
  var start = bar * beatsPerBar;
  var end = start + beatsPerBar;
  var kept = [];
  var copies = [];
  for (var i = 0; i < notes.length; i++) {
    var n = notes[i];
    if (n.start >= end - EPS && n.start < end + beatsPerBar - EPS) continue;
    if (n.start >= start - EPS && n.start < end - EPS) {
      var c = {};
      for (var k in n) if (n.hasOwnProperty(k)) c[k] = n[k];
      c.start = n.start + beatsPerBar;
      c.duration = Math.min(n.duration, end + beatsPerBar - c.start);
      copies.push(c);
      if (n.start + n.duration > end) n.duration = end - n.start;
    }
    kept.push(n);
  }
  return sortNotes(kept.concat(copies));
}

var api = {
  TUNINGS: TUNINGS,
  MAX_FRET: MAX_FRET,
  noteName: noteName,
  stringLabels: stringLabels,
  tuningIndexOf: tuningIndexOf,
  describeTuning: describeTuning,
  pitchOf: pitchOf,
  labelsToTuning: labelsToTuning,
  notesEnd: notesEnd,
  parseAsciiTab: parseAsciiTab,
  toAsciiTab: toAsciiTab,
  parseMusicXML: parseMusicXML,
  assignFrets: assignFrets,
  completeFrets: completeFrets,
  toLiveNotes: toLiveNotes,
  fromLiveNotes: fromLiveNotes,
  noteIndexAt: noteIndexAt,
  editAdd: editAdd,
  editRemove: editRemove,
  editSetFret: editSetFret,
  editLengthen: editLengthen,
  TECHNIQUES: TECHNIQUES,
  techniqueLabel: techniqueLabel,
  editTechnique: editTechnique,
  renderLiveNotes: renderLiveNotes,
  bendAt: bendAt,
  hasPitchBend: hasPitchBend,
  matchNote: matchNote,
  DURATIONS: DURATIONS,
  CHORDS: CHORDS,
  editChord: editChord,
  editSetDuration: editSetDuration,
  duplicateBar: duplicateBar
};

for (var key in api) {
  if (api.hasOwnProperty(key)) exports[key] = api[key];
}
