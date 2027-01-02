/**
 * arcade-standard-check's entries for `storm` (The Storm, Joulz, Dec 2026; docs/arcade-standard/storm.md): stormRev 4, the three
 * storms (`entry`): survived 80 on a straight line, gold cells 3 each of 30, untouched 30 less 6 a hit; and stormRev 2 before it (`earlier`),
 * born on the standard. Moved up from the joulz/ subfolder when the game was registered (the second half, 18 Dec 2026),
 * with its STANDARD_ROSTER line; storm-check also runs these assertions (parts 1, 3, 4 and the core line).
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the core is ticks survived
 * on a straight line, full at the whole 90 s; gold cells 2 each of 20; untouched 20. stormRev 1 (100 for survival, close
 * calls 4 each up to 10) keeps its entry as `entryV1`: storm-check runs both.
 */
import { STORM_CELLS, STORM_CLOSE_EACH, STORM_CLOSE_MAX, STORM_REV_KINDER, STORM_REV_SURVIVAL, STORM_REV_THREE, STORM_RUN_TICKS, STORM_STD_SPEC, STORM_STD_SPEC_V2, STORM_STD_SPEC_V4, STORM_THREE_CELLS, STORM_THREE_TICKS, STORM_UNTOUCHED_MAX, STORM_UNTOUCHED_MAX_V4, stormGame, stormGameFor, stormInit, stormStdParts, type StormState } from "../../src/lib/arcade/storm";
import { STORM_DEAL } from "../../src/lib/duel/stormDeal.server";
import { STORM_V4_DEAL } from "../../src/lib/duel/stormDealV4.server";
import { stormOracleRun, stormThreeRun } from "../storm-oracle";
import type { StdEntry } from "./entry";

