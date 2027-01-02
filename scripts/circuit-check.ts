/**
 * circuit-check (Circuit Duel, circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md). No browser, ~30 s (a full
 * re-proof of every deal seed with CHECKS_FULL=1, a few minutes). Proves:
 *  1. the sim is deterministic (the same log twice gives the same states), `step` never changes its input, and the sim's
 *     source uses no Math.random, trigonometry, square roots, Date or performance clock;
 *  2. every player in a room sees the same deal: two different logs on one seed see the same first board, the same
 *     replacement tile wherever both lay a cell's k-th tile, and the same k-th source;
 *  3. the rules on built states (turns, the pulse's own tile, burn-outs at the source, the edge and a dead end, crosses,
 *     the fade and its exceptions, overdrive's speed, the last spark, the buzzer, rim corners, the speed line);
 *  4. the scoring parts (200 in all, core first and on a straight line, the features' amounts, a played run at least 1,
 *     no input 0), with arcade-standard-check's parts 1, 3 and 4 and its core line asserted on the arcade-standard entry;
 *  5. the oracle's and the bots' logs, encoded as the phone sends them, replay on the server to the live score, unflagged;
 *  6. a tampered answer is flagged (or repaired) without a crash;
 *  7. every level's deal seeds score exactly 200 by the oracle through the server replay (a sample; all of them with
 *     CHECKS_FULL=1, proved in four processes side by side), and the deal and the puzzle data read right (the deal file
 *     itself rebuilds byte for byte with `bun scripts/circuit-deal.ts --check`, about 3 minutes);
 *  8. the four levels' data are distinct and ordered (the Wire run full at 101 / 120 / 139 / 158, round 2);
 *  9. the reveal's run trace (circuitTrace.ts) counts what the sim counted (fresh tiles, overdrive, loops, burn-outs,
 *     sources) on oracle and bot runs, and its picture paints without error.
 *
 *   bun scripts/circuit-check.ts
 */
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CIRCUIT_LEVELS, CIRCUIT_REV, CIRCUIT_STD_SPEC, CT_BURN_DEAD_END, CT_BURN_EDGE, CT_BURN_SOURCE, CT_COLS, CT_CORNER, CT_CROSS, CT_E, CT_INPUT_OVERDRIVE,
  CT_INPUT_TURN, CT_N, CT_OD_DEN, CT_OD_NUM, CT_P_ONE, CT_ROWS, CT_RUN_TICKS, CT_S, CT_STRAIGHT, CT_W, circuitGameFor, circuitStdParts, ctIndex, ctInit,
  ctOnRim, ctRotate, ctSourceFor, ctSpeedMilli, ctSpeedUnits, ctTileFor, type CtState,
} from "../src/lib/arcade/circuit";
import { CIRCUIT_TIME_MS, circuitDealOf, decodeCircuitRun, encodeCircuitRun, replayCircuitRun } from "../src/lib/duel/circuit";
import { generateCircuit } from "../src/lib/duel/circuit.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { CIRCUIT_DEALS, circuitDealSeed } from "../src/lib/duel/circuitDeal.server";
import type { Level } from "../src/lib/levels/levels";
// 22 Dec 2026: circuitRev 1's entry kept its assertions as entryV1; circuitRev 2 has its own check, circuit2-check.
import { entryV1 as entry } from "./arcade-standard/circuit";
import { circuitBotEvents } from "./circuit-bots";
import { circuitOracleEvents, circuitRunThroughServer } from "./circuit-oracle";

const FULL = process.env.CHECKS_FULL === "1";

/** One level's deal seeds, proved by the oracle through the server replay; the bad ones (seed and score). */
function proveSeeds(level: Level, seeds: readonly number[]): string[] {
  const bad: string[] = [];
  for (const seed of seeds) {
    const r = circuitRunThroughServer(seed, circuitOracleEvents(seed, level).events, level).result;
    if (r.score !== 200 || r.flagged) bad.push(`${level} seed ${seed}: ${r.score}${r.flagged ? " flagged" : ""}`);
  }
  return bad;
}

