import type { ArcadeGame } from "../../../src/lib/arcade/engine";
import { raceStep, type OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { orbitStartForPuzzle } from "../../../src/lib/arcade/orbitRev3";
import { racePlan } from "../../orbit-race-oracle";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The quickest race the deal's own planner finds to the sun on the example course, in the sim alone. */
export default (async (d) => {
  const puzzle = d.puzzle as unknown as { seed: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = { step: raceStep, isOver: (s: OrbitRaceState) => s.ended } as unknown as ArcadeGame<OrbitRaceState, never>;
    const start = orbitStartForPuzzle(puzzle)!() as unknown as OrbitRaceState;
    const taps = racePlan(start)!.events;
    const run = new SimRun<OrbitRaceState>(start, [], game, 0);
    run.start("best");
    for (const e of taps) {
      while (run.s.tick + 1 < e.t) run.step();
      run.step(e as never);
      run.touch(0, 312 / 390, 652 / 776);
      for (let i = 0; i < 6; i++) run.step();
      run.touch(2, 312 / 390, 652 / 776);
    }
    while (!run.s.ended) run.step();
    run.end();
    d.log(`the sun at tick ${run.s.tick}, finished ${run.s.finished}`);
    run.into(log, puzzle.seed);
  };
}) satisfies GuidePlay;
