/**
 * The Divide, divideRev 2 (22 Dec 2026; docs/gameplay/games/divide.md, docs/arcade-standard/divide.md). divideRev 1's own
 * check (divide-check) still proves the field, the capture and the bounds both stamps share.
 *
 *  1. divideRev 1 rounds replay and score exactly as before (runs frozen from the code before this change), and its
 *     arcade-standard entry still holds;
 *  2. the two stamps differ in the chain alone: the same log leaves the same land, beacons, cuts and clock;
 *  3. deep and shallow: the page's own examples (two deep claiming 32: land only; three deep claiming 24: it counts); deep
 *     but small doesn't; running alongside land, or round its corner, never counts as deep;
 *  4. the chain: 0, 5, 10 and the last 5; exactly 6 s is in time and a tick more isn't; a shallow capture scores nothing and
 *     leaves the timer alone; a cut ends the chain and keeps its points; a cut on the closing tick beats the close;
 *  5. the end: a loop closed on the last tick counts, an open wire doesn't; everything earned ends the run;
 *  6. dealt seeds proved at 200 through the server replay by a player whose swipes are at least 150 ms apart (a sample a
 *     level; every seed with CHECKS_FULL=1 or --full; --part=k/n for a share of them);
 *  7. bots through the server's replay, and tampered logs;
 *  8. what the player is told: why a capture counted or didn't, how deep the trip is, and the time left.
 *
 *   bun scripts/divide2-check.ts [--full] [--part=1/4]
 */
import {
  DIVIDE_BOUNCE, DIVIDE_COLS, DIVIDE_CU, DIVIDE_DEEP, DIVIDE_LEVELS_V2, DIVIDE_REV_DEALT, DIVIDE_REV_DEEP, DIVIDE_RUN_TICKS, divideCell, divideCentre, divideDepth, divideInit, divideScore, divideStdParts,
  divideStep, divideTargetCells, type DivideHazard, type DivideState,
} from "../src/lib/arcade/divide";
import { divideDealOf, replayDivideRun } from "../src/lib/duel/divide";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { generateDivide } from "../src/lib/duel/divide.server";
import { LEVELS } from "../src/lib/levels/levels";
import { entryV1 } from "./arcade-standard/divide";
import { DIVIDE_BOTS } from "./divide-bots";
import { divideAnswerFor, dividePlay, runPlan } from "./divide-oracle";
import { deepRun, divideRun2, SWIPE_GAP, swipeGap } from "./divide2-lib";
import { rev1Failures } from "./joulz-rev1-lib";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const [UP, RIGHT, DOWN, LEFT] = [1, 2, 3, 4];
const go = (...legs: [number, number][]) => legs.flatMap(([dir, n]) => new Array<number>(n).fill(dir));
/** A quiet field: no sparks, the beacons where they are dealt. */
function quiet(): DivideState {
  const s = divideInit(7, "normal", DIVIDE_REV_DEEP);
  return { ...s, plan: { ...s.plan, hazards: [] } };
}
/** Runs a route from a state at home: over land first, then the loop. */
const route = (s: DivideState, land: number[], loop: number[]) => runPlan(s, { land, wait: 0, loop }, null);
/** From the start to the bottom-left corner of the open field, on land. */
const CORNER = go([UP, 1], [LEFT, 8]);
const SHALLOW = go([UP, 2], [RIGHT, 15], [DOWN, 2]);
const DEEP = go([UP, 3], [RIGHT, 7], [DOWN, 3]);

/* 1. divideRev 1, as it was. */
{
  const { runs, failures: bad } = rev1Failures("divide", (run) => replayDivideRun(run.seed, run.raw, run.level));
  ok(runs >= 16, `divideRev 1: at least 16 frozen runs (got ${runs})`);
  for (const b of bad) failures.push(b);
  ok(bad.length === 0, "divideRev 1: every frozen run replays to the same score, parts and final state");
  const e = entryV1;
  ok(e.parts.reduce((a, p) => a + p.max, 0) === 200 && e.parts[0]!.key === "core" && e.rev === 1, "divideRev 1's entry: parts sum to 200, the core first");
  for (const r of await e.perfect()) ok(r.score === 200 && e.parts.every((p) => r.parts![p.key] === p.max), `divideRev 1's entry: ${r.label} scores 200, every part full`);
  for (const r of await e.played!()) ok(r.score === r.want, `divideRev 1's entry: ${r.label} scores ${r.want}`);
  for (const r of await e.idle!()) ok(r.score === 0, `divideRev 1's entry: ${r.label} scores 0`);
  const { fullAt, at, parts } = e.core!;
  let line = true;
  for (let v = 0; v < fullAt; v++) if (parts(at(v))![0]!.points !== Math.floor((100 * v) / fullAt)) line = false;
  ok(line && parts(at(fullAt))![0]!.points === 100, "divideRev 1's entry: Land is a straight line to its target");
  await e.extra!(ok);
}

