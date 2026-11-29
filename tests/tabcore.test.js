// Tests du moteur de tablature : node tests/tabcore.test.js
const assert = require("assert");
const core = require("../tabcore.js");

const STD = core.TUNINGS[0].pitches;
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("ok   " + name); }
  catch (e) { console.log("FAIL " + name + "\n     " + e.message); process.exitCode = 1; }
}

test("hauteur d'une corde/case", () => {
  assert.strictEqual(core.pitchOf(6, 0, STD, 0), 40);   // Mi grave
  assert.strictEqual(core.pitchOf(1, 5, STD, 2), 71);   // corde 1, case 5, capo 2 -> Si
});

test("étiquettes de cordes", () => {
  assert.deepStrictEqual(core.stringLabels(STD), ["e", "B", "G", "D", "A", "E"]);
});

test("import ASCII d'une tab trouvée sur internet (1 colonne = 1/8 de noire par défaut)", () => {
  const tab = [
    "Intro",
    "e|-----0-----|-------0---|",
    "B|---1---1---|-----3---3-|",
    "G|-0-------0-|---0-------|",
    "D|-----------|-----------|",
    "A|3----------|-----------|",
    "E|-----------|3----------|"
  ].join("\n");
  const r = core.parseAsciiTab(tab);
  assert.deepStrictEqual(r.tuning, STD);
  assert.strictEqual(r.notes.length, 11);
  const first = r.notes[0];
  assert.deepStrictEqual([first.string, first.fret, first.start], [5, 3, 0]);
  // la barre de mesure ne compte pas dans le temps : 11 colonnes par mesure
  const secondBar = r.notes.find(n => n.string === 6);
  assert.strictEqual(secondBar.start, 11 * 0.125);
});

test("import ASCII : cases à 2 chiffres, techniques, Drop D déduit des étiquettes", () => {
  const tab = [
    "e|----------------|",
    "B|----------------|",
    "G|----------------|",
    "D|--12h14-12------|",
    "A|----------------|",
    "D|0---------------|"
  ].join("\n");
  const r = core.parseAsciiTab(tab);
  assert.deepStrictEqual(r.tuning, core.TUNINGS[1].pitches);
  const d = r.notes.filter(n => n.string === 4);
  assert.deepStrictEqual(d.map(n => n.fret), [12, 14, 12]);
  assert.strictEqual(d[0].tech, "h");
});

test("aller-retour export ASCII -> import ASCII", () => {
  const notes = [
    { string: 6, fret: 0, start: 0, duration: 1, velocity: 100 },
    { string: 3, fret: 12, start: 0.25, duration: 0.25, velocity: 100 },
    { string: 2, fret: 10, start: 0.5, duration: 0.5, velocity: 100 },
    { string: 1, fret: 3, start: 4.75, duration: 0.25, velocity: 100 }
  ];
  const txt = core.toAsciiTab(notes, STD, { length: 8 });
  const back = core.parseAsciiTab(txt).notes;
  assert.deepStrictEqual(back.map(n => [n.string, n.fret, n.start]), notes.map(n => [n.string, n.fret, n.start]));
});

test("doigté automatique : accord de Do ouvert", () => {
  const pitches = [48, 52, 55, 60, 64];
  const r = core.assignFrets(pitches.map(p => ({ pitch: p, start: 0, duration: 1 })), STD);
  const shape = r.notes.map(n => n.string + ":" + n.fret).sort();
  assert.deepStrictEqual(shape, ["1:0", "2:1", "3:0", "4:2", "5:3"]);
});

test("doigté automatique : une gamme reste dans une position", () => {
  // La mineur pentatonique en 5e position
  const pitches = [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72];
  const r = core.assignFrets(pitches.map((p, i) => ({ pitch: p, start: i * 0.5, duration: 0.5 })), STD);
  const frets = r.notes.map(n => n.fret);
  for (let i = 1; i < frets.length; i++) {
    assert.ok(Math.abs(frets[i] - frets[i - 1]) <= 5, "saut trop grand : " + frets.join(","));
  }
  assert.strictEqual(r.unplayable.length, 0);
});

test("doigté : note trop grave signalée injouable", () => {
  const r = core.assignFrets([{ pitch: 30, start: 0, duration: 1 }], STD);
  assert.strictEqual(r.notes.length, 0);
  assert.strictEqual(r.unplayable.length, 1);
});

