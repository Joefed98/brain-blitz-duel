/**
 * Circuit Duel, circuitRev 3 (1 Jan 2027; docs/arcade-standard/circuit.md "circuitRev 3"): gold terminals, dead squares,
 * the split and the loop. circuit-check and circuit2-check keep proving the stamps before it.
 *
 *  1. circuitRev 1 and 2 rounds replay and score exactly as before (runs frozen from the code before each change);
 *  2. the board: dead squares, terminals, the wired start, and a way on from every square;
 *  3. the split: where a tap makes one, what the halves do, how they come together, and what a loop counts;
 *  4. what a split costs when it goes wrong, and the burn-outs;
 *  5. Overdrive: what a held tile counts, and that letting go starts it again;
 *  6. the parts sum to exactly 200, and every dealt board at every level is proved at 200 through the server replay, its
 *     run never tapping faster than a person can;
 *  7. the stored puzzle, tampered logs, and the same board for everyone;
 *  8. the three players, in order at every level, and what closing loops is worth to a good one;
 *  9. the picture, the rail's two sides and the reveal;
 * 10. the score shown while playing never falls, whatever is lost, and its last figure is the server's.
 *
 *   bun scripts/circuit3-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CIRCUIT_REV_DEALT, CIRCUIT_REV_SPLIT, CIRCUIT_STD_SPEC_V3, CT_CELLS, CT_CROSS, CT_E, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_N, CT_P_ONE, CT_S, CT_SIDES, CT_W,
  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_DX, CT_DY, ctAccepts, ctExitFor, ctIndex, ctInit, ctOnBoard, ctRotate, circuitGameFor, circuitShownScore, circuitStdParts, isC3,
} from "../src/lib/arcade/circuit";
import { C3_DEAD, C3_GOLD, C3_GOLDS, C3_SPLIT_TICKS, c3Follow, c3Heads, c3SplitCells, c3X, c3Y, type C3State } from "../src/lib/arcade/circuit3";
import { circuitDealOf, replayCircuitRun } from "../src/lib/duel/circuit";
import { generateCircuit } from "../src/lib/duel/circuit.server";
import { CIRCUIT3_DEALS, circuit3DealSeed } from "../src/lib/duel/circuit3Deal.server";
import { circuitTraceOf } from "../src/lib/duel/circuitTrace";
import { LEVELS } from "../src/lib/levels/levels";
import { entryV2 } from "./arcade-standard/circuit";
import { circuitRev2Failures } from "./circuit-rev2-record";
import { circuit3Run, PLAYERS, quantile, TAP_MIN, type Skill } from "./circuit3-bots";
import { circuit3Witnesses, circuitRun3, provedRun3 } from "./circuit3-lib";
import { unpackEvents } from "./feel-deal-lib";
import { rev1Failures } from "./joulz-rev1-lib";

console.error = () => {};
console.warn = () => {};
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const NS = CT_N | CT_S;
const EW = CT_E | CT_W;
const game = circuitGameFor("normal", CIRCUIT_REV_SPLIT);
const step = (s: C3State, ev: Partial<ArcadeInputEvent> | null = null) => game.step(s, ev ? { t: s.tick + 1, k: 1, a: 0, b: 0, c: 0, d: 0, ...ev } : null) as C3State;
const tap = (x: number, y: number) => ({ k: CT_INPUT_TURN, a: x, b: y });
function until(s: C3State, is: (s: C3State) => boolean, most = 2_000): C3State {
  let x = s;
  for (let i = 0; i < most && !is(x) && !x.ended; i++) x = step(x);
  return x;
}
/** An open board of straight wire with the pulse coming down column 2, and only what `wire` says in its way. */
function board(wire: Record<string, number>, more: Partial<C3State> = {}, y = 1): C3State {
  const s = ctInit(42, "normal", CIRCUIT_REV_SPLIT) as C3State;
  const grid = Array.from({ length: CT_CELLS }, () => NS);
  for (const [k, m] of Object.entries(wire)) grid[ctIndex(Number(k[0]), Number(k[2]))] = m;
  const pulse = { x: 2, y, from: CT_N, to: CT_S, p: CT_P_ONE / 2 + 1 };
  return { ...s, tick: 600, wait: 0, acted: 1, grid, kind: s.kind.map(() => 0), pulse, trail: [{ x: 2, y, from: CT_N, to: CT_S }], ...more };
}
/** A ring of eight round (2, 4), split at the crossing (2, 3): two halves of three tiles that meet at (2, 5). */
const RING = { "2,2": NS, "2,3": CT_CROSS, "1,3": CT_E | CT_S, "3,3": CT_W | CT_S, "1,4": NS, "3,4": NS, "1,5": CT_N | CT_E, "3,5": CT_N | CT_W, "2,5": EW, "2,4": NS };

