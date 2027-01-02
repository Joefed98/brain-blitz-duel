/**
 * Circuit Duel, circuitRev 2 (22 Dec 2026; docs/gameplay/games/circuit.md, docs/arcade-standard/circuit.md). circuitRev 1's
 * own check (circuit-check) still proves the board, the pulse and the deal both stamps share.
 *
 *  1. circuitRev 1 rounds replay and score exactly as before (runs frozen from the code before this change);
 *  2. circuitRev 2 plays the very same run: the same log leaves the same board, tiles and burn-outs, only the score differs;
 *  3. used wire: crossed again it scores nothing, leaves the streak as it was and doesn't reset its timer; a replacement
 *     counts as fresh; the tile under the pulse and the one ahead wait; a burn-out ends the streak and keeps the count;
 *  4. the buzzer counts finished tiles only: one finished on the last tick counts, one a tick short doesn't, and a burn-out
 *     on the last tick costs its spark;
 *  5. Overdrive is 1.9 times the pace, scores nothing itself, and fits more wire into the same time;
 *  6. every dealt seed at every level proved at 200 through the server replay by a player held to human taps;
 *  7. bot and tampered logs through the server's replay;
 *  8. the picture: the tile ahead, the two after it and the red warning; the finish names three things; the reveal keeps
 *     the boosted stretches.
 *
 *   bun scripts/circuit2-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CIRCUIT_LEVELS, CIRCUIT_LEVELS_V2, CIRCUIT_REV_DEALT, CIRCUIT_REV_WIRE, CT_BURN_EDGE, CT_CROSS, CT_E, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_N, CT_P_ONE, CT_RUN_TICKS, CT_S, CT_W,
  circuitGameFor, circuitScore, circuitStdParts, ctIndex, ctInit, ctSpeedUnits, type CtState,
} from "../src/lib/arcade/circuit";
import { circuitDealOf, replayCircuitRun } from "../src/lib/duel/circuit";
import { CIRCUIT_DEALS } from "../src/lib/duel/circuitDeal.server";
import { circuitTraceOf } from "../src/lib/duel/circuitTrace";
import { generateCircuit } from "../src/lib/duel/circuit.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { LEVELS } from "../src/lib/levels/levels";
import { circuitBotEvents } from "./circuit-bots";
import { circuitRunThroughServer } from "./circuit-oracle";
import { circuitRun2, PACED, pacedEvents, pacedRun } from "./circuit2-lib";
import { rev1Failures } from "./joulz-rev1-lib";

console.error = () => {};
console.warn = () => {};
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const g = circuitGameFor("normal", CIRCUIT_REV_WIRE);
const base = ctInit(42, "normal", CIRCUIT_REV_WIRE);
const step = (s: CtState, ev: ArcadeInputEvent | null = null) => g.step(s, ev);
function idle(s: CtState, n: number): CtState {
  let x = s;
  for (let i = 0; i < n && !x.ended; i++) x = step(x);
  return x;
}

/* 1. circuitRev 1, as it was. */
{
  const { runs, failures: bad } = rev1Failures("circuit", (run) => replayCircuitRun(run.seed, run.raw, run.level));
  ok(runs >= 16, `circuitRev 1: at least 16 frozen runs (got ${runs})`);
  for (const b of bad) failures.push(b);
  ok(bad.length === 0, "circuitRev 1: every frozen run replays to the same score, parts and final state");
}

/* 2. The same run on both stamps. */
{
  ok(CIRCUIT_REV_DEALT > CIRCUIT_REV_WIRE && withDealOptions({ pins: ["circuitPreSplit"] }, () => generateCircuit(7)).circuitRev === CIRCUIT_REV_WIRE, "deal: circuitRev 2's rounds are still dealt under their own pin");
  for (const level of LEVELS) {
    // The board and pulse settings may be tuned on circuitRev 2 later; while they match circuitRev 1's, so must the runs.
    if (JSON.stringify(CIRCUIT_LEVELS[level]) !== JSON.stringify(CIRCUIT_LEVELS_V2[level])) continue;
    const seed = CIRCUIT_DEALS[level][4]!;
    const events = circuitBotEvents(seed, level, "great");
    const one = circuitRunThroughServer(seed, events, level).result.state;
    const two = circuitRun2(seed, events, level).result.state;
    ok(JSON.stringify({ ...one, rev: 0 }) === JSON.stringify({ ...two, rev: 0 }), `rules (${level}): one log leaves the same board, tiles and burn-outs on both stamps`);
  }
  const lv = CIRCUIT_LEVELS_V2;
  ok(LEVELS.every((l) => lv[l].straight + lv[l].corner + lv[l].cross === 100) && lv.easy.coreFull < lv.normal.coreFull && lv.normal.coreFull < lv.hard.coreFull && lv.hard.coreFull < lv.expert.coreFull, "levels: each mix sums to 100 and the fresh target rises a level at a time");
}

