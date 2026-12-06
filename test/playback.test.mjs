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

// The jazz bass walks (QUEUE D77, T97): the line the author chose on overview/experiments/rh-walk2/ ("C").
// test/fixtures/walk-c.json holds that page's bass for its songs (jazz, 100 bpm, original chords, home key); the blues
// was taken out with the song (QUEUE T123), the other four are as the page made them.
const walkFixture = JSON.parse(readFileSync(new URL("test/fixtures/walk-c.json", root), "utf8")).songs;
const loadHome = (id) => run(`state.harm=false; song=buildSong(${JSON.stringify(id)}); setKey(song.home||song.src||"C"); state.chords=origUnits(); null`);
const jazzBass = (o) => run(`rangeEvents(${o.from ?? 0},${o.to ?? "state.chords.length"},state.chords,${JSON.stringify(Object.assign({ bpm: 100, style: "jazz", melOn: true }, o.opts))})`);

test("the jazz walk is the one the author chose (the listening page's songs, note for note)", () => {
  let n = 0;
  for (const [id, w] of Object.entries(walkFixture)) {
    loadHome(id);
    const got = jazzBass({}).events.filter(e => e.part === "bass");
    assert.equal(got.length, w.bass.length, id);
    got.forEach((e, i) => {
      const [t, midi, dur, vel] = w.bass[i];
      assert.ok(Math.abs(e.t - t) < 1e-5 && e.midi === midi && Math.abs(e.dur - dur) < 1e-5 && Math.abs(e.vel - vel) < 1e-9, `${id} ${i}: ${JSON.stringify(e)} vs ${w.bass[i]}`);
    });
    n += got.length;
  }
  assert.ok(n > 250, `notes ${n}`);
});

test("the walk is made for the whole song: every range, start, tempo and melody switch plays the same notes", () => {
  for (const id of run("Object.keys(SONGS)")) {
    loadHome(id);
    const len = run("state.chords.length"), all = jazzBass({});
    const beats = (r, bpm = 100) => r.events.filter(e => e.part === "bass").map(e => [Math.round((r.b0 + e.t * bpm / 60) * 1e6) / 1e6 + 0, e.midi, Math.round(e.dur * bpm / 60 * 1e6) / 1e6]);
    const whole = beats(all);
    const inRange = (r) => whole.filter(([b]) => b >= r.b0 - 1e-6 && b < r.b1 - 1e-6);
    for (const [from, to, startBeat] of [[2, 5], [Math.floor(len / 2), len], [0, len, 1.5], [3, len, run(`state.chords[3].s+1`)]]) {
      if (to > len || from >= to) continue;
      const r = jazzBass({ from, to, opts: startBeat === undefined ? {} : { startBeat } });
      assert.deepEqual(beats(r), inRange(r), `${id} cells ${from}-${to} from ${startBeat}`);
    }
    assert.deepEqual(beats(jazzBass({ opts: { bpm: 160, melOn: false } }), 160), whole, `${id}: another tempo, no melody`);
    // no bass in the pickup; the last chord holds its root to the end
    assert.ok(whole.every(([b]) => b >= 0), `${id}: bass in the pickup`);
    const last = run("state.chords.filter(u => u.root).pop()"), end = whole[whole.length - 1];
    assert.ok(Math.abs(end[0] - Math.ceil(last.s - 1e-6)) < 1e-6 && Math.abs(end[0] + end[2] - (last.s + last.l)) < 1e-6, `${id}: ends on a held root`);
  }
});

test("the walk keeps its rules over every song and key (heads on the root, steps and small leaps)", () => {
  let notes = 0, heads = 0, leaps = 0, reps = 0, tris = 0;
  for (const id of run("Object.keys(SONGS)")) for (const key of ["C", "E♭", "F#", "A"]) {
    load(id, key, 100);
    const cells = run("state.chords.filter(u => u.root).map(u => ({s:u.s, l:u.l, pc: mod(rootPc(u.bass||u.root)+xp.semis)}))");
    const bass = run(`rangeEvents(0,state.chords.length,state.chords,{bpm:100,style:"jazz",melOn:false}).events`).filter(e => e.part === "bass");
    bass.forEach((e, i) => {
      notes++;
      const beat = run("state.chords[0].s-song.pk") + e.t / 0.6;
      const c = cells.find(x => beat >= x.s - 1e-6 && beat < x.s + x.l - 1e-6);
      assert.ok(e.midi >= 35 && e.midi <= 53, `${id} ${key}: ${e.midi} out of B1..F3`);
      if (c && Math.abs(beat - Math.ceil(c.s - 1e-6)) < 1e-6) { heads++; assert.equal(e.midi % 12, c.pc, `${id} ${key}: beat ${beat} is not the root`); }
      if (i) { const d = Math.abs(e.midi - bass[i - 1].midi); if (d > 9) leaps++; if (d === 0) reps++; if (d === 6) tris++; }
    });
  }
  // soft rules: rare, not never (the line weighs them against each other)
  assert.ok(notes > 2000 && heads > 800, `notes ${notes}, heads ${heads}`);
  assert.ok(leaps === 0, `leaps above a 6th: ${leaps}`);
  assert.ok(reps / notes < 0.01 && tris / notes < 0.01, `repeats ${reps}, tritones ${tris} of ${notes}`);
});