/* 1. Older rounds, as they were. */
{
  const one = rev1Failures("circuit", (run) => replayCircuitRun(run.seed, run.raw, run.level));
  ok(one.runs >= 16 && one.failures.length === 0, `circuitRev 1: all ${one.runs} frozen runs replay to the same score, parts and final state`);
  const two = circuitRev2Failures();
  ok(two.runs === 72 && two.failures.length === 0, `circuitRev 2: all ${two.runs} frozen runs replay to the same score, parts and final state`);
  failures.push(...one.failures, ...two.failures);
  for (const r of await entryV2.perfect()) ok(r.score === 200, `circuitRev 2's entry: ${r.label} scores 200`);
  await entryV2.extra?.(ok);
}

/* 2. The board. */
{
  let dead = true;
  let gold = true;
  let lead = true;
  let trapped = 0;
  for (const level of LEVELS)
    for (const seed of CIRCUIT3_DEALS[level]) {
      const s = ctInit(seed, level, CIRCUIT_REV_SPLIT) as C3State;
      const holes = s.kind.flatMap((k, i) => (k === C3_DEAD ? [i] : []));
      if (holes.length !== s.lv.dead) dead = false;
      if (s.kind.filter((k) => k === C3_GOLD).length !== C3_GOLDS || s.kind.some((k, i) => k === C3_GOLD && s.grid[i] !== CT_CROSS)) gold = false;
      if (c3Follow(s, c3Heads(s)[0]!).cells.length < s.lv.lead) lead = false;
      // Any tile of wire, turned the right way, takes the pulse from any open side to another open side.
      const shut = (x: number, y: number) => !ctOnBoard(x, y) || s.kind[ctIndex(x, y)] === C3_DEAD;
      for (let i = 0; i < CT_CELLS; i++) {
        if (s.kind[i] === C3_DEAD) continue;
        const x = c3X(i);
        const y = c3Y(i);
        for (const from of CT_SIDES) {
          if (shut(x + CT_DX[from]!, y + CT_DY[from]!)) continue;
          let way = false;
          for (let k = 0, m = s.grid[i]!; k < 4; k++, m = ctRotate(m)) {
            const to = ctAccepts(m, from) ? ctExitFor(m, from) : 0;
            if (to && !shut(x + CT_DX[to]!, y + CT_DY[to]!)) way = true;
          }
          // A crossing is the one tile that can't turn a pulse away from a wall: a split can, and its next tile can.
          if (!way && s.grid[i] !== CT_CROSS) trapped++;
        }
      }
    }
  ok(dead, "board: each level's dead squares, one to four");
  ok(gold, `board: always ${C3_GOLDS} gold terminals, each on a crossing of wire`);
  ok(lead, "board: the first tiles from the first source are wired for you");
  ok(trapped === 0, `board: no tile beside the edge or a dead square leaves a pulse nowhere to go (${trapped})`);
}