/* 3. Used wire. */
{
  const at = ctIndex(2, 3);
  const grid = base.grid.slice();
  grid[ctIndex(2, 2)] = CT_N | CT_S;
  grid[at] = CT_CROSS;
  grid[ctIndex(2, 4)] = CT_CROSS;
  const spent = base.spent.slice();
  spent[at] = 900;
  const s0: CtState = { ...base, grid, spent, tick: 1000, wait: 0, fresh: 20, streak: 9, best: 9, pulse: { x: 2, y: 3, from: CT_N, to: CT_S, p: CT_P_ONE - 1 } };
  const over = step(s0);
  ok(over.loops === 1 && over.fresh === 20 && over.streak === 9 && over.best === 9 && over.spent[at] === 900, "used wire: crossed again it scores nothing, keeps the streak without adding to it, and its timer runs on");
  const fresh = step({ ...s0, spent: base.spent.slice() });
  ok(fresh.fresh === 21 && fresh.streak === 10 && fresh.best === 10 && fresh.spent[at] === 1001, "fresh wire: a finished tile counts, builds the streak and starts its own timer");
  const due = 900 + base.lv.fadeTicks;
  const under = step({ ...s0, tick: due + 5, pulse: { ...s0.pulse!, p: 0 } });
  ok(under.gen[at] === 0, "used wire: the tile under the pulse waits, even past its time");
  const ahead = step({ ...s0, tick: due + 5, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: 0 } });
  ok(ahead.gen[at] === 0, "used wire: so does the tile straight ahead");
  const clear = step({ ...s0, tick: due + 5, pulse: { x: 4, y: 6, from: CT_N, to: CT_S, p: 0 } });
  ok(clear.gen[at] === 1 && clear.spent[at] === -1, "used wire: once clear it is replaced, and the new tile is fresh");
  const wall = base.grid.slice();
  wall[ctIndex(0, 2)] = CT_N | CT_W;
  const burnt = step({ ...base, grid: wall, wait: 0, fresh: 30, streak: 12, best: 15, pulse: { x: 0, y: 2, from: CT_N, to: CT_W, p: CT_P_ONE - 1 } });
  ok(burnt.burnCause === CT_BURN_EDGE && burnt.streak === 0 && burnt.best === 15 && burnt.fresh === 31 && burnt.sparks === base.sparks - 1, "burn-out: a spark and the running streak go; the fresh count and the best streak stay");
}

/* 4. The buzzer. */
{
  const grid = base.grid.slice();
  grid[ctIndex(2, 2)] = CT_N | CT_S;
  grid[ctIndex(2, 3)] = CT_CROSS;
  const units = ctSpeedUnits(base.lv, CT_RUN_TICKS, false);
  const last: CtState = { ...base, grid, tick: CT_RUN_TICKS - 1, wait: 0, acted: 1, fresh: 50, streak: 3, best: 8 };
  const done = step({ ...last, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - units } });
  const short = step({ ...last, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - units - 1 } });
  ok(done.ended === 1 && done.fresh === 51 && done.tick === CT_RUN_TICKS, "buzzer: a tile finished on the last tick counts");
  ok(short.ended === 1 && short.fresh === 50, "buzzer: a tile a hair short of finished doesn't");
  grid[ctIndex(2, 3)] = CT_E | CT_W;
  const burn = step({ ...last, grid, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - units } });
  ok(burn.ended === 1 && burn.fresh === 51 && burn.burns === 1, "buzzer: a dead end met on the last tick counts its tile and costs its spark, and the run still ends at the buzzer");
  const out = step({ ...last, grid, sparks: 1, burns: 2, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: CT_P_ONE - units } });
  ok(out.ended === 2 && step(out) === out, "buzzer: the last spark lost on the last tick ends the run as burnt out");
}

/* 5. Overdrive. */
{
  ok([0, 1200, CT_RUN_TICKS].every((t) => ctSpeedUnits(base.lv, t, true) === Math.floor((ctSpeedUnits(base.lv, t, false) * 19) / 10)), "Overdrive: 1.9 times the pace, at any moment of the run");
  const s: CtState = { ...base, acted: 1, ended: 1, fresh: 77, best: 20, burns: 1 };
  ok(circuitScore({ ...s, odFresh: 77, odTicks: 4000 }) === circuitScore(s), "Overdrive: tiles run in it score what the same tiles score without it");
  const seed = CIRCUIT_DEALS.normal[1]!;
  const events = pacedEvents(seed);
  const slow = events.filter((e) => e.k !== CT_INPUT_OVERDRIVE);
  ok(circuitRun2(seed, events).result.fresh > circuitRun2(seed, slow).result.fresh, "Overdrive: it fits more fresh wire into the same time");
  ok((circuitStdParts(s) ?? []).map((p) => p.key).join() === "core,streak,sparks", "score: three parts, Fresh wire, Best streak and Sparks retained");
}

