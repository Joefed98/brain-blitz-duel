/** Hover (hoverRev 17): the skim race, an engine under each thumb. */
import { HK_INPUT, HK_INPUT_RANGES, HK_RUN_TICKS, HK_START_TICKS, HOVER_REV_SKIM, hoverSkimFlown, hoverSkimGameFor, hoverSkimLength, type HoverSkimState } from "@/lib/arcade/hoverSkim";
import type { RaceSolo } from "../solo";

export const hoverLive: RaceSolo<HoverSkimState> = {
  id: "hoverlive",
  rev: 1,
  type: "hover",
  runTicks: HK_RUN_TICKS,
  go: HK_START_TICKS,
  inputRanges: HK_INPUT_RANGES,
  late: "queue",
  deal: (p) => (p.type === "hover" && p.hoverRev === HOVER_REV_SKIM && p.raceBest ? { seed: p.seed, deal: [p.raceBest] } : null),
  course: (seed, level, [best]) => {
    const game = hoverSkimGameFor(level, best);
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.ended === 1,
      length: hoverSkimLength(start.course),
      far: hoverSkimFlown,
      pace: (s) => s.vx >> 8,
      letGo: () => ({ k: HK_INPUT, a: 0, b: 0, c: 0, d: 0 }),
      shared: ["skim17", "base", "best", "course"],
    };
  },
};
