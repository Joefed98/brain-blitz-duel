/** Downhill (downhillRev 5): the mountain race. A missed gate is two seconds on the clock, so the clock places it, not the line alone. */
import { DH_INPUT_LEAN, DH_INPUT_RANGES, DOWNHILL_REV, downhillGameFor, downhillWorld, type DownhillState } from "@/lib/arcade/downhill";
import { DR_MISS_TICKS } from "@/lib/arcade/downhillRace";
import type { RaceSolo } from "../solo";

export const downhillLive: RaceSolo<DownhillState> = {
  id: "downhilllive",
  rev: 1,
  type: "downhill",
  runTicks: downhillWorld(DOWNHILL_REV).runTicks,
  go: 0,
  inputRanges: DH_INPUT_RANGES,
  late: "latest",
  deal: (p) => (p.type === "downhill" && p.downhillRev === DOWNHILL_REV && p.parAt ? { seed: p.seed, deal: [...p.parAt] } : null),
  course: (seed, level, deal) => {
    const game = downhillGameFor(level, DOWNHILL_REV, deal);
    const start = game.init(seed);
    const length = start.plan.finish * 256;
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.ended === 1,
      length,
      far: (s) => s.py,
      pace: (s) => s.vy,
      late: { ticks: (s) => s.missed * DR_MISS_TICKS, far: Math.floor(length / deal[deal.length - 1]!) },
      letGo: () => ({ k: DH_INPUT_LEAN, a: 0, b: 0, c: 0, d: 0 }),
      shared: ["rev", "lv", "plan"],
    };
  },
};
