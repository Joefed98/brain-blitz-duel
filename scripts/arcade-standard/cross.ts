/**
 * Jaywalk on the arcade scoring standard (docs/arcade-standard/cross.md): crossRev 11 since 3 Nov 2026 (no coins, the
 * no-stop streak, a hit costs 15; crossRev 10 before it). Perfect runs are the perfect-play oracle's
 * (scripts/cross-ceiling.ts) on crossRev 11: every crossing no-stop (never more than half a second on the kerb or the
 * island), no hit, ten close calls or more and the core past its full figure, replayed through the server. Played: one
 * sideways step (no row) scores 1.
 */
// Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): CROSS_OC_STD and CROSS_REV_OVERCHARGE for crossRev 15 (crossRev 13's Normal play and parts, with Overcharge).
import { crossCheckpoint, crossGameFor, CROSS_INPUT_MOVE, CROSS_OC_STD, CROSS_REV_OVERCHARGE, type CrossState } from "../../src/lib/arcade/cross";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { encodeCrossRun, replayCrossRun } from "../../src/lib/duel/cross";
import { crossCeilingRun } from "../cross-ceiling";
import { roomSeed } from "../arcade-skill-bands/games";
import type { StdEntry, StdRun } from "./entry";

/** A log played through the phone's sim and then the server replay (the server's score). */
function serverScore(seed: number, events: ArcadeInputEvent[]): number {
  const game = crossGameFor(CROSS_REV_OVERCHARGE); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
  const byTick = new Map(events.map((e) => [e.t, e]));
  let state = game.init(seed) as CrossState;
  const checkpoints = [];
  while (!game.isOver(state)) {
    state = game.step(state, byTick.get(state.tick + 1) ?? null);
    if (state.tick % 300 === 0) checkpoints.push(crossCheckpoint(state));
  }
  const raw = encodeCrossRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints });
  return replayCrossRun(seed, raw, CROSS_REV_OVERCHARGE).score; // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
}

export const entry: StdEntry = {
  type: "cross",
  field: "crossRev",
  // crossRev 12 since Nov 2026 (the scoring audit): crossRev 11's play and parts; the hit that ends the run is free.
  // crossRev 13 since 16 Nov 2026 (the Retro overhaul, stage 3): crossRev 12's rules and parts on lighter traffic.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15 since 4 Dec 2026 (stage 12 O2):
  // crossRev 13's Normal play and parts with one Overcharge window; crossRev 14 (the levels) is the stamp before it.
  rev: CROSS_REV_OVERCHARGE,
  before: CROSS_REV_OVERCHARGE - 1,
  parts: CROSS_OC_STD.parts,
  spec: CROSS_OC_STD,
  perfect: (): StdRun[] =>
    [0, 7, 61].map((n) => {
      const r = crossCeilingRun(roomSeed(n), 1, CROSS_REV_OVERCHARGE); // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
      return { label: `oracle seed ${r.seed} (${r.crossings} crossings, no-stop streak ${r.streakPts}, close calls ${r.closeCalls})`, score: r.flagged ? -1 : r.score };
    }),
  played: (): StdRun[] =>
    [3, 40].map((n) => ({ label: `seed index ${n}: one sideways step`, score: serverScore(roomSeed(n), [{ t: 5, k: CROSS_INPUT_MOVE, a: 2, b: 0, c: 0, d: 0 }]) })),
  idle: (): StdRun[] => [3, 40].map((n) => ({ label: `seed index ${n}: no input`, score: serverScore(roomSeed(n), []) })),
  help: { terms: ["Rows and crossings", "No-stop streak", "Close calls", "hit costs 15"] },
};