/* 3. The split and the loop. */
{
  const s0 = board(RING, {}, 2);
  const inside = ctIndex(2, 4);
  ok(c3SplitCells(s0).includes(ctIndex(2, 3)), "split: the crossing ahead can be split while the pulse is on its way to it");
  const far = step(board({ ...RING, "2,4": CT_CROSS }, {}, 2), tap(2, 4));
  ok(far.armed === -1, "split: a crossing out of reach is not armed");
  const armed = step(s0, tap(2, 3));
  ok(armed.armed === ctIndex(2, 3) && armed.grid[ctIndex(2, 3)] === CT_CROSS, "split: a tap arms the crossing and leaves its wire as it was");
  const went = until(s0, (s) => s.pulse?.x === 2 && s.pulse.y === 3 && s.pulse.p > CT_P_ONE / 2);
  ok(went.split === null && went.twin === null, "split: nobody taps, nothing splits");
  const split = until(armed, (s) => s.split !== null);
  ok(split.twin !== null && split.pulse!.to === CT_E && split.twin.to === CT_W && split.splits === 1, "split: in the middle of it one half leaves by its left and one by its right");
  const shut = until(split, (s) => s.loops > 0);
  const e = shut.events.find((x) => x.kind === "loop");
  ok(shut.loops === 1 && e?.kind === "loop" && e.ring.length === 8 && e.inside.join() === String(inside) && e.worth === 10 && shut.loopTiles === 10 && shut.bestLoop === 10, "loop: eight tiles round one: 8 on it, and the one inside counted twice");
  ok(shut.launch !== null && shut.launch.x === 2 && shut.launch.y === 5 && shut.pulse === null && shut.twin === null && shut.burns === 0, "loop: the pulse waits where the halves met, and no spark is lost");
  const turned = step(shut, tap(2, 5));
  ok(turned.launch!.dir !== shut.launch!.dir && ctOnBoard(2 + CT_DX[turned.launch!.dir]!, 5 + CT_DY[turned.launch!.dir]!), "loop: a tap turns its arrow, never off the board");
  const go = until(shut, (s) => s.pulse !== null);
  ok(go.tick - shut.tick === shut.lv.loopWait, "loop: it sets off again after the level's breather");
  const fresh = until(shut, (s) => s.launch === null || s.wait < 20);
  ok(e?.kind === "loop" && e.ring.filter((i) => i !== ctIndex(2, 5)).every((i) => fresh.spent[i] === -1), "loop: every tile of it is laid afresh");
  const kind = s0.kind.slice();
  kind[inside] = C3_GOLD;
  const rich = until(step({ ...s0, kind }, tap(2, 3)), (s) => s.loops > 0);
  ok(rich.golds === 2 && rich.goldsIn === 1, "gold: a terminal inside a loop counts as two");
  const ran = until({ ...s0, kind: s0.kind.map((k, i) => (i === ctIndex(2, 3) ? C3_GOLD : k)) }, (s) => s.golds > 0);
  ok(ran.golds === 1 && ran.kind[ctIndex(2, 3)] !== C3_GOLD, "gold: one the pulse runs through counts once, and is used up");
  const dead = s0.kind.slice();
  dead[inside] = C3_DEAD;
  const round = until(step({ ...s0, kind: dead }, tap(2, 3)), (s) => s.loops > 0);
  ok(round.loopTiles === 10, "loop: a dead square inside it counts like any other");
  ok(C3_SPLIT_TICKS === 90, "split: a crossing can be tapped up to a second and a half ahead");
}

/* 4. What goes wrong. */
{
  const s = until(step(board({ ...RING, "3,4": EW }, {}, 2), tap(2, 3)), (x) => x.burns > 0);
  ok(s.burns === 1 && s.sparks === s.lv.sparks - 1 && s.loops === 0 && s.broken === 1 && s.split === null && s.pulse !== null && s.twin === null, "split: lose one half and the loop goes with it, for one spark; the other half runs on alone");
  const wire = until(board({ "2,2": EW }), (x) => x.burns > 0);
  ok(wire.burnCause === CT_BURN_DEAD_END && wire.sparks === wire.lv.sparks - 1, "burn-out: wire that doesn't join up");
  const edge = until(board({ "2,2": CT_N | CT_W, "1,2": EW, "0,2": EW }), (x) => x.burns > 0);
  ok(edge.burnCause === CT_BURN_EDGE, "burn-out: off the board");
  const kind = board({}).kind.slice();
  kind[ctIndex(2, 2)] = C3_DEAD;
  const into = until(board({ "2,2": 0 }, { kind }), (x) => x.burns > 0);
  ok(into.burns === 1, "burn-out: into a dead square");
  const last = until(board({ "2,2": EW }, { sparks: 1, burns: 2 }), (x) => x.ended !== 0);
  ok(last.ended === 2 && circuitStdParts(last)!.find((p) => p.key === "sparks")!.points === 0, "burn-out: the last spark ends the run");
}

