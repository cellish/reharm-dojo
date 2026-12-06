// Chord names follow the ⚙ choice of dim writing (D82, QUEUE T107):  node --test
// js/music.js is run with and without a stand-in for DojoUI.chordName. With none (or 'text') the names are the
// core's as before; with 'circle' only dim, dim7 and m7(♭5) change, and symText (what is copied out) never does.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
function load(dim) {
  const ctx = vm.createContext({ console });
  for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
  vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
  if (dim) vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/chordname.js", root), "utf8"), ctx, { filename: "chordname.js" });
  for (const f of ["songs", "music"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
  if (dim) vm.runInContext(`DojoUI.chordName.init({env:{localStorage:null, document:null}}); DojoUI.chordName.set({dim:${JSON.stringify(dim)}})`, ctx);
  // values are copied out of the vm, so arrays compare as plain arrays
  return (code) => JSON.parse(JSON.stringify(vm.runInContext(code, ctx)));
}
const ALL = `Q_IDS.flatMap(q => ["C","F#","Bb"].flatMap(r => [{root:r,q}, {root:r,q,bass:"E"}]))`;

test("既定(部品なし・文字)は今までと同じ文字列、丸印は dim・dim7・m7(♭5) だけが変わる", () => {
  const before = load(null)(`${ALL}.map(sym)`);
  assert.deepEqual(load("text")(`${ALL}.map(sym)`), before);
  const run = load("circle"), circ = run(`${ALL}.map(sym)`), text = run(`${ALL}.map(symText)`);
  assert.deepEqual(text, before);
  const qs = run(`${ALL}.map(c=>c.q)`);
  circ.forEach((s, i) => { if (!["dim", "dim7", "m7b5"].includes(qs[i])) assert.equal(s, before[i]); else assert.notEqual(s, before[i]); });
  assert.equal(run(`sym({root:"C",q:"dim7"})`), "C°7");
  assert.equal(run(`sym({root:"B",q:"m7b5",bass:"A"})`), "Bø7/A");
  assert.equal(run(`symText({root:"B",q:"m7b5"})`), "Bm7(♭5)");
});

// QUEUE T125: the ⚙'s maj7 writing (ui 0.10.0, core 0.16.0's majSuffix)
test("maj7 の書き方: M・△ では maj7・maj9・m(maj7) だけが変わり、symText(コピー)は変わらない", () => {
  const before = load(null)(`${ALL}.map(sym)`);
  for (const [maj, want] of [["M", { maj7: "CM7", maj9: "CM9", mM7: "CmM7" }], ["tri", { maj7: "C△7", maj9: "C△9", mM7: "Cm△7" }]]) {
    const run = load("text");
    run(`DojoUI.chordName.set({maj:${JSON.stringify(maj)}}), 0`);
    const now = run(`${ALL}.map(sym)`), qs = run(`${ALL}.map(c=>c.q)`);
    now.forEach((s, i) => { if (!(qs[i] in want)) assert.equal(s, before[i], s); else assert.notEqual(s, before[i], s); });
    for (const [q, name] of Object.entries(want)) assert.equal(run(`sym({root:"C",q:${JSON.stringify(q)}})`), name);
    assert.equal(run(`sym({root:"Bb",q:"maj7",bass:"D"})`), maj === "M" ? "B♭M7/D" : "B♭△7/D");
    assert.deepEqual(run(`${ALL}.map(symText)`), before);
  }
});
