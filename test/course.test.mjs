// Tests for the course tasks (docs/PLAN.md sections 5 and 6):  node --test
// Every pick must be an entry of that step's own candidate list, with the verdict the plan's tables give,
// also when the earlier tasks' recommended picks are already placed (the learner's path).
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
// guide.js only needs a few page helpers at call time, so they are stubbed
const ctx = vm.createContext({ console, matchMedia: () => ({ matches: false }) });
vm.runInContext("var $ = () => null, esc = s => String(s);", ctx);
// the shared core (vendor/dojo-shared/core) comes first, as in index.html
for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
// state.js saves through the shared DojoUI.createValue (QUEUE T70)
vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
for (const f of ["songs", "music", "theory", "state", "guide"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
const run = code => { const v = vm.runInContext(code, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
// a course starts from the original's chords (basic, harmonize) or from the genre's foundation
const load = (id, genre, harm) => run(`song=buildSong(${JSON.stringify(id)}); state.songId=${JSON.stringify(id)}; state.harm=${harm}; state.genre=${JSON.stringify(genre)};
  setKey("C"); state.chords=${harm ? "origUnits()" : `genreBaseChords(${JSON.stringify(id)}, ${JSON.stringify(genre)})`}; null`);
const songs = run("Object.keys(COURSES)");
// [song, mode name, genre, tasks selector] for every course
const courses = [];
for (const id of songs) for (const g of run(`Object.keys(COURSES.${id})`)) courses.push(g === "harm" ? [id, "harm", "basic", true] : [id, g, g, false]);
const tasksOf = (id, name) => run(name === "harm" ? `COURSES.${id}.harm` : `COURSES.${id}.${name}.tasks`);
const sel = (id, name, tid) => (name === "harm" ? `COURSES.${id}.harm` : `COURSES.${id}.${name}.tasks`) + `.find(x=>x.id===${JSON.stringify(tid)})`;

test("every song has the basic course; the genres come on top of it", () => {
  for (const id of songs) assert.ok(run(`Object.keys(COURSES.${id})`).includes("basic"), id);
});

for (const [id, name, genre, harm] of courses) {
  test(`${id} (${name}): task ids are unique and every task belongs to a step of the course`, () => {
    load(id, genre, harm);
    const ts = tasksOf(id, name), flow = run("CFLOW()");
    assert.equal(new Set(ts.map(t => t.id)).size, ts.length);
    for (const t of ts) assert.ok(flow.includes(t.step), `${t.id}: unknown step ${t.step}`);
  });
}

test("a clashing example comes with its reason", () => {
  for (const [id, name] of courses) for (const t of tasksOf(id, name)) for (const p of t.picks || []) if (p.bad) assert.ok(p.why, `${id} ${name} ${t.id}: ${p.c}`);
});

test("the course is off for songs without tasks, and the harmonize course only for songs that have it", () => {
  load("happy", "basic", false);
  assert.equal(run("courseData()"), null);
  assert.equal(run("courseAvail()"), true);    // reharm: the tab is there and says the song has no tasks
  load("happy", "basic", true);
  assert.equal(run("courseAvail()"), false);
  load("amazing", "basic", true);              // amazing has genres but no harmonize course
  assert.equal(run("courseAvail()"), false);
  load("twinkle", "basic", true);
  assert.equal(run("courseAvail()"), true);
});

// the learner's path: each task's picks are checked on the cells as earlier tasks left them (their ★ placed),
// so a later step never finds its cell already changed into something its list no longer offers
for (const [id, name, genre, harm] of courses) {
  test(`${id} (${name}): every task works after the earlier tasks' recommended picks are placed`, () => {
    vm.runInContext("var render = () => {}; save = () => {};", ctx);
    load(id, genre, harm);
    for (const step of run("CFLOW()")) for (const t of tasksOf(id, name).filter(x => x.step === step)) {
      if (t.spots) { for (const s of t.spots) assert.ok(run(`cellAtBeat(beatOf(${s.bar},${s.beat}))`) >= 0, `${t.id}: spot bar ${s.bar}`); continue; }
      if (!t.picks || t.needCliche4) continue;   // needCliche4: the page first splits bars 1-2 into four cells of C
      const i = run(`taskCell(${sel(id, name, t.id)})`);
      assert.ok(i >= 0, `${id} ${name} ${t.id}: no cell at bar ${t.bar} beat ${t.beat}`);
      if (t.need) assert.ok(run(`same(state.chords[${i}], parseChord(${JSON.stringify(t.need)}))`), `${id} ${name} ${t.id}: needs ${t.need} there`);
      assert.ok(t.picks.filter(p => p.bad).length <= 1, `${id} ${name} ${t.id}: at most one clashing example`);
      assert.ok(t.picks.some(p => p.best), `${id} ${name} ${t.id}: a recommended pick`);
      const rp = run(`resolvePicks(${sel(id, name, t.id)}, ${i}).map(r=>({c:r.p.c, found:!!r.it, v:r.v, bad:!!r.p.bad}))`);
      for (const r of rp) {
        assert.ok(r.found, `${id} ${name} ${t.id}: ${r.c} is not in the ${t.step} list`);
        assert.equal(r.v === "bad", r.bad, `${id} ${name} ${t.id}: ${r.c} is ${r.v}`);   // a pick may be ○ or △, never ✕, unless it is the clashing example
      }
      run(`(()=>{ const r=resolvePicks(${sel(id, name, t.id)}, ${i}).find(r=>r.p.best); applyItem(${i}, r.it); })()`);
    }
  });
}

const finalsOf = () => run("Object.entries(COURSE_FINALS).flatMap(([id,o])=>Object.keys(o).map(g=>[id,g]))");

// a 完成例 is opened as a plan, so it must tile the song like any plan and pass the same check as the learner's chords
test("every 完成例 fills the song bar by bar and has no ✕ on the skeleton notes", () => {
  for (const [id, g] of finalsOf()) {
    load(id, g, false);
    run(`state.chords=JSON.parse(JSON.stringify(COURSE_FINALS.${id}.${g})); null`);
    const us = run("state.chords"), bpb = run("song.bpb"), end = run("(u=>u.s+u.l)(song.orig[song.orig.length-1])");
    let at = us[0].s;
    assert.equal(at, run("song.orig[0].s"), `${id} ${g}: starts at beat ${at}`);
    for (const u of us) {
      assert.equal(u.s, at, `${id} ${g}: gap or overlap at beat ${at}`);
      assert.ok(Math.floor(u.s / bpb) === Math.floor((u.s + u.l - 1e-6) / bpb), `${id} ${g}: the cell at beat ${u.s} crosses a bar line`);
      at = u.s + u.l;
    }
    assert.equal(at, end, `${id} ${g}: ends at beat ${at}`);
    const bad = run("state.chords.map((u,i)=>verdict(rolesFor(u,i))==='bad'?sym(u)+'@'+u.s:null).filter(Boolean)");
    assert.deepEqual(bad, [], `${id} ${g}`);
  }
});

// the genres start from the 入門 完成例 (docs/DESIGN.md 6.), kept as a copy in BASIC_FOUNDATION
test("each genre's foundation is that song's 入門 完成例", () => {
  for (const id of run("Object.keys(BASIC_FOUNDATION)")) assert.deepEqual(run(`BASIC_FOUNDATION.${id}`), run(`COURSE_FINALS.${id}.basic`), id);
});

// A chord named in a task's text has to be one the learner can find: on the page when the task comes up
// (or in the foundation before the genre's adjustments, which the 土台の調整 step talks about), among its picks,
// or in the 完成例. The same holds for the course description.
// Known mismatches waiting for their plan item; each must still fail, so the list cannot go stale.
const KNOWN_TEXT = { "joy jazz r1 Db7": "G1: the ending is a backdoor (Fm7–B♭7–Cmaj9), not a tritone substitute" };
test("every chord named in a task or course description can be found", () => {
  vm.runInContext("var render = () => {}; save = () => {};", ctx);
  const keyOf = c => run(`(p=>p&&(ckey(p)+"/"+(p.bass||"")))(parseChord(${JSON.stringify(c)}))`);
  const keys = us => us.map(u => run(`ckey(${JSON.stringify(u)})`) + "/" + (u.bass || ""));
  const missing = [];
  for (const [id, name, genre, harm] of courses) {
    load(id, genre, harm);
    const fin = harm ? [] : keys(run(`(COURSE_FINALS.${id}||{}).${name}||[]`)).concat(keys(run(`BASIC_FOUNDATION.${id}||[]`)));
    const check = (where, text, have) => {
      for (const m of (text || "").matchAll(/\{c:([^}]+)\}/g)) {
        const k = keyOf(m[1]);
        assert.ok(k, `${id} ${name} ${where}: cannot read ${m[1]}`);
        if (!have.includes(k)) missing.push(`${id} ${name} ${where} ${m[1]}`);
      }
    };
    if (!harm) check("desc", run(`COURSES.${id}.${name}.desc`), keys(run("state.chords")).concat(fin));
    for (const step of run("CFLOW()")) for (const t of tasksOf(id, name).filter(x => x.step === step)) {
      check(t.id, t.say, keys(run("state.chords")).concat(fin, (t.picks || []).flatMap(p => p.c.split(">").map(keyOf))));
      if (t.spots || !t.picks || t.needCliche4) continue;
      const i = run(`taskCell(${sel(id, name, t.id)})`);
      run(`(()=>{ const r=resolvePicks(${sel(id, name, t.id)}, ${i}).find(r=>r.p.best); applyItem(${i}, r.it); })()`);
    }
  }
  assert.deepEqual(missing.filter(m => !KNOWN_TEXT[m]), []);
  for (const k of Object.keys(KNOWN_TEXT)) assert.ok(missing.includes(k), `${k} is fixed; take it off KNOWN_TEXT`);
});

// The 特徴の型 of docs/DESIGN.md 6.: each must show up in the 完成例 of two or more songs of that genre, so that
// it reads as the genre's sound and not one song's. The finders work in the C frame on root pitch classes
// (0 = tonic) and look at neighbouring cells only.
const dom = q => /^(7|9|13)/.test(q), triad = q => q === "" || q === "m";
const seq = (us, f) => us.some((u, i) => f(u, us[i + 1] || {}, us[i + 2] || {}, us[i + 3] || {}));
const twoFive = (a, b) => /^m(7|9|11)$/.test(a.q) && dom(b.q) && (a.p + 5) % 12 === b.p;
const TRAITS = {
  jpop: {
    "add9・sus4": us => us.some(u => /add9|sus4/.test(u.q)),
    "IV/V": us => us.some(u => u.p === 5 && u.b === 7),
    // 王道 IV–V–IIIm–VIm, 小室 VIm–IV–V–I, カノン I–V–VIm–IIIm
    "定番進行": us => seq(us, (a, b, c, d) => [[5, 7, 4, 9], [9, 5, 7, 0], [0, 7, 9, 4]].some(r => [a, b, c, d].every((u, k) => u.p === r[k]))),
  },
  jazz: {
    "9th・13th": us => us.some(u => /9|13/.test(u.q) && !/add9/.test(u.q)),
    "II–V": us => seq(us, twoFive),
    "裏コード": us => seq(us, (a, b) => dom(a.q) && (a.p + 11) % 12 === b.p),
    "バックドア": us => seq(us, (a, b) => a.p === 10 && dom(a.q) && b.p === 0),
    "短調の IIø–V": us => seq(us, (a, b) => a.q === "m7b5" && dom(b.q) && (a.p + 5) % 12 === b.p),
  },
  bossa: {
    "maj7・6": us => us.some(u => /^(maj7|maj9|6|m6)$/.test(u.q)),
    "クリシェ": us => seq(us, (a, b, c) => a.p === b.p && b.p === c.p && a.q !== b.q && b.q !== c.q),
    "主音ペダル": us => us.some(u => u.b === 0 && u.p !== 0),
    "II–V": us => seq(us, twoFive),
    "IVm6 → I": us => seq(us, (a, b) => a.p === 5 && a.q === "m6" && b.p === 0),
  },
  neosoul: {
    "maj9・m9・sus4": us => us.some(u => /maj9|m9|sus4/.test(u.q)),
    "♭IIImaj7": us => us.some(u => u.p === 3 && /^maj/.test(u.q)),
    "♭VImaj7": us => us.some(u => u.p === 8 && /^maj/.test(u.q)),
    "♭VII7": us => us.some(u => u.p === 10 && dom(u.q)),
  },
  country: {
    "三和音・6th": us => us.filter(u => triad(u.q) || u.q === "6").length * 2 >= us.length && us.some(u => u.q === "6"),
    "V/V": us => seq(us, (a, b) => a.p === 2 && dom(a.q) && b.p === 7),
    "アーメン終止": us => { const [a, b] = us.slice(-2); return a.p === 5 && !/^m/.test(a.q) && a.b === null && b.p === 0; },
  },
  rock: {
    "三和音": us => us.filter(u => triad(u.q)).length * 2 >= us.length,
    "♭VII → I": us => seq(us, (a, b) => a.p === 10 && b.p === 0),
    "♭VI–♭VII–I": us => seq(us, (a, b, c) => a.p === 8 && b.p === 10 && c.p === 0),
    "♭III–IV": us => seq(us, (a, b) => a.p === 3 && b.p === 5),
  },
};
// types still short of two songs; each names what is meant to fill it, and must still be short
const KNOWN_GAPS = {
  "jpop 定番進行": "G2 (twinkle, joy, amazing)",
  "jazz 短調の IIø–V": "G4 (greensleeves bar 13)",
  "neosoul ♭IIImaj7": "G1 (joy bar 12)",
  "rock ♭VII → I": "PLAN 未決 (only twinkle has it)",
  "rock ♭VI–♭VII–I": "PLAN 未決 (only twinkle has it)",
  "rock ♭III–IV": "PLAN 未決 (only twinkle has it)",
};
test("every 特徴の型 of a genre is in the 完成例 of two or more songs", () => {
  const fin = run(`Object.fromEntries(Object.entries(COURSE_FINALS).map(([id,o])=>[id,Object.fromEntries(Object.entries(o)
    .map(([g,us])=>[g,us.map(u=>({p:rootPc(u.root),q:u.q,b:u.bass?rootPc(u.bass):null}))]))]))`);
  const short = [];
  for (const [g, ts] of Object.entries(TRAITS)) {
    const ids = Object.keys(fin).filter(id => fin[id][g]);
    assert.ok(ids.length >= 2, `${g}: only ${ids.length} song`);
    for (const [t, has] of Object.entries(ts)) if (ids.filter(id => has(fin[id][g])).length < 2) short.push(`${g} ${t}`);
  }
  assert.deepEqual(short.filter(s => !KNOWN_GAPS[s]), []);
  for (const k of Object.keys(KNOWN_GAPS)) assert.ok(short.includes(k), `${k} is in two songs now; take it off KNOWN_GAPS`);
});

// the 聴きどころ of a 完成例 may name only chords that the 完成例 really has (the lines are written by hand next to it)
test("every chord in a 聴きどころ is in that 完成例", () => {
  let n = 0;
  for (const id of songs) for (const g of run(`Object.keys(COURSES.${id}).filter(k=>k!=="harm")`)) {
    const lines = run(`COURSES.${id}.${g}.listen || []`);
    if (!lines.length) continue;
    load(id, g, false);
    const have = run(`COURSE_FINALS.${id}.${g}.map(u=>ckey(u))`);
    for (const line of lines) for (const m of line.matchAll(/\{c:([^}]+)\}/g)) {
      n++;
      assert.ok(have.includes(run(`ckey(parseChord(${JSON.stringify(m[1])}))`)), `${id} ${g}: ${m[1]} is not in the 完成例`);
    }
  }
  assert.ok(n > 0);
});