// A child process of the full run: proves its share of every level's list and reports.
const PART = process.env.CIRCUIT_PROVE_PART;
if (PART) {
  const [k, n] = PART.split("/").map(Number) as [number, number];
  const bad: string[] = [];
  let count = 0;
  for (const level of ["easy", "normal", "hard", "expert"] as Level[]) {
    const mine = CIRCUIT_DEALS[level].filter((_, i) => i % n === k - 1);
    count += mine.length;
    bad.push(...proveSeeds(level, mine));
  }
  console.log(JSON.stringify({ count, bad }));
  process.exit(0);
}
const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string) {
  checks++;
  if (cond) console.log(`  PASS ${label}`);
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const t0 = Date.now();

/** Plays a log on a level's game, returning every state (the first is init). */
function play(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): CtState[] {
  const g = circuitGameFor(level);
  const at = byTick(events);
  const out = [g.init(seed)];
  let s = out[0]!;
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    out.push(s);
  }
  return out;
}
/** A log by tick (engine's inputAt reads only the last event, as the phone records). */
const byTick = (events: readonly ArcadeInputEvent[]) => new Map(events.map((e) => [e.t, e]));
/** Steps a built state with no input. */
function idleFor(level: Level, s: CtState, n: number): CtState {
  const g = circuitGameFor(level);
  let x = s;
  for (let i = 0; i < n && !g.isOver(x); i++) x = g.step(x, null);
  return x;
}
const turn = (t: number, x: number, y: number): ArcadeInputEvent => ({ t, k: CT_INPUT_TURN, a: x, b: y, c: 0, d: 0 });

