/**
 * The Divide, divideRev 2 (22 Dec 2026; docs/gameplay/games/divide.md, docs/arcade-standard/divide.md). divideRev 1's own
 * check (divide-check) still proves the field, the capture and the bounds both stamps share.
 *
 *  1. divideRev 1 rounds replay and score exactly as before (runs frozen from the code before this change), and its
 *     arcade-standard entry still holds;
 *  2. the field: 680 square open cells inside a rail at most 8 px wide as drawn, the start, the patrol and the beacons on
 *     it; and every capture takes its trail and each open pocket with no live spark in it, found again by a flood fill here;
 *  3. deep and shallow: the page's own examples (two deep claiming 40: land only; three deep claiming 34: it counts); deep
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
  DIVIDE_BOUNCE, DIVIDE_COLS, DIVIDE_DEEP, DIVIDE_FIELD, DIVIDE_GRID_V2 as G, DIVIDE_LEVELS_V2, DIVIDE_PATROL, DIVIDE_REV_DEEP, DIVIDE_RUN_TICKS, divideCell, divideCellAt, divideCellOn, divideCellX, divideCellY, divideDepth, divideHazardAt,
  divideHazardLive, divideInit, divideIsBorderOn, divideRouteCells, divideScore, divideSparkCell, divideStdParts, divideStep, divideTargetCells, type DivideHazard, type DivideState,
} from "../src/lib/arcade/divide";
import { divideDealOf, replayDivideRun } from "../src/lib/duel/divide";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { generateDivide } from "../src/lib/duel/divide.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { LEVELS } from "../src/lib/levels/levels";
import { entryV1, entryV2 } from "./arcade-standard/divide";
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
/** From the start along the rail to under the open field's first column. */
const CORNER = go([LEFT, 10]);
/** Two cells out, 40 claimed; three out, exactly 34 claimed (11 columns of three, and one cell more). */
const SHALLOW = go([UP, 2], [RIGHT, 19], [DOWN, 2]);
const DEEP = go([UP, 3], [RIGHT, 10], [DOWN, 2], [RIGHT, 1], [DOWN, 1]);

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

/* 1b. divideRev 2's own arcade-standard entry, as it was when it was dealt (1 Jan 2027: divideRev 3 is). */
{
  const e = entryV2;
  ok(e.parts.reduce((a, p) => a + p.max, 0) === 200 && e.parts[0]!.key === "core" && e.rev === 2, "divideRev 2's entry: parts sum to 200, the core first");
  for (const r of await e.perfect()) ok(r.score === 200 && e.parts.every((p) => r.parts![p.key] === p.max), `divideRev 2's entry: ${r.label} scores 200, every part full`);
  for (const r of await e.played!()) ok(r.score === r.want, `divideRev 2's entry: ${r.label} scores ${r.want}`);
  for (const r of await e.idle!()) ok(r.score === 0, `divideRev 2's entry: ${r.label} scores 0`);
  const { fullAt, at, parts } = e.core!;
  let line = true;
  for (let v = 0; v < fullAt; v++) if (parts(at(v))![0]!.points !== Math.floor((100 * v) / fullAt)) line = false;
  ok(line && parts(at(fullAt))![0]!.points === 100, "divideRev 2's entry: Territory is a straight line to its target");
  ok(e.older!(), "divideRev 2's entry: an unstamped state has no parts");
  await e.extra!(ok);
}

