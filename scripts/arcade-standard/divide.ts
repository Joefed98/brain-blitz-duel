/**
 * arcade-standard-check's entry for `divide` (The Divide, divideRev 1, Joulz, Dec 2026; docs/arcade-standard/divide.md):
 * born on the standard. Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the
 * core is the land claimed on a straight line, full at the level's target (65 % on Normal, 312 cells); Beacons 40 (a
 * share of three), Clean 25 (with the target reached, less 10 a cut), Chain 20 (5 a ×2 loop, 10 a ×3), Speed 15 (the
 * target by par). divide-check also runs these assertions on every level.
 */
import {
  divideGame, divideInit, divideStdParts, divideTargetCells, DIVIDE_LEVELS, DIVIDE_RUN_TICKS, DIVIDE_STD_SPEC, type DivideState,
} from "../../src/lib/arcade/divide";
import { DIVIDE_DEALS } from "../../src/lib/duel/divideDeal.server";
import { divideOracleRun } from "../divide-oracle";
import type { StdEntry } from "./entry";

const rec = (s: DivideState) => Object.fromEntries((divideStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: DivideState) => Object.fromEntries((divideStdParts(s) ?? []).map((p) => [p.key, p.max]));
const TARGET = divideTargetCells(DIVIDE_LEVELS.normal);

/** A finished state with `land` cells claimed and nothing else (the target reached at 30 s when land reaches it). */
function coreOnly(land: number): DivideState {
  const s = divideInit(3, "normal");
  return { ...s, tick: DIVIDE_RUN_TICKS, ended: 3, endTick: DIVIDE_RUN_TICKS, acted: 1, land, targetTick: land >= TARGET ? 1800 : 0, cuts: 3 };
}

/** The deal seeds the perfect runs replay (Normal's first two; divide-check proves every list). */
export const DIVIDE_ENTRY_SEEDS = [0, 1] as const;

export const entry: StdEntry = {
  type: "divide",
  field: "divideRev",
  rev: 1,
  parts: DIVIDE_STD_SPEC.parts,
  spec: DIVIDE_STD_SPEC,
  perfect: () =>
    DIVIDE_ENTRY_SEEDS.map((i) => {
      const seed = DIVIDE_DEALS.normal[i]!;
      const r = divideOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a swipe, then the buzzer with nothing claimed", score: divideGame.score({ ...divideInit(4), tick: DIVIDE_RUN_TICKS, ended: 3, endTick: DIVIDE_RUN_TICKS, acted: 1 }), want: 1 },
    { label: "a swipe and three cuts at once", score: divideGame.score({ ...divideInit(4), tick: 300, ended: 2, endTick: 300, lives: 0, cuts: 3, acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: divideGame.score(divideInit(12)) },
    { label: "no input, the buzzer", score: divideGame.score({ ...divideInit(12), tick: DIVIDE_RUN_TICKS, ended: 3, endTick: DIVIDE_RUN_TICKS }) },
  ],
  help: { terms: ["target", "beacon", "cut", "loop"] },
  // Reaching the target earns Clean (here 0 with three cuts) and Speed: they are the finish's parts.
  core: { fullAt: TARGET, at: coreOnly, parts: divideStdParts, finishParts: ["clean", "speed"] },
  older: () => divideStdParts({ ...divideInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = { ...divideInit(5), tick: DIVIDE_RUN_TICKS, ended: 3, endTick: DIVIDE_RUN_TICKS, acted: 1 };
    const part = (st: DivideState, key: string) => divideStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, beacons: 1 }, "beacons") === 13 && part({ ...s, beacons: 3 }, "beacons") === 40, "divide: Beacons a share of 40 (13 for one, 40 for all three)");
    ok(part({ ...s, targetTick: 2000, land: TARGET }, "clean") === 25 && part({ ...s, targetTick: 2000, land: TARGET, cuts: 1 }, "clean") === 15, "divide: Clean 25 with the target, less 10 a cut");
    ok(part({ ...s, cuts: 0 }, "clean") === 0, "divide: no Clean without the target");
    ok(part({ ...s, chainPts: 5 }, "chain") === 5 && part({ ...s, chainPts: 20 }, "chain") === 20, "divide: Chain counts its points, 20 at most");
    ok(part({ ...s, targetTick: DIVIDE_LEVELS.normal.par, land: TARGET }, "speed") === 15 && part({ ...s, targetTick: DIVIDE_RUN_TICKS, land: TARGET }, "speed") === 0, "divide: Speed 15 by par, 0 at the buzzer");
  },
};
