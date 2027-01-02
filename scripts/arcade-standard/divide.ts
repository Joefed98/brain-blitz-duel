/**
 * arcade-standard-check's entry for `divide` (The Divide, divideRev 1, Joulz, Dec 2026; docs/arcade-standard/divide.md):
 * born on the standard. Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the
 * core is the land claimed on a straight line, full at the level's target (65 % on Normal, 312 cells); Beacons 40 (a
 * share of three), Clean 25 (with the target reached, less 10 a cut), Chain 20 (5 a ×2 loop, 10 a ×3), Speed 15 (the
 * target by par). divide-check also runs these assertions on every level.
 *
 * divideRev 2 (22 Dec 2026) is `entryV2`: the same maximums, the chain fed by deep captures alone, its
 * perfect runs the paced player's (divide2-lib.ts). divideRev 1's entry stays as `entryV1`.
 *
 * divideRev 3 (1 Jan 2027) is the dealt entry (`entry`): Cuts 110, Cages 30, Gold beacons 30, Time 20, Lives left 10. Its
 * core measure is the cuts' units (a cut's percent of the field, squared), and the core a straight line of those; its
 * perfect runs are two of the deal's own proving runs. divideRev 2's entry stays as `entryV2`, run by divide2-check.
 */
import {
  divideGame, divideInit, divideStdParts, divideTargetCells, divideGameFor, DIVIDE_LEVELS, DIVIDE_LEVELS_V2, DIVIDE_REV_DEEP, DIVIDE_RUN_TICKS, DIVIDE_STD_SPEC, DIVIDE_STD_SPEC_V2, type DivideState,
} from "../../src/lib/arcade/divide";
import { DIVIDE_DEALS } from "../../src/lib/duel/divideDeal.server";
import { DIVIDE3_TIME_FULL, DIVIDE3_RUN_TICKS, DIVIDE3_UNITS_FULL, DIVIDE_REV_CAGE, DIVIDE_STD_SPEC_V3, divide3CutUnits, divide3GameFor, divide3Init, divide3StdParts, type Divide3State } from "../../src/lib/arcade/divide3";
import { divide3DealAt } from "../../src/lib/duel/divide3Deal.server";
import { deepRun } from "../divide2-lib";
import { divide3Proof } from "../divide3-deal";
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