/* 2. The field, and the capture on it. */
{
  ok(withDealOptions({ pins: ["dividePreCage"] }, () => generateDivide(7)).divideRev === DIVIDE_REV_DEEP, "deal: rounds before divideRev 3 are dealt on divideRev 2");
  ok(G.field === 680 && G.field >= DIVIDE_FIELD * 1.2 && LEVELS.every((l) => DIVIDE_LEVELS_V2[l].field === G.field), "field: 680 open cells, at least a fifth more than divideRev 1's 480, and every percentage is of them");
  ok(LEVELS.map((l) => divideTargetCells(DIVIDE_LEVELS_V2[l])).join() === "374,442,490,531", "field: the targets are 55, 65, 72 and 78 % of 680 cells");
  ok(DIVIDE_DEEP.cells * 20 === G.field, "field: a deep capture's floor is 5 % of it");
  const s0 = quiet();
  ok(s0.owned.filter((o) => !o).length === G.field && s0.owned.every((o, i) => Boolean(o) === divideIsBorderOn(G, i % G.cols, Math.floor(i / G.cols))), "field: the rail alone is yours at the start");
  ok(divideSparkCell(s0) === divideCellOn(G, G.cols >> 1, G.rows - 1), "field: you start on the rail, in the middle of the bottom edge");
  const { divideCellRect, divideLayout, divideToScreen } = await import("../src/lib/arcade/divide.renderer");
  for (const [w, h] of [[317, 532], [343, 575], [390, 654], [430, 721]] as const) {
    const L = divideLayout({ width: w, height: h }, 2);
    let off = 0;
    for (let c = 0; c < G.cols * G.rows; c++) {
      const b = divideCellRect(L, c);
      const [x, y] = divideToScreen(L, divideCellX(G, c), divideCellY(G, c));
      off = Math.max(off, Math.abs(b.x + b.w / 2 - x), Math.abs(b.y + b.h / 2 - y));
    }
    const rail = divideCellRect(L, 0);
    ok(off < 0.01 && rail.w <= 8 && rail.h <= 8 && Math.abs(L.cw - L.ch) < 0.1, `field at ${w} × ${h}: every cell is drawn where the sim has it, square, with the rail ${rail.w.toFixed(1)} px wide`);
  }
  let railOnly = true;
  let thirds = true;
  for (const level of LEVELS) for (const seed of DIVIDE_DEALS[level]) {
    const { hazards, beacons } = divideInit(seed, level, DIVIDE_REV_DEEP).plan;
    for (const h of hazards) if (divideRouteCells(h, G).some((c) => divideIsBorderOn(G, c % G.cols, Math.floor(c / G.cols)) !== (h.k === DIVIDE_PATROL))) railOnly = false;
    if (beacons.length !== 3 || beacons.some((c) => divideIsBorderOn(G, c % G.cols, Math.floor(c / G.cols))) || new Set(beacons.map((c) => {
      const row = Math.floor(c / G.cols) - 1;
      const [top, foot] = [Math.floor((row * 3) / (G.rows - 2)), Math.ceil(((row + 1) * 3) / (G.rows - 2)) - 1];
      return top === foot ? top : -1;
    })).size !== 3 || beacons.some((c) => [11, 22].includes(Math.floor(c / G.cols) - 1))) thirds = false;
  }
  ok(railOnly, "field: Expert's edge patrol runs on the rail, and every loop inside the open cells");
  ok(thirds, "field: one beacon wholly in each third of the open field, on every dealt seed");
  let compared = 0;
  let same = true;
  for (const level of LEVELS) for (const seed of DIVIDE_DEALS[level].slice(0, 2)) {
    const by = new Map(dividePlay(seed, level, { ...DIVIDE_BOTS[3]!.policy, rev: DIVIDE_REV_DEEP }).events.map((e) => [e.t, e]));
    let s = divideInit(seed, level, DIVIDE_REV_DEEP);
    while (!s.ended) {
      const before = s;
      s = divideStep(s, by.get(s.tick + 1) ?? null);
      if (s.lives !== 3 - s.cuts || s.land !== s.loops.reduce((n, l) => n + l.n, 0)) same = false;
      if (s.loops.length === before.loops.length) {
        if (s.land !== before.land) same = false;
        continue;
      }
      // The capture again: the trail is land; every open cell a live spark can reach stays open (with no live spark in open
      // ground, the biggest pocket does); the rest is land.
      compared++;
      const want = before.owned.slice();
      for (const c of before.trail) want[c] = 1;
      const stack: number[] = [];
      for (const h of s.plan.hazards) {
        if (h.k === DIVIDE_PATROL || !divideHazardLive(h, s.tick)) continue;
        const p = divideHazardAt(h, s.tick);
        stack.push(divideCellAt(G, p.x, p.y));
      }
      const flood = (from: number[]) => {
        const seen = new Set<number>();
        while (from.length) {
          const c = from.pop()!;
          if (want[c] || seen.has(c)) continue;
          seen.add(c);
          from.push(c - 1, c + 1, c - G.cols, c + G.cols);
        }
        return seen;
      };
      let reach = flood(stack);
      if (!reach.size) for (let c = 0; c < want.length; c++) {
        const pocket = want[c] ? reach : flood([c]);
        if (pocket.size > reach.size) reach = pocket;
      }
      if (s.owned.some((o, c) => Boolean(o) === reach.has(c))) same = false;
    }
  }
  ok(compared > 24 && same, `rules: every capture takes its trail and each pocket with no live spark in it (the biggest left open if none has), a cut costs a life, and the land is the loops' (${compared} loops)`);
  ok(!("reach" in divideInit(5)) && "reach" in quiet(), "rules: only divideRev 2 carries the trip's depth");
}

