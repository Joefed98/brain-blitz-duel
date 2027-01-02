/**
 * arcade-standard-check's entry for `pastlives` (Past Lives, Action, 27 Dec 2026; docs/arcade-standard/pastlives.md): pastRev 3 (born
 * on the standard at 1): cells 110 on a straight line, shields 50 for three kept and a quick finish to 40, both only for living every life.
 * Perfect runs are the oracle's logs on dealt seeds of every level through the server replay (pastlives-check proves the lists).
 */
import { PAST_LEVELS_V3, PAST_REV, PAST_STD_SPEC_V3, pastGameFor, pastInit, pastStdParts, type PastState } from "../../src/lib/arcade/pastlives";
import { pastDealtV3 } from "../../src/lib/duel/pastlives.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { pastOracleRun } from "../pastlives-oracle";
import type { StdEntry } from "./entry";

const rec = (s: PastState) => Object.fromEntries((pastStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: PastState) => Object.fromEntries((pastStdParts(s) ?? []).map((p) => [p.key, p.max]));
const game = pastGameFor("normal", PAST_REV);
const fresh = pastInit(3, "normal", PAST_REV);
const total = fresh.plan.total;
/** A run that took `count` cells and ran out of shields. */
const took = (count: number, over: Partial<PastState> = {}): PastState => ({ ...fresh, acted: 1, tick: 1200, count, shields: 0, ended: 2, endTick: 1200, ...over });

export const entry: StdEntry = {
  type: "pastlives",
  field: "pastRev",
  rev: PAST_REV,
  parts: PAST_STD_SPEC_V3.parts,
  spec: PAST_STD_SPEC_V3,
  liveSpec: true,
  perfect: () =>
    LEVELS.map((level) => {
      const seed = pastDealtV3(level)[0]!;
      const r = pastOracleRun(seed, level, 6, PAST_REV).result;
      return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a drag, and no cell taken", score: game.score(took(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: game.score(pastInit(12, "normal", PAST_REV)) }],
  help: { terms: ["cell", "shield", "Speed"] },
  core: { fullAt: total, at: (v) => took(Math.max(0, Math.min(total, Math.round(v)))), parts: pastStdParts },
  extra(ok) {
    const done = (over: Partial<PastState>) => took(total, { ended: 1, shields: 4, ...over });
    const o = PAST_LEVELS_V3.normal;
    ok(rec(done({ endTick: o.fullAt })).core === 110 && game.score(done({ shields: o.keep!, endTick: o.fullAt })) === 200, "pastlives: every cell, three shields and the target time are 200");
    ok(rec(done({ shields: 2, endTick: o.fullAt })).shields === 33 && rec(took(total - 1, { shields: 4, ended: 3 })).shields === 0, "pastlives: a third of 50 for each shield kept up to three, only for living every life");
    ok(rec(done({ endTick: o.noneAt! })).speed === 0 && rec(done({ endTick: (o.fullAt + o.noneAt!) / 2 })).speed === 20 && rec(took(total - 1, { ended: 3 })).speed === 0, "pastlives: speed falls on a straight line to nothing, and needs the finish");
  },
};