/* 5. Overdrive. */
{
  const worth = (s: C3State) => s.events.filter((e) => e.kind === "tile").map((e) => (e.kind === "tile" ? e.worth : 0));
  const held = until(board({}, { od: 1, pulse: { x: 2, y: 0, from: CT_N, to: CT_S, p: 0 }, trail: [] }), (s) => s.fresh >= 6);
  ok(worth(held).slice(0, 6).join() === "2,2,3,3,3,4", `Overdrive: held tiles count 2, 2, 3, 3, 3, then 4 (${worth(held).slice(0, 6).join()})`);
  const plain = until(board({}, { pulse: { x: 2, y: 0, from: CT_N, to: CT_S, p: 0 }, trail: [] }), (s) => s.fresh >= 4);
  ok(worth(plain).slice(0, 4).join() === "1,1,1,1", "Overdrive: without it a fresh tile counts one");
  ok(held.tick - 600 < ((plain.tick - 600) / 4) * 6, "Overdrive: it runs faster");
  const off = step(held, { k: CT_INPUT_OVERDRIVE, a: 0 });
  ok(off.held === 0 && off.od === 0, "Overdrive: letting go starts the count again");
  const used = until(board({}, { od: 1, spent: board({}).spent.map(() => 590) }), (s) => s.events.some((e) => e.kind === "tile"));
  ok(used.fresh === 0 && used.charge === 0, "Overdrive: used wire counts nothing at any speed");
}

/* 6. 200, on every board. */
{
  const spec = CIRCUIT_STD_SPEC_V3;
  ok(spec.parts.reduce((n, p) => n + p.max, 0) === 200 && spec.parts.map((p) => p.max).join() === "50,90,40,20", "score: Fresh wire 50, Loops 90, Gold terminals 40 and Sparks left 20 sum to exactly 200");
  for (const level of LEVELS) {
    const proved = circuit3Witnesses(level);
    let short = 0;
    let fast = 0;
    let parts = 0;
    for (const w of proved) {
      const events = unpackEvents(w.log);
      const r = circuitRun3(w.seed, events, level);
      if (r.result.flagged || r.result.desyncTick !== null || r.result.score !== 200 || r.liveScore !== 200) short++;
      if (r.result.parts.reduce((n, p) => n + p.points, 0) !== 200) parts++;
      const taps = events.filter((e) => e.k === CT_INPUT_TURN);
      if (taps.some((e, i) => i > 0 && e.t - taps[i - 1]!.t < TAP_MIN)) fast++;
    }
    const deal = CIRCUIT3_DEALS[level];
    ok(deal.length === 500 && new Set(deal).size === 500 && deal.join() === proved.map((w) => w.seed).join(), `deal (${level}): 500 different boards, each with its own run`);
    ok(short === 0 && parts === 0, `deal (${level}): every board scores exactly 200 through the server replay (${short} short)`);
    ok(fast === 0, `deal (${level}): never two taps within 150 ms of each other (${fast})`);
  }
}

/* 7. The stored puzzle. */
{
  ok(CIRCUIT_REV_DEALT === CIRCUIT_REV_SPLIT, "deal: new rounds are dealt on circuitRev 3");
  for (const level of LEVELS) {
    const p = generateCircuit(12_345, level);
    ok(p.circuitRev === 3 && p.seed === circuit3DealSeed(12_345, level) && CIRCUIT3_DEALS[level].includes(p.seed) && JSON.stringify(circuitDealOf(p)) === JSON.stringify(p), `deal (${level}): the stored puzzle, and the stage reads it`);
    ok(new Set(Array.from({ length: 200 }, (_, n) => generateCircuit(n * 7919 + 3, level).seed)).size > 150, `deal (${level}): another room, another board`);
    ok(JSON.stringify(ctInit(p.seed, level, 3)) === JSON.stringify(ctInit(p.seed, level, 3)), `deal (${level}): the same board for everyone`);
  }
  const seed = CIRCUIT3_DEALS.normal[3]!;
  const good = provedRun3(seed);
  const lie = replayCircuitRun(seed, good.raw.replace(/^(\d+)\|200\|/, "$1|150|"), "normal", undefined, 3);
  ok(lie.flagged && lie.score === 200, "replay: a wrong claimed score is flagged; the server keeps its own");
  ok(replayCircuitRun(CIRCUIT3_DEALS.normal[4]!, good.raw, "normal", undefined, 3).flagged, "replay: another board's run is flagged");
  let agree = true;
  for (const level of LEVELS)
    for (const who of ["beginner", "good", "master"] as const) {
      const r = circuit3Run(PLAYERS[who], CIRCUIT3_DEALS[level][9]!, level);
      const replayed = replayCircuitRun(CIRCUIT3_DEALS[level][9]!, r.raw, level, undefined, 3);
      if (replayed.flagged || replayed.score !== r.score) agree = false;
    }
  ok(agree, "replay: the players' logs, encoded as the phone does, replay to the live score unflagged");
}

