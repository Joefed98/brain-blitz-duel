/**
 * divide-check (The Divide, divideRev 1, Joulz, Dec 2026; docs/arcade-standard/divide.md):
 *
 *  1. the sim is integer-only and pure: no Math.random, Date, performance or float maths in src/lib/arcade/divide.ts;
 *     a step never changes the state it is given; the same seed and log give the same checksums, run twice;
 *  2. the same field for every player: the plan comes from the seed and level alone, and two players playing
 *     differently see the same sparks in the same places at the same ticks;
 *  3. the rules, on built runs: the spark starts on the border and a tap stops it only on land; stepping off land lays
 *     a trail; it can't turn into its own trail or straight back; reaching land closes the loop and claims the trail and
 *     every pocket without a spark; a spark on the trail cuts it (a life, back to the anchor); out of lives ends it; the
 *     buzzer at 60 s; the chain only from loops of 5 % (24 cells) or more, within 6 s, capped at ×3; beacons count once;
 *  4. the score: the parts sum to 200; no input 0, any played run at least 1; Clean and Speed only with the target;
 *  5. the server path: oracle and bot logs, encoded as the phone encodes them, replay to the phone's score unflagged;
 *     a tampered score is flagged; garbage never crashes; a stored puzzle off divideRev 1 is not read as The Divide's;
 *  6. the deal: four lists of DIVIDE_DEAL_SIZE distinct seeds; a sample re-proved at exactly 200 through the server
 *     replay (CHECKS_FULL=1: every seed); generateDivide stores the level only off Normal;
 *  7. the levels: plain data, each a step harder than the one before;
 *  8. the bounds rule: cells are drawn on exactly the collision cells, a spark's hot core plus the wire's core sit
 *     within 2 px of the hit radius at phone sizes, and the 3D camera puts scene (x, −y) on canvas pixel (x, y).
 *
 *   bun scripts/divide-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  divideCell, divideCentre, divideChecksum, divideClaim, divideGameFor, divideHazardAt, divideInit, divideIsBorder, dividePlan, divideScore, divideStdParts,
  divideStep, divideTargetCells, DIVIDE_BEACONS, DIVIDE_CELL, DIVIDE_CHAIN_FLOOR, DIVIDE_COLS, DIVIDE_CU, DIVIDE_FIELD, DIVIDE_HIT, DIVIDE_INPUT,
  DIVIDE_LEVELS, DIVIDE_LIVES, DIVIDE_REV_DEEP, DIVIDE_ROWS, DIVIDE_RUN_TICKS, DIVIDE_SPARK_R, DIVIDE_STD_SPEC, DIVIDE_TAP, DIVIDE_TRAIL_W, DIVIDE_UP,
  DIVIDE_DOWN, DIVIDE_LEFT, DIVIDE_RIGHT, type DivideState,
} from "../src/lib/arcade/divide";
import { divideDealOf, replayDivideRun } from "../src/lib/duel/divide";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { generateDivide } from "../src/lib/duel/divide.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { divideCellRect, divideLayout, divideToScreen } from "../src/lib/arcade/divide.renderer";
import { divideCamera } from "../src/lib/three/games/divide3d";
import { divideAnswerFor, divideOracleRun, dividePlay } from "./divide-oracle";
import { DIVIDE_BOTS } from "./divide-bots";
import { DIVIDE_DEAL_LEVELS, DIVIDE_DEAL_SIZE } from "./divide-deal";
import type { Level } from "../src/lib/levels/levels";

console.warn = () => {};
console.error = () => {};
const realLog = console.log;
console.log = (...a: unknown[]) => {
  if (typeof a[0] === "string" && a[0].startsWith("[divide]")) return;
  realLog(...a);
};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: DIVIDE_INPUT, a, b: 0, c: 0, d: 0 });

/** Runs a log on the live sim to its end (or `until`), returning every 300-tick checksum and the final state. */
function run(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal", until = Infinity): { sums: number[]; state: DivideState } {
  const at = new Map(events.map((e) => [e.t, e]));
  let s = divideInit(seed, level);
  const sums: number[] = [];
  while (!s.ended && s.tick < until) {
    s = divideStep(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 300 === 0) sums.push(divideChecksum(s));
  }
  return { sums, state: s };
}
/** A state with no sparks (rules tests on a quiet field). */
function quiet(seed = 7, level: Level = "normal"): DivideState {
  const s = divideInit(seed, level);
  return { ...s, plan: { hazards: [], beacons: s.plan.beacons } };
}
function steps(s: DivideState, events: Record<number, number>, n: number): DivideState {
  for (let i = 0; i < n && !s.ended; i++) {
    const a = events[s.tick + 1];
    s = divideStep(s, a ? ev(s.tick + 1, a) : null);
  }
  return s;
}

