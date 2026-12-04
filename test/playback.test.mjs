// Tests for the note lists the player is given (js/playback.js):  node --test
// test/fixtures/playback-golden.json holds what the oscillator version (js/audio.js before T56) asked tone() for,
// made by running that code: every style × songs in 4/4 and 3/4, a key shift, whole and partial ranges.
// The new lists must have the same times, pitches, lengths, parts and strengths.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const ctx = vm.createContext({ console });
for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js", "src/playback.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
// state.js saves through the shared DojoUI.createValue (QUEUE T70)
vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
for (const f of ["songs", "music", "theory", "state", "playback"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
const run = code => { const v = vm.runInContext(code, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
const golden = JSON.parse(readFileSync(new URL("test/fixtures/playback-golden.json", root), "utf8")).cases;
const load = (id, key, bpm) => run(`song=buildSong(${JSON.stringify(id)}); state.songId=${JSON.stringify(id)}; state.harm=false; setKey(${JSON.stringify(key)}); state.chords=origUnits(); state.bpm=${bpm}; null`);
const events = (from, to, o) => run(`rangeEvents(${from},${to},state.chords,${JSON.stringify(o)}).events`);

test("every style plays what the oscillator version played (times, pitches, lengths, parts, strengths)", () => {
  const styles = new Set();
  for (const c of golden) {
    load(c.id, c.key, c.bpm); styles.add(c.style);
    const ev = events(c.from, c.to, { bpm: c.bpm, style: c.style, melOn: true, startBeat: c.startBeat ?? undefined });
    const label = `${c.id} ${c.key} ${c.style} cells ${c.from}-${c.to}`;
    // same-time notes may come in another order, so both sides are sorted the same way
    const key = e => [e[0], e[1], e[3]];
    const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0);
    // the recording predates apartFromBass (2026-12-05): it goes through the same rule before comparing
    const old = run(`apartFromBass(${JSON.stringify(c.events.map(([t, midi, dur, part, vel]) => ({ t, midi, dur, part, vel: Math.min(1, vel) })))})`);
    const want = old.map(e => [e.t, e.midi, e.dur, e.part, e.vel]).sort(cmp), got = ev.map(e => [e.t, e.midi, e.dur, e.part, e.vel]).sort(cmp);
    assert.equal(ev.length, want.length, label + ": number of notes");
    got.forEach((g, i) => {
      const w = want[i];
      assert.ok(Math.abs(g[0] - w[0]) < 2e-6 && g[1] === w[1] && Math.abs(g[2] - w[2]) < 2e-6 && g[3] === w[3] && Math.abs(Math.min(1, w[4]) - g[4]) < 2e-3,
        `${label}: note ${i}: new ${JSON.stringify(g)} old ${JSON.stringify(w)}`);
    });
  }
  assert.equal(styles.size, 7, "all seven styles are covered");
});

test("a pickup starts the playback before beat 0; a later start drops the earlier notes", () => {
  load("happy", "G", 100);
  const all = run(`rangeEvents(0,state.chords.length,state.chords,{bpm:100,style:"plain",melOn:true})`);
  assert.ok(all.b0 < 0, "the pickup comes first");
  assert.ok(Math.abs(all.events[0].t) < 1e-9 && all.events.every(e => e.t >= 0));
  const half = run(`rangeEvents(4,state.chords.length,state.chords,{bpm:100,style:"plain",melOn:true,startBeat:state.chords[4].s})`);
  assert.ok(half.events.length < all.events.length && half.events[0].t === 0);
});

test("the melody can be left out, and notes are in time order with strengths in 0..1", () => {
  load("tea", "A♭", 120);
  const ev = events(0, run("state.chords.length"), { bpm: 120, style: "jazz", melOn: false });
  assert.ok(ev.length > 0 && ev.every(e => e.part !== "mel"));
  assert.ok(ev.every((e, i) => i === 0 || ev[i - 1].t <= e.t));
  assert.ok(ev.every(e => e.vel > 0 && e.vel <= 1 && e.dur > 0));
});

test("every part and style is known to the player", () => {
  load("twinkle", "C", 88);
  for (const st of run("[...STYLES]")) {
    const ev = events(0, 4, { bpm: 88, style: st, melOn: true });
    assert.ok(new Set(ev.map(e => e.part)).size === 3, st + ": melody, chords and bass");
  }
});

// The playback clock stops handing notes over at the range's end (b1), so every note must start before it;
// and the beats rangeBeats gives must come back to rangeEvents' seconds (QUEUE T91).
test("every note starts before the range's end, and rangeBeats keeps the times", () => {
  let n = 0;
  for (const id of run("Object.keys(SONGS)")) for (const style of run("[...STYLES]")) for (const startBeat of [undefined, 1.5]) {
    load(id, "C", 100);
    const len = run("state.chords.length");
    const o = JSON.stringify({ bpm: 100, style, melOn: true, startBeat });
    const r = run(`rangeEvents(0,${len},state.chords,${o})`), b = run(`rangeBeats(rangeEvents(0,${len},state.chords,${o}), 100)`);
    assert.equal(b.length, r.events.length);
    r.events.forEach((e, i) => {
      assert.ok(b[i].beat < r.b1 - 1e-9, `${id} ${style}: a note at beat ${b[i].beat} >= end ${r.b1}`);
      assert.ok(Math.abs((b[i].beat - r.b0) * 60 / 100 - e.t) < 1e-9);
      assert.deepEqual([b[i].dur, b[i].midi, b[i].vel, b[i].part], [e.dur, e.midi, e.vel, e.part]);
    });
    n += b.length;
  }
  assert.ok(n > 20000, `notes ${n}`);
});

// The chords never sound a bass note's pitch at the same time (all parts are a piano; QUEUE T91, the author).
test("no chord note doubles a sounding bass note; the moved notes are an octave up", () => {
  let total = 0;
  for (const id of run("Object.keys(SONGS)")) for (const key of ["C", "Eb", "G", "Bb"]) for (const style of run("[...STYLES]")) {
    load(id, key, 100);
    const ev = events(0, run("state.chords.length"), { bpm: 100, style, melOn: false });
    const bass = ev.filter(e => e.part === "bass");
    for (const c of ev.filter(e => e.part === "chord")) {
      total++;
      assert.ok(!bass.some(b => b.midi === c.midi && c.t < b.t + b.dur - 1e-9 && b.t < c.t + c.dur - 1e-9), `${id} ${key} ${style}: ${c.midi} at ${c.t}`);
    }
  }
  assert.ok(total > 10000, `chord notes ${total}`);
  // a chord whose octave is already there loses the doubled note instead
  const out = run(`apartFromBass([{t:0,midi:48,dur:1,part:"bass",vel:1},{t:0,midi:48,dur:1,part:"chord",vel:.9},{t:.01,midi:52,dur:1,part:"chord",vel:.9},{t:.02,midi:60,dur:1,part:"chord",vel:.9}])`);
  assert.deepEqual(out.map(e => [e.part, e.midi]), [["bass", 48], ["chord", 52], ["chord", 60]]);
  const up = run(`apartFromBass([{t:0,midi:50,dur:1,part:"bass",vel:1},{t:0,midi:50,dur:1,part:"chord",vel:.9},{t:.01,midi:53,dur:1,part:"chord",vel:.9}])`);
  assert.deepEqual(up.map(e => e.midi), [50, 62, 53]);
});
