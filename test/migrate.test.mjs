// The user's songs typed before core 0.6.0: a bare "dim" meant dim7 then, and is the diminished triad now (D01).
// Reading the saved songs rewrites that "dim" to "dim7" once, in the same key (rehamo:songs):  node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
function app(saved) {
  const mem = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)]));
  const localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const ctx = vm.createContext({ console, localStorage });
  // state.js saves through the shared DojoUI.createValue (QUEUE T70)
  vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
  for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
  for (const f of ["songs", "music", "theory", "state"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
  const run = code => { const v = vm.runInContext(code, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  return { run, saved: k => JSON.parse(mem.get(k)) };
}
// a song as the song editor of an older version saved it (no chordsV)
const old = {
  id: "uold", name: "古い曲", bpb: 4, slot: 4, mode: "major", src: "C", origKey: "C", pickup: "",
  bars: ["C4:4", "D4:4", "E4:4", "F4:4"],
  chords: "C Cdim | C#dim/E Bbdim7 | Dm7 - | Cdim9x Gdim",
  raw: { melody: "C4:4 | D4:4 | E4:4 | F4:4", chords: "C Cdim |\nC#dim/E Bbdim7 | Dm7 - | Cdim9x Gdim", pickup: "", phrases: "" },
};
// the same chords saved by this version: its "dim" is the triad on purpose
const fresh = { ...old, id: "unew", name: "新しい曲", chordsV: 2, chords: "C Cdim | D | E | F", raw: { ...old.raw, chords: "C Cdim | D - | E - | F -" } };

test("a bare dim of an older song becomes dim7 once, in the input text and the chords; dim7 and other words stay", () => {
  const A = app({ "rehamo:songs": [old, fresh], "rehamo:uold": [{ s: 0, l: 4, root: "C", q: "dim7" }] });
  assert.equal(A.run("migrateCustomSongs()"), 1);
  const [o, n] = A.saved("rehamo:songs");
  assert.equal(o.chords, "C Cdim7 | C#dim7/E Bbdim7 | Dm7 - | Cdim9x Gdim7");
  assert.equal(o.raw.chords, "C Cdim7 |\nC#dim7/E Bbdim7 | Dm7 - | Cdim9x Gdim7");
  assert.equal(o.chordsV, 2);
  assert.deepEqual({ ...o, chords: old.chords, raw: old.raw, chordsV: undefined }, { ...old, chordsV: undefined });
  assert.deepEqual(n, fresh);                                                            // already this version's
  assert.deepEqual(A.saved("rehamo:uold"), [{ s: 0, l: 4, root: "C", q: "dim7" }]);     // per-song saves hold ids: untouched
  assert.equal(A.run("migrateCustomSongs()"), 0);                                        // only once
});

test("after the migration the older song reads its dim as dim7, and a new song's dim is the triad", () => {
  const A = app({ "rehamo:songs": [{ ...old, chords: "C Cdim | C#dim/E Bbdim7 | Dm7 | F Gdim" }, fresh] });
  A.run("migrateCustomSongs(); store.get('rehamo:songs').forEach(d=>{ SONGS[d.id]={...d, custom:true}; }); null");
  const q = id => A.run(`buildSong(${JSON.stringify(id)}).orig.map(c=>c.q)`);
  assert.deepEqual(q("uold"), ["", "dim7", "dim7", "dim7", "m7", "", "dim7"]);
  assert.deepEqual(q("unew"), ["", "dim", "", "", ""]);
  assert.deepEqual(A.run(`Object.keys(Q.dim.ct).map(Number)`), [0, 3, 6]);
  assert.equal(A.run(`sym(parseChord("C#dim"))`), "C♯dim");
  assert.equal(A.run(`sym(parseChord("C°"))`), "Cdim");
});

test("no saved songs, or something else in the key, is left alone", () => {
  assert.equal(app({}).run("migrateCustomSongs()"), 0);
  const A = app({ "rehamo:songs": { not: "a list" } });
  assert.equal(A.run("migrateCustomSongs()"), 0);
  assert.deepEqual(A.saved("rehamo:songs"), { not: "a list" });
});
