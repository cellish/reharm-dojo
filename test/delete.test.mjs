// Deleting one of the user's songs removes every saved key of that song, and nothing else:  node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
function app(keys) {
  const mem = new Map(keys.map(k => [k, "1"]));
  const localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
    removeItem: k => mem.delete(k), key: i => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  const ctx = vm.createContext({ console, localStorage });
  vm.runInContext(readFileSync(new URL("vendor/dojo-shared/ui/src/store.js", root), "utf8"), ctx, { filename: "store.js" });
  for (const f of ["src/pitch.js", "src/chord.js", "data/chord-qualities.js"]) vm.runInContext(readFileSync(new URL(`vendor/dojo-shared/core/${f}`, root), "utf8"), ctx, { filename: f });
  for (const f of ["songs", "music", "theory", "state"]) vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), "utf8"), ctx, { filename: f + ".js" });
  return { run: code => vm.runInContext(code, ctx), keys: () => [...mem.keys()].sort() };
}
const mine = id => ["", "h:", "p:", "hp:", "key:", "genre:", "gsheet:jazz:", "gstep:", "rgstep:", "cstep:basic:", "hcstep:", "task:jazz:", "htask:"].map(p => `rehamo:${p}${id}`);
const others = ["rehamo:songs", "rehamo:last", "rehamo:mix", "rehamo:tab:h", "rehamo:twinkle", "rehamo:p:twinkle",
  ...mine("uab2"), "rehamo:p:xuab1", "otherapp:p:uab1", "dojo.reharm.theme.v1"];

test("all keys of the deleted song go, the rest stay", () => {
  const A = app([...mine("uab1"), ...others]);
  A.run('removeSongData("uab1")');
  assert.deepEqual(A.keys(), [...others].sort());
});

test("an id that is not a user song removes nothing", () => {
  const all = [...mine("uab1"), ...others];
  const A = app(all);
  for (const id of ["twinkle", "songs", "h", "", null, undefined]) A.run(`removeSongData(${JSON.stringify(id) ?? "undefined"})`);
  assert.deepEqual(A.keys(), [...all].sort());
});
