/** bun scripts/summit-stock-study.ts
 * Read-only comparison. Replay revision 6 first, then vary just the stock endpoint offline.
 */
import assert from "node:assert/strict";
import { stdSpeedInt } from "../src/lib/arcade/arcadeStandard";
import { TP_DEALS } from "../src/lib/arcade/cards/tripeaksDeals.data";
import {
  TP_CHECKPOINT_INTERVAL,
  TP_INPUT_TAP,
  TP_STOCK_PILE,
  tpApply,
  tpCheckpoint,
  tpFree,
  tpPlayable,
  tpV4Deals,
  tripeaksGameAt,
  tripeaksStdParts,
  type TpState,
} from "../src/lib/arcade/cards/tripeaks";
import { encodeTripeaksRun, replayTripeaksRun } from "../src/lib/duel/cards";
import { tpSolve } from "./cards/tripeaksSolver";
import { tripeaksParSolution } from "./cards/solutions";
import { visibleTap } from "./cards/summitVisible";

type Level = "easy" | "normal" | "hard" | "expert";
const gameFor = (level: Level) => tripeaksGameAt(6, level);
function observe(s: TpState) {
  return s.cleared.map((gone, i) => (gone ? -1 : tpFree(s, i) ? s.tab[i]! : null));
}

// Find a legal exhaustion witness for each review example. Only this diagnostic
// and the historical par witnesses have full information.
function exhaust(start: TpState) {
  const path: number[] = [];
  const seen = new Set<string>();
  function visit(s: TpState): boolean {
    if (s.clearedCount === 28) return s.stockPos === s.stock.length;
    const key = [s.cleared.join(""), s.top, s.stockPos].join("/");
    if (seen.has(key)) return false;
    seen.add(key);
    for (let i = 0; i <= TP_STOCK_PILE; i++) {
      if (i !== TP_STOCK_PILE && !tpPlayable(s, i)) continue;
      const next = tpApply(s, i);
      if (!next) continue;
      path.push(i);
      if (visit(next)) return true;
      path.pop();
    }
    return false;
  }
  assert(visit(start));
  return path;
}

function play(level: Level, seed: number, gap: number, witness?: readonly number[]) {
  const game = gameFor(level);
  let s = game.init(seed);
  const cap = s.stock.length - s.stockPos;
  const events = [],
    checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    let event = null;
    if (t % gap === 0) {
      const a = witness ? witness[events.length] : visibleTap(s.top, observe(s));
      assert(a !== undefined);
      // Easy waits for Undo on a dead end. Stop tapping when the stock is empty.
      if (a !== TP_STOCK_PILE || s.stockPos < s.stock.length) {
        event = { t, k: TP_INPUT_TAP, a, b: 0, c: 0, d: 0 };
        events.push(event);
      }
    }
    s = game.step(s, event);
    if (s.tick % TP_CHECKPOINT_INTERVAL === 0) checkpoints.push(tpCheckpoint(s));
  }
  const raw = encodeTripeaksRun({ seed, events, checkpoints, endTick: s.tick, claimedScore: game.score(s) });
  const r = replayTripeaksRun(seed, raw, 6, level === "normal" ? null : level);
  assert(
    !r.flagged && r.desyncTick === null && r.score === game.score(s) && r.state.rejects === 0,
    JSON.stringify({
      level,
      seed,
      gap,
      reason: r.reason,
      flag: r.flagged,
      desync: r.desyncTick,
      rejects: r.state.rejects,
      score: r.score,
      local: game.score(s),
      ended: s.ended,
    }),
  );
  const par = r.stockPar;
  if (par === cap) assert.equal(level, "normal");
  else assert(par < cap);
  const stock = tripeaksStdParts(r.state)!.find((p) => p.key === "par")!.points;
  const projected = r.finished && r.stockTurns < cap ? stdSpeedInt(25, r.stockTurns, par, cap) : 0;
  assert(projected <= stock);
  return {
    score: r.score,
    model: r.score - stock + projected,
    stock,
    projected,
    cap,
    par,
    turns: r.stockTurns,
    clear: r.finished,
    run: r.bestRun,
    ended: r.state.ended,
  };
}

function distribution(xs: number[]) {
  xs.sort((a, b) => a - b);
  const quantiles = [0, 0.1, 0.5, 0.9, 1].map((q) => xs[Math.floor(q * (xs.length - 1))]);
  return { mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2), quantiles };
}
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const bank = level === "normal" ? TP_DEALS.map((_, i) => i) : tpV4Deals(level);
  const proof = bank.map((index, seed) => play(level, seed, 24, tripeaksParSolution(index)));
  assert(
    proof.every(
      (p) => p.score === 200 && p.model === (p.par === p.cap ? 175 : 200) && p.turns === p.par && p.run >= 10,
    ),
  );
  const cap = proof[0]!.cap;
  // Exhaustive search, no node budget. Only deals with par equal to the entire stock need another proof.
  for (const [seed, p] of proof.entries()) {
    if (p.par !== cap) continue;
    const alternate = tpSolve(gameFor(level).init(seed), 10, Infinity, cap - 1);
    if (alternate) assert.equal(play(level, seed, 24, alternate).model, 200);
    console.log(level, seed, "shorter perfect route", alternate ?? "none");
  }
  console.log(
    level,
    bank.length,
    "live perfect",
    proof.filter((p) => p.model === 200).length,
    "model perfect",
    cap,
    "turns",
    "par",
    distribution(proof.map((p) => p.par)),
    "rev6 points at cap (formula only)",
    distribution(proof.map((p) => stdSpeedInt(25, cap, p.par, 23))),
  );
  if (level === "expert" || level === "hard") {
    const seed = level === "expert" ? 6 : 4;
    const line = exhaust(gameFor(level).init(seed));
    const example = play(level, seed, 24, line);
    assert(example.clear && example.turns === cap && example.projected === 0);
    console.log("exhaust", level, seed, JSON.stringify(example), line.join(","));
  }
  for (const gap of [24, 42, 60]) {
    const runs = bank.map((_, seed) => play(level, seed, gap));
    console.log(
      level,
      gap,
      JSON.stringify({
        live: distribution(runs.map((r) => r.score)),
        model: distribution(runs.map((r) => r.model)),
        clears: runs.filter((r) => r.clear).length,
        timeouts: runs.filter((r) => r.ended === 2).length,
        run10: runs.filter((r) => r.run >= 10).length,
        perfect: runs.filter((r) => r.score === 200).length,
        modelPerfect: runs.filter((r) => r.model === 200).length,
        changed: runs.filter((r) => r.score !== r.model).length,
        maxDrop: Math.max(...runs.map((r) => r.score - r.model)),
      }),
    );
  }
}
