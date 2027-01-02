import { stormGameFor, STORM_REV_THREE, type StormState } from "../../../src/lib/arcade/storm";
import { stormThreeEvents } from "../../storm-oracle";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The deal's own proof run on the example round, all three storms, in the sim alone (no thumb: it is only watched). */
export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = stormGameFor(null, STORM_REV_THREE);
    const plan = new Map(stormThreeEvents(seed, null).events.map((e) => [e.t, e]));
    const run = new SimRun<StormState>(game.init(seed), [], game as never, 0);
    run.start("best");
    while (!game.isOver(run.s)) run.step(plan.get(run.s.tick + 1) ?? null);
    run.end();
    d.log(`over at tick ${run.s.tick}: hits ${run.s.hits}, gold ${run.s.cells}`);
    run.into(log, seed);
  };
}) satisfies GuidePlay;