/* 6. Every deal. */
{
  for (const level of LEVELS) {
    let short = 0;
    let fast = 0;
    for (const seed of CIRCUIT_DEALS[level]) {
      const events = pacedEvents(seed, level);
      const r = circuitRun2(seed, events, level).result;
      if (r.flagged || r.score !== 200) short++;
      for (const kind of [CT_INPUT_TURN, CT_INPUT_OVERDRIVE]) {
        const mine = events.filter((e) => e.k === kind);
        if (mine.some((e, i) => i > 0 && e.t - mine[i - 1]!.t < (kind === CT_INPUT_TURN ? PACED.tapTicks : PACED.odTicks))) fast++;
      }
    }
    ok(CIRCUIT_DEALS[level].length === 150 && short === 0, `deal (${level}): all 150 proved at 200 through the server replay (${short} short)`);
    ok(fast === 0 && PACED.tapTicks >= 9, `deal (${level}): never two turns within 150 ms of each other`);
    const p = withDealOptions({ pins: ["circuitPreSplit"] }, () => generateCircuit(12_345, level));
    ok(p.circuitRev === 2 && JSON.stringify(circuitDealOf(p)) === JSON.stringify(p), `deal (${level}): the stored puzzle, and the stage reads it`);
  }
}

/* 7. Bots and tampered logs. */
{
  let agree = true;
  for (const level of LEVELS) for (const skill of ["weak", "average", "good", "elite"] as const) {
    const seed = CIRCUIT_DEALS[level][9]!;
    const r = circuitRun2(seed, circuitBotEvents(seed, level, skill, CIRCUIT_REV_WIRE), level);
    if (r.result.flagged || r.result.score !== r.liveScore || r.result.desyncTick !== null) agree = false;
  }
  ok(agree, "replay: bot logs, encoded as the phone does, replay to the live score unflagged");
  const seed = CIRCUIT_DEALS.normal[3]!;
  const good = pacedRun(seed);
  const lie = good.raw.replace(/^(\d+)\|200\|/, "$1|150|");
  const again = replayCircuitRun(seed, lie, "normal", undefined, CIRCUIT_REV_WIRE);
  ok(lie !== good.raw && again.flagged && again.score === 200, "replay: a wrong claimed score is flagged; the server keeps its own");
  ok(replayCircuitRun(seed + 1, good.raw, "normal", undefined, CIRCUIT_REV_WIRE).flagged, "replay: another seed's run is flagged");
}

/* 8. The picture. */
{
  const { createCanvas } = await import("@napi-rs/canvas");
  const { circuitArtGame, ctRoute, CT_RUN_H, CT_RUN_W, paintCircuitRun } = await import("../src/lib/arcade/circuit.renderer");
  const grid = base.grid.slice();
  grid[ctIndex(2, 2)] = CT_N | CT_S;
  grid[ctIndex(2, 3)] = CT_CROSS;
  grid[ctIndex(2, 4)] = CT_CROSS;
  grid[ctIndex(2, 5)] = CT_CROSS;
  const s: CtState = { ...base, grid, wait: 0, tick: 500, pulse: { x: 2, y: 2, from: CT_N, to: CT_S, p: 1000 } };
  const route = ctRoute(s, 2);
  ok(route.cells.map((c) => `${c.x},${c.y}`).join(" ") === "2,3 2,4 2,5" && route.end === null, "preview: the tile ahead and the two after it");
  const cut = grid.slice();
  cut[ctIndex(2, 4)] = CT_E | CT_W;
  const bad = ctRoute({ ...s, grid: cut }, 2);
  ok(bad.end?.kind === "dead" && bad.end.x === 2 && bad.end.y === 4, "preview: a broken connection is marked where the route would fail");
  const words: string[] = [];
  const canvas = createCanvas(375, 600);
  const ctx = canvas.getContext("2d");
  const fill = ctx.fillText.bind(ctx);
  ctx.fillText = ((t: string, x: number, y: number) => {
    words.push(t);
    fill(t, x, y);
  }) as typeof ctx.fillText;
  const run = pacedRun(CIRCUIT_DEALS.normal[0]!);
  const art = circuitArtGame(undefined, "normal", CIRCUIT_REV_WIRE);
  art.draw(ctx as unknown as CanvasRenderingContext2D, s, { width: 375, height: 600 } as never);
  ok(words.some((w) => /^Overdrive\s+\d\.\d×$/.test(w)), "picture: the box under the board says Overdrive and its multiplier");
  const trace = circuitTraceOf(run.result.state.seed, run.raw, "normal", CIRCUIT_REV_WIRE);
  ok(trace.result.score === 200 && trace.steps.some((x) => x.od) && trace.steps.filter((x) => x.fresh).length === run.result.fresh && trace.steps.filter((x) => x.fresh && x.od).length === run.result.odFresh, "reveal: the trace keeps every fresh tile and which were boosted");
  const pic = createCanvas(CT_RUN_W, CT_RUN_H);
  paintCircuitRun(pic.getContext("2d") as unknown as CanvasRenderingContext2D, trace);
  ok(pic.toBuffer("image/png").length > 5_000, "reveal: the board picture paints");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL circuit2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS circuit2-check: ${checks} checks`);