/* ---------------------------------------------------------------- 1 */
console.log("1. determinism, a pure step, no clock or float maths in the sim");
{
  const seed = CIRCUIT_DEALS.normal[3]!;
  const { events } = circuitOracleEvents(seed, "normal");
  const a = play(seed, events);
  const b = play(seed, events);
  ok(JSON.stringify(a[a.length - 1]) === JSON.stringify(b[b.length - 1]) && a.length === b.length, "the oracle's log played twice gives the same final state");
  const bot = circuitBotEvents(seed, "normal", "average");
  const bot2 = circuitBotEvents(seed, "normal", "average");
  ok(JSON.stringify(bot) === JSON.stringify(bot2), "the average bot's log is the same twice (its own seeded random)");
  const p1 = play(seed, bot);
  const p2 = play(seed, bot);
  ok(JSON.stringify(p1) === JSON.stringify(p2), "the average bot's log played twice gives the same state every tick");

  // step never changes its input: snapshot every state before stepping it, compare after.
  const g = circuitGameFor("hard");
  let s = g.init(CIRCUIT_DEALS.hard[0]!);
  const evs = circuitBotEvents(CIRCUIT_DEALS.hard[0]!, "hard", "good");
  const evAt = byTick(evs);
  let pure = true;
  let fed = 0;
  while (!g.isOver(s)) {
    const before = JSON.stringify(s);
    const ev = evAt.get(s.tick + 1) ?? null;
    if (ev) fed++;
    const next = g.step(s, ev);
    if (JSON.stringify(s) !== before) pure = false;
    s = next;
  }
  ok(pure && fed > 20, `step never changes the state it is given (a whole Hard run with ${fed} taps and overdrive changes)`);
  const ended = { ...ctInit(1), ended: 1 };
  ok(g.step(ended, turn(1, 2, 2)) === ended, "a finished state steps to itself");

  const src = readFileSync(new URL("../src/lib/arcade/circuit.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const banned = ["Math.random", "Math.sin", "Math.cos", "Math.tan", "Math.atan", "Math.sqrt", "Math.hypot", "Math.pow", "Math.exp", "Math.log", "Date", "performance", "**"];
  const found = banned.filter((w) => src.includes(w));
  ok(found.length === 0, `the sim's code uses no ${banned.join(", ")}${found.length ? ` (found ${found.join(", ")})` : ""}`);
  ok(!/\d\.\d/.test(src), "the sim's code has no decimal literal");
}

/* ---------------------------------------------------------------- 2 */
console.log("2. the same deal for every player");
{
  for (const level of LEVELS) {
    const seed = CIRCUIT_DEALS[level][5]!;
    const runs = [circuitOracleEvents(seed, level).events, circuitBotEvents(seed, level, "weak"), circuitBotEvents(seed, level, "good")].map((ev) => play(seed, ev, level));
    ok(runs.every((r) => JSON.stringify(r[0]!.grid) === JSON.stringify(runs[0]![0]!.grid)), `${level}: three different logs start on the same board`);
    // Every tile laid is the cell's k-th tile from the seed, so whoever lays it gets the same one.
    const laid = new Map<string, number>();
    let same = true;
    let count = 0;
    let shared = 0;
    const sources = new Map<number, string>();
    let srcSame = true;
    for (const r of runs) {
      for (let i = 1; i < r.length; i++) {
        const prev = r[i - 1]!;
        const s = r[i]!;
        for (let c = 0; c < s.gen.length; c++) {
          if (s.gen[c] === prev.gen[c]) continue;
          const x = c % CT_COLS;
          const y = (c - x) / CT_COLS;
          const key = `${c}:${s.gen[c]}`;
          const want = ctTileFor(seed, x, y, s.gen[c]!, s.lv);
          if (s.grid[c] !== want) same = false;
          if (laid.has(key)) {
            shared++;
            if (laid.get(key) !== s.grid[c]) same = false;
          } else laid.set(key, s.grid[c]!);
          count++;
        }
        const ks = JSON.stringify(s.src);
        if (sources.has(s.src.k) && sources.get(s.src.k) !== ks) srcSame = false;
        sources.set(s.src.k, ks);
        if (JSON.stringify(s.src) !== JSON.stringify(ctSourceFor(seed, s.src.k))) srcSame = false;
      }
    }
    ok(same && count > 0 && shared > 0, `${level}: every replacement tile is the cell's k-th tile from the seed (${count} laid, ${shared} laid in more than one run, all the same)`);
    ok(srcSame && sources.size > 1, `${level}: every source is the k-th source from the seed, the same in every run (${sources.size} seen)`);
  }
  ok(ctTileFor(77, 2, 3, 4, CIRCUIT_LEVELS.normal) === ctTileFor(77, 2, 3, 4, CIRCUIT_LEVELS.normal) && ctSourceFor(77, 3).x === ctSourceFor(77, 3).x, "tiles and sources are pure functions of seed, cell and number");
}

/* ---------------------------------------------------------------- 3 */
console.log("3. the rules");
{
  const g = circuitGameFor("normal");
  const base = ctInit(42);
  // Turns.
  ok(ctRotate(CT_N) === CT_E && ctRotate(CT_W) === CT_N && ctRotate(CT_STRAIGHT) === (CT_E | CT_W) && ctRotate(CT_CROSS) === CT_CROSS, "a turn is a quarter clockwise; a cross looks the same every way");
  const turned = g.step(base, turn(1, 2, 3));
  ok(turned.grid[ctIndex(2, 3)] === ctRotate(base.grid[ctIndex(2, 3)]!) && turned.acted === 1, "a tap turns its tile and marks the run played");
  // The pulse's own tile can't be turned.
  const withPulse: CtState = { ...base, wait: 0, pulse: { x: 2, y: 3, from: CT_W, to: CT_E, p: 100 } };
  const refused = g.step(withPulse, turn(1, 2, 3));
  ok(refused.grid[ctIndex(2, 3)] === withPulse.grid[ctIndex(2, 3)] && refused.refused === 1, "the tile the pulse is in can't be turned (counted as refused)");
  // A source whose tile has no wire on its side burns out at release.
  const src = base.src;
  const blocked = base.grid.slice();
  blocked[ctIndex(src.x, src.y)] = CT_ROTATE_AWAY(src.side);
  const atSource = idleFor("normal", { ...base, grid: blocked, wait: 1 }, 1);
  ok(atSource.burns === 1 && atSource.burnCause === CT_BURN_SOURCE && atSource.sparks === base.sparks - 1 && atSource.src.k === 1 && atSource.wait === base.lv.relaunchWait, "a source's tile not wired to it burns out at release; the next source counts down");
  // Off the board.
  const grid2 = base.grid.slice();
  grid2[ctIndex(0, 2)] = CT_N | CT_W;
  const toEdge: CtState = { ...base, grid: grid2, wait: 0, pulse: { x: 0, y: 2, from: CT_N, to: CT_W, p: CT_P_ONE - 1 } };
  const edge = idleFor("normal", toEdge, 1);
  ok(edge.burns === 1 && edge.burnCause === CT_BURN_EDGE && edge.fresh === 1 && edge.streak === 0, "a pulse leaving the board burns out (its last tile still counted)");
  // Dead end.
  const grid3 = base.grid.slice();
  grid3[ctIndex(2, 2)] = CT_N | CT_S;
  grid3[ctIndex(2, 3)] = CT_E | CT_W;
  const dead = idleFor("normal", { ...base, grid: grid3, wait: 0, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - 1 } }, 1);
  ok(dead.burns === 1 && dead.burnCause === CT_BURN_DEAD_END && dead.burnX === 2 && dead.burnY === 3, "a pulse into a tile with no wire on that side burns out there");
  // Through and a cross.
  const grid4 = base.grid.slice();
  grid4[ctIndex(2, 2)] = CT_N | CT_S;
  grid4[ctIndex(2, 3)] = CT_CROSS;
  const through = idleFor("normal", { ...base, grid: grid4, wait: 0, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - 1 } }, 1);
  ok(through.pulse?.x === 2 && through.pulse.y === 3 && through.pulse.to === CT_S && through.fresh === 1 && through.streak === 1, "a pulse runs on into a wired tile and straight through a cross");
  // The fade: a used tile is replaced fadeTicks after the pulse first ran it, unless it is the pulse's or the one ahead.
  const spent = base.spent.slice();
  spent[ctIndex(4, 5)] = 10;
  const fadeAt = 10 + base.lv.fadeTicks;
  const s0: CtState = { ...base, tick: fadeAt - 2, spent, wait: 999 };
  const s1 = idleFor("normal", s0, 1);
  const s2 = idleFor("normal", s1, 1);
  ok(s1.gen[ctIndex(4, 5)] === 0 && s2.gen[ctIndex(4, 5)] === 1 && s2.grid[ctIndex(4, 5)] === ctTileFor(42, 4, 5, 1, base.lv) && s2.spent[ctIndex(4, 5)] === -1 && s2.laid[ctIndex(4, 5)] === fadeAt, "a used tile is replaced by the cell's next tile exactly fadeTicks after it was first run");
  const keepAhead = idleFor("normal", { ...s0, src: { ...base.src, x: 4, y: 5 } }, 2);
  ok(keepAhead.gen[ctIndex(4, 5)] === 0, "the tile a waiting source sits on is never replaced");
  const keepPulse = idleFor("normal", { ...s0, wait: 0, pulse: { x: 4, y: 5, from: CT_N, to: CT_S, p: 0 } }, 2);
  ok(keepPulse.gen[ctIndex(4, 5)] === 0, "the tile the pulse is in is never replaced");
  // Overdrive.
  ok(ctSpeedUnits(base.lv, 600, true) === Math.floor((ctSpeedUnits(base.lv, 600, false) * CT_OD_NUM) / CT_OD_DEN), "overdrive runs the pulse × 19 ÷ 10");
  const od = g.step(base, { t: 1, k: CT_INPUT_OVERDRIVE, a: 1, b: 0, c: 0, d: 0 });
  ok(od.od === 1 && g.step(od, { t: 2, k: CT_INPUT_OVERDRIVE, a: 0, b: 0, c: 0, d: 0 }).od === 0, "overdrive is held with a 1 and let go with a 0");
  ok(ctSpeedMilli(base.lv, 0) === base.lv.speedStart && ctSpeedMilli(base.lv, CT_RUN_TICKS) === base.lv.speedEnd && ctSpeedMilli(base.lv, CT_RUN_TICKS / 2) === (base.lv.speedStart + base.lv.speedEnd) / 2, "the speed rises on a straight line from the level's start to its end");
  // The last spark.
  const last = idleFor("normal", { ...base, grid: blocked, wait: 1, sparks: 1, burns: 2 }, 1);
  ok(last.ended === 2 && g.isOver(last), "the last spark burning out ends the run");
  // The buzzer.
  const buzz = idleFor("normal", { ...base, tick: CT_RUN_TICKS - 1, wait: 50 }, 3);
  ok(buzz.ended === 1 && buzz.tick === CT_RUN_TICKS && buzz.endTick === CT_RUN_TICKS, "the run ends at the buzzer, 75 s");
  // Rim corners.
  let rim = true;
  for (let seed = 0; seed < 40; seed++) {
    for (let k = 0; k < 3; k++) {
      for (let y = 0; y < CT_ROWS; y++) {
        for (let x = 0; x < CT_COLS; x++) {
          if (!ctOnRim(x, y)) continue;
          const m = ctTileFor(seed, x, y, k, CIRCUIT_LEVELS.hard);
          if (![CT_CORNER, ctRotate(CT_CORNER), ctRotate(ctRotate(CT_CORNER)), ctRotate(ctRotate(ctRotate(CT_CORNER)))].includes(m)) rim = false;
        }
      }
    }
  }
  ok(rim, "every tile on the board's rim is a corner (40 seeds, three tiles a cell)");
  // The mix inside.
  const counts = { s: 0, c: 0, x: 0 };
  for (let seed = 0; seed < 200; seed++) for (let y = 1; y < CT_ROWS - 1; y++) for (let x = 1; x < CT_COLS - 1; x++) {
    const m = ctTileFor(seed, x, y, 0, CIRCUIT_LEVELS.normal);
    if (m === CT_CROSS) counts.x++;
    else if (m === CT_STRAIGHT || m === ctRotate(CT_STRAIGHT)) counts.s++;
    else counts.c++;
  }
  const n = counts.s + counts.c + counts.x;
  ok(Math.abs((100 * counts.s) / n - 36) < 3 && Math.abs((100 * counts.c) / n - 50) < 3 && Math.abs((100 * counts.x) / n - 14) < 3, `Normal's inner tiles are near 36 / 50 / 14 straight, corner, cross (${Math.round((100 * counts.s) / n)} / ${Math.round((100 * counts.c) / n)} / ${Math.round((100 * counts.x) / n)})`);
}

