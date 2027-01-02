/** Run with bun scripts/slipstream-v3-proof.ts. The old plans stay frozen.
 * A faster descent changes which wheel seven riders reach. Those seeds use
 * another plan from the same level, always against their own original pack. */
import assert from "node:assert/strict";
import { slipstreamInit, slipstreamStep, SS_EXIT_1, SS_INPUT_SWIPE, SS_SWIPE_DOWN, SS_STRAIGHT } from "../src/lib/arcade/slipstream";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import { dealAt } from "./level-tune";
import { slipstreamEncodeAndReplay, slipstreamRideEvents } from "./slipstream-oracle";
import { divePlan } from "./slipstream-v3-plans";
import { setDealPin } from "../src/lib/duel/dealEra";
// slipstreamRev 3's own deal: rooms deal slipstreamRev 4 since the difficulty pass (2 Jan 2027).
setDealPin("arcadePreDifficulty", true);

for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const puzzle = dealAt("slipstream", level, 0);
  assert(puzzle.type === "slipstream" && puzzle.slipstreamRev === 3);
  for (const seed of SLIPSTREAM_DEALS[level]) {
    const plan = divePlan(level, seed);
    const { events } = slipstreamRideEvents(seed, plan, level, 3);
    const { raw, result } = slipstreamEncodeAndReplay(seed, events, level, 3);
    assert(!result.flagged);
    assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200, level + " seed " + seed);
  }
  const dive = (rev: number, height: number, pos: number) => {
    const start = { ...slipstreamInit(1, level, rev), up: 1, height, pos, v: 58 };
    let s = slipstreamStep(start, { t: 1, k: SS_INPUT_SWIPE, a: SS_SWIPE_DOWN, b: 0, c: 0, d: 0 });
    while (s.tick < 32) s = slipstreamStep(s, null);
    return s;
  };
  const old = dive(2, 256, SS_STRAIGHT);
  const now = dive(3, 256, SS_STRAIGHT);
  assert(now.pos > old.pos && now.v > old.v);
  assert.equal(dive(3, 248, SS_STRAIGHT).pos, dive(2, 248, SS_STRAIGHT).pos);
  assert(dive(3, 256, SS_EXIT_1).v > now.v);
  console.log(level, SLIPSTREAM_DEALS[level].length, "server wins, descent gain in 1/256 m", now.pos - old.pos);
}