test("import MusicXML avec tablature, accord, liaison et doublon de portée", () => {
  const xml = `<?xml version="1.0"?>
<score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>2</divisions>
<staff-details><staff-lines>6</staff-lines>
<staff-tuning line="1"><tuning-step>D</tuning-step><tuning-octave>2</tuning-octave></staff-tuning>
<staff-tuning line="2"><tuning-step>A</tuning-step><tuning-octave>2</tuning-octave></staff-tuning>
<staff-tuning line="3"><tuning-step>D</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
<staff-tuning line="4"><tuning-step>G</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
<staff-tuning line="5"><tuning-step>B</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
<staff-tuning line="6"><tuning-step>E</tuning-step><tuning-octave>4</tuning-octave></staff-tuning>
</staff-details></attributes>
<note><pitch><step>D</step><octave>2</octave></pitch><duration>2</duration><notations><technical><string>6</string><fret>0</fret></technical></notations></note>
<note><chord/><pitch><step>A</step><octave>3</octave></pitch><duration>2</duration><notations><technical><string>3</string><fret>2</fret></technical></notations></note>
<note><rest/><duration>2</duration></note>
<note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><tie type="start"/><notations><technical><string>1</string><fret>2</fret></technical></notations></note>
<backup><duration>8</duration></backup>
<note><pitch><step>D</step><octave>2</octave></pitch><duration>2</duration></note>
</measure>
<measure number="2">
<note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>2</duration><tie type="stop"/></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration></note>
</measure></part></score-partwise>`;
  const r = core.parseMusicXML(xml);
  assert.deepStrictEqual(r.tuning, core.TUNINGS[1].pitches);
  assert.strictEqual(r.notes.length, 4, JSON.stringify(r.notes));
  const fs = r.notes.find(n => n.pitch === 66);
  assert.strictEqual(fs.start, 2);
  assert.strictEqual(fs.duration, 3); // 2 noires + 1 noire liée
  const done = core.completeFrets(r.notes, r.tuning, 0);
  const c5 = done.notes.find(n => n.start === 5);
  assert.strictEqual(core.pitchOf(c5.string, c5.fret, r.tuning, 0), 72);
});

test("conversion vers/depuis les notes de Live", () => {
  const notes = [{ string: 5, fret: 3, start: 0, duration: 1, velocity: 90 }];
  const live = core.toLiveNotes(notes, STD, 0);
  assert.deepStrictEqual(live, [{ pitch: 48, start_time: 0, duration: 1, velocity: 90 }]);
  const back = core.fromLiveNotes(live, STD, 0).notes;
  assert.strictEqual(core.pitchOf(back[0].string, back[0].fret, STD, 0), 48);
});

test("édition : ajout, remplacement, coupure, suppression, allongement", () => {
  let n = [];
  core.editAdd(n, 1, 0, 3, 1);
  core.editAdd(n, 1, 0, 5, 1);            // même position : change la case
  assert.strictEqual(n.length, 1);
  assert.strictEqual(n[0].fret, 5);
  core.editAdd(n, 1, 0.5, 7, 1);          // coupe la note précédente
  assert.strictEqual(n[0].duration, 0.5);
  core.editLengthen(n, 1, 0, 1, 0.25);    // ne dépasse pas la note suivante
  assert.strictEqual(n[0].duration, 0.5);
  core.editSetFret(n, 1, 0.6, 30);
  assert.strictEqual(n[1].fret, 24);
  core.editRemove(n, 1, 0.1);
  assert.deepStrictEqual(n.map(x => x.fret), [24]);
});

test("techniques ASCII : bend, bend relâché, slide, vibrato, note morte", () => {
  const tab = [
    "e|------------------------|",
    "B|------------------------|",
    "G|--7b9---7b9r7---5/7--5~-|",
    "D|------------------------|",
    "A|------------------------|",
    "E|x-----------------------|"
  ].join("\n");
  const r = core.parseAsciiTab(tab);
  const g = r.notes.filter(n => n.string === 3);
  assert.deepStrictEqual(g.map(n => n.fret), [7, 7, 5, 7, 5]);
  assert.deepStrictEqual([g[0].tech, g[0].bend, !!g[0].release], ["b", 2, false]);
  assert.deepStrictEqual([g[1].tech, g[1].bend, g[1].release], ["b", 2, true]);
  assert.strictEqual(g[2].tech, "/");
  assert.strictEqual(g[4].tech, "~");
  assert.strictEqual(r.notes.find(n => n.string === 6).tech, "x");
});

test("aller-retour ASCII avec techniques", () => {
  const notes = [
    { string: 3, fret: 7, start: 0, duration: 1, velocity: 100, tech: "b", bend: 2, release: true },
    { string: 3, fret: 5, start: 1, duration: 0.5, velocity: 100, tech: "h" },
    { string: 3, fret: 7, start: 1.5, duration: 0.5, velocity: 100, tech: "~" },
    { string: 6, fret: 0, start: 2, duration: 0.25, velocity: 100, tech: "x" }
  ];
  const back = core.parseAsciiTab(core.toAsciiTab(notes, STD)).notes;
  const pick = n => [n.string, n.fret, n.start, n.tech, n.bend || 0, !!n.release];
  assert.deepStrictEqual(back.map(pick), notes.map(pick));
});