const rec = (s: StormState) => Object.fromEntries((stormStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: StormState) => Object.fromEntries((stormStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** A state that survived `ticks`, struck down (no outlast), with no cell, close call or untouched points. */
let base: StormState | null = null;
function coreOnly(ticks: number): StormState {
  const s = (base ??= stormInit(3));
  if (ticks >= STORM_RUN_TICKS) return { ...s, tick: STORM_RUN_TICKS, ended: 1, endTick: STORM_RUN_TICKS, hits: 1, acted: 1 };
  return { ...s, tick: ticks, ended: 2, endTick: ticks, hits: 3, acted: 1 };
}

/** The deal seeds the perfect runs replay (Normal's first two; storm-check proves every list). */
export const STORM_ENTRY_SEEDS = [0, 1] as const;

/** stormRev 1's entry, as it was dealt (18 to 22 Dec 2026). */
export const entryV1: StdEntry = {
  type: "storm",
  field: "stormRev",
  rev: 1,
  parts: STORM_STD_SPEC.parts,
  spec: STORM_STD_SPEC,
  perfect: () =>
    STORM_ENTRY_SEEDS.map((i) => {
      const seed = STORM_DEAL[i]!;
      const r = stormOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a drag, then struck down at once", score: stormGame.score({ ...stormInit(4), tick: 30, ended: 2, endTick: 0, hits: 3, acted: 1 }), want: 1 },
    { label: "a drag and 10 s survived", score: stormGame.score({ ...stormInit(4), tick: 600, ended: 2, endTick: 600, hits: 3, acted: 1 }) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: stormGame.score(stormInit(12)) },
    { label: "no input, struck down at 10 s", score: stormGame.score({ ...stormInit(12), tick: 600, ended: 2, endTick: 600, hits: 3 }) },
  ],
  help: { terms: ["second", "Gold", "Close"] },
  core: { fullAt: STORM_RUN_TICKS, at: coreOnly, parts: stormStdParts },
  older: () => stormStdParts({ ...stormInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = { ...stormInit(5), tick: 300, ended: 2, endTick: 300, hits: 3, acted: 1 };
    const part = (st: StormState, key: string) => stormStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, cells: 1 }, "cells") === 2 && part({ ...s, cells: STORM_CELLS }, "cells") === 40, "storm: 2 for each of the 20 gold cells, 40 for all");
    ok(part({ ...s, closes: 1 }, "close") === STORM_CLOSE_EACH && part({ ...s, closes: 30 }, "close") === STORM_CLOSE_MAX, "storm: 4 a close call, held to 40");
    ok(part(s, "untouched") === 0 && part({ ...s, ended: 1, endTick: STORM_RUN_TICKS, hits: 0 }, "untouched") === STORM_UNTOUCHED_MAX, "storm: untouched 20 only for outlasting it with no hit");
    ok(part({ ...s, ended: 1, endTick: STORM_RUN_TICKS, hits: 1 }, "untouched") === 0, "storm: one hit and no untouched points");
  },
};

/** The same state on stormRev 2. */
const v2 = (s: StormState): StormState => ({ ...s, rev: STORM_REV_SURVIVAL });
const game2 = stormGameFor("normal", STORM_REV_SURVIVAL);

/** stormRev 2's entry, as it was dealt (22 to 26 Dec 2026): its proofs still run as an archived one. */
export const earlier: StdEntry = {
  type: "storm",
  field: "stormRev",
  rev: 2,
  parts: STORM_STD_SPEC_V2.parts,
  spec: STORM_STD_SPEC_V2,
  perfect: () =>
    STORM_ENTRY_SEEDS.map((i) => {
      const seed = STORM_DEAL[i]!;
      const r = stormOracleRun(seed, "normal", STORM_REV_SURVIVAL).result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a drag, then struck down at once", score: game2.score(v2({ ...stormInit(4), tick: 30, ended: 2, endTick: 0, hits: 3, acted: 1 })), want: 1 },
    { label: "a drag and 10 s survived", score: game2.score(v2({ ...stormInit(4), tick: 600, ended: 2, endTick: 600, hits: 3, acted: 1 })), want: 15 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game2.score(v2(stormInit(12))) },
    { label: "no input, struck down at 10 s", score: game2.score(v2({ ...stormInit(12), tick: 600, ended: 2, endTick: 600, hits: 3 })) },
  ],
  help: { terms: ["second", "Gold", "Untouched"] },
  core: { fullAt: STORM_RUN_TICKS, at: (ticks) => v2(coreOnly(ticks)), parts: stormStdParts },
  older: () => stormStdParts({ ...stormInit(5), acted: 1 })!.length === 4,
  extra(ok) {
    const s = v2({ ...stormInit(5), tick: 300, ended: 2, endTick: 300, hits: 3, acted: 1 });
    const part = (st: StormState, key: string) => stormStdParts(st)!.find((p) => p.key === key)?.points;
    ok(part({ ...s, cells: 1 }, "cells") === 2 && part({ ...s, cells: STORM_CELLS }, "cells") === 40, "storm: 2 for each of the 20 gold cells, 40 for all");
    ok(part(s, "close") === undefined && game2.score({ ...s, closes: 30 }) === game2.score(s), "storm: a close call earns nothing");
    ok(part(s, "untouched") === 0 && part({ ...s, ended: 1, endTick: STORM_RUN_TICKS, hits: 0 }, "untouched") === STORM_UNTOUCHED_MAX, "storm: untouched 20 only for outlasting it with no hit");
    ok(part({ ...s, ended: 1, endTick: STORM_RUN_TICKS, hits: 1 }, "untouched") === 0, "storm: one hit and no untouched points");
  },
};

const game3 = stormGameFor("normal", STORM_REV_KINDER);
/** A stormRev 4 state that lasted so many ticks in each of the three storms, hit often enough that nothing is untouched. */
let base3: StormState | null = null;
function three(lived: readonly [number, number, number], over: Partial<StormState> = {}): StormState {
  const s = (base3 ??= stormInit(3, "normal", STORM_REV_KINDER));
  const last = lived[2] >= STORM_THREE_TICKS;
  const tick = last ? STORM_RUN_TICKS : 2 * STORM_THREE_TICKS + lived[2];
  return { ...s, tick, ended: last ? 1 : 2, endTick: tick, hits: 5, acted: 1, lived, ...over };
}
const storms = (ticks: number): [number, number, number] => [0, 1, 2].map((i) => Math.max(0, Math.min(STORM_THREE_TICKS, ticks - i * STORM_THREE_TICKS))) as [number, number, number];

export const entry: StdEntry = {
  type: "storm",
  field: "stormRev",
  rev: STORM_REV_KINDER,
  before: STORM_REV_THREE,
  parts: STORM_STD_SPEC_V4.parts,
  spec: STORM_STD_SPEC_V4,
  liveSpec: true,
  perfect: () =>
    STORM_ENTRY_SEEDS.map((i) => {
      const seed = STORM_V4_DEAL[i]!;
      const r = stormThreeRun(seed, "normal", STORM_REV_KINDER).result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a drag, then struck out of every storm at once", score: game3.score(three([20, 20, 20])), want: 1 },
    { label: "a drag and 10 s lasted in each storm", score: game3.score(three([600, 600, 600])), want: 26 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game3.score(stormInit(12, "normal", STORM_REV_KINDER)) },
    { label: "no input, struck out of every storm at 10 s", score: game3.score(three([600, 600, 600], { acted: 0 })) },
  ],
  help: { terms: ["second", "Gold", "Untouched"] },
  core: { fullAt: STORM_RUN_TICKS, at: (ticks) => three(storms(ticks)), parts: stormStdParts },
  extra(ok) {
    const part = (st: StormState, key: string) => stormStdParts(st)!.find((p) => p.key === key)?.points;
    const all: [number, number, number] = [STORM_THREE_TICKS, STORM_THREE_TICKS, STORM_THREE_TICKS];
    ok(part(three(all, { cells: 1 }), "cells") === 3 && part(three(all, { cells: STORM_THREE_CELLS }), "cells") === 90, "storm: 3 for each of the 30 gold cells, 90 for all");
    ok(part(three([STORM_THREE_TICKS, 0, 0]), "core") === 26 && part(three([0, STORM_THREE_TICKS, 0]), "core") === 26 && part(three([900, 900, 900]), "core") === 40, "storm: a third of 80 for each storm lasted, whichever it is");
    ok(game3.score(three(all, { hits: 0 })) === 110, "storm: hiding through all three storms without a hit is 110");
    ok(part(three(all, { hits: 0 }), "untouched") === STORM_UNTOUCHED_MAX_V4 && part(three(all, { hits: 1 }), "untouched") === 24 && part(three(all), "untouched") === 0 && part(three([900, 900, 900], { hits: 0 }), "untouched") === 0, "storm: untouched 30 at the end of the last storm, 6 less for each hit");
  },
};