/** divideRev 1 (stored rounds): its entry as it was, run by divide-check. */
export const entryV1: StdEntry = {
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

const game2 = divideGameFor("normal", DIVIDE_REV_DEEP);
const init2 = (seed: number) => divideInit(seed, "normal", DIVIDE_REV_DEEP);
const TARGET2 = divideTargetCells(DIVIDE_LEVELS_V2.normal);
const over = (seed: number): DivideState => ({ ...init2(seed), tick: DIVIDE_RUN_TICKS, ended: 3, endTick: DIVIDE_RUN_TICKS, acted: 1 });

/** divideRev 2, dealt from 22 Dec 2026 to 1 Jan 2027: run by divide2-check. */
export const entryV2: StdEntry = {
  type: "divide",
  field: "divideRev",
  rev: DIVIDE_REV_DEEP,
  parts: DIVIDE_STD_SPEC_V2.parts,
  spec: DIVIDE_STD_SPEC_V2,
  perfect: () =>
    DIVIDE_ENTRY_SEEDS.map((i) => {
      const seed = DIVIDE_DEALS.normal[i]!;
      const r = deepRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s paced run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a swipe, then the buzzer with nothing claimed", score: game2.score(over(4)), want: 1 },
    { label: "a swipe and three cuts at once", score: game2.score({ ...init2(4), tick: 300, ended: 2, endTick: 300, lives: 0, cuts: 3, acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game2.score(init2(12)) },
    { label: "no input, the buzzer", score: game2.score({ ...over(12), acted: 0 }) },
  ],
  help: { terms: ["target", "beacon", "cut", "deep"] },
  core: { fullAt: TARGET2, at: (land) => ({ ...over(3), land, targetTick: land >= TARGET2 ? 1800 : 0, cuts: 3 }), parts: divideStdParts, finishParts: ["clean", "speed"] },
  older: () => divideStdParts({ ...init2(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = over(5);
    const part = (st: DivideState, key: string) => divideStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, beacons: 1 }, "beacons") === 13 && part({ ...s, beacons: 3 }, "beacons") === 40, "divide rev 2: Gold beacons a share of 40");
    ok(part({ ...s, targetTick: 2000, land: TARGET2 }, "clean") === 25 && part({ ...s, targetTick: 2000, land: TARGET2, cuts: 1 }, "clean") === 15 && part({ ...s, targetTick: 2000, land: TARGET2, cuts: 3 }, "clean") === 0, "divide rev 2: Clean captures 25 with the target, less 10 a cut, never under 0");
    ok(part({ ...s, cuts: 0 }, "clean") === 0, "divide rev 2: no Clean captures without the target");
    ok(part({ ...s, chainPts: 5 }, "chain") === 5 && part({ ...s, chainPts: 20 }, "chain") === 20, "divide rev 2: the chain counts its points, 20 at most");
    ok(part({ ...s, targetTick: DIVIDE_LEVELS_V2.normal.par, land: TARGET2 }, "speed") === 15 && part({ ...s, targetTick: DIVIDE_RUN_TICKS, land: TARGET2 }, "speed") === 0, "divide rev 2: Speed 15 by par, 0 at the buzzer");
  },
};

const game3 = divide3GameFor("normal");
const over3 = (seed: number): Divide3State => ({ ...divide3Init(seed, "normal"), tick: DIVIDE3_RUN_TICKS, ended: 3, endTick: DIVIDE3_RUN_TICKS, acted: 1 });

/** divideRev 3, dealt from 1 Jan 2027. */
export const entry: StdEntry = {
  type: "divide",
  field: "divideRev",
  rev: DIVIDE_REV_CAGE,
  parts: DIVIDE_STD_SPEC_V3.parts,
  spec: DIVIDE_STD_SPEC_V3,
  liveSpec: true,
  perfect: () =>
    [0, 1].map((i) => {
      const seed = divide3DealAt(i, "normal");
      const r = divide3Proof(seed, "normal");
      return { label: `Normal board ${i}'s proving run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a swipe, then the buzzer with nothing claimed", score: game3.score(over3(4)), want: 1 },
    { label: "a swipe and three lives lost at once", score: game3.score({ ...over3(4), tick: 300, ended: 2, endTick: 300, lives: 0, cuts: 3 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game3.score(divide3Init(12, "normal")) },
    { label: "no input, the buzzer", score: game3.score({ ...over3(12), acted: 0 }) },
  ],
  help: { terms: ["cut", "cage", "beacon", "life"] },
  core: { fullAt: DIVIDE3_UNITS_FULL, at: (units) => ({ ...over3(3), units }), parts: divide3StdParts },
  older: () => divideStdParts({ ...divide3Init(5, "normal"), rev: 0, acted: 1 } as never) === null,
  extra(ok) {
    const s = over3(5);
    const part = (st: Divide3State, key: string) => divide3StdParts(st).find((p) => p.key === key)!.points;
    ok([0, 1, 2, 3, 5].map((n) => part({ ...s, cages: n }, "cages")).join() === "0,10,20,30,30", "divide rev 3: 10 a spark caged, the first three");
    ok([0, 1, 2, 3].map((n) => part({ ...s, beacons: n }, "beacons")).join() === "0,10,20,30", "divide rev 3: 10 a gold beacon");
    const won = { ...s, ended: 1, endTick: 1800, lives: 3 };
    ok(part(won, "time") === 20 && part({ ...won, endTick: DIVIDE3_TIME_FULL }, "time") === 20 && part({ ...won, endTick: DIVIDE3_RUN_TICKS }, "time") === 0 && part({ ...won, ended: 3 }, "time") === 0, "divide rev 3: Time 20 by 40 s, 0 at the buzzer, none without the target");
    ok([3, 2, 1].map((lives) => part({ ...won, lives }, "lives")).join() === "10,5,0" && part({ ...won, ended: 2 }, "lives") === 0, "divide rev 3: Lives left 5 each, only with the target");
    ok(divide3CutUnits(170, 680) === 625 && divide3CutUnits(85, 680) * 4 <= 628 && divide3CutUnits(85, 680) * 4 >= 620, "divide rev 3: a cut is worth its size squared, so twice the land pays four times as much");
  },
};
