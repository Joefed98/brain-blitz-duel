/**
 * arcade-standard-check's entry for `pastlives` (Past Lives, Action, 27 Dec 2026; docs/arcade-standard/pastlives.md): pastRev 1, born
 * on the standard: cells 150 on a straight line, 5 a shield kept to 20 and a quick finish to 30, both only for living every life.
 * Perfect runs are the oracle's logs on dealt seeds of every level through the server replay (pastlives-check proves the lists).
 */
import { PAST_LEVELS, PAST_REV, PAST_RUN_TICKS, PAST_STD_SPEC, pastGameFor, pastInit, pastStdParts, type PastState } from "../../src/lib/arcade/pastlives";
import { PAST_DEALS } from "../../src/lib/duel/pastlivesDeal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { pastOracleRun } from "../pastlives-oracle";
import type { StdEntry } from "./entry";

const rec = (s: PastState) => Object.fromEntries((pastStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: PastState) => Object.fromEntries((pastStdParts(s) ?? []).map((p) => [p.key, p.max]));
const game = pastGameFor("normal");
const fresh = pastInit(3, "normal");
const total = fresh.plan.total;
/** A run that took `count` cells and ran out of shields. */
const took = (count: number, over: Partial<PastState> = {}): PastState => ({ ...fresh, acted: 1, tick: 1200, count, shields: 0, ended: 2, endTick: 1200, ...over });

export const entry: StdEntry = {
  type: "pastlives",
  field: "pastRev",
  rev: PAST_REV,
  parts: PAST_STD_SPEC.parts,
  spec: PAST_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.map((level) => {
      const seed = PAST_DEALS[level][0]!;
      const r = pastOracleRun(seed, level).result;
      return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a drag, and no cell taken", score: game.score(took(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: game.score(pastInit(12, "normal")) }],
  help: { terms: ["cell", "shield", "Speed"] },
  core: { fullAt: total, at: (v) => took(Math.max(0, Math.min(total, Math.round(v)))), parts: pastStdParts },
  extra(ok) {
    const done = (over: Partial<PastState>) => took(total, { ended: 1, shields: 4, ...over });
    ok(rec(done({ endTick: PAST_LEVELS.normal.fullAt })).core === 150 && game.score(done({ endTick: PAST_LEVELS.normal.fullAt })) === 200, "pastlives: every cell, every shield and the target time are 200");
    ok(rec(done({ shields: 3, endTick: PAST_LEVELS.normal.fullAt })).shields === 15 && rec(took(total - 1, { shields: 4, ended: 3 })).shields === 0, "pastlives: 5 a shield kept, only for living every life");
    ok(rec(done({ endTick: PAST_RUN_TICKS })).speed === 0 && rec(took(total - 1, { ended: 3 })).speed === 0, "pastlives: no speed at the buzzer, or without the finish");
  },
};