/* 1. Integer-only and pure. */
{
  const src = readFileSync(new URL("../src/lib/arcade/divide.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Date.", "performance.", "Math.sin", "Math.cos", "Math.sqrt", "Math.hypot", "Math.atan2", "Math.round", "Math.pow"])
    ok(!src.includes(bad), `sim uses no ${bad}`);
  ok(!/\d\.\d/.test(src), "sim has no float literal");
  const s0 = divideInit(11);
  const frozen = JSON.stringify(s0);
  divideStep(s0, ev(1, DIVIDE_UP));
  ok(JSON.stringify(s0) === frozen, "a step never changes its input");
  for (const level of DIVIDE_DEAL_LEVELS) {
    const seed = DIVIDE_DEALS[level][3]!;
    const p = dividePlay(seed, level, DIVIDE_BOTS[2]!.policy);
    const a = run(seed, p.events, level);
    const b = run(seed, p.events, level);
    ok(a.sums.length > 0 && JSON.stringify(a.sums) === JSON.stringify(b.sums), `${level}: same seed + log → same checksums`);
    ok(divideScore(a.state) === divideScore(b.state), `${level}: same score twice`);
  }
}

/* 2. The same field for every player. */
{
  for (const level of DIVIDE_DEAL_LEVELS) {
    const seed = DIVIDE_DEALS[level][0]!;
    ok(JSON.stringify(dividePlan(seed, level)) === JSON.stringify(dividePlan(seed, level)), `${level}: plan is a function of seed + level`);
    const p1 = run(seed, [ev(5, DIVIDE_UP)], level, 900).state;
    const p2 = run(seed, [ev(5, DIVIDE_LEFT), ev(40, DIVIDE_UP)], level, 900).state;
    const same = p1.plan.hazards.every((h, i) => JSON.stringify(divideHazardAt(h, 777)) === JSON.stringify(divideHazardAt(p2.plan.hazards[i]!, 777)));
    ok(same && JSON.stringify(p1.plan.beacons) === JSON.stringify(p2.plan.beacons), `${level}: two players see the same sparks and beacons`);
    ok(p1.plan.beacons.length === DIVIDE_BEACONS && p1.plan.beacons.every((b) => !divideIsBorder(b % DIVIDE_COLS, Math.floor(b / DIVIDE_COLS))), `${level}: three beacons in the open field`);
  }
}