/* 8. The players. */
{
  const DEALS = 24;
  const mid = (level: (typeof LEVELS)[number], skill: Skill) =>
    quantile(CIRCUIT3_DEALS[level].slice(0, DEALS).map((seed) => circuit3Run(skill, seed, level).score), 0.5);
  for (const level of LEVELS) {
    const [b, g, m] = [mid(level, PLAYERS.beginner), mid(level, PLAYERS.good), mid(level, PLAYERS.master)];
    ok(b + 30 < g && g + 15 < m, `players (${level}): beginner ${b}, good ${g}, master ${m}, well apart`);
    const plain = mid(level, { ...PLAYERS.good, loops: false });
    ok(g - plain >= 30, `players (${level}): closing loops takes a good player from ${plain} to ${g}`);
    if (level === "normal") {
      ok(b >= 60 && b <= 100 && g >= 130 && g <= 165 && m >= 185, `players (normal): beginner ${b} in 60 to 100, good ${g} in 130 to 165, master ${m} in 185 to 200`);
    }
  }
}

/* 9. The picture. */
{
  const { createCanvas, Path2D } = await import("@napi-rs/canvas");
  (globalThis as { Path2D?: unknown }).Path2D ??= Path2D;
  const { circuitArtGame, CT_RUN_H, CT_RUN_W, CT_WORLD_H, CT_WORLD_W, ctCellAt, ctLayout, ctNewView, ctOnOverdrive, paintCircuitRun } = await import("../src/lib/arcade/circuit.renderer");
  const seed = CIRCUIT3_DEALS.normal[3]!;
  const run = provedRun3(seed);
  const at = new Map(unpackEvents(circuit3Witnesses("normal")[3]!.log).map((e) => [e.t, e]));
  for (const [w, h] of [[375, 580], [390, 720], [320, 480]] as const)
    for (const side of ["right", "left"] as const) {
      const L = ctLayout(w, h, 3, side);
      const clear = side === "right" ? L.od.x >= L.bx + L.bw : L.od.x + L.od.w <= L.bx;
      ok(clear && L.od.w >= 44 && L.cw >= 42 && L.by + L.bh <= h + 0.5 && L.od.x >= 0 && L.od.x + L.od.w <= w + 0.5, `layout ${w}x${h}, rail ${side}: the rail is a thumb wide, clear of the board, and nothing leaves the screen`);
      const view = { ...ctNewView(3), side, size: { width: w, height: h } };
      const [kx, ky] = [CT_WORLD_W / w, CT_WORLD_H / h];
      ok(ctOnOverdrive((L.od.x + L.od.w / 2) * kx, CT_WORLD_H / 2, view as never) && Array.from({ length: CT_CELLS }, (_, i) => i).every((i) => {
        const c = ctCellAt((L.bx + (c3X(i) + 0.5) * L.cw) * kx, (L.by + (c3Y(i) + 0.5) * L.ch) * ky, view as never);
        return c?.x === c3X(i) && c.y === c3Y(i);
      }), `layout ${w}x${h}, rail ${side}: a tap lands on the tile under it, and on the rail`);
    }
  const words = new Set<string>();
  const canvas = createCanvas(375, 580);
  const ctx = canvas.getContext("2d");
  const fill = ctx.fillText.bind(ctx);
  ctx.fillText = ((t: string, x: number, y: number) => {
    words.add(t);
    fill(t, x, y);
  }) as typeof ctx.fillText;
  const view = { ...ctNewView(3), size: { width: 375, height: 580 } };
  const art = circuitArtGame(view as never, "normal", 3);
  let untouched = true;
  let drawn = 0;
  let s = art.init(seed);
  while (!art.isOver(s)) {
    s = art.step(s, at.get(s.tick + 1) ?? null);
    const loop = isC3(s) && s.events.some((e) => e.kind === "loop" && s.tick - e.t < 30);
    if (s.tick % 60 === 0 || (loop && s.tick % 10 === 0)) {
      const was = JSON.stringify(s);
      art.draw(ctx as unknown as CanvasRenderingContext2D, s, { width: 375, height: 580 } as never);
      if (JSON.stringify(s) !== was) untouched = false;
      drawn++;
    }
  }
  ok(untouched && drawn > 50, `picture: drawing only looks, it never changes the run (${drawn} frames)`);
  // The first frames can come before the stage is laid out (arcade-play-check's harness): a canvas of a few pixels draws, and never throws.
  {
    const real = ctx.arcTo.bind(ctx);
    let tiny = true;
    for (const [w, h] of [[1, 1], [20, 400], [375, 2], [375, 40], [375, 110], [120, 90]] as const) {
      const small = circuitArtGame({ ...ctNewView(3), size: { width: w, height: h } } as never, "normal", 3);
      const c = createCanvas(w, h).getContext("2d");
      c.arcTo = ((x1: number, y1: number, x2: number, y2: number, r: number) => {
        if (r < 0) tiny = false;
        else real(x1, y1, x2, y2, r);
      }) as typeof c.arcTo;
      try {
        let q = small.init(seed);
        for (let n = 0; n < 1_200; n++) {
          q = small.step(q, at.get(q.tick + 1) ?? null);
          if (n % 40 === 0) small.draw(c as unknown as CanvasRenderingContext2D, q, { width: w, height: h } as never);
        }
      } catch {
        tiny = false;
      }
    }
    ok(tiny, "picture: drawn on a canvas not yet laid out, it never asks for an impossible corner");
  }
  const said = [...words];
  ok(said.includes("Overdrive") && said.some((w) => /^Loop \d+$/.test(w)) && said.some((w) => /^×[234]$/.test(w)), "picture: the rail, what a tile counts and what a loop counts are written on it");
  ok(said.every((w) => !/point|pts|…/i.test(w)), "picture: no points and nothing cut short");
  const trace = circuitTraceOf(seed, run.raw, "normal", 3);
  ok(trace.result.score === 200 && trace.steps.filter((x) => x.fresh).length === run.result.fresh && trace.best?.worth === run.result.split?.bestLoop && trace.burns.length === run.result.burns, "reveal: the trace keeps every fresh tile, every burn-out and the best loop");
  const pic = createCanvas(CT_RUN_W, CT_RUN_H);
  paintCircuitRun(pic.getContext("2d") as unknown as CanvasRenderingContext2D, trace);
  ok(pic.toBuffer("image/png").length > 5_000, "reveal: the board picture paints");
}