/** A mask turned so it has no wire on `side` (a corner facing away). */
function CT_ROTATE_AWAY(side: number): number {
  let m = CT_CORNER;
  while (m & side) m = ctRotate(m);
  return m;
}

/* ---------------------------------------------------------------- 4 */
console.log("4. scoring");
{
  ok(stdSpecMax(CIRCUIT_STD_SPEC) === STD_MAX && CIRCUIT_STD_SPEC.field === "circuitRev" && CIRCUIT_STD_SPEC.rev === CIRCUIT_REV, "the spec is circuitRev 1 and its maximums sum to 200");
  // arcade-standard-check's part 1 on the entry.
  const e = entry;
  ok(stdSpecMax(e.parts) === STD_MAX, `entry: the parts' maximums sum to ${STD_MAX}`);
  ok(e.parts[0]?.key === "core", "entry: the first part is the core");
  ok(e.parts.every((p) => Number.isInteger(p.max) && p.max > 0), "entry: every part's maximum is a positive whole number");
  ok(new Set(e.parts.map((p) => p.key)).size === e.parts.length, "entry: part keys are unique");
  ok(e.parts.every((p) => p.of !== undefined && p.of > 0), "entry: every part has a positive item count");
  ok(e.spec?.field === e.field && e.spec.rev === e.rev && JSON.stringify(e.spec.parts.map((p) => [p.key, p.max])) === JSON.stringify(e.parts.map((p) => [p.key, p.max])), "entry: its parts are the sim's spec");
  // Part 3: perfect runs.
  const perfect = await e.perfect();
  ok(perfect.length === 12, `entry: ${perfect.length} perfect runs (three a level)`);
  for (const r of perfect) {
    ok(r.score === STD_MAX && JSON.stringify(Object.keys(r.parts!)) === JSON.stringify(e.parts.map((p) => p.key)) && e.parts.every((p) => r.parts![p.key] === p.max && r.partMaxes![p.key] === p.max), `entry: ${r.label} scores 200, every part at its maximum`);
  }
  // Part 4.
  for (const r of await e.played!()) ok(r.score === (r.want ?? Math.max(1, r.score)) && r.score >= 1, `entry: ${r.label} scores ${r.score} (at least 1)`);
  for (const r of await e.idle!()) ok(r.score === 0, `entry: ${r.label} scores 0`);
  // The core line (arcade-standard-check part 6).
  const { fullAt, at, parts } = e.core!;
  let line = true;
  for (let v = 0; v <= fullAt + 3; v++) {
    const ps = parts(at(v))!;
    if (ps.find((p) => p.key === "core")!.points !== Math.floor((120 * Math.min(v, fullAt)) / fullAt)) line = false;
    if (ps.filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0) !== 0) line = false;
  }
  ok(line, `entry: the core is a straight line to 120 at ${fullAt} fresh tiles, no feature points on the way`);
  await e.extra!(ok);
  // The real paths: a run with no input scores 0 at every level; a single tap at least 1.
  for (const level of LEVELS) {
    const idle = circuitRunThroughServer(CIRCUIT_DEALS[level][0]!, [], level).result;
    const tap = circuitRunThroughServer(CIRCUIT_DEALS[level][0]!, [turn(30, 0, 0)], level).result;
    ok(idle.score === 0 && !idle.flagged && tap.score >= 1 && !tap.flagged, `${level}: no input scores 0 through the server, one tap ${tap.score} (at least 1)`);
  }
  const parts0 = circuitStdParts({ ...ctInit(2), rev: 4 });
  ok(parts0 === null, "a state on another revision has no circuitRev 1 parts");
}