/* 3. Deep and shallow. */
{
  ok(DIVIDE_DEEP.depth === 3 && DIVIDE_DEEP.cells === 34 && DIVIDE_DEEP.window === 360, "deep: three cells out, 34 cells claimed, 6 s");
  const flat = route(quiet(), CORNER, SHALLOW).state;
  ok(flat.loops[0]?.n === 40 && flat.loops[0].depth === 2 && flat.loops[0].chain === 0 && flat.land === 40 && flat.chain === 0, "shallow: a two-deep sweep claiming 40 cells wins its land and starts no chain");
  const deep = route(quiet(), CORNER, DEEP).state;
  ok(deep.loops[0]?.n === 34 && deep.loops[0].depth === 3 && deep.loops[0].chain === 1 && deep.chain === 1 && deep.chainPts === 0, "deep: a three-deep loop claiming 34 cells starts the chain, for no points yet");
  const small = route(quiet(), CORNER, go([UP, 3], [RIGHT, 10], [DOWN, 3])).state;
  ok(small.loops[0]?.n === 33 && small.loops[0].depth === 3 && small.chain === 0, "deep but under 34 cells: no chain");
  // Along the rail two out, up the side wall as well: however long the trip, never deep.
  const hug = route(quiet(), CORNER, go([UP, 2], [RIGHT, 18], [UP, 12], [RIGHT, 2]));
  ok(hug.closed && hug.state.loops[0]!.n >= 34 && hug.state.loops[0]!.depth === 2 && hug.state.chain === 0, "shallow: a long run two cells off the land, however much it claims, is never deep");
  const owned = new Array<number>(DIVIDE_COLS * 34).fill(0);
  owned[divideCell(8, 20)] = 1;
  ok(divideDepth(owned, divideCell(10, 18)) === 2 && divideDepth(owned, divideCell(9, 19)) === 1 && divideDepth(owned, divideCell(11, 19)) === 3 && divideDepth(owned, divideCell(8, 17)) === 3, "deep: counted corners included, so rounding a corner two cells off stays two");
  // Going back over ground already deep, then shallow, keeps the trip deep.
  const dart = route(quiet(), CORNER, go([UP, 3], [RIGHT, 2], [DOWN, 1], [RIGHT, 13], [DOWN, 2])).state;
  ok(dart.loops[0]!.depth === 3 && dart.chain === 1, "deep: reached at any point of the trip");
}

