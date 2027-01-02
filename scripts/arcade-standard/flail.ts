/**
 * arcade-standard-check's entry for `flail` (Flail, flailRev 3, Retro, 1 Jan 2027; docs/arcade-standard/flail.md "flailRev 3"):
 * the thrown ball. Perfect runs are the deal's own proofs on Normal through the server replay (flail-throw-check replays every one
 * at every level). The core is the ships wrecked on a straight line, full at every ship; big cuts 4 each to 40; few throws 50 and
 * speed 60 wave by wave as each is cleared; shields 20 (full with one lost) only once the last wave is cleared.
 */
import { flailStdParts, flailInit } from "../../src/lib/arcade/flail";
import { FLAIL_CUT, FLAIL_CUTS, FLAIL_PAR_FULL, FLAIL_THROW_LEVELS, FLAIL_THROW_SPEC, flailThrowGameFor, flailThrowInit, flailThrowParts, type FlailThrowState } from "../../src/lib/arcade/flailThrow";
import { FLAIL_THROW_DEALS } from "../../src/lib/duel/flailDealV3.server";
import { flailThrowProof, flailThrowThroughServer } from "../flail-throw-deal";
import type { StdEntry } from "./entry";

const rec = (s: FlailThrowState) => Object.fromEntries(flailThrowParts(s).map((p) => [p.key, p.points]));
const maxes = (s: FlailThrowState) => Object.fromEntries(flailThrowParts(s).map((p) => [p.key, p.max]));
const game = flailThrowGameFor("normal");
const base = flailThrowInit(3, "normal");
/** Out of time with `killed` ships wrecked and nothing else earned. */
const coreOnly = (killed: number): FlailThrowState => ({ ...base, acted: 1, ended: 3, tick: 75 * 60, killed });
const all = base.pace.map(() => FLAIL_PAR_FULL);

export const entry: StdEntry = {
  type: "flail",
  field: "flailRev",
  rev: 3,
  before: 2,
  parts: FLAIL_THROW_SPEC.parts,
  spec: FLAIL_THROW_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1].map((i) => {
      const seed = FLAIL_THROW_DEALS.normal[i]!;
      const r = flailThrowThroughServer(seed, "normal", flailThrowProof(seed)).result;
      const s = r.state as FlailThrowState;
      return { label: `Normal deal seed ${seed}'s proof through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(s), partMaxes: maxes(s) };
    }),
  played: () => [
    { label: "a touch, then out of shields with nothing wrecked", score: game.score({ ...base, acted: 1, ended: 2, tick: 600, shields: 0 }), want: 1 },
    { label: "ten ships wrecked and out of time", score: game.score(coreOnly(10)) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(flailThrowInit(12, "normal")) },
    { label: "no input, out of shields", score: game.score({ ...flailThrowInit(12, "normal"), ended: 2, tick: 900, shields: 0 }) },
  ],
  help: { terms: ["ship", "throw", "Shields"] },
  core: { fullAt: base.plan.total, at: coreOnly, parts: flailThrowParts },
  older: () => flailStdParts(flailInit(3, "normal", 2))!.some((p) => p.key === "swings") && flailStdParts({ ...flailInit(3, "normal", 2), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const part = (st: FlailThrowState, key: string) => flailThrowParts(st).find((p) => p.key === key)!.points;
    const max = FLAIL_THROW_LEVELS.normal.shields;
    const won: FlailThrowState = { ...base, acted: 1, ended: 1, tick: 40 * 60, killed: base.plan.total, shields: max, cuts: FLAIL_CUTS, pace: all, neat: all };
    ok(game.score(won) === 200, "flail: every ship, ten big cuts, every wave in few throws and quick, every shield is 200");
    ok(FLAIL_CUT === 5 && FLAIL_CUTS === 10 && part({ ...won, cuts: 1 }, "cuts") === 4 && part({ ...won, cuts: 9 }, "cuts") === 36 && part({ ...won, cuts: 14 }, "cuts") === 40, "flail: 4 for each big cut, held to 40");
    ok(part(won, "shields") === 20 && part({ ...won, shields: max - 1 }, "shields") === 20 && part({ ...won, shields: max - 2 }, "shields") < 20, "flail: one shield may be lost at full marks, not two");
    ok(part({ ...won, ended: 3 }, "shields") === 0, "flail: no shield points without clearing the last wave");
    const one = all.map((v, i) => (i ? 0 : v));
    ok(part({ ...won, neat: one }, "throws") === 8 && part({ ...won, pace: one }, "speed") === 10, "flail: few throws and speed are earned a wave at a time");
  },
};
