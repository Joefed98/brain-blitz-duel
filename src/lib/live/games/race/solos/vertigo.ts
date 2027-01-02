/** Vertigo (vertigoRev 4): the rolling race. */
import { VERTIGO_REV_ROLL, VR_INPUT, VR_RUN_TICKS, vertigoRollGameFor, vrCourseOf, vrProgress, type VrState } from "@/lib/arcade/vertigoRoll";
import { VR_ALL } from "@/lib/arcade/vertigoRollCourse";
import type { RaceSolo } from "../solo";

export const vertigoLive: RaceSolo<VrState> = {
  id: "vertigolive",
  rev: 1,
  type: "vertigo",
  runTicks: VR_RUN_TICKS,
  go: 0,
  inputRanges: vertigoRollGameFor().inputRanges!,
  late: "latest",
  deal: (p) => (p.type === "vertigo" && p.vertigoRev === VERTIGO_REV_ROLL ? { seed: p.seed, deal: [] } : null),
  course: (seed, level) => {
    const game = vertigoRollGameFor(level);
    const start = game.init(seed);
    const course = vrCourseOf(start);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.ended === 1,
      length: VR_ALL,
      far: (s) => vrProgress(course, s),
      pace: (s) => {
        const p = course.pieces[s.pi]!;
        return Math.trunc(((p.p1 - p.p0) * s.v) / p.len);
      },
      letGo: () => ({ k: VR_INPUT, a: 0, b: 0, c: 0, d: 0 }),
      shared: ["rev", "seed", "lv", "std"],
    };
  },
};