/* 2. The chain is all that differs. */
{
  ok(DIVIDE_REV_DEALT === DIVIDE_REV_DEEP, "deal: new rounds are dealt on divideRev 2");
  const strip = (s: DivideState) => JSON.stringify([s.owned, s.land, s.bmask, s.cuts, s.lives, s.px, s.py, s.claimHash, s.targetTick, s.loops.map((l) => [l.t, l.n, l.at])]);
  let compared = 0;
  let same = true;
  for (const seed of DIVIDE_DEALS.normal.slice(0, 4)) {
    // A run that never fills the chain, so neither stamp ends it early.
    const { events } = dividePlay(seed, "normal", { ...DIVIDE_BOTS[3]!.policy, maxGain: 23, chainAware: false });
    const one = replayDivideRun(seed, divideAnswerFor(seed, "normal", events, 1), "normal").state;
    const two = replayDivideRun(seed, divideAnswerFor(seed, "normal", events, 2), "normal", undefined, 2).state;
    if (one.ended === 1 || two.ended === 1) continue;
    compared += one.loops.length;
    if (strip(one) !== strip(two)) same = false;
  }
  ok(compared > 8 && same, `rules: one log leaves the same land, beacons, cuts and clock on both stamps (${compared} loops)`);
  ok(!("reach" in divideInit(5)) && "reach" in quiet(), "rules: only divideRev 2 carries the trip's depth");
}

/* 3. Deep and shallow. */
{
  ok(DIVIDE_DEEP.depth === 3 && DIVIDE_DEEP.cells === 24 && DIVIDE_DEEP.window === 360, "deep: three cells out, 24 cells claimed, 6 s");
  const flat = route(quiet(), CORNER, SHALLOW).state;
  ok(flat.loops[0]?.n === 32 && flat.loops[0].depth === 2 && flat.loops[0].chain === 0 && flat.land === 32 && flat.chain === 0, "shallow: a two-deep sweep claiming 32 cells wins its land and starts no chain");
  const deep = route(quiet(), CORNER, DEEP).state;
  ok(deep.loops[0]?.n === 24 && deep.loops[0].depth === 3 && deep.loops[0].chain === 1 && deep.chain === 1 && deep.chainPts === 0, "deep: a three-deep loop claiming 24 cells starts the chain, for no points yet");
  const small = route(quiet(), CORNER, go([UP, 3], [RIGHT, 6], [DOWN, 3])).state;
  ok(small.loops[0]?.n === 21 && small.loops[0].depth === 3 && small.chain === 0, "deep but under 24 cells: no chain");
  // Along the border two out, up the side wall as well: however long the trip, never deep.
  const hug = route(quiet(), CORNER, go([UP, 2], [RIGHT, 14], [UP, 12], [RIGHT, 2]));
  ok(hug.closed && hug.state.loops[0]!.n >= 24 && hug.state.loops[0]!.depth === 2 && hug.state.chain === 0, "shallow: a long run two cells off the land, however much it claims, is never deep");
  const owned = new Array<number>(DIVIDE_COLS * 34).fill(0);
  owned[divideCell(8, 20)] = 1;
  ok(divideDepth(owned, divideCell(10, 18)) === 2 && divideDepth(owned, divideCell(9, 19)) === 1 && divideDepth(owned, divideCell(11, 19)) === 3 && divideDepth(owned, divideCell(8, 17)) === 3, "deep: counted corners included, so rounding a corner two cells off stays two");
  // Going back over ground already deep, then shallow, keeps the trip deep.
  const dart = route(quiet(), CORNER, go([UP, 3], [RIGHT, 2], [DOWN, 1], [RIGHT, 10], [DOWN, 2])).state;
  ok(dart.loops[0]!.depth === 3 && dart.chain === 1, "deep: reached at any point of the trip");
}