/* 3. The rules. */
{
  const s0 = quiet();
  ok(s0.lives === DIVIDE_LIVES && s0.land === 0 && !s0.trail.length, "starts with 3 lives, no land, no trail");
  const startCell = divideCell(Math.floor(s0.px / DIVIDE_CU), Math.floor(s0.py / DIVIDE_CU));
  ok(divideIsBorder(startCell % DIVIDE_COLS, Math.floor(startCell / DIVIDE_COLS)), "the spark starts on the border");
  // Moving along the border lays no trail; a tap on land stops it.
  let s = steps(s0, { 1: DIVIDE_LEFT }, 30);
  ok(!s.trail.length && s.dir === DIVIDE_LEFT && s.px < s0.px, "moving along the border lays no trail");
  s = steps(s, { [s.tick + 1]: DIVIDE_TAP }, 12);
  ok(s.dir === 0, "a tap stops the spark on land");
  // Up off the border: a trail.
  let t = steps(s0, { 1: DIVIDE_UP }, 6 * 4 + 1);
  ok(t.trail.length >= 2 && t.anchor >= 0, "stepping off land lays a trail");
  const trailBefore = t.trail.length;
  // Straight back is refused; tapping off land doesn't stop it.
  t = steps(t, { [t.tick + 1]: DIVIDE_DOWN }, 6);
  ok(t.dir === DIVIDE_UP && t.trail.length > trailBefore, "straight back into the trail is refused");
  t = steps(t, { [t.tick + 1]: DIVIDE_TAP }, 6);
  ok(t.dir === DIVIDE_UP, "a tap off land does not stop the spark");
  // A box: up 5, right 4, down to the border → a loop closes and claims the inside.
  let b = steps(s0, { 1: DIVIDE_UP }, 6 * 5);
  b = steps(b, { [b.tick + 1]: DIVIDE_RIGHT }, 6 * 4);
  b = steps(b, { [b.tick + 1]: DIVIDE_DOWN }, 6 * 6);
  ok(b.loops.length === 1 && !b.trail.length && b.land > 0, "reaching land closes the loop");
  ok(b.land === b.loops[0]!.n && b.claim !== null && b.claim.cells.length === b.land, "the loop's cells are the land gained");
  // Turning into its own trail is refused (a spiral back into the trail).
  let sp = steps(s0, { 1: DIVIDE_UP }, 6 * 6);
  sp = steps(sp, { [sp.tick + 1]: DIVIDE_RIGHT }, 6);
  sp = steps(sp, { [sp.tick + 1]: DIVIDE_DOWN }, 6);
  ok(sp.dir === DIVIDE_DOWN && sp.trail.length >= 6, "the spiral is under way");
  sp = steps(sp, { [sp.tick + 1]: DIVIDE_LEFT }, 1);
  ok(sp.dir === DIVIDE_DOWN, "turning into its own trail is refused");
  // The claim keeps pockets with a spark and takes the rest.
  {
    const owned = new Array<number>(DIVIDE_COLS * DIVIDE_ROWS).fill(0);
    for (let r = 0; r < DIVIDE_ROWS; r++) for (let c = 0; c < DIVIDE_COLS; c++) if (divideIsBorder(c, r) || c === 10) owned[divideCell(c, r)] = 1;
    const spark = { k: 1, x0: 0, y0: 0, x1: 0, y1: 0, s0: 0, v: 0, sx: divideCentre(5), sy: divideCentre(10), vx: 0, vy: 0, from: 0 };
    const claimed = divideClaim(owned, [spark], 1);
    ok(claimed.length > 0 && claimed.every((c) => c % DIVIDE_COLS > 10), "the pocket with a spark stays open, the other is claimed");
    const none = divideClaim(owned, [], 1);
    const left = none.filter((c) => c % DIVIDE_COLS < 10).length;
    const right = none.filter((c) => c % DIVIDE_COLS > 10).length;
    ok(none.length > 0 && (left === 0 || right === 0), "with no spark the largest pocket stays open");
  }
  // A spark on the trail cuts it.
  {
    const base = divideInit(7);
    const sx = divideCentre(10);
    const spark = { k: 1, x0: sx, y0: divideCentre(29), x1: sx, y1: divideCentre(29), s0: 0, v: 0, sx, sy: divideCentre(29), vx: 0, vy: 0, from: 0 };
    let c = { ...base, plan: { hazards: [spark], beacons: base.plan.beacons } };
    c = steps(c, { 1: DIVIDE_UP }, 6 * 6);
    ok(c.cuts === 1 && c.lives === DIVIDE_LIVES - 1 && !c.trail.length && c.cut !== null, "a spark on the trail cuts it and costs a life");
    ok(c.py === divideCentre(DIVIDE_ROWS - 2) || c.py === divideCentre(DIVIDE_ROWS - 1), "after a cut the spark is back at its anchor");
    ok(DIVIDE_HIT === (DIVIDE_SPARK_R + DIVIDE_TRAIL_W) * 256, "the hit radius is the spark's plus the wire's");
    let d = c;
    for (let i = 0; i < 3 && !d.ended; i++) d = steps(d, { [d.tick + 1]: DIVIDE_UP }, 6 * 6);
    ok(d.ended === 2 && d.lives === 0, "out of lives ends the run");
  }
  // The buzzer.
  const idle = run(7, [ev(3, DIVIDE_LEFT)]).state;
  ok(idle.ended === 3 && idle.tick === DIVIDE_RUN_TICKS, "the buzzer ends the run at 60 s");
  // The chain floor, on every bot run: a loop under the floor never joins the chain, the chain never passes ×3.
  for (const level of DIVIDE_DEAL_LEVELS) {
    for (const bot of DIVIDE_BOTS) {
      const seed = DIVIDE_DEALS[level][5]!;
      const st = run(seed, dividePlay(seed, level, bot.policy).events, level).state;
      ok(st.loops.every((l) => (l.n < DIVIDE_CHAIN_FLOOR ? l.chain === 0 : l.chain >= 1 && l.chain <= 3)), `${level}/${bot.name}: only 5 % loops chain, ×3 at most`);
      ok(st.chainPts <= 20 && st.beacons <= DIVIDE_BEACONS && st.land <= DIVIDE_FIELD, `${level}/${bot.name}: caps hold`);
    }
  }
  ok(DIVIDE_CHAIN_FLOOR * 20 === DIVIDE_FIELD, "the chain floor is 5 % of the field");
}