test("in 3/4 the jazz bass walks three beats a bar", () => {
  const id = run("Object.keys(SONGS).find(id => buildSong(id).bpb === 3)");
  load(id, "C", 100);
  run(`state.chords=[{s:0,l:3,root:"D",q:"m7"},{s:3,l:3,root:"G",q:"7"},{s:6,l:3,root:"C",q:"maj7"}]; null`);
  const bass = events(0, 3, { bpm: 100, style: "jazz", melOn: false, startBeat: 0 }).filter(e => e.part === "bass");
  assert.deepEqual(bass.map(e => Math.round(e.t / 0.6)), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([bass[0], bass[3], bass[6]].map(e => e.midi % 12), [2, 7, 0]);
  assert.ok(Math.abs(bass[6].dur - 3 * 0.6) < 1e-9, "the last chord holds its root");
});

// ---------- The song's ending (QUEUE D78, T98) ----------
const lastStart = (r) => { const u = run("state.chords[state.chords.length-1]"); return (u.s - r.b0) * 60 / 100; };

test("played once, the song's last chord is struck once, full and held to its end, in every style", () => {
  for (const id of run("Object.keys(SONGS)")) for (const style of run("[...STYLES]")) {
    load(id, "C", 100);
    const plainR = run(`rangeEvents(0,state.chords.length,state.chords,{bpm:100,style:"${style}",melOn:true})`);
    const r = run(`rangeEvents(0,state.chords.length,state.chords,{bpm:100,style:"${style}",melOn:true,ending:true})`);
    const ts = lastStart(r), te = (r.b1 - r.b0) * 0.6, at = `${id} ${style}`;
    const before = (l) => l.filter((e) => e.t < ts - 0.01 && !(e.part === "mel" && e.t + e.dur > ts - 0.01));
    assert.deepEqual(before(r.events), before(plainR.events), `${at}: notes before the last chord changed`);
    const end = r.events.filter((e) => e.t >= ts - 0.01);
    assert.ok(end.every((e) => e.t <= ts + 0.08), `${at}: a hit after the first`);
    for (const e of end) assert.ok(Math.abs(e.t + e.dur - te) < 1e-6, `${at}: ${e.part} ${e.midi} not held to the end`);
    const chord = end.filter((e) => e.part === "chord");
    assert.equal(chord.length, 4, `${at}: the last chord has ${chord.length} notes`);
    assert.ok(chord.every((e) => e.vel === 1), `${at}: the last chord is not stronger`);
    assert.equal(end.filter((e) => e.part === "bass").length, 1, `${at}: one bass note`);
    const mel = r.events.filter((e) => e.part === "mel").at(-1);
    assert.ok(Math.abs(mel.t + mel.dur - te) < 1e-6, `${at}: the melody's last note is not held`);
  }
});

test("the last chord's full voicing goes up from its 3rd (C → E3 G3 C4 E4, Am → C3 E3 A3 C4)", () => {
  load("twinkle", "C", 100);
  assert.deepEqual(run(`fullVoicing({root:"C", q:""})`), [52, 55, 60, 64]);
  assert.deepEqual(run(`fullVoicing({root:"A", q:"m"})`), [48, 52, 57, 60]);
  const g7 = run(`fullVoicing({root:"G", q:"7"})`);
  assert.equal(g7.length, 4); assert.ok(g7.some((m) => m % 12 === 7), "the root is among them");
});

test("the ending is left out of repeats, ranges that stop earlier, and plays begun inside the last chord", () => {
  load("saints", "C", 100);
  const n = run("state.chords.length"), u = run("state.chords[state.chords.length-1]");
  const same = (a, b) => assert.deepEqual(a, b);
  same(events(0, n - 1, { bpm: 100, style: "jpop", melOn: true, ending: true }), events(0, n - 1, { bpm: 100, style: "jpop", melOn: true }));
  const mid = { bpm: 100, style: "jpop", melOn: true, startBeat: u.s + 1 };
  same(events(n - 1, n, Object.assign({ ending: true }, mid)), events(n - 1, n, mid));
});
