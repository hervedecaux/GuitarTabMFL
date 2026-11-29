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
function Dict() { this.name = "u123"; this.parse = s => { this.data = JSON.parse(s); }; }
const ctx = {
  Dict, outlet: (i, ...a) => out.push([i, ...a]), post: () => {}, LiveAPI, File, JSON, Math,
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
