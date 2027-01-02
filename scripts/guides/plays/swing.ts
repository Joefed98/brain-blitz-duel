import { GR_PULL, grapplerRaceGame, type GrState } from "../../../src/lib/arcade/grapplerRace";
import { proofRun } from "../../grappler/proofs";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The example course's proved best run, to the flag, in the sim alone, with the thumb that would make it. */
export default (async (d) => {
  const p = d.puzzle as unknown as { seed: number; best: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = grapplerRaceGame("normal", p.best);
    const plan = new Map(proofRun("normal", p.seed).map((e) => [e.t, e]));
    const run = new SimRun<GrState>(game.init(p.seed), [], game as never, 0);
    let down = false;
    run.start("best");
    while (!game.isOver(run.s)) {
      const e = plan.get(run.s.tick + 1) ?? null;
      run.step(e);
      if (!e) continue;
      const at = [300 / 390, (549 + (e.b ? 7 + (57 * e.b) / GR_PULL : 0)) / 776] as const;
      if (e.a) run.touch(down ? 1 : 0, ...at);
      else if (down) run.touch(2, ...at);
      down = e.a === 1;
    }
    run.end();
    run.into(log, p.seed);
  };
}) satisfies GuidePlay;