test("techniques MusicXML", () => {
  const xml = `<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes>
<note><pitch><step>A</step><octave>3</octave></pitch><duration>1</duration><notations><technical><string>3</string><fret>2</fret><hammer-on type="start">H</hammer-on></technical></notations></note>
<note><pitch><step>B</step><octave>3</octave></pitch><duration>1</duration><notations><technical><string>3</string><fret>4</fret><bend><bend-alter>1</bend-alter><release/></bend></technical></notations></note>
<note><pitch><step>E</step><octave>2</octave></pitch><notehead>x</notehead><duration>1</duration></note>
</measure></part></score-partwise>`;
  const done = core.completeFrets(core.parseMusicXML(xml).notes, STD, 0).notes;
  assert.deepStrictEqual(done.map(n => n.tech), ["h", "b", "x"]);
  assert.strictEqual(done[1].bend, 1);
  assert.strictEqual(done[1].release, true);
});

test("rendu MIDI : slide, hammer, palm mute, note morte", () => {
  const notes = [
    { string: 3, fret: 5, start: 0, duration: 1, velocity: 100, tech: "/" },
    { string: 3, fret: 8, start: 1, duration: 1, velocity: 100, tech: "h" },
    { string: 3, fret: 10, start: 2, duration: 1, velocity: 100 },
    { string: 6, fret: 0, start: 0, duration: 1, velocity: 100, tech: "pm" },
    { string: 6, fret: 0, start: 1, duration: 1, velocity: 100, tech: "x" }
  ];
  const live = core.renderLiveNotes(notes, STD, 0);
  const g = live.filter(n => n.pitch >= 60 && n.pitch <= 65);
  // 60 (case 5) + passages 61, 62 + 63 (case 8) + 65 (case 10)
  assert.deepStrictEqual(g.map(n => n.pitch), [60, 61, 62, 63, 65]);
  assert.strictEqual(g[0].duration, 0.5);
  assert.strictEqual(g[1].start_time, 0.5);
  assert.strictEqual(g[3].duration, 1);       // hammer : tenue jusqu'à la suivante
  assert.strictEqual(g[3].velocity, 70);      // arrivée du slide jouée legato
  assert.strictEqual(g[4].velocity, 70);      // note après le hammer jouée legato
  const low = live.filter(n => n.pitch === 40);
  assert.deepStrictEqual(low.map(n => [n.velocity, n.duration]), [[75, 0.5], [35, 0.125]]);
});

test("courbe de bend et vibrato, correspondance note jouée -> tab", () => {
  const b = { string: 3, fret: 7, start: 4, duration: 2, tech: "b", bend: 2, release: true };
  assert.strictEqual(core.bendAt(b, 0, 500), 0);
  assert.strictEqual(core.bendAt(b, 0.25, 500), 1);
  assert.strictEqual(core.bendAt(b, 0.75, 500), 2);
  assert.strictEqual(core.bendAt(b, 1.75, 500), 0);
  const v = { duration: 2, tech: "~" };
  assert.ok(Math.abs(core.bendAt(v, 1, 500)) <= 0.3);
  const notes = [b, { string: 3, fret: 7, start: 0, duration: 1 }];
  assert.strictEqual(core.matchNote(notes, 62, 4.01, STD, 0), b);
  assert.strictEqual(core.matchNote(notes, 62, 3, STD, 0), null);
  assert.ok(core.hasPitchBend(notes));
});

test("édition de la technique d'une note", () => {
  const n = [{ string: 2, fret: 3, start: 0, duration: 1 }];
  core.editTechnique(n, 2, 0, 6);
  assert.deepStrictEqual([n[0].tech, n[0].bend, n[0].release], ["b", 2, true]);
  assert.strictEqual(core.techniqueLabel(n[0]), "b1r");
  core.editTechnique(n, 2, 0, 0);
  assert.strictEqual(n[0].tech, undefined);
});

test("saisie rapide : accord ouvert, accord mobile, durée, duplication de mesure", () => {
  let n = [];
  assert.strictEqual(core.editChord(n, 0, 1, 0, 1, 6), null);           // Do
  assert.deepStrictEqual(n.map(x => x.string + ":" + x.fret).sort(), ["1:0", "2:1", "3:0", "4:2", "5:3"]);
  core.editChord(n, 0, 12, 5, 1, 6);                                     // Power corde 5 en case 5
  assert.deepStrictEqual(n.map(x => x.string + ":" + x.fret).sort(), ["3:7", "4:7", "5:5"]);
  assert.ok(core.editChord(n, 0, 13, 23, 1, 6));                         // trop haut : erreur
  assert.ok(core.editChord(n, 0, 1, 0, 1, 7));                           // 7 cordes : erreur
  core.editSetDuration(n, 5, 0, 2);
  assert.strictEqual(n.find(x => x.string === 5).duration, 2);
  n.push({ string: 1, fret: 3, start: 5, duration: 1 });                 // déjà dans la mesure 2
  n = core.duplicateBar(n, 0, 4);
  const bar2 = n.filter(x => x.start >= 4).map(x => x.string + ":" + x.fret + "@" + x.start).sort();
  assert.deepStrictEqual(bar2, ["3:7@4", "4:7@4", "5:5@4"]);
});

console.log("\n" + passed + " tests réussis");
