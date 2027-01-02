/**
 * The races, one short block a game: how its solo run is dealt, stepped and measured (solo.ts says what each line means).
 * Adding a race starts here (docs/live/races.md). One file, because the live server's bundle has a budget of files as well.
 * Orbit has its own (orbit.ts): its course has to travel in the ticket.
 */
import { DH_INPUT_LEAN, DH_INPUT_RANGES, DOWNHILL_REV, downhillGameFor, downhillWorld, type DownhillState } from "@/lib/arcade/downhill";
import { DR_MISS_TICKS } from "@/lib/arcade/downhillRace";
import { HK_INPUT, HK_INPUT_RANGES, HK_RUN_TICKS, HK_START_TICKS, HOVER_REV_SKIM, hoverSkimFlown, hoverSkimGameFor, hoverSkimLength, type HoverSkimState } from "@/lib/arcade/hoverSkim";
import { MOON_REV_FLIP, moonRaceGameFor, type MoonRaceState } from "@/lib/arcade/moonRace";
import { RACING_INPUT_STICK, RACING_REV_DEALT, RACING_TOTAL, RACING_V2_RUN_TICKS, RACING_V6_INPUT_RANGES, racingGameFor, racingGoTick, racingLevelOf, type RacingLevelSettings, type RacingState } from "@/lib/arcade/racing";
import { SLIPSTREAM_REV_DEALT, SS_DIST, SS_INPUT_RANGES, SS_INPUT_RIDE, SS_RUN_TICKS, slipstreamGameFor, type SlipstreamState } from "@/lib/arcade/slipstream";
import { SVR_INPUT_KIND, SVR_INPUT_RANGES, SVR_RUN_TICKS, SWERVE_REV_RACE, SWERVE_REV_SIGHT, swerveRaceGame, type SvrState } from "@/lib/arcade/swerveRace";
import { svrCourse, svrLevelOf, type SvrRev } from "@/lib/arcade/swerveRaceCourse";
import { VERTIGO_REV_ROLL, VR_INPUT, VR_RUN_TICKS, vertigoRollGameFor, vrCourseOf, vrProgress, type VrState } from "@/lib/arcade/vertigoRoll";
import { VR_ALL } from "@/lib/arcade/vertigoRollCourse";
import { same, type RaceSolo } from "./solo";

/** Hover (hoverRev 17): the skim race, an engine under each thumb. */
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

/** Downhill (downhillRev 5): the mountain race. A missed gate is two seconds on the clock, so the clock places it, not the line alone. */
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

/** Vertigo (vertigoRev 4): the rolling race. */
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

/** Swerve: the gorge race, a thumb on the nose and a thumb on the engine. One race a stamp of the game. */
const swerveOn = (rev: number, stamp: SvrRev): RaceSolo<SvrState> => ({
  id: "swervelive",
  rev,
  type: "swerve",
  runTicks: SVR_RUN_TICKS,
  go: 0,
  inputRanges: SVR_INPUT_RANGES,
  late: "latest",
  deal: (p) => (p.type === "swerve" && p.swerveRev === stamp && p.best ? { seed: p.seed, deal: [p.best] } : null),
  course: (seed, level, [best]) => {
    const game = swerveRaceGame(svrLevelOf(level), best!, stamp);
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.done > 0,
      length: svrCourse(seed, svrLevelOf(level), stamp).len,
      far: (s) => s.along,
      pace: (s) => s.speed,
      // The count of flicks stays as it was, or letting go would look like one.
      letGo: (s) => ({ k: SVR_INPUT_KIND, a: 0, b: 0, c: s.count << 4, d: 0 }),
      shared: ["svr", "level", "seed", "best"],
    };
  },
});
/** swerveRev 6, as it was first raced live, and swerveRev 7, the one dealt. */
export const swerveLive1 = swerveOn(1, SWERVE_REV_RACE);
export const swerveLive = swerveOn(2, SWERVE_REV_SIGHT);

/** Slipstream (slipstreamRev 3): the velodrome race, with the same five riders of the computer's for everybody. */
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

const PLAIN = ["keep", "road", "kerb", "wall", "tight", "aids", "spread", "cleanFull", "mouth"] as const;
const LISTS = ["tightBy", "pace", "time"] as const;
/** Each figure in turn, 0 for one the level hasn't; then each list, its length first. */
const pack = (lv: RacingLevelSettings): number[] => [...PLAIN.map((k) => lv[k] ?? 0), ...LISTS.flatMap((k) => [lv[k]?.length ?? 0, ...(lv[k] ?? [])])];
function unpack(deal: readonly number[]): RacingLevelSettings | null {
  if (!deal.length) return null;
  const out: Record<string, number | number[]> = Object.fromEntries(PLAIN.map((k, i) => [k, deal[i]!]));
  let at: number = PLAIN.length;
  for (const k of LISTS) {
    const n = deal[at++]!;
    if (n) out[k] = deal.slice(at, (at += n));
  }
  return racingLevelOf(out);
}

/** Apex (racingRev 6): two laps of the dealt circuit. The level's settings travel in the deal: Normal has none. */
export const racingLive: RaceSolo<RacingState> = {
  id: "apexlive",
  rev: 1,
  type: "racing",
  runTicks: RACING_V2_RUN_TICKS,
  go: racingGoTick(RACING_REV_DEALT),
  inputRanges: RACING_V6_INPUT_RANGES,
  late: "latest",
  deal: (p) => {
    if (p.type !== "racing" || p.racingRev !== RACING_REV_DEALT) return null;
    const lv = racingLevelOf(p.racingLevel);
    const deal = lv ? pack(lv) : [];
    return same(unpack(deal), lv) ? { seed: p.seed, deal } : null;
  },
  course: (seed, _level, deal) => {
    const game = racingGameFor(RACING_REV_DEALT, unpack(deal));
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.finishTick > 0,
      length: RACING_TOTAL,
      far: (s) => s.s,
      pace: (s) => s.v,
      letGo: () => ({ k: RACING_INPUT_STICK, a: 0, b: 0, c: 0, d: 0 }),
      shared: ["rev", "seed", "lv"],
    };
  },
};

const moonNormal = moonRaceGameFor("normal", MOON_REV_FLIP);

/** Moon Climb (ricoRev 11): everyone up the same tower. */
export const ricochetLive: RaceSolo<MoonRaceState> = {
  id: "moonlive",
  rev: 1,
  type: "ricochet",
  runTicks: moonNormal.runTicks,
  go: 0,
  inputRanges: moonNormal.inputRanges!,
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
