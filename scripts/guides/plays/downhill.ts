import { DH_INPUT_ACT, DH_LEAN_MAX, DH_TUCK, DOWNHILL_REV, downhillGameFor, type DownhillState } from "../../../src/lib/arcade/downhill";
import { DRAG_FULL } from "../../../src/lib/arcade/downhillThumb";
import { bestEvents } from "../../downhill-race/proof";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The example mountain's proved best run, top to bottom, in the sim alone, with the thumb that would make it. */
export default (async (d) => {
  const p = d.puzzle as unknown as { seed: number; parAt: number[] };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = downhillGameFor("normal", DOWNHILL_REV, p.parAt);
    const plan = new Map(bestEvents("normal", p.seed)!.map((e) => [e.t, e]));
    const run = new SimRun<DownhillState>(game.init(p.seed), [], game as never, 0);
    let x = 195;
    let y = 560;
    run.start("best");
    while (!game.isOver(run.s)) {
      const e = plan.get(run.s.tick + 1) ?? null;
      run.step(e);
      if (!e) continue;
      if (e.k === DH_INPUT_ACT) y = e.a === DH_TUCK ? 610 : 560;
      else x = 195 + (e.a * DRAG_FULL) / DH_LEAN_MAX;
      run.touch(run.events.length === 1 ? 0 : 1, x / 390, y / 776);
    }
    run.end();
    run.into(log, p.seed);
  };
}) satisfies GuidePlay;
