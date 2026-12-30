/**
 * arcade-standard-check's entry for `flail` (Flail, flailRev 1, Retro, Dec 2026; docs/arcade-standard/flail.md): born on the
 * standard. Perfect runs are the deal's own proofs on Normal through the server replay (flail-check replays every one at every
 * level). The core is the ships wrecked on a straight line, full at every ship; big swings 6 each to 30; shields 20 (full with one lost) and speed 20
 * only once the last wave is cleared.
 */
import { FLAIL_LEVELS, FLAIL_SPEED, FLAIL_STD_SPEC_V2, flailGame, flailInit, flailStdParts, type FlailState } from "../../src/lib/arcade/flail";
import { FLAIL_DEALS } from "../../src/lib/duel/flailDeal.server";
import { flailThroughServer } from "../flail-deal";
import { flailProof } from "../space-runs";
import type { StdEntry } from "./entry";

const rec = (s: FlailState) => Object.fromEntries((flailStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: FlailState) => Object.fromEntries((flailStdParts(s) ?? []).map((p) => [p.key, p.max]));
const base = flailInit(3, "normal", 2);
/** Out of time with `killed` ships wrecked and nothing else earned. */
const coreOnly = (killed: number): FlailState => ({ ...base, acted: 1, ended: 3, tick: FLAIL_SPEED.zeroAt, killed });

export const entry: StdEntry = {
  type: "flail",
  field: "flailRev",
  rev: 2,
  parts: FLAIL_STD_SPEC_V2.parts,
  spec: FLAIL_STD_SPEC_V2,
  liveSpec: true,
  perfect: () =>
    [0, 1].map((i) => {
      const seed = FLAIL_DEALS.normal[i]!;
      const r = flailThroughServer(seed, "normal", flailProof(seed, "normal", 2), 2).result;
      return { label: `Normal deal seed ${seed}'s proof through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a drag, then out of shields with nothing wrecked", score: flailGame.score({ ...base, acted: 1, ended: 2, tick: 600, shields: 0 }), want: 1 },
    { label: "ten ships wrecked and out of time", score: flailGame.score(coreOnly(10)) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: flailGame.score(flailInit(12, "normal", 2)) },
    { label: "no input, out of shields", score: flailGame.score({ ...flailInit(12, "normal", 2), ended: 2, tick: 900, shields: 0 }) },
  ],
  help: { terms: ["ship", "swing", "Shields"] },
  core: { fullAt: base.plan.total, at: coreOnly, parts: flailStdParts },
  older: () => flailStdParts({ ...base, rev: 0, acted: 1 }) === null,
  extra(ok) {
    const part = (st: FlailState, key: string) => flailStdParts(st)!.find((p) => p.key === key)!.points;
    const max = FLAIL_LEVELS.normal.shields;
    const won: FlailState = { ...base, acted: 1, ended: 1, tick: FLAIL_SPEED.fullAt, killed: base.plan.total, shields: max };
    ok(part({ ...won, bigs: 1 }, "swings") === 6 && part({ ...won, bigs: 5 }, "swings") === 30 && part({ ...won, bigs: 9 }, "swings") === 30, "flail: 6 for each big swing, held to 30");
    ok(part(won, "shields") === 20 && part({ ...won, shields: max - 1 }, "shields") === 20 && part({ ...won, shields: 1 }, "shields") === Math.floor(20 / (max - 1)), "flail: shields by what is left of the level's own, all of it with one lost");
    ok(part({ ...won, ended: 3 }, "shields") === 0 && part({ ...won, ended: 3 }, "speed") === 0, "flail: no shields or speed points without clearing the last wave");
    ok(part(won, "speed") === 20 && part({ ...won, tick: FLAIL_SPEED.zeroAt }, "speed") === 0, "flail: speed full at 55 s, nothing at the buzzer");
    ok(flailGame.score({ ...won, bigs: 0 }) === 170, "flail: a clean clear with no big swing is 170");
  },
};
