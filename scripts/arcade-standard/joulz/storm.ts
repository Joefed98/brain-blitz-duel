/**
 * arcade-standard-check's entry for `storm` (The Storm, stormRev 1, Joulz, Dec 2026; docs/arcade-standard/storm.md):
 * born on the standard. Kept in this subfolder on purpose until the game is registered: arcade-standard-check reads only
 * the top-level files and fails on an entry that isn't on STANDARD_ROSTER and dealt in rooms. The second half moves this
 * file up a level (fixing the two relative import depths) and adds the roster line. Until then storm-check runs the same
 * assertions on it (parts 1, 3, 4 and the core line).
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the core is ticks survived
 * on a straight line, full at the whole 90 s; gold cells 2 each of 20; close calls 4 each up to 10; untouched 20.
 */
import { STORM_CELLS, STORM_CLOSE_EACH, STORM_CLOSE_MAX, STORM_RUN_TICKS, STORM_STD_SPEC, STORM_UNTOUCHED_MAX, stormGame, stormInit, stormStdParts, type StormState } from "../../../src/lib/arcade/storm";
import { STORM_DEAL } from "../../../src/lib/duel/stormDeal.server";
import { stormOracleRun } from "../../storm-oracle";
import type { StdEntry } from "../entry";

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

export const entry: StdEntry = {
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
