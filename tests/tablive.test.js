// Exécute tablive.js dans Node avec de faux objets Max/Live (outlet, File, LiveAPI)
// pour vérifier l'import, l'édition et l'écriture vers un clip.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const out = [];
const liveCalls = [];
const fakeLive = {
  "this_device": { id: "5", path: '"live_set tracks 1 devices 0"' },
  "live_set view detail_clip": { id: "0", path: '""' },
  "live_set view selected_scene": { id: "9", path: '"live_set scenes 2"' },
  "live_set tracks 1 clip_slots 2": { id: "10", path: '"live_set tracks 1 clip_slots 2"', props: { has_clip: [0] } },
  "live_set tracks 1 clip_slots 2 clip": { id: "11", path: '"live_set tracks 1 clip_slots 2 clip"', props: { is_midi_clip: [1], length: [16], name: ["Riff"] } }
};
function LiveAPI(p) {
  const o = fakeLive[p] || { id: "0", path: '""' };
  this.id = o.id; this.path = o.path;
  this.get = k => (o.props || {})[k];
  this.call = (...args) => {
    liveCalls.push([p, ...args]);
    if (args[0] === "get_notes_extended") return JSON.stringify({ notes: [
      { pitch: 48, start_time: 0, duration: 1, velocity: 100, mute: 0 },
      { pitch: 52, start_time: 0, duration: 1, velocity: 100, mute: 0 },
      { pitch: 55, start_time: 0, duration: 1, velocity: 100, mute: 0 } ] });
  };
}
function File(p, mode) {
  this.isopen = mode === "read" ? fs.existsSync(p) : true;
  if (mode === "read" && this.isopen) { this._data = fs.readFileSync(p, "utf8"); }
  this.position = 0; this.eof = this._data ? this._data.length : 0; this._p = p; this._w = "";
  this.readstring = n => { const s = this._data.substr(this.position, n); this.position += s.length; return s; };
  this.writestring = s => { this._w += s; };
  this.close = () => { if (mode === "write") fs.writeFileSync(this._p, this._w); };
}
let lastTask = null;
function Task(fn) { this.fn = fn; this.interval = 0; this.repeat = () => { lastTask = this; }; this.cancel = () => { this.cancelled = true; }; }
function Dict() { this.name = "u123"; this.parse = s => { this.data = JSON.parse(s); }; }
const ctx = {
  Dict, Task, inlet: 0, outlet: (i, ...a) => out.push([i, ...a]), post: () => {}, LiveAPI, File, JSON, Math,
  require: n => require(path.join(__dirname, "..", n + ".js"))
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "tablive.js"), "utf8"), ctx);
const lastState = () => JSON.parse(out.filter(o => o[0] === 0).pop()[2]);
const lastStatus = () => out.filter(o => o[0] === 1).pop()[2];

ctx.loadfile(path.join(__dirname, "..", "exemples", "intro-arpege.txt"));
assert.strictEqual(lastState().notes.length, 12, lastStatus());
console.log("ok   import du fichier d'exemple : " + lastStatus());

ctx.edit_add(1, 7.5, 12);
assert.ok(lastState().notes.some(n => n.fret === 12));
console.log("ok   édition depuis l'éditeur");

ctx.writeclip();
const create = liveCalls.find(c => c[1] === "create_clip");
const add = liveCalls.find(c => c[1] === "add_new_notes");
assert.ok(create, "le clip doit être créé");
assert.strictEqual(add[2].notes.length, 13);
assert.strictEqual(add[2].notes[0].pitch, 48);
console.log("ok   écriture dans un nouveau clip : " + lastStatus());

fakeLive["live_set tracks 1 clip_slots 2"].props.has_clip = [1];
ctx.readclip();
const st = lastState();
assert.deepStrictEqual(st.notes.map(n => n.string + ":" + n.fret).sort(), ["3:0", "4:2", "5:3"]);
console.log("ok   lecture du clip et doigté : " + lastStatus());

const tmp = path.join(require("os").tmpdir(), "tab-export");
ctx.savefile(tmp);
assert.ok(fs.readFileSync(tmp + ".txt", "utf8").includes("A|"));
console.log("ok   export : " + lastStatus());

