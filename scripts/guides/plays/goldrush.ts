import { goldrush2GameFor, GOLDRUSH_REV_DEEP, type Goldrush2State } from "../../../src/lib/arcade/goldrush2";
import { goldrush2OracleRun } from "../../goldrush2-oracle";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The deal's own proof run on the example cave, by flicks, in the sim alone (no thumb: it is only watched): the walled pocket at row 48. */
export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
    const plan = new Map(goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_DEEP, "swipe").events.map((e) => [e.t, e]));
    const run = new SimRun<Goldrush2State>(game.init(seed), [], game as never, 0);
    run.start("best");
    while (!game.isOver(run.s)) run.step(plan.get(run.s.tick + 1) ?? null);
    run.end();
    d.log(`over at tick ${run.s.tick}: banked ${run.s.banked}`);
    run.into(log, seed);
  };
}) satisfies GuidePlay;