/* 10. The score shown in play (2 Jan 2027): it only rises, and ends on the stored score. */
{
  let fell = 0, off = 0, sparksLost = 0, before = 0;
  for (const level of LEVELS)
    for (const skill of [PLAYERS.beginner, PLAYERS.good, PLAYERS.master])
      for (let i = 0; i < 3; i++) {
        const seed = circuit3DealSeed(30 + i, level);
        const run = circuit3Run(skill, seed, level);
        const at = new Map(run.events.map((e) => [e.t, e]));
        const g = circuitGameFor(level, CIRCUIT_REV_SPLIT);
        let s = g.init(seed) as C3State, shown = circuitShownScore(s), whole = g.score(s);
        while (!s.ended) {
          const was = s.sparks;
          s = g.step(s, at.get(s.tick + 1) ?? null) as C3State;
          if (s.sparks < was) sparksLost++;
          const now = circuitShownScore(s), all = g.score(s);
          if (now < shown) fell++;
          if (all < whole) before++;
          shown = now;
          whole = all;
        }
        if (shown !== run.score || replayCircuitRun(seed, run.raw, level, undefined, 3).score !== shown) off++;
      }
  ok(fell === 0 && sparksLost > 20, `shown: the score on screen never falls, through ${sparksLost} lost sparks (fell ${fell} times)`);
  ok(before > 0, `shown: the stored score's own count does fall in play, which is why it is not shown (${before} times)`);
  ok(off === 0, `shown: the last figure is the server's score (${off} runs off)`);
  const stage = await Bun.file(new URL("../src/puzzles/circuit.tsx", import.meta.url)).text();
  const canvas = await Bun.file(new URL("../src/components/puzzles/ArcadeCanvasStage.tsx", import.meta.url)).text();
  ok(stage.includes("liveScore={circuitShownScore}") && canvas.match(/\(props\.liveScore \?\? game\.score\)\(state\.current\)/g)?.length === 2, "shown: the header, the rivals and the screen reader's line all read it");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL circuit3-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS circuit3-check: ${checks} checks`);
