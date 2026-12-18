/** Full live bank, independent of the historical standard and its oracle. */
import assert from "node:assert/strict";
import { BLOCKFALL_DEAL_V2 } from "../src/lib/duel/blockfallDealV2.server";
import { BLOCKFALL_LEVEL_DEALS } from "../src/lib/duel/blockfallLevelDeals.server";
import {
  blockfallGameFor,
  bfCheckpoint,
  BF_CHECKPOINT_INTERVAL,
} from "../src/lib/arcade/blockfall";
import { encodeBlockfallRun, replayBlockfallRun } from "../src/lib/duel/blockfall";
import { blockfallKeepsLimits, blockfallLimitedRun } from "./blockfall-limited-oracle";
import type { Level } from "../src/lib/levels/levels";

import {
  bfStackHeight,
  BF_LOW_FULL,
  BF_INPUT_TURN,
  BF_INPUT_MOVE,
  BF_INPUT_DROP,
  type BfState,
} from "../src/lib/arcade/blockfall";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { REACT_TICKS, GAP_TICKS } from "./blockfall-limited-oracle";

// Search only the final seconds. Play every gesture through the actual gravity
// and lock timers. A run may leave a falling piece in the air at the buzzer.
function finishLow(seed: number, level: Level, log: ArcadeInputEvent[]) {
  const game = blockfallGameFor(5, level);
  const at = new Map(log.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (s.tick < game.runTicks - 720) s = game.step(s, at.get(s.tick + 1) ?? null);
  const prefix = log.filter((e) => e.t <= s.tick);
  type Path = { s: BfState; events: ArcadeInputEvent[]; cost: number };
  let beam: Path[] = [{ s, events: [], cost: 0 }];
  while (beam.length) {
    const next = new Map<string, Path>();
    for (const path of beam) {
      if (bfStackHeight(path.s.board) <= (path.s.lv?.lowFull ?? BF_LOW_FULL)) {
        let end = path.s;
        while (!game.isOver(end)) end = game.step(end, null);
        if (game.score(end) === 200) return [...prefix, ...path.events];
      }
      for (const rot of [[], [1], [-1], [1, 1]])
        for (let dx = -6; dx <= 6; dx++) {
          const moves = rot.map((a) => ({ k: BF_INPUT_TURN, a }));
          if (dx) moves.push({ k: BF_INPUT_MOVE, a: dx });
          moves.push({ k: BF_INPUT_DROP, a: 0 });
          let after = path.s;
          const events: ArcadeInputEvent[] = [];
          while (after.pieces === path.s.pieces && !game.isOver(after)) {
            const t = after.tick + 1;
            const m = moves[(t - path.s.tick - REACT_TICKS) / GAP_TICKS];
            const e = m ? { ...m, t, b: 0, c: 0, d: 0 } : null;
            if (e) events.push(e);
            after = game.step(after, e);
          }
          if (game.isOver(after)) {
            if (game.score(after) === 200) return [...prefix, ...path.events, ...events];
            continue;
          }
          const key = after.board.join("") + ":" + after.tick;
          const cost = bfStackHeight(after.board) * 10 + after.board.filter(Boolean).length;
          if (!next.has(key))
            next.set(key, { s: after, events: [...path.events, ...events], cost });
        }
    }
    beam = Array.from(next.values())
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 30);
  }
  throw Error(level + " " + seed);
}

// A different multi cap trajectory can change the planner’s choice. Keep the
// older limited player's gestures, never its score or its checkpoints.
function grade(seed: number, level: Level, events: ArcadeInputEvent[]) {
  const game = blockfallGameFor(5, level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let state = game.init(seed);
  while (!game.isOver(state)) {
    state = game.step(state, at.get(state.tick + 1) ?? null);
    if (state.tick % BF_CHECKPOINT_INTERVAL === 0) checkpoints.push(bfCheckpoint(state));
  }
  const raw = encodeBlockfallRun({
    seed,
    events,
    claimedScore: game.score(state),
    endTick: state.tick,
    checkpoints,
  });
  return { result: replayBlockfallRun(seed, raw, 5, level), events };
}

const pools = { normal: BLOCKFALL_DEAL_V2, ...BLOCKFALL_LEVEL_DEALS };
const levels = Object.keys(pools) as Level[];
const selected = process.argv[2];
assert(!selected || levels.includes(selected as Level));
for (const level of levels) {
  if (selected && selected !== level) continue;
  const seeds = pools[level];
  assert.equal(seeds.length, 300);
  assert.equal(new Set(seeds).size, 300);
  let good = 0;
  let reused = 0,
    searched = 0;
  for (const seed of seeds) {
    const current = blockfallLimitedRun(seed, 5, level);
    assert(!current.result.flagged);
    let proof = current;
    if (current.result.score !== 200) {
      proof = grade(seed, level, blockfallLimitedRun(seed, 4, level).events);
      if (proof.result.score === 200) reused++;
      else {
        proof = grade(seed, level, finishLow(seed, level, current.events));
        searched++;
      }
    }
    const { result, events } = proof;
    const limits = blockfallKeepsLimits(seed, 5, level, events);
    if (result.score === 200 && !result.flagged && limits) good++;
    else console.error(level, seed, result.score, result.flagged, limits);
    if (good && good % 25 === 0) console.log(level, good, "/", seeds.length);
  }
  console.log(level, good, "perfect,", reused, "historical", searched, "searched");
  assert.equal(good, seeds.length);
}
