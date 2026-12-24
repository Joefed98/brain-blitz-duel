/**
 * arcade-standard-check's entry for `ricochet` (Moon Climb, ricoRev 9, the race to the summit, Action; docs/arcade-standard/ricochet.md
 * "ricoRev 9"). Perfect runs are the planner's (moon-race-oracle.ts) through the server's grade on dealt seeds at every
 * level; the core is the height climbed on a straight line, under 150 short of the summit and 150 at it; speed 50 for a
 * finish, all of it at the level's target, none at the buzzer. The older stamps' entries (ricoRev 6 and 8) are proved
 * beside it (scripts/arcade-standard-archive/ricochet.ts, release-standard.ts).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { MOON_RACE_LEVELS, MOON_RACE_LEVELS_LIST, MOON_REV_HERO, moonHeroGames, moonRaceInit, moonRaceStdParts, type MoonRaceState } from "../../src/lib/arcade/moonRace";
import { moonDeal, moonGameFor, MOON_GESTURE_REV, NINJA_RUN_TICKS } from "../../src/lib/arcade/ricochetNinja";
import { MOON_V10_DEAL } from "../../src/lib/duel/moonDealV10.server";
import { moonRaceProof } from "../moon-race-deal";
import { moonRacePlan } from "../moon-race-oracle";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.ricochet!.spec!;
const rec = (s: MoonRaceState) => Object.fromEntries(moonRaceStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: MoonRaceState) => Object.fromEntries(moonRaceStdParts(s).map((p) => [p.key, p.max]));
const cfg = MOON_RACE_LEVELS.normal;
/** Normal's tower climbed to `px`, or (the whole summit) topped at `tick`. */
const climbed = (px: number, tick = NINJA_RUN_TICKS): MoonRaceState => {
  const s = moonRaceInit(1, "normal", MOON_REV_HERO);
  const at = Math.min(px, cfg.summit);
  return { ...s, acted: 1, best: s.best + at * 256, tick, ended: at === cfg.summit ? 2 : 1 };
};

export const entry: StdEntry = {
  type: "ricochet",
  field: "ricoRev",
  rev: MOON_REV_HERO,
  before: 9,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    MOON_RACE_LEVELS_LIST.flatMap((level) =>
      MOON_V10_DEAL[level].slice(0, 3).map((seed) => {
        const r = moonRaceProof(seed, level, moonRacePlan(seed, level, 40, 12, MOON_REV_HERO).events, MOON_REV_HERO);
        return { label: `${level} seed ${seed}'s planned climb through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state as MoonRaceState), partMaxes: maxes(r.state as MoonRaceState) };
      }),
    ),
  played: () => [{ label: "a tap that won nothing", score: moonHeroGames.normal.score(climbed(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: moonHeroGames.normal.score(moonRaceInit(12, "normal", MOON_REV_HERO)) }],
  help: { terms: ["summit", "highest point"] },
  core: { fullAt: cfg.summit, at: (v: number) => climbed(v), parts: (s: MoonRaceState) => moonRaceStdParts(s) },
  extra(ok) {
    ok(rec(climbed(cfg.summit, cfg.target)).pace === 50 && rec(climbed(cfg.summit)).pace === 0 && rec(climbed(cfg.summit - 1)).pace === 0, "ricochet: all the speed at the level's target, none on the last tick or short of the summit");
    ok(rec(climbed(cfg.summit - 1)).core === 149 && rec(climbed(cfg.summit)).core === 150, "ricochet: 150 only at the summit");
    // ricoRev 8 (its stored rounds) keeps its own parts.
    moonDeal(1, MOON_GESTURE_REV);
    const old = ARCADE_STANDARD.ricochet!.parts!(moonGameFor(MOON_GESTURE_REV).init(1) as never);
    ok(old?.map((p) => `${p.key} ${p.max}`).join() === "core 125,flow 30,rides 30,scrolls 15", "ricochet: a ricoRev 8 state scores on ricoRev 8's parts");
  },
};
