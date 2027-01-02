/** Moon Climb (ricoRev 11): everyone up the same tower. */
import { MOON_REV_FLIP, moonRaceGameFor, type MoonRaceState } from "@/lib/arcade/moonRace";
import type { RaceSolo } from "../solo";

const game0 = moonRaceGameFor("normal", MOON_REV_FLIP);

export const ricochetLive: RaceSolo<MoonRaceState> = {
  id: "moonlive",
  rev: 1,
  type: "ricochet",
  runTicks: game0.runTicks,
  go: 0,
  inputRanges: game0.inputRanges!,
  late: "latest",
  deal: (p) => (p.type === "ricochet" && p.ricoRev === MOON_REV_FLIP ? { seed: p.seed, deal: [] } : null),
  course: (seed, level) => {
    const game = moonRaceGameFor(level, MOON_REV_FLIP);
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.ended === 2,
      length: start.race.top - start.y,
      far: (s) => s.y - start.y,
      pace: (s) => Math.abs(s.vy),
      letGo: () => null,
      shared: ["tower", "rev", "std"],
    };
  },
};
