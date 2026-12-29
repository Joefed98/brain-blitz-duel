/**
 * One game loads without every other game (24 Dec 2026, docs/history/speed-and-offline.md): the phone build's split step
 * (src/lib/build/splitShared.ts), the layout of its files (fileLayout.ts), and what a round is allowed to wait for.
 * No build here: the pure parts run on the real source files and on made-up apps.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

import { parseAst, transformWithOxc } from "vite";

import { fileLayout, reach, MOVE_COST, SMALL_FILE } from "../src/lib/build/fileLayout";
import { KEYED_TABLES, SPLIT_FILES, SPLIT_SIMS, importsOf, quickPreload, splitModule } from "../src/lib/build/splitShared";
import { GAME_MODULES } from "../src/lib/duel/gameModules";
import { INTRO_DEMO_TYPES } from "../src/lib/duel/introDemoTypes";

const root = join(import.meta.dir, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
let passes = 0;
const failures: string[] = [];
function check(ok: unknown, what: string): void {
  if (ok) passes++;
  else {
    failures.push(what);
    console.log(`FAIL ${what}`);
  }
}

/* ---- the split keeps every name, every row and every value */

const plain = async (f: string) => (await transformWithOxc(read(f), join(root, f))).code;
type Body = Parameters<typeof splitModule>[1];
const partName = (i: number) => `#part${i}`;
const sims = readdirSync(join(root, "src/lib/arcade"), { recursive: true })
  .map((f) => `src/lib/arcade/${String(f)}`)
  .filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts") && SPLIT_SIMS.test(`/${f}`));
let whole = 0;
let count = 0;
for (const file of new Set([...SPLIT_FILES, ...Object.keys(KEYED_TABLES), ...sims])) {
  const code = await plain(file);
  const split = splitModule(code, (parseAst(code) as unknown as { body: Body }).body, partName, KEYED_TABLES[file] ?? []);
  const must = SPLIT_FILES.includes(file) || file in KEYED_TABLES;
  if (!split) {
    if (must) check(false, `${file} can be split per declaration`);
    whole++;
    continue;
  }
  count++;
  // The file's own exports, from the module itself, against what the split hands out under its name.
  const real = Object.keys((await import(join(root, file))) as object).sort();
  const names = [...split.facade.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1]!.split(",").map((n) => n.trim().split(/\s+as\s+/).pop()!)).filter(Boolean);
  const stars = /export\s*\*/.test(split.facade);
  const missing = real.filter((n) => !names.includes(n));
  check(stars || missing.length === 0, `${file}: every export is still there under its own name (missing ${missing.slice(0, 4).join(", ")})`);
  // Each part imports only from other parts or from what the file itself imported, and never from itself.
  const outside = new Set([...importsOf((parseAst(code) as unknown as { body: Body }).body).keys()]);
  const strange = split.parts.flatMap((p, i) =>
    [...importsOf((parseAst(p.code) as unknown as { body: Body }).body).keys()].filter((s) => s === partName(i) || !(outside.has(s) || /^#part\d+$/.test(s))));
  check(strange.length === 0, `${file}: a part imports only the file's own imports and other parts (${strange.slice(0, 3).join(", ")})`);
  // Parts never need each other in a circle, so nothing is read before it exists.
  const needs = split.parts.map((p) => [...p.code.matchAll(/"#part(\d+)"/g)].map((m) => Number(m[1])));
  const state = new Map<number, 1 | 2>();
  const circle = (i: number): boolean => {
    if (state.get(i)) return state.get(i) === 1;
    state.set(i, 1);
    const found = needs[i]!.some(circle);
    state.set(i, 2);
    return found;
  };
  check(!split.parts.some((_, i) => circle(i)), `${file}: no part needs itself through another`);
}
check(count > 60, `most arcade sims split (${count} split, ${whole} left whole)`);

for (const [file, tables] of Object.entries(KEYED_TABLES)) {
  const code = await plain(file);
  const split = splitModule(code, (parseAst(code) as unknown as { body: Body }).body, partName, tables)!;
  const real = (await import(join(root, file))) as Record<string, Record<string, unknown>>;
  for (const table of tables) {
    const rows = (split.rows.get(table) ?? []).map((r) => r.key).sort();
    if (real[table]) check(JSON.stringify(rows) === JSON.stringify(Object.keys(real[table]).sort()), `${file}: ${table} keeps a row for every game it has one for (${rows.length})`);
    else check(rows.length > 0, `${file}: ${table} has its rows (${rows.length})`);
  }
}

/* ---- a game reads its own rows: its screen names its own id */

const modules = read("src/lib/duel/gameModules.ts");
const known = new Set(Object.keys(GAME_MODULES));
for (const m of modules.matchAll(/(\w+):\s*\(\)\s*=>\s*import\("@\/puzzles\/([\w-]+)"\)/g)) {
  const [, type, file] = m;
  const keys = [...read(`src/puzzles/${file}.tsx`).matchAll(/diagKey="(\w+)"/g)].map((k) => k[1]!);
  const others = keys.filter((k) => k !== type && known.has(k));
  check(others.length === 0, `${type}: its screen reads its own rows, not ${others.join(", ")}'s`);
}

/* ---- the layout: fewer files for every screen, no circles, a bounded cost */

let seed = 7;
const rand = (n: number) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) % n;
for (let app = 0; app < 60; app++) {
  const n = 40 + rand(80);
  const edges = new Map<string, string[]>();
  const dynamic = new Map<string, string[]>();
  const size = new Map<string, number>();
  // Imports only point forward, so the made-up app has no circles of its own.
  for (let i = 0; i < n; i++) {
    edges.set(`m${i}`, Array.from({ length: rand(4) }, () => i + 1 + rand(12)).filter((t) => t < n).map((t) => `m${t}`));
    dynamic.set(`m${i}`, rand(4) === 0 && i + 1 < n ? [`m${i + 1 + rand(n - i - 1)}`] : []);
    size.set(`m${i}`, rand(3) === 0 ? 20_000 + rand(50_000) : rand(3000));
  }
  const input = { edges, dynamic: (id: string) => dynamic.get(id) ?? [], size: (id: string) => size.get(id) ?? 0, entry: "m0", fixed: (id: string) => id === "m9" };
  const roots = ["m0"];
  for (const r of roots) for (const id of reach(r, edges)) for (const d of input.dynamic(id)) if (!roots.includes(d)) roots.push(d);
  const sets = roots.map((r) => reach(r, edges));
  const homeOf = new Map<string, string>();
  for (const id of edges.keys()) homeOf.set(id, sets.map((s) => (s.has(id) ? "1" : "0")).join(""));
  const before = new Map(homeOf);
  const moved = fileLayout(input);
  for (const [i, file] of moved.entries()) for (const id of file) homeOf.set(id, `file${i}`);
  const uses = (home: Map<string, string>, r: string) => {
    const links = new Map<string, Set<string>>();
    for (const [id, tos] of edges) {
      const at = links.get(home.get(id)!) ?? links.set(home.get(id)!, new Set()).get(home.get(id)!)!;
      if (before.get(id)!.includes("1")) for (const t of tos) at.add(home.get(t)!);
    }
    return reach(home.get(r)!, new Map([...links].map(([k, v]) => [k, [...v]])));
  };
  const worse = roots.filter((r) => uses(homeOf, r).size > uses(before, r).size);
  check(worse.length === 0, `made-up app ${app}: no screen fetches more files than before (${worse.join(", ")})`);
  check(new Set(moved.flat()).size === moved.flat().length, `made-up app ${app}: no module is in two files`);
  // No circle between files.
  const files = new Map<string, Set<string>>();
  for (const [id, tos] of edges) {
    if (!before.get(id)!.includes("1")) continue;
    const out = files.get(homeOf.get(id)!) ?? files.set(homeOf.get(id)!, new Set()).get(homeOf.get(id)!)!;
    for (const t of tos) if (homeOf.get(t) !== homeOf.get(id)) out.add(homeOf.get(t)!);
  }
  const mark = new Map<string, 1 | 2>();
  const round = (f: string): boolean => {
    if (mark.get(f)) return mark.get(f) === 1;
    mark.set(f, 1);
    const found = [...(files.get(f) ?? [])].some(round);
    mark.set(f, 2);
    return found;
  };
  check(![...files.keys()].some(round), `made-up app ${app}: no two files need each other`);
  check(!moved.some((f) => f.includes("m9") && f.filter((id) => before.get(id) === before.get("m9")).length === 0), `made-up app ${app}: a fixed module never moves`);
}
check(SMALL_FILE <= 8000 && MOVE_COST <= 200_000, "a file is only moved while small, at a bounded cost");

/* ---- Vite's preload helper is the one the quick version was written for */

const helper = readdirSync(join(root, "node_modules/vite/dist/node/chunks")).map((f) => read(`node_modules/vite/dist/node/chunks/${f}`)).find((s) => s.includes("function preload(baseModule"));
const at = helper?.indexOf("function preload(baseModule") ?? -1;
const quick = helper ? quickPreload(helper.slice(at, at + 3000)) : null;
check(quick !== null && !/links\[i\]/.test(quick) && /linked\.has\(dep\)|: linked\)\.has\(dep\)/.test(quick), "the build's quick preload fits the installed Vite");