/* 4. The score. */
{
  ok(DIVIDE_STD_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200, "parts sum to 200");
  ok(DIVIDE_STD_SPEC.parts.map((p) => `${p.label} ${p.max}`).join(", ") === "Land 100, Beacons 40, Clean 25, Chain 20, Speed 15", "Land 100, Beacons 40, Clean 25, Chain 20, Speed 15");
  ok(divideScore(run(7, []).state) === 0, "no input scores 0");
  ok(divideScore(run(7, [ev(3, DIVIDE_LEFT)]).state) >= 1, "a played run scores at least 1");
  const noTarget = run(7, [ev(3, DIVIDE_UP)]).state;
  const parts = divideStdParts(noTarget)!;
  ok(!noTarget.targetTick && parts.find((p) => p.key === "clean")!.points === 0 && parts.find((p) => p.key === "speed")!.points === 0, "Clean and Speed only with the target");
  ok(divideStdParts({ ...noTarget, rev: 0 }) === null, "a state off divideRev 1 has no parts");
}

/* 5. The server path. */
{
  for (const level of DIVIDE_DEAL_LEVELS) {
    const seed = DIVIDE_DEALS[level][1]!;
    for (const bot of DIVIDE_BOTS.slice(0, 4)) {
      const p = dividePlay(seed, level, bot.policy);
      const r = replayDivideRun(seed, divideAnswerFor(seed, level, p.events), level);
      ok(!r.flagged && r.score === divideScore(run(seed, p.events, level).state), `${level}/${bot.name}: server replay = phone score, unflagged`);
    }
    const o = divideOracleRun(seed, level);
    ok(!o.result.flagged && o.result.score === 200, `${level}: oracle replays to 200 on a dealt seed`);
    const bad = o.answer.replace(/"claimedScore":\d+/, '"claimedScore":150');
    if (bad !== o.answer) ok(replayDivideRun(seed, bad, level).score === 200, `${level}: a tampered claim never moves the stored score`);
  }
  let crashed = false;
  for (const raw of ["", "{", "null", '{"events":[[1,11,99,0,0,0]]}', '{"events":"x"}']) {
    try {
      const r = replayDivideRun(5, raw);
      if (typeof r.score !== "number") crashed = true;
    } catch {
      crashed = true;
    }
  }
  ok(!crashed, "garbage logs never crash the replay");
  ok(divideDealOf({ type: "divide", seed: 5, divideRev: 1 }) !== null, "a divideRev 1 puzzle reads");
  ok(divideDealOf({ type: "divide", seed: 5 }) === null && divideDealOf({ type: "divide", seed: 5, divideRev: 2 })?.divideRev === 2 && divideDealOf({ type: "divide", seed: 5, divideRev: 4 }) === null, "a divideRev 2 puzzle reads; one with no stamp or an unknown one is not read as The Divide's");
  ok(divideDealOf({ type: "storm", seed: 5, divideRev: 1 }) === null, "another game's puzzle is not read");
}

