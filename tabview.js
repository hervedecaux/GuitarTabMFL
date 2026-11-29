// tabview.js — objet [jsui] : affichage et édition de la tablature à la souris.
//
// Souris :
//   clic sur une corde vide      -> pose une note avec la case choisie dans la
//                                   rangée de boutons (fretpad.js)
//   clic + glisser vertical      -> change la case de la note (haut = plus aigu)
//   double-clic ou Alt+clic      -> supprime la note
//   Maj+clic / Cmd+clic          -> allonge / raccourcit la note d'une double croche
//   clic sur une note            -> la sélectionne (contour blanc) ; le menu
//                                   "Technique" et les boutons de case et de
//                                   durée s'appliquent à la note sélectionnée
//   clic avec un accord choisi   -> pose l'accord entier au temps cliqué
//   molette                      -> fait défiler les mesures
//
// Messages reçus : state <json>, fret <n>, dur <noires>, viewbar <n>,
//                  zoom <pixels par double croche>, tech <index>, chord <index>, dupbar
// Messages envoyés : sortie 0 -> edit_add / edit_remove / edit_fret / edit_len / edit_tech (vers tablive.js)
//                   sortie 1 -> set <case>, setdur <noires> (vers fretpad.js)
//                   sortie 2 -> set <mesure> (vers le réglage "Vue")

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

inlets = 1;
outlets = 3;

var S = { notes: [], labels: ["e", "B", "G", "D", "A", "E"], strings: 6, bars: 4, beatsPerBar: 4, step: 0.25 };
var firstBar = 0;
var stepWidth = 10;
var currentFret = 0;
var drag = null;
var selected = null;      // { s: corde, t: temps de départ }
var currentDur = 0.25;    // durée des prochaines notes, en noires
var currentChord = 0;     // 0 = note seule
var wheelAccum = 0;

var LEFT = 22;
var TOP = 16;
var BOTTOM = 10;

var COLORS = {
  bg: [0.12, 0.12, 0.13, 1],
  string: [0.55, 0.55, 0.58, 1],
  bar: [0.75, 0.75, 0.78, 1],
  beat: [0.28, 0.28, 0.3, 1],
  label: [0.85, 0.85, 0.88, 1],
  note: [1.0, 0.62, 0.18, 1],
  sustain: [1.0, 0.62, 0.18, 0.35],
  noteText: [0.1, 0.1, 0.1, 1]
};

function size() {
  return [box.rect[2] - box.rect[0], box.rect[3] - box.rect[1]];
}

function rowHeight() {
  var h = size()[1];
  return (h - TOP - BOTTOM) / Math.max(1, S.strings - 1);
}

function stringY(s) {
  return TOP + (s - 1) * rowHeight();
}

function beatsPerStep() {
  return S.step;
}

function timeToX(t) {
  return LEFT + (t - firstBar * S.beatsPerBar) / beatsPerStep() * stepWidth;
}

function hitTest(x, y) {
  if (x < LEFT) return null;
  var s = Math.round((y - TOP) / rowHeight()) + 1;
  if (s < 1 || s > S.strings) return null;
  var stepIndex = Math.floor((x - LEFT) / stepWidth);
  var t = firstBar * S.beatsPerBar + stepIndex * beatsPerStep();
  if (t >= S.bars * S.beatsPerBar) return null;
  return { s: s, t: t };
}

function noteAt(s, t) {
  for (var i = 0; i < S.notes.length; i++) {
    var n = S.notes[i];
    if (n.string === s && t >= n.start - 1e-6 && t < n.start + Math.max(n.duration, S.step) - 1e-6) return n;
  }
  return null;
}

// --- Messages ---------------------------------------------------------------

function state(json) {
  try {
    S = JSON.parse(String(json));
  } catch (e) {
    post("TabGuitar: état illisible " + e + "\n");
    return;
  }
  if (firstBar >= S.bars) firstBar = Math.max(0, S.bars - 1);
  mgraphics.redraw();
}

