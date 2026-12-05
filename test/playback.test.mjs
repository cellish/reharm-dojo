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

test("every style plays what the oscillator version played (melody and bass exactly; the chords' hits)", () => {
  // The recording predates two changes of the author's (2026-12-05): the chords are rootless over a bass, and
  // they never double a bass note's pitch. So the melody and the bass must be the same note for note, and each
  // chord hit must start at the same time with the same strength and length, its notes being pitch classes the
  // recorded chord had (fewer of them: the root is left out).
  const styles = new Set();
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0);
  // chord notes in hits: a hit is the notes of one strength started within 0.1 s of its first note
  const hits = (list) => {
    const out = [];
    for (const n of list.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
      const h = out[out.length - 1];
      if (h && h.vel === n[4] && n[0] - h.t < 0.1) h.notes.push(n);
      else out.push({ t: n[0], vel: n[4], dur: n[2], notes: [n] });
    }
    return out;
  };
  for (const c of golden) {
    load(c.id, c.key, c.bpm); styles.add(c.style);
    const ev = events(c.from, c.to, { bpm: c.bpm, style: c.style, melOn: true, startBeat: c.startBeat ?? undefined });
    const label = `${c.id} ${c.key} ${c.style} cells ${c.from}-${c.to}`;
    const old = c.events.map(([t, midi, dur, part, vel]) => [t, midi, dur, part, Math.min(1, vel)]);
    const got = ev.map(e => [e.t, e.midi, e.dur, e.part, e.vel]);
    const same = (g, w) => Math.abs(g[0] - w[0]) < 2e-6 && g[1] === w[1] && Math.abs(g[2] - w[2]) < 2e-6 && g[3] === w[3] && Math.abs(w[4] - g[4]) < 2e-3;
    for (const part of ["mel", "bass"]) {
      const w = old.filter(e => e[3] === part).sort(cmp), g = got.filter(e => e[3] === part).sort(cmp);
      assert.equal(g.length, w.length, `${label}: ${part} notes`);
      g.forEach((x, i) => assert.ok(same(x, w[i]), `${label}: ${part} ${i}: new ${JSON.stringify(x)} old ${JSON.stringify(w[i])}`));
    }
    const wh = hits(old.filter(e => e[3] === "chord")), gh = hits(got.filter(e => e[3] === "chord"));
    assert.equal(gh.length, wh.length, `${label}: chord hits`);
    gh.forEach((h, i) => {
      const w = wh[i], pcs = new Set(w.notes.map(n => n[1] % 12));
      assert.ok(Math.abs(h.t - w.t) < 2e-6 && Math.abs(h.vel - w.vel) < 2e-3 && Math.abs(h.dur - w.dur) < 2e-6, `${label}: chord hit ${i}: new ${JSON.stringify(h)} old ${JSON.stringify(w)}`);
      assert.ok(h.notes.length <= w.notes.length && h.notes.every(n => pcs.has(n[1] % 12)), `${label}: chord hit ${i} pitches ${h.notes.map(n => n[1])} vs ${w.notes.map(n => n[1])}`);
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

// Over a bass the chords are rootless; a slash chord keeps its root (the bass plays the other note). QUEUE T91.
test("the chords leave the root to the bass, except over a slash bass", () => {
  let cells = 0, slash = 0;
  for (const id of run("Object.keys(SONGS)")) for (const key of ["C", "F#"]) {
    load(id, key, 100);
    const vs = run(`(() => { let p = null; return state.chords.filter(u => u.root).map(u => { const v = voicing(u, p); p = v.ups; return { r: mod(rootPc(u.root) + xp.semis), sl: !!(u.bass && rootPc(u.bass) !== rootPc(u.root)), ups: v.ups }; }); })()`);
    for (const v of vs) {
      cells++;
      if (v.sl) { slash++; assert.ok(v.ups.some(m => m % 12 === v.r), `${id} ${key}: a slash chord keeps its root`); }
      else assert.ok(!v.ups.some(m => m % 12 === v.r), `${id} ${key}: root ${v.r} in ${v.ups}`);
    }
  }
  assert.ok(cells > 400 && slash > 0, `cells ${cells}, slash ${slash}`);
  // and a chord without a bass keeps it
  load("twinkle", "C", 100);
  assert.ok(run(`voicing({root:"C", q:""}, null, false).ups.some(m => m % 12 === 0)`));
});

test("the jazz bass is two-beat: the root on 1 and the chord's own 5th on 3 (the walk was dropped, 2026-12-05)", () => {
  load("twinkle", "C", 100);
  const cells = [["B", "dim7"], ["C#", "dim"], ["F#", "m7b5"], ["D", "m7"], ["G", "7"], ["E", "aug"], ["G", "7", "B"], ["F", "7sus4"]]
    .map(([root, q, bass], k) => Object.assign({ s: k * 4, l: 4, root, q }, bass ? { bass } : {}));
  cells.push({ s: 32, l: 2, root: "C", q: "maj7" }, { s: 34, l: 2, root: "A", q: "m7" });
  run(`state.chords=${JSON.stringify(cells)}; null`);
  const bass = events(0, cells.length, { bpm: 100, style: "jazz", melOn: false }).filter(e => e.part === "bass");
  const spb = 0.6, pc = m => ((m % 12) + 12) % 12;
  // two notes per whole-bar cell (beats 1 and 3, half notes), one per 2-beat cell
  assert.deepEqual(bass.map(e => Math.round(e.t / spb)), [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34]);
  assert.ok(bass.every(e => e.dur > 1.8 * spb - 1e-6 || Math.round(e.t / spb) >= 32));
  // the 5ths: B dim7 F, C# dim G, F# m7b5 C, D m7 A, G7 D, E aug C, G7/B D (from the root, not from B), F7sus4 C
  assert.deepEqual(bass.filter((e, i) => i % 2 === 1 && i < 16).map(e => pc(e.midi)), [5, 7, 0, 9, 2, 0, 2, 0]);
  assert.equal(pc(bass[12].midi), 11, "a slash chord starts on its bass");
  assert.ok(bass.every(e => e.midi >= 40 && e.midi <= 51), "in the bass's octave E2..E♭3");
});

test("in 3/4 the jazz bass holds the root through the bar", () => {
  const id = run("Object.keys(SONGS).find(id => buildSong(id).bpb === 3)");
  load(id, "C", 100);
  run(`state.chords=[{s:0,l:3,root:"D",q:"m7"},{s:3,l:3,root:"G",q:"7"}]; null`);
  const bass = events(0, 2, { bpm: 100, style: "jazz", melOn: false, startBeat: 0 }).filter(e => e.part === "bass");
  assert.deepEqual(bass.map(e => [Math.round(e.t / 0.6), e.midi % 12]), [[0, 2], [3, 7]]);
});
