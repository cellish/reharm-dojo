// 入門 in C (QUEUE T124): while the 入門 tab shows a course, the song is shown in C (A minor for a minor
// song) whatever key was chosen, and the chosen key comes back when the tab is left.  node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
// The key menu is a plain object; drawing and sound are left out (setGeom, stop)
const mem = new Map();   // the chosen key is read back from storage, so the storage must keep it
const localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const ctx = vm.createContext({ console, localStorage, matchMedia: () => ({ matches: false }) });
vm.runInContext("var keySel = {value:'', disabled:false, title:''}; var $ = (q) => q === '#keySel' ? keySel : null, esc = s => String(s); var setGeom = () => {}, stop = () => {};", ctx);
for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
for (const f of ["songs", "music", "theory", "state", "guide"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
const run = code => { const v = vm.runInContext(code, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };

// Every course: [song, harmonize?, genre]
const courses = [];
for (const id of run("Object.keys(COURSES)")) for (const g of run(`Object.keys(COURSES.${id})`)) courses.push(g === "harm" ? [id, true, "basic"] : [id, false, g]);
// A key other than C and A for each song (stored as the player's choice)
const otherKey = (id) => run(`song=buildSong(${JSON.stringify(id)}); KEYS_NOW().map(k=>k[0]).find(n=>n==="E♭")`);
function open(id, harm, genre, tab) {
  run(`song=buildSong(${JSON.stringify(id)}); state.songId=${JSON.stringify(id)}; state.harm=${harm}; state.genre=${JSON.stringify(genre)};
    state.tab=${JSON.stringify(tab)}; state.chords=origUnits(); xp.name=null; applyKey(); null`);
}
const textsOf = (id, harm, genre) => run(`(${harm} ? COURSES.${id}.harm : COURSES.${id}.${genre}.tasks).flatMap(t => [t.say, t.why]).filter(Boolean)`);

for (const [id, harm, genre] of courses) {
  test(`${id} (${harm ? "harm" : genre}): 入門 shows the song in C / Am and gives the chosen key back`, () => {
    const other = otherKey(id);
    run(`store.set("rehamo:key:${id}", ${JSON.stringify(other)}); null`);
    open(id, harm, genre, "course");
    const minor = run("isMinor()");
    assert.equal(run("xp.name"), minor ? "A" : "C");
    assert.deepEqual(run("keySel"), { value: minor ? "A" : "C", disabled: true, title: "入門ではハ長調（短調の曲はイ短調）で説明します" });
    // The texts: every {n:…} and {c:…} sits in C (in A for the C-minor frame of a minor song), plainly spelled
    const shift = minor ? 9 : 0;
    for (const t of textsOf(id, harm, genre)) {
      const out = run(`sayText(${JSON.stringify(t)})`);
      assert.ok(!/[{}]|♭♭|♯♯|F♭|C♭|E♯|B♯|undefined|null/.test(out), `${id}: ${out}`);
      for (const [, x] of t.matchAll(/\{n:([^}]+)\}/g)) {
        const got = run(`droot(${JSON.stringify(x)})`);
        assert.equal(run(`rootPc(${JSON.stringify(got)})`), (run(`rootPc(${JSON.stringify(x)})`) + shift) % 12, `${id}: ${x} → ${got}`);
        if (!minor) assert.equal(got, x.replace(/b$/, "♭").replace("#", "♯"), `${id}: ${x}`);
      }
      if (!minor) for (const [, x] of t.matchAll(/\{c:([^}]+)\}/g))
        assert.equal(run(`sym(parseChord(${JSON.stringify(x)}))`), run(`(() => { const s = xp; xp = {name:"C", semis:0, steps:0, sig:0, alters:[0,0,0,0,0,0,0]}; const v = sym(parseChord(${JSON.stringify(x)})); xp = s; return v; })()`), `${id}: ${x}`);
    }
    // Leaving the tab brings back the chosen key, which was never overwritten
    run(`state.tab="rev"; applyKey(); null`);
    assert.equal(run("xp.name"), other);
    assert.equal(run("keySel.disabled"), false);
    assert.equal(run(`store.get("rehamo:key:${id}")`), other);
  });
}

test("without a course (a custom song, or the harmonize mode of a song without one) the chosen key stays", () => {
  const id = run(`Object.keys(SONGS).find(s => COURSES[s] && !COURSES[s].harm) || null`);
  if (!id) return;
  run(`store.set("rehamo:key:${id}", "E♭"); null`);
  open(id, true, "basic", "course");
  assert.equal(run("xp.name"), "E♭");
  assert.equal(run("keySel.disabled"), false);
});
