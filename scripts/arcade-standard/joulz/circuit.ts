/**
 * arcade-standard-check's entry for `circuit` (Circuit Duel, circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md):
 * born on the standard at circuitRev 1. Kept in this subfolder on purpose until the game is registered: the check reads
 * only the folder's top level, so this entry waits here, and circuit-check asserts the check's parts 1, 3 and 4 and the
 * core's straight line on it. The second half moves it up a folder (and adds `circuit` to STANDARD_ROSTER), when
 * rooms deal it and LIVE_BANDS lists it.
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay; the core is fresh tiles
 * on a straight line, full at the level's figure (Normal 120); 1 for each fresh tile in overdrive up to 30; the best
 * streak on a straight line, full at 24; Sparks kept 20, 10 after one burn-out, 0 after two.
 */
import {
  CIRCUIT_REV, CIRCUIT_STD_SPEC, CIRCUIT_LEVELS, CT_OD_MAX, CT_SPARKS_MAX, CT_STREAK_FULL, CT_STREAK_MAX, circuitGame, circuitGameFor, circuitStdParts, ctInit, type CtState,
} from "../../../src/lib/arcade/circuit";
import { CIRCUIT_DEALS } from "../../../src/lib/duel/circuitDeal.server";
import type { Level } from "../../../src/lib/levels/levels";
import { circuitOracleRun } from "../../circuit-oracle";
import type { StdEntry } from "../entry";

const spec = CIRCUIT_STD_SPEC;
const rec = (s: CtState) => Object.fromEntries((circuitStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: CtState) => Object.fromEntries((circuitStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** A finished Normal state with `fresh` fresh tiles and no feature: none in overdrive, no streak, two burn-outs. */
function coreOnly(fresh: number): CtState {
  return { ...ctInit(3), fresh, odFresh: 0, best: 0, burns: 2, acted: 1, ended: 1, tick: 4500 };
}

/** The deal seeds the entry's perfect runs play (the first two and the last of each level's list). */
export function circuitPerfectSeeds(): { level: Level; seed: number }[] {
  const out: { level: Level; seed: number }[] = [];
  for (const level of ["easy", "normal", "hard", "expert"] as Level[]) {
    const list = CIRCUIT_DEALS[level];
    for (const i of [0, 1, list.length - 1]) out.push({ level, seed: list[i]! });
  }
  return out;
}

export const entry: StdEntry = {
  type: "circuit",
  field: "circuitRev",
  rev: CIRCUIT_REV,
  parts: spec.parts,
  spec,
  perfect: () =>
    circuitPerfectSeeds().map(({ level, seed }) => {
      const r = circuitOracleRun(seed, level).result;
      return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a turn, nothing wired, every spark burnt", score: circuitGame.score({ ...ctInit(4), acted: 1, burns: 3, ended: 2 }), want: 1 },
    { label: "overdrive held, nothing wired, two burn-outs", score: circuitGame.score({ ...ctInit(9), acted: 1, burns: 2, ended: 1, tick: 4500 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: circuitGame.score(ctInit(12)) },
    { label: "an untouched Expert run to its end", score: (() => {
      const g = circuitGameFor("expert");
      let s = g.init(12);
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
  ],
  core: { fullAt: CIRCUIT_LEVELS.normal.coreFull, at: coreOnly, parts: circuitStdParts },
  extra(ok) {
    const s: CtState = { ...ctInit(5), acted: 1, ended: 1, burns: 2 };
    const part = (st: CtState, key: string) => circuitStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, odFresh: 1 }, "overdrive") === 1 && part({ ...s, odFresh: 17 }, "overdrive") === 17 && part({ ...s, odFresh: 90 }, "overdrive") === CT_OD_MAX, "circuit: 1 for each fresh tile in overdrive, held to 30");
    ok(part({ ...s, best: CT_STREAK_FULL }, "streak") === CT_STREAK_MAX && part({ ...s, best: 12 }, "streak") === 15 && part({ ...s, best: 99 }, "streak") === CT_STREAK_MAX, "circuit: the best streak a straight line, full at 24");
    ok(part({ ...s, burns: 0 }, "sparks") === CT_SPARKS_MAX && part({ ...s, burns: 1 }, "sparks") === 10 && part({ ...s, burns: 2 }, "sparks") === 0 && part({ ...s, burns: 3 }, "sparks") === 0, "circuit: Sparks kept 20 / 10 / 0");
    for (const level of ["easy", "hard", "expert"] as Level[]) {
      const full = CIRCUIT_LEVELS[level].coreFull;
      const st: CtState = { ...ctInit(5, level), acted: 1, ended: 1, burns: 2 };
      ok(part({ ...st, fresh: full }, "core") === 120 && part({ ...st, fresh: full - 1 }, "core") === Math.floor((120 * (full - 1)) / full), `circuit: ${level}'s core is full at ${full} fresh tiles`);
    }
  },
};
