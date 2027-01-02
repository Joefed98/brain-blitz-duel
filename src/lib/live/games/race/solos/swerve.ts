/** Swerve (swerveRev 6): the gorge race, a thumb on the nose and a thumb on the engine. */
import { SVR_INPUT_KIND, SVR_INPUT_RANGES, SVR_RUN_TICKS, SWERVE_REV_RACE, swerveRaceGame, type SvrState } from "@/lib/arcade/swerveRace";
import { svrCourse, svrLevelOf } from "@/lib/arcade/swerveRaceCourse";
import type { RaceSolo } from "../solo";

export const swerveLive: RaceSolo<SvrState> = {
  id: "swervelive",
  rev: 1,
  type: "swerve",
  runTicks: SVR_RUN_TICKS,
  go: 0,
  inputRanges: SVR_INPUT_RANGES,
  late: "latest",
  deal: (p) => (p.type === "swerve" && p.swerveRev === SWERVE_REV_RACE && p.best ? { seed: p.seed, deal: [p.best] } : null),
  course: (seed, level, [best]) => {
    const game = swerveRaceGame(svrLevelOf(level), best!);
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.done > 0,
      length: svrCourse(seed, svrLevelOf(level)).len,
      far: (s) => s.along,
      pace: (s) => s.speed,
      // The count of flicks stays as it was, or letting go would look like one.
      letGo: (s) => ({ k: SVR_INPUT_KIND, a: 0, b: 0, c: s.count << 4, d: 0 }),
      shared: ["svr", "level", "seed", "best"],
    };
  },
};