/* 4. The chain. */
{
  let s = route(quiet(), CORNER, DEEP).state;
  s = route(s, go([RIGHT, 1]), go([UP, 3], [RIGHT, 7], [DOWN, 3])).state;
  ok(s.loops.length === 2 && s.chain === 2 && s.chainPts === 5, "chain: the second deep capture in time is ×2, 5 points");
  const awards: number[] = [];
  const base = route(quiet(), CORNER, []).state;
  const dry = route(quiet(), CORNER, DEEP).state;
  const close = dry.loops[0]!.t;
  for (const [chain, pts] of [[0, 0], [1, 0], [2, 5], [3, 15]] as const) {
    const r = route({ ...quiet(), chain, chainAt: close - 300, chainPts: pts }, CORNER, DEEP).state;
    awards.push(r.chainPts - pts);
  }
  ok(awards.join() === "0,5,10,5", `chain: four deep captures five seconds apart earn 0, 5, 10 and the last 5 (got ${awards.join()})`);
  const at = (gap: number, loop: number[], start: Partial<DivideState> = {}) => {
    const t = route(quiet(), CORNER, loop).state.loops[0]!.t;
    return { t, r: route({ ...quiet(), chain: 2, chainAt: t - gap, chainPts: 5, ...start }, CORNER, loop).state };
  };
  ok(at(360, DEEP).r.chain === 3 && at(360, DEEP).r.chainPts === 15, "chain: closing exactly 6 s after the last is in time");
  ok(at(361, DEEP).r.chain === 1 && at(361, DEEP).r.chainPts === 5, "chain: a tick later the window has gone, and this capture starts a new chain");
  const sh = at(200, SHALLOW);
  ok(sh.r.chain === 2 && sh.r.chainAt === sh.t - 200 && sh.r.chainPts === 5 && sh.r.land === 32, "chain: a shallow capture earns nothing, ends nothing and leaves the timer running");
  const still = (cell: number, from: number): DivideHazard => ({
    k: DIVIDE_BOUNCE, x0: 0, y0: 0, x1: DIVIDE_COLS * DIVIDE_CU, y1: 34 * DIVIDE_CU, s0: 0, v: 0, sx: divideCentre(cell % DIVIDE_COLS), sy: divideCentre(Math.floor(cell / DIVIDE_COLS)), vx: 0, vy: 0, from,
  });
  const q = quiet();
  const spark = (from: number) => ({ ...q, chain: 2, chainAt: close - 100, chainPts: 5, land: 40, bmask: 1, beacons: 1, plan: { ...q.plan, hazards: [still(divideCell(6, 29), from)] } });
  const same = route(spark(close), CORNER, DEEP).state;
  ok(same.cuts === 1 && same.loops.length === 0 && same.lives === q.lives - 1, "cut: a spark on the wire on the very tick it would close cuts it, and nothing is claimed");
  ok(same.chain === 0 && same.chainPts === 5 && same.land === 40 && same.beacons === 1 && same.reach === 0, "cut: the chain ends; its points, the land and the beacons stay");
  ok(route(spark(close + 1), CORNER, DEEP).state.loops.length === 1, "cut: a tick later the loop has closed");
  ok(divideScore({ ...base, acted: 1, ended: 3, tick: DIVIDE_RUN_TICKS, chainPts: 20 }) === 20 && divideStdParts({ ...base, chainPts: 20 })!.find((p) => p.key === "chain")!.max === 20, "score: the chain is worth 20 at most");
}

/* 5. The end. */
{
  const close = route(quiet(), CORNER, DEEP).state.loops[0]!.t;
  const last = route({ ...quiet(), tick: DIVIDE_RUN_TICKS - close }, CORNER, DEEP).state;
  ok(last.ended === 3 && last.tick === DIVIDE_RUN_TICKS && last.loops.length === 1 && last.land === 24, "buzzer: a loop closed on the last tick counts");
  const late = route({ ...quiet(), tick: DIVIDE_RUN_TICKS - close + 1 }, CORNER, DEEP).state;
  ok(late.ended === 3 && late.loops.length === 0 && late.land === 0 && late.trail.length > 0, "buzzer: a wire still out earns nothing");
  const target = divideTargetCells(DIVIDE_LEVELS_V2.normal);
  const ready = { ...quiet(), land: target - 24, bmask: 7, beacons: 3, chain: 3, chainAt: close - 60, chainPts: 10 };
  const all = route(ready, CORNER, DEEP).state;
  ok(all.ended === 1 && divideScore(all) === 200, "end: target, three beacons and a full chain end the run there, at 200");
  ok(route({ ...ready, chainPts: 0, chain: 0 }, CORNER, DEEP).state.ended === 0, "end: with the chain still short, the run goes on after the target");
  ok(divideStep(all, null) === all, "end: a finished run stays as it is");
}