/* 4. The chain. */
{
  let s = route(quiet(), CORNER, DEEP).state;
  s = route(s, go([RIGHT, 1]), go([UP, 5], [RIGHT, 7], [DOWN, 5])).state;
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
  ok(sh.r.chain === 2 && sh.r.chainAt === sh.t - 200 && sh.r.chainPts === 5 && sh.r.land === 40, "chain: a shallow capture earns nothing, ends nothing and leaves the timer running");
  const still = (cell: number, from: number): DivideHazard => ({
    k: DIVIDE_BOUNCE, x0: 0, y0: 0, x1: G.w * 256, y1: G.h * 256, s0: 0, v: 0, sx: divideCellX(G, cell), sy: divideCellY(G, cell), vx: 0, vy: 0, from,
  });
  const q = quiet();
  const spark = (from: number) => ({ ...q, chain: 2, chainAt: close - 100, chainPts: 5, land: 40, bmask: 1, beacons: 1, plan: { ...q.plan, hazards: [still(divideCellOn(G, 6, 32), from)] } });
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
  ok(last.ended === 3 && last.tick === DIVIDE_RUN_TICKS && last.loops.length === 1 && last.land === 34, "buzzer: a loop closed on the last tick counts");
  const late = route({ ...quiet(), tick: DIVIDE_RUN_TICKS - close + 1 }, CORNER, DEEP).state;
  ok(late.ended === 3 && late.loops.length === 0 && late.land === 0 && late.trail.length > 0, "buzzer: a wire still out earns nothing");
  const target = divideTargetCells(DIVIDE_LEVELS_V2.normal);
  const ready = { ...quiet(), land: target - 34, bmask: 7, beacons: 3, chain: 3, chainAt: close - 60, chainPts: 10 };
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
    const p = withDealOptions({ pins: ["dividePreCage"] }, () => generateDivide(12_345, level));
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
  const { divideArtGame, divideLayout, divideLoopWord, divideToScreen } = await import("../src/lib/arcade/divide.renderer");
  const word = (n: number, depth: number, chain: number, rev = 2) => divideLoopWord({ rev }, { n, depth, chain });
  ok(/chain started/i.test(word(34, 3, 1)) && /shallow/i.test(word(40, 2, 0)) && /5%/.test(word(33, 3, 0)) && word(8, 1, 0) === "" && word(40, 5, 2) === "", "words: why a capture counted, was too shallow or too small");
  ok(word(40, 2, 0, 1) === "", "words: none on a divideRev 1 round");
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
  /** What is stroked: gold lightning along the wire, and round the spark a full ring with the time left drawn over it from its top. */
  const marks = (s: DivideState) => {
    const size = { width: 375, height: 600 };
    const ctx = createCanvas(375, 600).getContext("2d");
    const [x, y] = divideToScreen(divideLayout(size as never, 2), s.px, s.py);
    let gold = false;
    let arcs: number[][] = [];
    const near: number[][] = [];
    const { arc, stroke, beginPath } = ctx;
    ctx.beginPath = (() => ((arcs = []), beginPath.call(ctx))) as typeof ctx.beginPath;
    ctx.arc = ((...a: [number, number, number, number, number]) => (arcs.push(a), arc.apply(ctx, a))) as typeof ctx.arc;
    ctx.stroke = ((...a: []) => {
      if (String(ctx.strokeStyle).toLowerCase() === "#fff8e2") gold = true;
      near.push(...arcs.filter((q) => Math.hypot(q[0]! - x, q[1]! - y) < 2 && q[2]! > 20));
      return stroke.apply(ctx, a);
    }) as typeof ctx.stroke;
    divideArtGame("normal", 2).draw(ctx as unknown as CanvasRenderingContext2D, s, size as never);
    const whole = near.some((q) => q[4]! - q[3]! > 6.28);
    return { gold, ring: whole && near.some((q) => Math.abs(q[3]! + Math.PI / 2) < 1e-6) };
  };
  const out = (n: number) => {
    let s = quiet();
    for (let i = 0; i < n * 6 + 1; i++) s = divideStep(s, i === 0 ? { t: s.tick + 1, k: 11, a: UP, b: 0, c: 0, d: 0 } : null);
    return s;
  };
  // The signed marks: the wire runs cyan, then gold lightning at three deep; the ring round the spark and its ×2 are a running chain's.
  ok(!marks(out(1)).gold && marks(out(3)).gold && !marks(out(3)).ring && !said(out(3)).includes("×2"), "picture: the wire turns gold once the trip is deep enough; no ring or ×2 before a chain");
  ok(!said(out(1)).includes("Deep") && !said(quiet()).includes("Depth"), "picture: not Deep before that, and no gauge at home");
  const chained = route(quiet(), CORNER, DEEP).state;
  ok(marks(chained).ring && said(chained).includes("×2"), "picture: the ring round the spark for the time left, and the ×2 the next deep loop reaches");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL divide2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS divide2-check: ${checks} checks${FULL ? " (every dealt seed)" : ""}`);