/* ---- a round's screens load without the reveal's art */

const exists = (f: string) => {
  for (const end of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    try {
      return { file: f + end, code: read(f + end) };
    } catch {
      /* the next ending */
    }
  }
  return null;
};
const seen = new Set<string>();
const todo = ["src/components/practice/practiceRoundParts.ts"];
for (let f = todo.pop(); f; f = todo.pop()) {
  const found = exists(f);
  if (!found || seen.has(found.file)) continue;
  seen.add(found.file);
  for (const m of found.code.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+"((?:@\/|\.)[^"]+)"/gm)) todo.push(m[1]!.startsWith("@/") ? `src/${m[1]!.slice(2)}` : posix.join(posix.dirname(found.file), m[1]!));
}
check(seen.size > 100, `the round's screens were followed through their imports (${seen.size} files)`);
for (const late of ["src/lib/arcade/revealRenderers.ts", "src/components/duel/AnswerReveal.tsx", "src/lib/replay/steppers.ts"]) check(!seen.has(late), `a round starts without ${late}`);
const { ARCADE_REVEAL_RENDERERS } = await import("../src/lib/arcade/revealRenderers");
check(JSON.stringify([...INTRO_DEMO_TYPES].sort()) === JSON.stringify(Object.keys(ARCADE_REVEAL_RENDERERS).sort()), "the games with an intro demo are the ones with a reveal renderer");

/* ---- music waits for what a round needs, and only for that */

const { loadsFirst, roundLoadsDone } = await import("../src/lib/loadLane");
check(roundLoadsDone() === null, "nothing on its way: music is fetched at once");
let landed!: () => void;
const code = loadsFirst(new Promise<void>((r) => (landed = r)));
const failing = loadsFirst(Promise.reject(new Error("dropped")));
failing.catch(() => undefined);
let music = false;
const held = roundLoadsDone()?.then(() => void (music = true));
await Bun.sleep(5);
check(held && !music, "a game on its way holds the music back");
landed();
await code;
await held;
check(music && roundLoadsDone() === null, "the music is let go the moment it has arrived, a failed load included");

console.log(`game-code-split-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