/* ---------------------------------------------------------------- 5 */
console.log("5. phone logs replay on the server to the live score");
{
  for (const level of LEVELS) {
    for (const skill of ["weak", "average", "great", "elite"] as const) {
      const seed = CIRCUIT_DEALS[level][7]!;
      const events = circuitBotEvents(seed, level, skill);
      const { raw, live, result } = circuitRunThroughServer(seed, events, level);
      const decoded = decodeCircuitRun(raw);
      ok(!result.flagged && result.score === circuitGameFor(level).score(live) && result.desyncTick === null && decoded !== null && JSON.stringify(decoded.events) === JSON.stringify(events), `${level} ${skill} bot: encoded, decoded and replayed to the live score ${result.score}, unflagged`);
    }
    const seed = CIRCUIT_DEALS[level][8]!;
    const { events } = circuitOracleEvents(seed, level);
    const { result, live } = circuitRunThroughServer(seed, events, level);
    ok(!result.flagged && result.score === 200 && circuitGameFor(level).score(live) === 200, `${level} oracle: replayed to 200, unflagged`);
  }
}

/* ---------------------------------------------------------------- 6 */
console.log("6. tampered answers");
{
  const seed = CIRCUIT_DEALS.normal[2]!;
  const events = circuitBotEvents(seed, "normal", "good");
  const { raw, result } = circuitRunThroughServer(seed, events, "normal");
  const parts = raw.split("|");
  const inflated = [parts[0], String(Number(parts[1]) + 50), ...parts.slice(2)].join("|");
  const r1 = replayCircuitRun(seed, inflated);
  ok(r1.flagged && r1.score === result.score, `a claimed score 50 higher is flagged and the server keeps its own ${r1.score}`);
  const r2 = replayCircuitRun(seed + 1, raw);
  ok(r2.flagged, "the log replayed on another seed is flagged (its checkpoints don't match)");
  let crashed = false;
  for (const bad of ["", "garbage", "1|2|3", `${seed}|0|1:1:99:99:0:0|4500|`, `${seed}|0|x:y:z|4500|`, "|||||||"]) {
    try {
      const r = replayCircuitRun(seed, bad);
      if (typeof r.score !== "number" || r.score < 0 || r.score > 200) crashed = true;
    } catch {
      crashed = true;
    }
  }
  ok(!crashed, "malformed answers replay without a crash to a score from 0 to 200");
  const outOfRange: ArcadeInputEvent[] = [{ t: 20, k: CT_INPUT_TURN, a: 40, b: -3, c: 0, d: 0 }, { t: 21, k: 9, a: 1, b: 1, c: 0, d: 0 }];
  const enc = encodeCircuitRun({ seed, claimedScore: 0, events: outOfRange, endTick: CT_RUN_TICKS, checkpoints: [] });
  let fine = true;
  try {
    const r = replayCircuitRun(seed, enc);
    fine = r.score >= 0 && r.score <= 200;
  } catch {
    fine = false;
  }
  ok(fine, "inputs out of range (a turn off the board, an unknown kind) are repaired or flagged without a crash");
}

