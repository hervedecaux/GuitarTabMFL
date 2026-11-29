// fretpad.js — objet [jsui] : boutons de cases 0 à 24, puis boutons de durée.
//
// Un clic sur une case ou une durée la choisit pour les prochaines notes
// posées, et l'applique aussi à la note sélectionnée dans la tablature.
//
// Messages reçus : set <case>, setdur <noires> (affichent sans rien envoyer)
// Messages envoyés : fret <n>, dur <noires> (vers tabview.js)

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

inlets = 1;
outlets = 1;

var FRETS = 25;           // cases 0 à 24
var DURATIONS = [ { name: "1/16", beats: 0.25 }, { name: "1/8", beats: 0.5 }, { name: "1/4", beats: 1 },
                  { name: "1/2", beats: 2 }, { name: "1", beats: 4 } ];
var DUR_WIDTH = 26;       // largeur d'un bouton de durée
var GAP = 6;              // espace entre les deux groupes
var current = 0;
var currentDur = 0.25;
var hover = null;         // { kind: "fret" | "dur", i }
var INLAYS = { 3: 1, 5: 1, 7: 1, 9: 1, 12: 2, 15: 1, 17: 1, 19: 1, 21: 1, 24: 2 };

var COLORS = {
  bg: [0.12, 0.12, 0.13, 1],
  button: [0.22, 0.22, 0.24, 1],
  hover: [0.32, 0.32, 0.35, 1],
  active: [1.0, 0.62, 0.18, 1],
  durActive: [0.45, 0.75, 1.0, 1],
  text: [0.85, 0.85, 0.88, 1],
  activeText: [0.1, 0.1, 0.1, 1],
  inlay: [0.55, 0.55, 0.58, 1]
};

function size() {
  return [box.rect[2] - box.rect[0], box.rect[3] - box.rect[1]];
}

function fretAreaWidth() {
  return size()[0] - DURATIONS.length * DUR_WIDTH - GAP;
}

function fretWidth() {
  return fretAreaWidth() / FRETS;
}

function hitAt(x) {
  var fw = fretAreaWidth();
  if (x >= 0 && x < fw) return { kind: "fret", i: Math.floor(x / fretWidth()) };
  var d = Math.floor((x - fw - GAP) / DUR_WIDTH);
  if (x >= fw + GAP && d >= 0 && d < DURATIONS.length) return { kind: "dur", i: d };
  return null;
}

function set(n) {
  current = Math.max(0, Math.min(FRETS - 1, n | 0));
  mgraphics.redraw();
}

function setdur(beats) {
  currentDur = beats;
  mgraphics.redraw();
}

function drawButton(g, x, w, h, label, active, activeColor, isHover) {
  g.set_source_rgba(active ? activeColor : (isHover ? COLORS.hover : COLORS.button));
  g.rectangle_rounded(x + 1, 1, w - 2, h - 2, 3, 3);
  g.fill();
  var tw = g.text_measure(label)[0];
  g.set_source_rgba(active ? COLORS.activeText : COLORS.text);
  g.move_to(x + (w - tw) / 2, h / 2 + 3.5);
  g.show_text(label);
}

function paint() {
  var g = mgraphics;
  var w = size()[0];
  var h = size()[1];
  var bw = fretWidth();
  g.set_source_rgba(COLORS.bg);
  g.rectangle(0, 0, w, h);
  g.fill();
  g.select_font_face("Arial Bold");
  g.set_font_size(10);
  for (var i = 0; i < FRETS; i++) {
    var x = i * bw;
    var isHover = hover && hover.kind === "fret" && hover.i === i;
    drawButton(g, x, bw, h, String(i), i === current, COLORS.active, isHover);
    // Repères de touche, comme sur un manche (3, 5, 7, 9, 12...)
    if (INLAYS[i]) {
      g.set_source_rgba(i === current ? COLORS.activeText : COLORS.inlay);
      for (var d = 0; d < INLAYS[i]; d++) {
        var cx = x + bw / 2 + (INLAYS[i] === 2 ? (d === 0 ? -3 : 3) : 0);
        g.ellipse(cx - 1, h - 5, 2, 2);
        g.fill();
      }
    }
  }
  g.set_font_size(9);
  var x0 = fretAreaWidth() + GAP;
  for (i = 0; i < DURATIONS.length; i++) {
    var dh = hover && hover.kind === "dur" && hover.i === i;
    drawButton(g, x0 + i * DUR_WIDTH, DUR_WIDTH, h, DURATIONS[i].name,
      Math.abs(DURATIONS[i].beats - currentDur) < 1e-6, COLORS.durActive, dh);
  }
}

function onclick(x, y) {
  var hit = hitAt(x);
  if (!hit) return;
  if (hit.kind === "fret") {
    current = hit.i;
    outlet(0, "fret", current);
  } else {
    currentDur = DURATIONS[hit.i].beats;
    outlet(0, "dur", currentDur);
  }
  mgraphics.redraw();
}
onclick.local = 1;

function onidle(x, y) {
  var hit = hitAt(x);
  var same = (hit === null && hover === null) || (hit && hover && hit.kind === hover.kind && hit.i === hover.i);
  if (!same) {
    hover = hit;
    mgraphics.redraw();
  }
}
onidle.local = 1;

function onidleout() {
  hover = null;
  mgraphics.redraw();
}
onidleout.local = 1;
