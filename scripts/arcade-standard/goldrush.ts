/**
 * arcade-standard-check's entry for `goldrush` (Gold Rush, goldrushRev 3, 23 Dec 2026; docs/arcade-standard/goldrush.md
 * "goldrushRev 3"): banked value, a point a point, is the whole 200. goldrushRev 2's entry stays below as `earlier`.
 *
 * Perfect runs are the oracle's logs on dealt seeds at every level through the server replay. goldrushRev 1's own proofs
 * (its four parts, 200 on every seed of its deal) stay in goldrush-check.
 */
import { GOLDRUSH2_STD_SPEC, GOLDRUSH3_STD_SPEC, GOLDRUSH_REV_DEEP, goldrush2GameFor, goldrush2Init, goldrush2StdParts, type Goldrush2State } from "../../src/lib/arcade/goldrush2";
import { GOLDRUSH_STD_SPEC, goldrushInit, goldrushStdParts } from "../../src/lib/arcade/goldrush";
import { arcadeStdParts } from "../../src/lib/arcade/standard";
import { GOLDRUSH2_DEALS } from "../../src/lib/duel/goldrushDealV2.server";
import { GOLDRUSH3_DEALS } from "../../src/lib/duel/goldrushDealV3.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { goldrush2OracleRun } from "../goldrush2-oracle";
import type { StdEntry } from "./entry";

const game = goldrush2GameFor("normal");
const rec = (s: Goldrush2State) => Object.fromEntries((goldrush2StdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: Goldrush2State) => Object.fromEntries((goldrush2StdParts(s) ?? []).map((p) => [p.key, p.max]));
const final = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal"), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });

/** The entry as it stood on goldrushRev 2 (the surface depot); kept for the rounds stored on it. */
export const earlier: StdEntry = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 2,
  before: 1,
  parts: GOLDRUSH2_STD_SPEC.parts,
  spec: GOLDRUSH2_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.flatMap((level) => GOLDRUSH2_DEALS[level].slice(0, 2).map((seed) => {
      const r = goldrush2OracleRun(seed, level).result;
      return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    })),
  played: () => [
    { label: "a move, nothing banked", score: game.score(final({})), want: 1 },
    { label: "150 aboard at the buzzer, nothing banked", score: game.score(final({ carried: 20, load: 150 })), want: 1 },
  ],
  idle: () => [{ label: "an untouched run to the buzzer", score: game.score({ ...goldrush2Init(12, "normal"), ended: 2, tick: 5400, endTick: 5400 }) }],
  help: { terms: ["gem", "depot"] },
  core: { fullAt: 200, at: (v) => final({ banked: v, trips: 1 }), parts: goldrush2StdParts },
  older: () => goldrush2StdParts(goldrushInit(3, "normal") as never) === null,
  extra(ok) {
    ok(game.score(final({ banked: 90, load: 60, carried: 9 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing");
    ok(game.score(final({ banked: 230 })) === 200, "goldrush: banked value stops at 200");
    ok(game.score(final({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 30 })) === 40, "goldrush: no points for digging, TNT or depth");
    const old = arcadeStdParts("goldrush", { ...goldrushInit(3, "normal"), acted: 1 });
    ok(JSON.stringify(old) === JSON.stringify(goldrushStdParts({ ...goldrushInit(3, "normal"), acted: 1 })) && old?.length === GOLDRUSH_STD_SPEC.parts.length, "goldrush: a goldrushRev 1 state keeps its own four parts");
  },
};

const deep = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
const deepFinal = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal", GOLDRUSH_REV_DEEP), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });

export const entry: StdEntry = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 3,
  before: 2,
  parts: GOLDRUSH3_STD_SPEC.parts,
  spec: GOLDRUSH3_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.flatMap((level) => GOLDRUSH3_DEALS[level].slice(0, 2).map((seed) => {
      const r = goldrush2OracleRun(seed, level, GOLDRUSH_REV_DEEP).result;
      return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    })),
  played: () => [
    { label: "a move, nothing banked", score: deep.score(deepFinal({})), want: 1 },
    { label: "150 aboard at the buzzer, nothing banked", score: deep.score(deepFinal({ carried: 8, load: 150 })), want: 1 },
  ],
  idle: () => [{ label: "an untouched run to the buzzer", score: deep.score({ ...goldrush2Init(12, "normal", GOLDRUSH_REV_DEEP), ended: 2, tick: 5400, endTick: 5400 }) }],
  help: { terms: ["gem", "depot"] },
  core: { fullAt: 200, at: (v) => deepFinal({ banked: v, trips: 1 }), parts: goldrush2StdParts },
  older: () => goldrush2StdParts(goldrushInit(3, "normal") as never) === null,
  extra(ok) {
    ok(deep.score(deepFinal({ banked: 90, load: 60, carried: 3 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing (goldrushRev 3)");
    ok(deep.score(deepFinal({ banked: 230 })) === 200, "goldrush: banked value stops at 200 (goldrushRev 3)");
    ok(deep.score(deepFinal({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 78 })) === 40, "goldrush: no points for digging, TNT or depth (goldrushRev 3)");
    ok(JSON.stringify(goldrush2StdParts(final({ banked: 90 }))) === JSON.stringify(arcadeStdParts("goldrush", final({ banked: 90 }))), "goldrush: a goldrushRev 2 state keeps its own part");
  },
};
