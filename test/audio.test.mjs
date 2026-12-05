// Tests for the playback timbres (js/audio.js, QUEUE T111):  node --test
// js/audio.js is run in a vm with a stand-in for DojoAudio that records the parts it is given, so the
// setting each part gets (create, setMix, a timbre change) can be checked without an AudioContext.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);

function load(saved) {
  const mem = new Map(saved ? [["rehamo:timbre", JSON.stringify(saved)]] : []);
  const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  const made = [];
  const DojoAudio = { create(o) { const p = { parts: { ...o.parts }, calls: [], setPart(n, c) { this.calls.push([n, c]); this.parts[n] = c; } }; made.push(p); return p; } };
  const ctx = vm.createContext({ console, localStorage, window: { DojoAudio }, DojoAudio, setTimeout: () => 0 });
  ctx.window.localStorage = localStorage;
  for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js", "src/playback.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
  vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
  for (const f of ["songs", "music", "theory", "state", "playback", "audio"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
  const run = (code) => JSON.parse(JSON.stringify(vm.runInContext(code, ctx) ?? null));
  return { run, player: () => made[0], mem };
}
const programs = (parts) => Object.fromEntries(Object.entries(parts).map(([n, c]) => [n, c.synth || c.program]));

test("既定は3つのパートともピアノで、保存は書かない", () => {
  const a = load();
  assert.deepEqual(programs(a.player().parts), { mel: 0, chord: 0, bass: 0 });
  a.run("state.mix=30; setMix()");
  assert.deepEqual(programs(a.player().parts), { mel: 0, chord: 0, bass: 0 });
  assert.equal(a.mem.has("rehamo:timbre"), false);
});

test("setMix は選んだ音色を落とさない(T91 の不具合の再発を防ぐ)", () => {
  const a = load();
  a.run('setTimbre("mel","organ"); setTimbre("chord","epiano"); setTimbre("bass","wbass")');
  for (const mix of [0, 30, 50, 80, 100]) {
    a.player().calls.length = 0;
    a.run(`state.mix=${mix}; setMix()`);
    assert.deepEqual(programs(Object.fromEntries(a.player().calls)), { mel: "ha-organ", chord: 4, bass: 32 }, `mix ${mix}`);
  }
  // the volumes still follow the slider
  a.run("state.mix=100; setMix()");
  assert.equal(a.player().parts.mel.volume, 0);
});

test("選んだ音色は rehamo:timbre に保存され、読み込み直しても使われる", () => {
  const a = load();
  a.run('setTimbre("chord","organ")');
  assert.deepEqual(JSON.parse(a.mem.get("rehamo:timbre")), { mel: "piano", chord: "organ", bass: "piano" });
  const b = load({ mel: "epiano", chord: "organ", bass: "wbass" });
  assert.deepEqual(programs(b.player().parts), { mel: 4, chord: "ha-organ", bass: 32 });
});

test("知らない音色・パートに無い音色・壊れた保存はピアノにする", () => {
  assert.deepEqual(programs(load({ mel: "flute", chord: "wbass", bass: "organ" }).player().parts), { mel: 0, chord: 0, bass: 0 });
  assert.deepEqual(programs(load([1, 2]).player().parts), { mel: 0, chord: 0, bass: 0 });
  assert.deepEqual(programs(load("organ").player().parts), { mel: 0, chord: 0, bass: 0 });
  const a = load();
  a.run('setTimbre("bass","organ"); setTimbre("drums","piano")');
  assert.deepEqual(programs(a.player().parts), { mel: 0, chord: 0, bass: 0 });
  assert.equal(a.mem.has("rehamo:timbre"), false);
});

// 強弱を付ける (QUEUE T117): on keeps the strengths, off evens each part to its average; the organ is always even.
const NOTES = `[{beat:0,midi:72,dur:1,vel:1,part:"mel"},{beat:1,midi:74,dur:1,vel:.6,part:"mel"},
  {beat:0,midi:60,dur:1,vel:.9,part:"chord"},{beat:.5,midi:64,dur:.5,vel:.5,part:"chord"},
  {beat:0,midi:36,dur:1,vel:1,part:"bass"},{beat:1,midi:43,dur:1,vel:.8,part:"bass"}]`;
const vels = (a) => a.run(`evenVel(${NOTES}).map(n=>[n.part, Math.round(n.vel*1000)/1000])`);

test("強弱: 既定はオンで、ピアノなら強さはそのまま(保存は書かない)", () => {
  const a = load();
  assert.equal(a.run("state.dyn"), true);
  assert.deepEqual(vels(a), [["mel", 1], ["mel", 0.6], ["chord", 0.9], ["chord", 0.5], ["bass", 1], ["bass", 0.8]]);
  assert.equal(a.mem.has("rehamo:dyn"), false);
});

test("強弱: オフはパートごとにその平均の強さにそろえる(釣り合いを変えない)、保存は false だけ", () => {
  const a = load();
  a.run("setDyn(false)");
  assert.deepEqual(vels(a), [["mel", 0.8], ["mel", 0.8], ["chord", 0.7], ["chord", 0.7], ["bass", 0.9], ["bass", 0.9]]);
  assert.equal(a.mem.get("rehamo:dyn"), "false");
  a.run("setDyn(true)");
  assert.equal(a.mem.has("rehamo:dyn"), false);
});

test("強弱: オンでもオルガンのパートはそろえる", () => {
  const a = load();
  a.run('setTimbre("chord","organ")');
  assert.deepEqual(vels(a), [["mel", 1], ["mel", 0.6], ["chord", 0.7], ["chord", 0.7], ["bass", 1], ["bass", 0.8]]);
});
