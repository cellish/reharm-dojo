// How the move to the shared playback clock (QUEUE T91) changes when RH's notes are scheduled. The notes
// themselves are compared by tools/playback-compare.mjs; this only looks at the times handed to the player.
//   node tools/clock-timing.mjs
// Before T91 (js/audio.js playRange): the whole pass was scheduled at t0 = now + 0.06; when repeating, a 100 ms
// timer noticed the end beat, stopped everything (player.stop(): notes still ringing were released) and
// scheduled the next pass at that tick + 0.06. Now: the clock (vendor/dojo-shared/audio/src/clock.js) is run
// here on a fake player and fake time, with the same source function as playRange. The old timer started with
// the pass, so its ticks fall at fixed points after t0: the gap depends on the pass length (the tempo); real
// browsers add their timer jitter on top.
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const ctx = vm.createContext({ console });
for (const f of ["core/src/pitch.js", "core/src/chord.js", "core/data/chord-qualities.js", "core/src/playback.js", "ui/src/store.js", "audio/src/clock.js"]) vm.runInContext(read(`vendor/dojo-shared/${f}`), ctx, { filename: f });
for (const f of ["songs", "music", "theory", "state", "playback"]) vm.runInContext(read(`js/${f}.js`), ctx, { filename: f + ".js" });
const run = (code) => vm.runInContext(code, ctx);

const START = 5, PASSES = 3;
for (const BPM of [88, 100, 120]) {
let maxFirst = 0, cases = 0, gaps = [], cut = 0, notesAtSeams = 0;
for (const id of run("Object.keys(SONGS)")) for (const style of run("[...STYLES]")) {
  run(`song=buildSong("${id}"); state.harm=false; setKey("C"); state.chords=origUnits(); null`);
  const r = run(`rangeEvents(0,state.chords.length,state.chords,{bpm:${BPM},style:"${style}",melOn:true})`);
  const spb = 60 / BPM, passLen = (r.b1 - r.b0) * spb;
  const notes = run(`rangeBeats(rangeEvents(0,state.chords.length,state.chords,{bpm:${BPM},style:"${style}",melOn:true}),${BPM})`);
  // the new way: the clock on a fake player, ticked every 25 ms, repeating
  const got = [];
  const fake = { now: () => t, latency: () => 0, schedule(ev, at) { ev.forEach((e) => got.push(at + e.t)); }, stop() {} };
  let t = START, tick = null;
  const clk = ctx.DojoAudio.createClock(fake, { bpm: BPM, end: r.b1, loop: { start: r.b0, end: r.b1 },
    source: (w) => notes.filter((n) => n.beat >= w.from - 1e-9 && n.beat < w.to - 1e-9),
    timers: { setInterval: (f) => { tick = f; return 1; }, clearInterval: () => {} } });
  clk.start(r.b0);
  for (; t < START + 0.06 + PASSES * passLen - 0.3; t += 0.025) tick();
  got.sort((a, b) => a - b);
  // the old way: pass k starts at the first 100 ms tick at or after the end of pass k-1, plus 0.06
  let t0 = START + 0.06;
  const want = [];
  for (let k = 0; k < PASSES; k++) {
    if (k > 0) {
      const seam = t0 + passLen;
      const tickAt = START + Math.ceil((seam - START) / 0.1 - 1e-9) * 0.1;
      const next = tickAt + 0.06;
      gaps.push(next - seam);
      // notes of the pass before still ringing at the tick were released by player.stop()
      cut += r.events.filter((e) => t0 + e.t + e.dur > tickAt).length;
      notesAtSeams += r.events.length;
      t0 = next;
    }
    r.events.forEach((e) => want.push({ k, t: t0 + e.t }));
  }
  // pass 0: same times; later passes: the clock's are exact multiples of the pass length
  const first = r.events.map((e) => START + 0.06 + e.t).sort((a, b) => a - b);
  first.forEach((x, i) => { maxFirst = Math.max(maxFirst, Math.abs(got[i] - x)); });
  for (let k = 1; k < PASSES && (k + 1) * first.length <= got.length; k++) {
    first.forEach((x, i) => { const d = Math.abs(got[k * first.length + i] - (x + k * passLen)); if (d > 1e-6) throw new Error(`${id} ${style} pass ${k}: off by ${d}`); });
  }
  cases++;
}
gaps.sort((a, b) => a - b);
const ms = (x) => (x * 1000).toFixed(0);
console.log(`--- ${BPM} bpm: ${cases} songs x styles, ${PASSES} passes each`);
console.log(`pass 0: the clock schedules at the same times as before (largest difference ${(maxFirst * 1e9).toFixed(3)} ns)`);
console.log(`repeats with the clock: each pass starts exactly one pass length after the one before (no gap)`);
console.log(`repeats before T91: a gap of ${ms(gaps[0])}–${ms(gaps[gaps.length - 1])} ms at each seam (median ${ms(gaps[gaps.length >> 1])} ms), and ${cut} of ${notesAtSeams} notes of the ending passes were still ringing when player.stop() released them`);
}
