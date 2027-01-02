/** Slipstream (slipstreamRev 3): the velodrome race, with the same five riders of the computer's for everybody. */
import { SLIPSTREAM_REV_DEALT, SS_DIST, SS_INPUT_RANGES, SS_INPUT_RIDE, SS_RUN_TICKS, slipstreamGameFor, type SlipstreamState } from "@/lib/arcade/slipstream";
import type { RaceSolo } from "../solo";

export const slipstreamLive: RaceSolo<SlipstreamState> = {
  id: "slipstreamlive",
  rev: 1,
  type: "slipstream",
  runTicks: SS_RUN_TICKS,
  go: 0,
  inputRanges: SS_INPUT_RANGES,
  late: "queue",
  deal: (p) => (p.type === "slipstream" && p.slipstreamRev === SLIPSTREAM_REV_DEALT ? { seed: p.seed, deal: [] } : null),
  course: (seed, level) => {
    const game = slipstreamGameFor(level, SLIPSTREAM_REV_DEALT);
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.ended === 1,
      length: SS_DIST,
      far: (s) => s.pos,
      pace: (s) => s.v,
      letGo: (s) => ({ k: SS_INPUT_RIDE, a: 0, b: s.lane, c: 0, d: 0 }),
      shared: ["rev", "lv", "seed", "rivals"],
    };
  },
};