/* 6. The deal. */
{
  for (const level of DIVIDE_DEAL_LEVELS) {
    const list = DIVIDE_DEALS[level];
    ok(list.length === DIVIDE_DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DIVIDE_DEAL_SIZE} distinct seeds`);
    const sample = FULL ? list : [0, 37, 74, list.length - 1].map((i) => list[i]!);
    for (const seed of sample) {
      const r = divideOracleRun(seed, level).result;
      ok(!r.flagged && r.score === 200, `${level} seed ${seed}: 200 through the server replay`);
    }
    const g = withDealOptions({ pins: ["dividePreCage"] }, () => generateDivide(12345, level));
    ok(g.divideRev === DIVIDE_REV_DEEP && list.includes(g.seed) && (level === "normal" ? !("level" in g) : g.level === level), `${level}: generateDivide deals from the list, level stored only off Normal`);
  }
}

/* 7. The levels. */
{
  const order = ["easy", "normal", "hard", "expert"] as const;
  for (let i = 1; i < order.length; i++) {
    const a = DIVIDE_LEVELS[order[i - 1]!];
    const b = DIVIDE_LEVELS[order[i]!];
    ok(b.target >= a.target, `${order[i]}: target at least ${order[i - 1]}'s`);
    ok(dividePlan(9, order[i]!).hazards.length >= dividePlan(9, order[i - 1]!).hazards.length, `${order[i]}: at least as many sparks`);
  }
  ok(divideTargetCells(DIVIDE_LEVELS.normal) > 0 && JSON.stringify(DIVIDE_LEVELS) === JSON.stringify(JSON.parse(JSON.stringify(DIVIDE_LEVELS))), "levels are plain data");
}

/* 8. The bounds rule. */
{
  // The stage fits the 480 × 816 world at one scale (fitWorld), so its canvas keeps the world's aspect: about 313 × 533 at
  // 375×667 and 390 × 663 at 390×844; also a desktop size, and canvases a pixel off the aspect either way.
  for (const [w, h] of [[313, 533], [390, 663], [480, 816], [600, 1020], [314, 533], [390, 662]] as const) {
    const L = divideLayout({ width: w, height: h });
    const sx = L.cw / DIVIDE_CELL;
    const sy = L.ch / DIVIDE_CELL;
    for (const cell of [0, divideCell(7, 9), divideCell(19, 33)]) {
      const r = divideCellRect(L, cell);
      const [cx, cy] = divideToScreen(L, divideCentre(cell % DIVIDE_COLS), divideCentre(Math.floor(cell / DIVIDE_COLS)));
      ok(Math.abs(cx - (r.x + r.w / 2)) < 0.01 && Math.abs(cy - (r.y + r.h / 2)) < 0.01, `${w}x${h}: cell ${cell} drawn on its collision cell`);
    }
    ok(Math.abs(L.x0 + DIVIDE_COLS * L.cw - (w - L.f)) < 0.01 && Math.abs(L.y0 + DIVIDE_ROWS * L.ch - (h - L.f)) < 0.01, `${w}x${h}: the grid fills the frame`);
    // The drawn hit edge: the spark's hot core (rc) plus the wire's 4.5 px core / 2.
    const rc = (DIVIDE_SPARK_R * Math.min(L.cw, L.ch)) / DIVIDE_CELL;
    const drawn = rc + 2.25;
    const hitX = (DIVIDE_SPARK_R + DIVIDE_TRAIL_W) * sx;
    const hitY = (DIVIDE_SPARK_R + DIVIDE_TRAIL_W) * sy;
    ok(Math.abs(drawn - hitX) <= 2 && Math.abs(drawn - hitY) <= 2, `${w}x${h}: drawn hit edge ${drawn.toFixed(1)} px within 2 px of ${hitX.toFixed(1)} / ${hitY.toFixed(1)}`);
    const cam = divideCamera(w, h);
    const m = cam.viewProj;
    const proj = (x: number, y: number) => {
      const X = m[0]! * x + m[4]! * -y + m[12]!;
      const Y = m[1]! * x + m[5]! * -y + m[13]!;
      const W = m[3]! * x + m[7]! * -y + m[15]!;
      return [((X / W + 1) / 2) * w, ((1 - Y / W) / 2) * h];
    };
    const [px, py] = proj(123, 456);
    ok(Math.abs(px - 123) < 0.01 && Math.abs(py - 456) < 0.01, `${w}x${h}: the 3D camera puts scene (x, −y) on pixel (x, y)`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`divide-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`divide-check: PASS (${checks} checks${FULL ? ", full deal" : ""})`);