// Case choisie dans la rangée de boutons : sert pour les prochaines notes,
// et s'applique tout de suite à la note sélectionnée.
function fret(n) {
  currentFret = Math.max(0, Math.min(24, n | 0));
  if (selected) outlet(0, "edit_fret", selected.s, selected.t, currentFret);
}

function dur(beats) {
  currentDur = beats;
  if (selected) outlet(0, "edit_dur", selected.s, selected.t, beats);
}

function chord(index) {
  currentChord = index | 0;
  if (currentChord) selected = null;
  mgraphics.redraw();
}

// Duplique la mesure de la note sélectionnée, ou la première mesure affichée.
function dupbar() {
  var bar = selected ? Math.floor(selected.t / S.beatsPerBar + 1e-6) : firstBar;
  outlet(0, "dup_bar", bar);
}

function scrollTo(bar) {
  var b = Math.max(0, Math.min(S.bars - 1, bar));
  if (b === firstBar) return;
  firstBar = b;
  outlet(2, "set", firstBar + 1);
  mgraphics.redraw();
}

function viewbar(n) {
  firstBar = Math.max(0, Math.min(S.bars - 1, (n | 0) - 1));
  mgraphics.redraw();
}

function tech(index) {
  if (!selected) return;
  outlet(0, "edit_tech", selected.s, selected.t, index | 0);
}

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

function zoom(px) {
  stepWidth = Math.max(6, Math.min(30, px));
  mgraphics.redraw();
}

// --- Dessin -----------------------------------------------------------------

function paint() {
  var w = size()[0];
  var h = size()[1];
  var g = mgraphics;

  g.set_source_rgba(COLORS.bg);
  g.rectangle(0, 0, w, h);
  g.fill();

  var startBeat = firstBar * S.beatsPerBar;
  var endBeat = S.bars * S.beatsPerBar;
  var stepsPerBeat = 1 / beatsPerStep();

  // Temps et mesures
  g.select_font_face("Arial");
  g.set_font_size(9);
  for (var beat = startBeat; beat <= endBeat; beat++) {
    var x = timeToX(beat);
    if (x > w) break;
    var isBar = (beat % S.beatsPerBar) === 0;
    g.set_source_rgba(isBar ? COLORS.bar : COLORS.beat);
    g.set_line_width(isBar ? 1.5 : 1);
    g.move_to(x, isBar ? TOP : TOP + 2);
    g.line_to(x, stringY(S.strings));
    g.stroke();
    if (isBar && beat < endBeat) {
      g.set_source_rgba(COLORS.label);
      g.move_to(x + 3, 10);
      g.show_text(String(beat / S.beatsPerBar + 1));
    }
  }
  var endX = timeToX(endBeat);

  // Cordes
  g.set_line_width(1);
  for (var s = 1; s <= S.strings; s++) {
    var y = stringY(s);
    g.set_source_rgba(COLORS.string);
    g.move_to(LEFT, y);
    g.line_to(Math.min(w, endX), y);
    g.stroke();
    g.set_source_rgba(COLORS.label);
    g.set_font_size(10);
    g.move_to(4, y + 3.5);
    g.show_text(String(S.labels[s - 1] || ""));
  }

  // Notes
  g.select_font_face("Arial Bold");
  g.set_font_size(10);
  for (var i = 0; i < S.notes.length; i++) {
    var n = S.notes[i];
    var x0 = timeToX(n.start);
    var x1 = timeToX(n.start + n.duration);
    if (x1 < LEFT || x0 > w) continue;
    var ny = stringY(n.string);
    g.set_source_rgba(COLORS.sustain);
    g.rectangle(x0, ny - 2, Math.max(0, x1 - x0), 4);
    g.fill();
    var label = n.tech === "x" ? "x" : String(n.fret);
    g.set_font_size(10);
    var tw = g.text_measure(label)[0];
    var bw = Math.max(stepWidth, tw + 4);
    if (x0 < LEFT) continue;
    g.set_source_rgba(COLORS.note);
    g.rectangle_rounded(x0, ny - 6.5, bw, 13, 4, 4);
    g.fill();
    if (selected && selected.s === n.string && Math.abs(selected.t - n.start) < 1e-6) {
      g.set_source_rgba(1, 1, 1, 1);
      g.set_line_width(1.5);
      g.rectangle_rounded(x0 - 1, ny - 7.5, bw + 2, 15, 4, 4);
      g.stroke();
    }
    g.set_source_rgba(COLORS.noteText);
    g.move_to(x0 + (bw - tw) / 2, ny + 3.5);
    g.show_text(label);
    var tl = techniqueLabel(n);
    if (tl) {
      g.set_source_rgba(COLORS.label);
      g.set_font_size(8);
      g.move_to(x0 + bw + 1, ny - 3);
      g.show_text(tl);
    }
  }

  if (currentChord) {
    g.select_font_face("Arial");
    g.set_font_size(9);
    g.set_source_rgba(0.45, 0.75, 1.0, 1);
    var hint = "Mode accord : clic = accord entier";
    g.move_to(w - g.text_measure(hint)[0] - 4, 10);
    g.show_text(hint);
  }

  // Indication de défilement
  if (firstBar > 0) {
    g.set_source_rgba(COLORS.label);
    g.move_to(LEFT - 2, 10);
    g.show_text("<");
  }
}