/* ---------------------------------------------------------------- 7 */
console.log(`7. the deal (${FULL ? "every seed" : "a sample a level; CHECKS_FULL=1 for every seed"})`);
{
  for (const level of LEVELS) {
    const list = CIRCUIT_DEALS[level];
    ok(list.length === 150 && new Set(list).size === list.length && list.every((s) => Number.isInteger(s) && s >= 0), `${level}: 150 distinct whole seeds`);
    if (!FULL) {
      const sample = [0, 41, 99, list.length - 1].map((i) => list[i]!);
      const bad = proveSeeds(level, sample);
      for (const b of bad) console.log(`    ${b}`);
      ok(bad.length === 0, `${level}: ${sample.length} deal seeds re-proved at 200 by the oracle through the server replay`);
    }
  }
  if (FULL) {
    // Every seed of every level, in four processes side by side.
    const n = 4;
    const parts = await Promise.all(
      Array.from({ length: n }, (_, i) =>
        new Promise<{ count: number; bad: string[] } | null>((resolve) => {
          const child = spawn("bun", [new URL(import.meta.url).pathname], { env: { ...process.env, CIRCUIT_PROVE_PART: `${i + 1}/${n}` }, stdio: ["ignore", "pipe", "ignore"] });
          let out = "";
          child.stdout.on("data", (d) => (out += String(d)));
          child.on("close", () => {
            const line = out.trim().split("\n").pop() ?? "";
            try {
              resolve(JSON.parse(line) as { count: number; bad: string[] });
            } catch {
              resolve(null);
            }
          });
        }),
      ),
    );
    const count = parts.reduce((a, p) => a + (p?.count ?? 0), 0);
    const bad = parts.flatMap((p) => p?.bad ?? ["a proving process failed"]);
    for (const b of bad) console.log(`    ${b}`);
    ok(bad.length === 0 && count === LEVELS.reduce((a, l) => a + CIRCUIT_DEALS[l].length, 0), `every level's ${count} deal seeds re-proved at 200 by the oracle through the server replay`);
  }
  const all = LEVELS.flatMap((l) => CIRCUIT_DEALS[l]);
  ok(new Set(all).size === all.length, "no seed is in two levels' lists");
  for (const level of LEVELS) {
    const p = withDealOptions({ pins: ["circuitPreSplit"] }, () => generateCircuit(12345, level));
    const read = circuitDealOf(p);
    ok(
      read !== null && p.seed === circuitDealSeed(12345, level) && CIRCUIT_DEALS[level].includes(p.seed) && p.circuitRev === 2 && (level === "normal" ? !("level" in p) : p.level === level) && read.level === p.level,
      `${level}: the puzzle carries a seed from its own deal, circuitRev 2${level === "normal" ? ", and no level" : `, and level ${level}`}`,
    );
  }
  ok(generateCircuit(99).seed === generateCircuit(99).seed && generateCircuit(99).seed !== generateCircuit(100).seed, "the deal is the room seed's, the same every time");
  ok(circuitDealOf({ type: "circuit", seed: 1, circuitRev: 1, level: "normal" }) === null && circuitDealOf({ type: "circuit", seed: 1.5, circuitRev: 1 }) === null && circuitDealOf({ type: "circuit", seed: 1, circuitRev: 1 })?.circuitRev === 1 && circuitDealOf({ type: "circuit", seed: 1, circuitRev: 4 }) === null, "a stored Normal carries no level; odd seeds and stamps don't read");
  ok(CIRCUIT_TIME_MS === 78_000, `the round's clock is the 75 s run and 3 s more (${CIRCUIT_TIME_MS} ms)`);
}

