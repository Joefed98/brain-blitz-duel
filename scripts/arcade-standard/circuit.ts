/**
 * arcade-standard-check's entry for `circuit` (Circuit Duel, circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md):
 * born on the standard at circuitRev 1. Moved up from the joulz/ subfolder with its STANDARD_ROSTER line when the game
 * was registered (the second half, 18 Dec 2026); circuit-check also asserts the check's parts 1, 3 and 4 and the core's
 * straight line on it.
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay; the core is fresh tiles
 * on a straight line, full at the level's figure (Normal 120); 1 for each fresh tile in overdrive up to 30; the best
 * streak on a straight line, full at 24; Sparks kept 20, 10 after one burn-out, 0 after two.
 *
 * circuitRev 3 (1 Jan 2027) is the dealt entry (`entry`): Fresh wire 50, Loops 90, Gold terminals 40, Sparks left 20; its
 * perfect runs are the stored ones that proved the deal (circuit3-lib.ts). circuitRev 2's (22 Dec 2026) is `entryV2`, run by
 * circuit3-check: Fresh wire 150, Best streak 30, Sparks retained 20, nothing for Overdrive; its perfect runs are the paced player's (circuit2-lib.ts). circuitRev 1's entry stays as `entryV1`.
 */
import {
  CIRCUIT_LEVELS_V2, CIRCUIT_LEVELS_V3, CIRCUIT_REV, CIRCUIT_REV_SPLIT, CIRCUIT_REV_WIRE, CIRCUIT_STD_SPEC_V3, CIRCUIT_STD_SPEC, CIRCUIT_STD_SPEC_V2, CIRCUIT_LEVELS, CT_OD_MAX, CT_SPARKS_MAX, CT_STREAK_FULL, CT_STREAK_MAX, circuitGame, circuitGameFor, circuitStdParts, ctInit, type CtState,
} from "../../src/lib/arcade/circuit";
import { CIRCUIT_DEALS } from "../../src/lib/duel/circuitDeal.server";
import type { Level } from "../../src/lib/levels/levels";
import type { C3State } from "../../src/lib/arcade/circuit3";
import { CIRCUIT3_DEALS } from "../../src/lib/duel/circuit3Deal.server";
import { pacedRun } from "../circuit2-lib";
import { provedRun3 } from "../circuit3-lib";
import { circuitOracleRun } from "../circuit-oracle";
import type { StdEntry } from "./entry";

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

