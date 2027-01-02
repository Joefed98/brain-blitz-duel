import { swerveRaceGame, SVR_BOOST, SVR_FLIP, SVR_ROLL_LEFT, type SvrState } from "../../../src/lib/arcade/swerveRace";
import { proofRun } from "../../swerve-race/proofs";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The engine button's middle, px of the play region. */
const ENGINE = [306, 658] as const;

/** The example course's proved best run, to the ring, in the sim alone, with the right thumb that would make it. */
export default (async (d) => {
  const p = d.puzzle as unknown as { seed: number; best: number };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const game = swerveRaceGame("normal", p.best, 7);
    const plan = new Map(proofRun("normal", p.seed, 7).map((e) => [e.t, e]));
    const run = new SimRun<SvrState>(game.init(p.seed), [], game as never, 0);
    let on = 0;
    let count = run.s.count;
    run.start("best");
    while (!game.isOver(run.s)) {
      const e = plan.get(run.s.tick + 1) ?? null;
      run.step((e ? { ...e, d: 0 } : null) as never);
      if (!e) continue;
      const act = (e.c >> 1) & 7;
      const at = (dx: number, dy: number) => [(ENGINE[0] + dx) / 390, (ENGINE[1] + dy) / 776] as const;
      if (e.c >> 4 !== count) {
        if (!on) run.touch(0, ...at(0, 0));
        run.touch(1, ...(act === SVR_BOOST ? at(0, 34) : act === SVR_FLIP ? at(0, -34) : act === SVR_ROLL_LEFT ? at(-34, 0) : at(34, 0)));
        if (!(e.c & 1)) run.touch(2, ...at(0, 0));
      } else if ((e.c & 1) !== on) run.touch(e.c & 1 ? 0 : 2, ...at(0, 0));
      count = e.c >> 4;
      on = e.c & 1;
    }
    run.end();
    run.into(log, p.seed);
  };
}) satisfies GuidePlay;