/* 6. The deal. */
{
  for (const level of LEVELS) {
    const list = DIVIDE_DEALS[level];
    const seeds = (FULL ? list : [2, 41, 77, 103].map((i) => list[i]!)).filter((_, i) => i % PARTS === PART - 1);
    const rows = seeds.map((seed) => ({ seed, r: deepRun(seed, level) }));
    const short = rows.filter(({ r }) => r.result.flagged || r.result.score !== 200);
    ok(short.length === 0, `deal (${level}): ${rows.length} seeds proved at 200 through the server replay (short: ${short.map((x) => x.seed).join(", ")})`);
    ok(rows.every(({ r }) => swipeGap(r.events) >= SWIPE_GAP), `deal (${level}): never two swipes within 150 ms`);
    const p = generateDivide(12_345, level);
    ok(p.divideRev === 2 && JSON.stringify(divideDealOf(p)) === JSON.stringify(p), `deal (${level}): the stored puzzle, and the stage reads it`);
  }
}

/* 7. Bots and tampered logs. */
{
  for (const level of LEVELS) {
    const seed = DIVIDE_DEALS[level][9]!;
    for (const bot of DIVIDE_BOTS.slice(0, 4)) {
      const r = divideRun2(seed, level, bot.policy);
      ok(!r.result.flagged && r.result.score === r.liveScore && r.result.desyncTick === null, `replay: ${level} ${bot.name}, encoded as the phone does, replays to the live score unflagged`);
      ok(r.result.loops.every((l) => (l.chain > 0) === (l.n >= DIVIDE_DEEP.cells && (l.depth ?? 0) >= DIVIDE_DEEP.depth)), `rules: ${level} ${bot.name}, every deep loop joined the chain and no other did`);
    }
  }
  const good = deepRun(DIVIDE_DEALS.hard[2]!, "hard");
  const lie = good.raw.replace("|200|", "|150|");
  const again = replayDivideRun(DIVIDE_DEALS.hard[2]!, lie, "hard", undefined, 2);
  ok(lie !== good.raw && again.flagged && again.score === 200, "replay: a wrong claimed score is flagged; the server keeps its own");
}

/* 8. What the player is told. */
{
  const { createCanvas } = await import("@napi-rs/canvas");
  const { divideArtGame, divideLoopWord } = await import("../src/lib/arcade/divide.renderer");
  const word = (n: number, depth: number, chain: number, rev = 2) => divideLoopWord({ rev }, { n, depth, chain });
  ok(/chain started/i.test(word(24, 3, 1)) && /shallow/i.test(word(32, 2, 0)) && /5%/.test(word(21, 3, 0)) && word(8, 1, 0) === "" && word(40, 5, 2) === "", "words: why a capture counted, was too shallow or too small");
  ok(word(32, 2, 0, 1) === "", "words: none on a divideRev 1 round");
  const said = (s: DivideState, rev = 2) => {
    const words: string[] = [];
    const ctx = createCanvas(375, 600).getContext("2d");
    const fill = ctx.fillText.bind(ctx);
    ctx.fillText = ((t: string, x: number, y: number) => {
      words.push(t);
      fill(t, x, y);
    }) as typeof ctx.fillText;
    divideArtGame("normal", rev).draw(ctx as unknown as CanvasRenderingContext2D, s, { width: 375, height: 600 } as never);
    return words;
  };
  const out = (n: number) => {
    let s = quiet();
    for (let i = 0; i < n * 6 + 1; i++) s = divideStep(s, i === 0 ? { t: s.tick + 1, k: 11, a: UP, b: 0, c: 0, d: 0 } : null);
    return s;
  };
  ok(said(out(1)).includes("Depth") && said(out(3)).includes("Deep"), "picture: the trip's depth, then Deep once it is deep enough");
  ok(!said(out(1)).includes("Deep") && !said(quiet()).includes("Depth"), "picture: not Deep before that, and no gauge at home");
  const chained = route(quiet(), CORNER, DEEP).state;
  ok(said(chained).some((w) => /^\d\.\d s$/.test(w)) && said(chained).includes("Chain"), "picture: the seconds left to close the next deep loop");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL divide2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS divide2-check: ${checks} checks${FULL ? " (every dealt seed)" : ""}`);