// Repli : si Live refuse l'objet JS, le Dict puis set_notes sont essayés.
liveCalls.length = 0;
const origLive = ctx.LiveAPI;
ctx.LiveAPI = function (p) {
  const api = new origLive(p);
  const call = api.call;
  api.call = (...args) => {
    if (args[0] === "add_new_notes" && typeof args[1] === "object") throw new Error("argument refusé");
    return call(...args);
  };
  return api;
};
ctx.writeclip();
assert.ok(liveCalls.some(c => c[1] === "add_new_notes" && c[2] === "dictionary"), "le repli Dict doit être essayé");
console.log("ok   repli sur un Dict quand l'objet JS est refusé : " + lastStatus());

ctx.clear();
ctx.writeclip();
assert.ok(/vide/.test(lastStatus()));
console.log("ok   tablature vide signalée : " + lastStatus());

// Techniques : rendu dans le clip et pitch bend en direct
ctx.LiveAPI = origLive;
ctx.edit_add(3, 0, 7);
ctx.edit_len(3, 0, 0.75);                 // la note dure une noire
ctx.edit_tech(3, 0, 4);                   // Bend 1 ton
ctx.edit_add(3, 1, 5);
ctx.edit_tech(3, 1, 2);                   // Slide vers la note suivante
ctx.edit_add(3, 2, 8);
assert.deepStrictEqual(lastState().notes.map(n => n.tech || "-"), ["b", "/", "-"]);
liveCalls.length = 0;
ctx.writeclip();
const written = liveCalls.find(c => c[1] === "add_new_notes")[2].notes.map(n => n.pitch);
assert.deepStrictEqual(written, [62, 60, 61, 62, 63]);   // case 7, case 5 + passages 6 et 7, case 8
console.log("ok   techniques rendues dans le clip : " + written.join(","));

fakeLive["live_set tracks 1"] = { id: "20", path: '"live_set tracks 1"', props: { playing_slot_index: [2] } };
fakeLive["live_set tracks 1 clip_slots 2 clip"].props.playing_position = [0.01];
fakeLive["live_set"] = { id: "1", path: '"live_set"', props: { tempo: [120] } };
out.length = 0;
ctx.inlet = 1;
[0x90, 62, 100].forEach(b => ctx.msg_int(b));
ctx.inlet = 0;
assert.ok(lastTask && ctx.active, "un bend doit démarrer");
ctx.active.t0 -= 0.5 * 500;               // une demi-noire plus tard (120 bpm)
lastTask.fn();
let bytes = out.filter(o => o[0] === 3).map(o => o[1]);
let value = bytes[bytes.length - 2] + (bytes[bytes.length - 1] << 7);
assert.strictEqual(bytes[bytes.length - 3], 0xE0);
assert.strictEqual(value, 16383);         // 2 demi-tons sur une plage de 2 : bend maximal
ctx.active.t0 -= 1000;                    // fin de la note
lastTask.fn();
bytes = out.filter(o => o[0] === 3).map(o => o[1]);
value = bytes[bytes.length - 2] + (bytes[bytes.length - 1] << 7);
assert.strictEqual(value, 8192);          // retour au centre
assert.strictEqual(ctx.active, null);
console.log("ok   pitch bend joué en direct puis remis au centre");

// Saisie rapide depuis l'éditeur
ctx.clear();
ctx.edit_chord(0, 1, 0, 2);                  // Do, une blanche
assert.strictEqual(lastState().notes.length, 5);
assert.ok(lastState().notes.every(n => n.duration === 2));
ctx.edit_add(1, 2, 3, 0.5);                  // une croche
assert.strictEqual(lastState().notes.find(n => n.start === 2).duration, 0.5);
ctx.edit_dur(1, 2, 1);
assert.strictEqual(lastState().notes.find(n => n.start === 2).duration, 1);
ctx.dup_bar(0);
assert.strictEqual(lastState().notes.filter(n => n.start >= 4).length, 6);
console.log("ok   accord, durée et duplication de mesure : " + lastStatus());
