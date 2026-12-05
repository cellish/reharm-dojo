// Compares the note lists of two versions of js/playback.js (QUEUE T91: moving cellEvents to the shared
// accompaniment patterns must not change a note).
//   node tools/playback-compare.mjs                  # the working tree against git HEAD
//   node tools/playback-compare.mjs --base <rev>     # … against another revision
//   node tools/playback-compare.mjs --mutate         # break one pattern value: the comparison must fail
//   node tools/playback-compare.mjs --through apartFromBass   # pass the base's notes through a function of the
//                                                    # working tree first (an intended change: only it may differ)
//   node tools/playback-compare.mjs --except jazz    # leave styles out (an intended change of those styles)
//   node tools/playback-compare.mjs --ending         # play the working tree once (ending:true, QUEUE D78): only
//                                                    # the notes of the song's last chord may differ
// Cases: every song × the seven styles × 2 keys, the whole song, from the middle of a chord, cells 2..4,
// a set of odd cells (short, split, empty, dim7, slash, sus4, aug) and whole-bar cells of dim7, dim, m7b5, m7, 7,
// m6, mM7 and m9, in 4/4 and 3/4. Melody on.
// Notes are compared in the order (part, t, midi, dur): times and lengths within 2e-6 s, strengths 1e-3.
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const root = new URL("../", import.meta.url);
const args = process.argv.slice(2);
const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "HEAD";
const mutate = args.includes("--mutate");
const through = args.includes("--through") ? args[args.indexOf("--through") + 1] : null;
const ending = args.includes("--ending");
const except = new Set(args.includes("--except") ? args[args.indexOf("--except") + 1].split(",") : []);
const read = (f) => readFileSync(new URL(f, root), "utf8");

function load(playbackSrc) {
  const ctx = vm.createContext({ console });
  for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js", "src/playback.js"]) vm.runInContext(read(`vendor/dojo-shared/core/${f}`), ctx, { filename: f });
  vm.runInContext(read("vendor/dojo-shared/ui/src/store.js"), ctx, { filename: "store.js" });
  for (const f of ["songs", "music", "theory", "state"]) vm.runInContext(read(`js/${f}.js`), ctx, { filename: f + ".js" });
  vm.runInContext(playbackSrc, ctx, { filename: "playback.js" });
  return (code) => { const v = vm.runInContext(code, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
}
const before = load(execFileSync("git", ["show", `${base}:js/playback.js`], { cwd: new URL(".", root), encoding: "utf8" }));
const after = load(read("js/playback.js"));
if (mutate) after("RH_PATTERNS.bossa[4].bass[1][1] = 0.5; null");

function compare(want, got) {
  const key = (n) => [n.part, Math.round(n.t * 1e4), n.midi, Math.round(n.dur * 1e4)];
  const sort = (l) => l.slice().sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; });
  const a = sort(want), b = sort(got);
  if (a.length !== b.length) return `count ${a.length} != ${b.length}`;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x.part !== y.part || x.midi !== y.midi || Math.abs(x.t - y.t) > 2e-6 || Math.abs(x.dur - y.dur) > 2e-6 || Math.abs(x.vel - y.vel) > 1e-3) return `note ${i}: want ${JSON.stringify(x)} got ${JSON.stringify(y)}`;
  }
  return null;
}

const styles = before("[...STYLES]").filter((st) => !except.has(st));
let cases = 0, notes = 0, bad = 0, endCases = 0; const unchanged = [];
function check(label, from, to, extra = "") {
  for (const style of styles) {
    const o = `{bpm:100,style:"${style}",melOn:true${extra}}`;
    const code = `rangeEvents(${from},${to},state.chords,${o}).events`;
    let want = before(code); let got = after(ending ? code.replace("melOn:true", "melOn:true,ending:true") : code);
    if (through) want = after(`${through}(${JSON.stringify(want)})`);
    if (ending) {
      // the last chord's start in seconds (a whole range reaching it), and what starts before it must not change
      const ts = after(`(()=>{const r=rangeEvents(${from},${to},state.chords,${o}), u=state.chords[state.chords.length-1];
        return ${to}===state.chords.length && u.root && u.s>=r.b0-1e-6 ? beatTime(u.s,r.b0,60/100,0,${style === "jazz"}) : null})()`) ?? Infinity;
      const ended = (l) => l.filter((n) => n.t >= ts - 0.01 || (n.part === "mel" && n.t + n.dur > ts - 0.01));
      if (ts !== Infinity) { endCases++; if (!compare(ended(want), ended(got))) unchanged.push(`${label} ${style}`); }
      want = want.filter((n) => !ended([n]).length); got = got.filter((n) => !ended([n]).length);
    }
    cases++; notes += want.length;
    const d = compare(want, got);
    if (d && bad++ < 5) console.log("DIFF", label, style, d);
  }
}
const setup = (run, code) => run(code);
for (const id of before("Object.keys(SONGS)")) {
  for (const key of ["C", "Eb"]) {
    const code = `state.harm=false; song=buildSong("${id}"); setKey("${key}"); state.chords=origUnits(); null`;
    setup(before, code); setup(after, code);
    const n = before("state.chords.length");
    check(`${id} ${key}`, 0, n);
    check(`${id} ${key} from the middle of a chord`, 0, n, ",startBeat:1.5");
    if (n > 3) check(`${id} ${key} cells 2..4`, 2, 4);
  }
}
const odd = [{ s: 0, l: 2, root: "C", q: "" }, { s: 2, l: 1, root: "B", q: "dim7" }, { s: 3, l: 1, root: "G", q: "7", bass: "B" }, { s: 4, l: 4, root: "A", q: "m7" },
  { s: 8, l: 1.5, root: "D", q: "7sus4" }, { s: 9.5, l: 2.5, root: "E", q: "aug" }, { s: 12, l: 4 }];
// Whole-bar cells of qualities with an unusual 5th or 3rd (dim7, dim, m7b5) next to common ones: the jazz bass
// plays its 5th only in whole-bar cells (QUEUE T94, then the two-beat bass of 2026-12-05).
const walk = (bpb) => ["dim7", "dim", "m7b5", "m7", "7", "m6", "mM7", "m9"].map((q, k) => ({ s: k * bpb, l: bpb, root: ["B", "C#", "F#", "D", "G", "E", "A", "C"][k], q }));
for (const songId of ["twinkle", before("Object.keys(SONGS).find(id => buildSong(id).bpb === 3) || null")].filter(Boolean)) {
  const code = `song=buildSong("${songId}"); setKey("C"); state.chords=${JSON.stringify(odd)}; null`;
  setup(before, code); setup(after, code);
  check(`odd cells (${songId}, ${before("song.bpb")}/4)`, 0, 7);
  const bpb = before(`buildSong("${songId}").bpb`);
  const code2 = `song=buildSong("${songId}"); setKey("C"); state.chords=${JSON.stringify(walk(bpb))}; null`;
  setup(before, code2); setup(after, code2);
  check(`whole-bar walk cells (${songId}, ${bpb}/4)`, 0, 8);
}
if (ending) console.log(`${endCases} cases reach the last chord; ${endCases - unchanged.length} of them end differently${unchanged.length ? ` (not: ${unchanged.slice(0, 5).join(", ")})` : ""}`);
console.log(`${cases} cases, ${notes} notes, ${bad} differ (base ${base}${through ? ` through ${through}` : ""}${mutate ? ", one pattern value broken" : ""}${except.size ? `, without ${[...except].join(", ")}` : ""})`);
process.exit(bad ? 1 : 0);
