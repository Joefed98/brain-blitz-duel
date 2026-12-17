/**
 * arcade-standard-check's entry for `slipstream` (Slipstream, slipstreamRev 1, Sports, Dec 2026;
 * docs/arcade-standard/slipstream.md): born on the standard. Kept in this subfolder on purpose until the game is
 * registered (as the Joulz games' entries were): arcade-standard-check reads only the top-level files and fails on an
 * entry that isn't on STANDARD_ROSTER and dealt in rooms. The second half moves this file up a level (fixing the
 * relative import depths) and adds the roster line. Until then slipstream-check runs the same assertions on it.
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the core is rivals beaten,
 * 20 each of 5 (a straight line); slipstream 40 full at 20 s in one; slingshots 6 each of 5; speed 30 on a finished race,
 * full at the fastest rival's time, none 8 s after it.
 */
import {
  SLIPSTREAM_STD_SPEC, SS_DRAFT_FULL, SS_RIVALS, SS_RUN_TICKS, SS_SLING_EACH, SS_SPEED_MAX, SS_SPEED_ZERO_AFTER, slipstreamGame, slipstreamInit, slipstreamStdParts,
  type SlipstreamState,
} from "../../../src/lib/arcade/slipstream";
import { SLIPSTREAM_DEAL } from "../../../src/lib/duel/slipstreamDeal.server";
import { slipstreamOracleRun } from "../../slipstream-oracle";
import type { StdEntry } from "../entry";

const rec = (s: SlipstreamState) => Object.fromEntries((slipstreamStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: SlipstreamState) => Object.fromEntries((slipstreamStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** A race that beat `n` rivals and ran out of time (no slipstream, slingshot or speed). */
let base: SlipstreamState | null = null;
function coreOnly(n: number): SlipstreamState {
  const s = (base ??= slipstreamInit(3));
  return { ...s, tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, beaten: (1 << Math.min(n, SS_RIVALS)) - 1, acted: 1 };
}

/** The deal seeds the perfect runs replay (Normal's first two; slipstream-check proves every list). */
export const SLIPSTREAM_ENTRY_SEEDS = [0, 1] as const;

export const entry: StdEntry = {
  type: "slipstream",
  field: "slipstreamRev",
  rev: 1,
  parts: SLIPSTREAM_STD_SPEC.parts,
  spec: SLIPSTREAM_STD_SPEC,
  perfect: () =>
    SLIPSTREAM_ENTRY_SEEDS.map((i) => {
      const seed = SLIPSTREAM_DEAL[i]!;
      const r = slipstreamOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a press, then last and out of time", score: slipstreamGame.score({ ...slipstreamInit(4), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, acted: 1 }), want: 1 },
    { label: "a press and 2 rivals beaten", score: slipstreamGame.score({ ...slipstreamInit(4), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, beaten: 3, acted: 1 }) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: slipstreamGame.score(slipstreamInit(12)) },
    { label: "no input, cruising to the buzzer", score: slipstreamGame.score({ ...slipstreamInit(12), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, draftTicks: 900 }) },
  ],
  help: { terms: ["rival", "slipstream", "fastest rival"] },
  core: { fullAt: SS_RIVALS, at: coreOnly, parts: slipstreamStdParts },
  older: () => slipstreamStdParts({ ...slipstreamInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = { ...slipstreamInit(5), tick: 300, ended: 2, endTick: 300, acted: 1 };
    const part = (st: SlipstreamState, key: string) => slipstreamStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, slings: 1 }, "sling") === SS_SLING_EACH && part({ ...s, slings: SS_RIVALS }, "sling") === 30, "slipstream: 6 for each slingshot, 30 for all 5");
    ok(part({ ...s, draftTicks: SS_DRAFT_FULL / 2 }, "draft") === 20 && part({ ...s, draftTicks: SS_DRAFT_FULL * 3 }, "draft") === 40, "slipstream: the slipstream part is a straight line, full at 20 s");
    ok(part(s, "speed") === 0, "slipstream: no speed points without a finish");
    const par = s.rivals.par;
    const fin = { ...s, ended: 1, endTick: par };
    ok(part(fin, "speed") === SS_SPEED_MAX && part({ ...fin, endTick: par - 60 }, "speed") === SS_SPEED_MAX, "slipstream: speed is full at the fastest rival's time or better");
    ok(part({ ...fin, endTick: par + SS_SPEED_ZERO_AFTER }, "speed") === 0, "slipstream: speed is 0 eight seconds after it");
    ok(part({ ...fin, endTick: par + SS_SPEED_ZERO_AFTER / 2 }, "speed") === 15, "slipstream: speed falls on a straight line (halfway 15)");
  },
};