// --- Souris -----------------------------------------------------------------

function onclick(x, y, button, cmd, shift, capslock, option, ctrl) {
  var hit = hitTest(x, y);
  if (!hit) return;
  var n = noteAt(hit.s, hit.t);
  if (option) {
    if (n) outlet(0, "edit_remove", n.string, n.start);
    return;
  }
  if (shift) {
    if (n) outlet(0, "edit_len", n.string, n.start, S.step);
    return;
  }
  if (cmd) {
    if (n) outlet(0, "edit_len", n.string, n.start, -S.step);
    return;
  }
  if (n) {
    selected = { s: n.string, t: n.start };
    outlet(1, "set", n.fret);
    outlet(1, "setdur", n.duration);
    mgraphics.redraw();
    drag = { s: n.string, t: n.start, y0: y, fret0: n.fret, last: n.fret };
    return;
  }
  if (currentChord) {
    selected = null;
    outlet(0, "edit_chord", hit.t, currentChord, currentFret, currentDur);
    return;
  }
  selected = { s: hit.s, t: hit.t };
  outlet(0, "edit_add", hit.s, hit.t, currentFret, currentDur);
  drag = { s: hit.s, t: hit.t, y0: y, fret0: currentFret, last: currentFret };
}
onclick.local = 1;

function ondblclick(x, y) {
  var hit = hitTest(x, y);
  if (!hit) return;
  var n = noteAt(hit.s, hit.t);
  if (n) outlet(0, "edit_remove", n.string, n.start);
  selected = null;
  drag = null;
}
ondblclick.local = 1;

function ondrag(x, y, button) {
  if (!button) { drag = null; return; }
  if (!drag) return;
  var f = Math.max(0, Math.min(24, drag.fret0 + Math.round((drag.y0 - y) / 5)));
  if (f !== drag.last) {
    drag.last = f;
    outlet(0, "edit_fret", drag.s, drag.t, f);
    outlet(1, "set", f);
  }
}
ondrag.local = 1;

function onwheel(x, y, dx, dy) {
  // Un cran de molette (vertical ou horizontal) = une mesure
  wheelAccum += Math.abs(dx) > Math.abs(dy) ? -dx : dy;
  if (Math.abs(wheelAccum) < 0.5) return;
  var step = wheelAccum > 0 ? -1 : 1;
  wheelAccum = 0;
  scrollTo(firstBar + step);
}
onwheel.local = 1;

function onresize() {
  mgraphics.redraw();
}
onresize.local = 1;