/** circuitRev 1 (stored rounds): its entry as it was, run by circuit-check. */
export const entryV1: StdEntry = {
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

const spec2 = CIRCUIT_STD_SPEC_V2;
const game2 = circuitGameFor("normal", CIRCUIT_REV_WIRE);
const init2 = (seed: number, level: Level = "normal") => ctInit(seed, level, CIRCUIT_REV_WIRE);

/** circuitRev 2, dealt from 22 Dec 2026 to 1 Jan 2027: its entry as it was, run by circuit2-check. */
export const entryV2: StdEntry = {
  type: "circuit",
  field: "circuitRev",
  rev: CIRCUIT_REV_WIRE,
  parts: spec2.parts,
  spec: spec2,
  perfect: () =>
    circuitPerfectSeeds().map(({ level, seed }) => {
      const r = pacedRun(seed, level).result;
      return { label: `${level} deal seed ${seed}'s paced run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a turn, nothing wired, every spark burnt", score: game2.score({ ...init2(4), acted: 1, burns: 3, ended: 2 }), want: 1 },
    { label: "overdrive held for 90 tiles' worth, nothing fresh, two burn-outs", score: game2.score({ ...init2(9), acted: 1, burns: 2, odFresh: 90, odTicks: 4000, ended: 1, tick: 4500 }), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game2.score(init2(12)) }],
  core: { fullAt: CIRCUIT_LEVELS_V2.normal.coreFull, at: (fresh) => ({ ...init2(3), fresh, odFresh: 0, best: 0, burns: 2, acted: 1, ended: 1, tick: 4500 }), parts: circuitStdParts },
  help: { terms: ["fresh tile", "burn-out"] },
  extra(ok) {
    const s: CtState = { ...init2(5), acted: 1, ended: 1, burns: 2 };
    const part = (st: CtState, key: string) => circuitStdParts(st)!.find((p) => p.key === key)?.points;
    ok(circuitStdParts(s)!.length === 3 && part(s, "overdrive") === undefined, "circuit rev 2: three parts, none for Overdrive");
    ok(game2.score({ ...s, fresh: 60, best: 12, odFresh: 0 }) === game2.score({ ...s, fresh: 60, best: 12, odFresh: 60 }), "circuit rev 2: the same tiles score the same with Overdrive or without it");
    ok(part({ ...s, best: CT_STREAK_FULL }, "streak") === CT_STREAK_MAX && part({ ...s, best: 12 }, "streak") === 15 && part({ ...s, best: 99 }, "streak") === CT_STREAK_MAX, "circuit rev 2: the best streak a straight line, full at 24");
    ok(part({ ...s, burns: 0 }, "sparks") === CT_SPARKS_MAX && part({ ...s, burns: 1 }, "sparks") === 10 && part({ ...s, burns: 2 }, "sparks") === 0 && part({ ...s, burns: 3 }, "sparks") === 0, "circuit rev 2: Sparks retained 20 / 10 / 0");
    for (const level of ["easy", "normal", "hard", "expert"] as Level[]) {
      const full = CIRCUIT_LEVELS_V2[level].coreFull;
      const st: CtState = { ...init2(5, level), acted: 1, ended: 1, burns: 2 };
      ok(part({ ...st, fresh: full }, "core") === 150 && part({ ...st, fresh: full - 1 }, "core") === Math.floor((150 * (full - 1)) / full) && part({ ...st, fresh: full * 2 }, "core") === 150, `circuit rev 2: ${level}'s Fresh wire is 150 at ${full} tiles, and no more`);
    }
  },
};

const spec3 = CIRCUIT_STD_SPEC_V3;
const game3 = circuitGameFor("normal", CIRCUIT_REV_SPLIT);
/** A finished circuitRev 3 state with nothing but what is asked for: no sparks left, so the core stands alone. */
const built3 = (more: Partial<C3State>, level: Level = "normal") => ({ ...(ctInit(3, level, CIRCUIT_REV_SPLIT) as C3State), acted: 1, ended: 2, tick: 4500, ...more }) as C3State;

/** circuitRev 3, dealt from 1 Jan 2027. */
export const entry: StdEntry = {
  type: "circuit",
  field: "circuitRev",
  rev: CIRCUIT_REV_SPLIT,
  before: CIRCUIT_REV_WIRE,
  parts: spec3.parts,
  spec: spec3,
  perfect: () =>
    (["easy", "normal", "hard", "expert"] as Level[]).flatMap((level) =>
      [0, 1, CIRCUIT3_DEALS[level].length - 1].map((i) => {
        const seed = CIRCUIT3_DEALS[level][i]!;
        const r = provedRun3(seed, level).result;
        return { label: `${level} deal seed ${seed}'s proved run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a turn, nothing wired, every spark burnt", score: game3.score(built3({ sparks: 0, burns: 3 })), want: 1 },
    { label: "Overdrive held all run, nothing wired", score: game3.score(built3({ sparks: 0, burns: 3, odTicks: 4000 })), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game3.score(ctInit(12, "normal", CIRCUIT_REV_SPLIT)) }],
  core: { fullAt: CIRCUIT_LEVELS_V3.normal.coreFull, at: (charge) => built3({ charge, fresh: charge }), parts: circuitStdParts },
  help: { terms: ["loop", "Gold terminals", "Overdrive"] },
  extra(ok) {
    const part = (st: CtState, key: string) => circuitStdParts(st)!.find((p) => p.key === key)?.points;
    for (const level of ["easy", "normal", "hard", "expert"] as Level[]) {
      const lv = CIRCUIT_LEVELS_V3[level];
      const one = (more: Partial<C3State>) => built3(more, level);
      ok(part(one({ charge: lv.coreFull }), "core") === 50 && part(one({ charge: lv.coreFull * 3 }), "core") === 50 && part(one({ charge: lv.coreFull - 1 }), "core") === 49, `circuit rev 3: ${level}'s Fresh wire is 50 at ${lv.coreFull}, and no more`);
      ok(part(one({ loopTiles: lv.loopFull }), "loops") === 90 && part(one({ loopTiles: lv.loopFull / 2 }), "loops") === 45 && part(one({ loopTiles: 999 }), "loops") === 90, `circuit rev 3: ${level}'s Loops are a straight line, 90 at ${lv.loopFull}`);
      ok(part(one({ golds: lv.goldFull }), "gold") === 40 && part(one({ golds: 1 }), "gold") === 5, `circuit rev 3: ${level}'s Gold terminals are 5 each up to 40`);
      ok(part(one({ ended: 1, sparks: 3 }), "sparks") === 20 && part(one({ ended: 1, sparks: 1 }), "sparks") === 6 && part(one({ sparks: 0 }), "sparks") === 0, `circuit rev 3: ${level}'s Sparks left are an equal share each`);
    }
  },
};
