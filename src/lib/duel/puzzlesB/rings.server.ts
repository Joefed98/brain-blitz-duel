/** Turntable on ringsRev 7 (26 Dec 2026, ringsGear.ts GEAR_TRAINS_ALL): the deal. Server only. */
import type { PuzzlesBLevel } from "../puzzlesB";
import { randomBelow } from "../random";
import { gearDeal, gearSolution, GEAR_TRAINS_ALL, RINGS_REV_TRAINS } from "../ringsGear";
import { gearTapOf } from "../ringsGear.server";
import { saltSeed, seededRng } from "../seededRng";
import type { RingsPuzzleData } from "../types";

/** One of the level's trains and a start on it from the room's seed, every start exactly par turns from home. */
export function dealRingsB(puzzle: RingsPuzzleData, level: PuzzlesBLevel, seed: number | undefined): RingsPuzzleData {
  const rng = seededRng(saltSeed(seed ?? randomBelow(2 ** 31), `rings:trains:${level}`));
  const train = rng.below(GEAR_TRAINS_ALL[level].length), gears = GEAR_TRAINS_ALL[level][train]!;
  const deal = gearDeal(level, () => rng.next(), 20_000, gears);
  if (!deal) throw new Error("rings: no deal found");
  const solution = (gearSolution(gears, deal.start) ?? []).map((m) => gearTapOf(m.ring, m.dir));
  return { ...puzzle, ringsRev: RINGS_REV_TRAINS, train, start: deal.start, par: deal.par, minMoves: deal.par, solution };
}
