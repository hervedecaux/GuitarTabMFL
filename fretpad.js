// fretpad.js — objet [jsui] : rangée de boutons de cases 0 à 24.
//
// Un clic sur un bouton choisit la case des prochaines notes posées, et
// change aussi la case de la note sélectionnée dans la tablature.
//
// Messages reçus : set <n> (affiche la case sans rien envoyer), <n> (comme un clic)
// Messages envoyés : fret <n> (vers tabview.js)

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

inlets = 1;
outlets = 1;

var FRETS = 25;           // cases 0 à 24
var current = 0;
var hover = -1;
var INLAYS = { 3: 1, 5: 1, 7: 1, 9: 1, 12: 2, 15: 1, 17: 1, 19: 1, 21: 1, 24: 2 };

var COLORS = {
  bg: [0.12, 0.12, 0.13, 1],
  button: [0.22, 0.22, 0.24, 1],
  hover: [0.32, 0.32, 0.35, 1],
  active: [1.0, 0.62, 0.18, 1],
  text: [0.85, 0.85, 0.88, 1],
  activeText: [0.1, 0.1, 0.1, 1],
  inlay: [0.55, 0.55, 0.58, 1]
};

function size() {
  return [box.rect[2] - box.rect[0], box.rect[3] - box.rect[1]];
}

function buttonWidth() {
  return size()[0] / FRETS;
}

function indexAt(x) {
  var i = Math.floor(x / buttonWidth());
  return (i >= 0 && i < FRETS) ? i : -1;
}

function set(n) {
  current = Math.max(0, Math.min(FRETS - 1, n | 0));
  mgraphics.redraw();
}

function msg_int(n) {
  set(n);
  outlet(0, "fret", current);
}

function paint() {
  var g = mgraphics;
  var w = size()[0];
  var h = size()[1];
  var bw = buttonWidth();
  g.set_source_rgba(COLORS.bg);
  g.rectangle(0, 0, w, h);
  g.fill();
  g.select_font_face("Arial Bold");
  g.set_font_size(10);
  for (var i = 0; i < FRETS; i++) {
    var x = i * bw;
    g.set_source_rgba(i === current ? COLORS.active : (i === hover ? COLORS.hover : COLORS.button));
    g.rectangle_rounded(x + 1, 1, bw - 2, h - 2, 3, 3);
    g.fill();
    var label = String(i);
    var tw = g.text_measure(label)[0];
    g.set_source_rgba(i === current ? COLORS.activeText : COLORS.text);
    g.move_to(x + (bw - tw) / 2, h / 2 + 3.5);
    g.show_text(label);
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
}

function onclick(x, y) {
  var i = indexAt(x);
  if (i < 0) return;
  current = i;
  mgraphics.redraw();
  outlet(0, "fret", current);
}
onclick.local = 1;

function onidle(x, y) {
  var i = indexAt(x);
  if (i !== hover) {
    hover = i;
    mgraphics.redraw();
  }
}
onidle.local = 1;

function onidleout() {
  hover = -1;
  mgraphics.redraw();
}
onidleout.local = 1;