/* ---------------------------------------------------------------- 8 */
console.log("8. the levels");
{
  const L = LEVELS.map((l) => CIRCUIT_LEVELS[l]);
  ok(new Set(L.map((l) => JSON.stringify(l))).size === 4, "the four levels' data are distinct");
  const rising = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) > f(L[i - 1]!));
  const falling = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) < f(L[i - 1]!));
  ok(rising((l) => l.speedStart) && rising((l) => l.speedEnd), "the pulse is faster at every step up, at the start and at the buzzer");
  ok(falling((l) => l.firstWait) && falling((l) => l.relaunchWait), "the countdowns are shorter at every step up");
  ok(falling((l) => l.cross) && rising((l) => l.straight) && falling((l) => l.fadeTicks), "fewer crosses, more straights and quicker fades at every step up");
  ok(rising((l) => l.coreFull), "the Wire run part asks for more fresh tiles at every step up");
  ok(L.every((l) => l.straight + l.corner + l.cross === 100 && l.speedEnd > l.speedStart && l.sparks >= 3), "every level's mix sums to 100, its speed rises and it has at least three sparks");
  ok(L[0]!.sparks > L[1]!.sparks && L[1]!.sparks === L[2]!.sparks && L[2]!.sparks === L[3]!.sparks, "Easy has a spark more; Normal, Hard and Expert three");
  ok(JSON.stringify(ctInit(5, "hard").lv) === JSON.stringify(CIRCUIT_LEVELS.hard) && ctInit(5, "hard").level === 2 && ctInit(5).level === 1, "the level is carried in the state from init");
}

