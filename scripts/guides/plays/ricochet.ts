import { moonRaceGameFor, type MoonRaceState } from "../../../src/lib/arcade/moonRace";
import { moonRacePlan } from "../../moon-race-oracle";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The quickest climb the deal's own planner finds on the example tower, to the bridge, in the sim alone. */
export default (async (d) => {
  const { seed, ricoRev } = d.puzzle as unknown as { seed: number; ricoRev: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = moonRaceGameFor("normal", ricoRev);
    const plan = new Map(moonRacePlan(seed, "normal", 60, 12, ricoRev).events.map((e) => [e.t, e]));
    const run = new SimRun<MoonRaceState>(game.init(seed), [], game as never, 0);
    run.start("best");
    while (!game.isOver(run.s)) {
      const e = plan.get(run.s.tick + 1) ?? null;
      run.step(e);
      // A side is asked for by where the thumb lands.
      if (e) run.touch(e.b > 0 ? 0 : 2, (e.a < 0 ? 100 : 290) / 390, 680 / 776);
    }
    run.end();
    run.into(log, seed);
  };
}) satisfies GuidePlay;
