/**
 * arcade-standard-check's entry for `swallow` (Swallow the Sun, swallowRev 1, Retro, Dec 2026; docs/arcade-standard/swallow.md):
 * born on the standard. Perfect runs are the deal's own proofs on Normal through the server replay (swallow-check replays every
 * one at every level). The core is the worlds eaten on a straight line, full at 34 of the 37; skims 40 at six; the sun 50 and
 * speed 30 only for eating it.
 */
import { unpackLog } from "../proved-deal-lib";
import { ARCADE_INPUT_DRAG } from "../../src/lib/arcade/engine";
import { SWALLOW2_STD_SPEC } from "../../src/lib/arcade/swallow";
import { feelPerfect } from "../feel-standard";
import { SWALLOW_SKIMS, SWALLOW_SPEED, SWALLOW_STD_SPEC, SWALLOW_WORLDS, swallowGame, swallowInit, swallowStdParts, type SwallowState } from "../../src/lib/arcade/swallow";
import { SWALLOW_DEALS } from "../../src/lib/duel/swallowDeal.server";
import { swallowProof } from "../space-runs";
import { swallowThroughServer } from "../swallow-deal";
import type { StdEntry } from "./entry";

const rec = (s: SwallowState) => Object.fromEntries((swallowStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: SwallowState) => Object.fromEntries((swallowStdParts(s) ?? []).map((p) => [p.key, p.max]));
const base = swallowInit(3, "normal", 2);
/** Out of time with `eaten` worlds gone and nothing else earned. */
const coreOnly = (eaten: number): SwallowState => ({ ...base, acted: 1, ended: 3, tick: 4500, eaten });

export const entry: StdEntry = {
  type: "swallow",
  field: "swallowRev",
  rev: 2,
  parts: SWALLOW2_STD_SPEC.parts,
  spec: SWALLOW2_STD_SPEC,
  liveSpec: true,
  perfect: () => feelPerfect("swallow", 2, "swallow2", (log) => unpackLog(log, ARCADE_INPUT_DRAG)),
  played: () => [
    { label: "a drag straight into something bigger", score: swallowGame.score({ ...base, acted: 1, ended: 2, cause: 2, tick: 200 }), want: 1 },
    { label: "ten worlds eaten and out of time", score: swallowGame.score(coreOnly(10)) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: swallowGame.score(swallowInit(12, "normal", 2)) },
    { label: "no input, out of time", score: swallowGame.score({ ...swallowInit(12, "normal", 2), ended: 3, tick: 4500 }) },
  ],
  help: { terms: ["Worlds", "Skims", "sun"] },
  core: { fullAt: SWALLOW_WORLDS, at: coreOnly, parts: swallowStdParts },
  older: () => swallowStdParts({ ...base, rev: 0, acted: 1 }) === null,
  extra(ok) {
    const part = (st: SwallowState, key: string) => swallowStdParts(st)!.find((p) => p.key === key)!.points;
    const won: SwallowState = { ...base, acted: 1, ended: 1, tick: SWALLOW_SPEED.fullAt, eaten: base.plan.worlds };
    ok(part({ ...won, skims: 3 }, "skims") === 20 && part({ ...won, skims: SWALLOW_SKIMS }, "skims") === 40 && part({ ...won, skims: 11 }, "skims") === 40, "swallow: skims 20 at three, 40 at six and held there");
    ok(part(won, "sun") === 50 && part({ ...won, ended: 2, cause: 1 }, "sun") === 0, "swallow: the sun is 50 for eating it, nothing for burning in it");
    ok(part(won, "speed") === 30 && part({ ...won, tick: SWALLOW_SPEED.zeroAt }, "speed") === 0 && part({ ...won, ended: 3 }, "speed") === 0, "swallow: speed full at 52 s, nothing at 72 s, nothing unless the sun is eaten");
    ok(swallowGame.score({ ...won, eaten: 0, skims: 0 }) === 80, "swallow: the sun alone, at full speed, is 80");
    ok(base.plan.worlds === SWALLOW_WORLDS + 3 && SWALLOW_WORLDS === SWALLOW_STD_SPEC.parts[0]!.of && part(won, "core") === 80 && part({ ...won, eaten: SWALLOW_WORLDS }, "core") === 80, "swallow: worlds are full at three fewer than the plan's");
  },
};