/* ---------------------------------------------------------------- 9 */
console.log("9. the reveal's run trace and picture");
{
  ok(LEVELS.map((l) => CIRCUIT_LEVELS[l].coreFull).join(",") === "101,120,139,158", "the Wire run is full at 101 / 120 / 139 / 158 fresh tiles (round 2: each round-1 figure × 120 ÷ 95)");
  const { circuitTraceOf } = await import("../src/lib/duel/circuitTrace");
  const { paintCircuitRun, CT_RUN_W, CT_RUN_H } = await import("../src/lib/arcade/circuit.renderer");
  const { createCanvas } = await import("@napi-rs/canvas");
  let agree = true;
  let painted = true;
  let sawBurn = false;
  let sawLoop = false;
  let sawOd = false;
  for (const level of LEVELS) {
    const seed = CIRCUIT_DEALS[level][3]!;
    for (const who of ["oracle", "average", "weak"] as const) {
      const events = who === "oracle" ? circuitOracleEvents(seed, level).events : circuitBotEvents(seed, level, who);
      const { raw, result } = circuitRunThroughServer(seed, events, level);
      const t = circuitTraceOf(seed, raw, level);
      const fresh = t.steps.filter((st) => st.fresh).length;
      const od = t.steps.filter((st) => st.fresh && st.od).length;
      const loops = t.steps.filter((st) => !st.fresh).length;
      const releases = t.sources.length + t.burns.filter((b) => b.cause === CT_BURN_SOURCE).length;
      const same = t.result.score === result.score && fresh === result.fresh && od === result.odFresh && loops === result.loops && t.burns.length === result.burns && releases === result.state.src.k + (result.state.pulse || result.state.ended === 2 ? 1 : 0);
      if (!same) {
        agree = false;
        console.log(`    ${level} ${who}: trace ${fresh}/${od}/${loops}/${t.burns.length}/${releases} vs run ${result.fresh}/${result.odFresh}/${result.loops}/${result.burns}/${result.state.src.k}`);
      }
      sawBurn ||= t.burns.length > 0;
      sawLoop ||= loops > 0;
      sawOd ||= od > 0;
      try {
        const c = createCanvas(CT_RUN_W, CT_RUN_H);
        paintCircuitRun(c.getContext("2d") as unknown as CanvasRenderingContext2D, t);
      } catch (e) {
        painted = false;
        console.log(`    ${level} ${who}: ${String(e)}`);
      }
    }
  }
  ok(agree, "the trace counts every fresh tile, overdrive tile, loop, burn-out and source the sim counted");
  ok(sawBurn && sawOd, "the runs traced include burn-outs and overdrive tiles");
  void sawLoop;
  ok(painted, "the run picture paints every traced run");
  const idle = circuitTraceOf(CIRCUIT_DEALS.normal[0]!, "", "normal");
  ok(idle.steps.length === 0 || idle.result.state.acted === 0, "an empty answer traces without error");
}

void CT_S;
if (failures.length) {
  console.log(`FAIL circuit-check: ${failures.length} of ${checks} checks failed (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS circuit-check: ${checks} checks (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
