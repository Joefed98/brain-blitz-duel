/**
 * arcade-standard-check's entry for `hitme` (Hit Me, hitRev 3, Cards & Board, Dec 2026; docs/arcade-standard/hitme.md):
 * born on the standard. Perfect runs are the kept proving logs (scripts/hitme-rev3-deal.ts) on Normal's own deal seeds through the server replay. The core
 * is the ships shot down on a straight line; Twenty-ones 110 is a share for each ship a 21 shoots down past the
 * level's first few, up to its goal; Unhurt 20 is the lives left once every ship is dealt with.
 */
import { HITME_STD_SPEC_V3, HM_RUN_TICKS, hitmeGameFor, hitmeInit, hitmeStdParts, type HmState } from "../../src/lib/arcade/hitme";
import { HITME_DEALS_V3 } from "../../src/lib/duel/hitmeDealV3.server";
import { proof } from "../arcade-difficulty/proofs/hitme";
import { replayHitmeRun } from "../../src/lib/duel/hitme";
import type { StdEntry } from "./entry";

const rec = (s: HmState) => Object.fromEntries((hitmeStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: HmState) => Object.fromEntries((hitmeStdParts(s) ?? []).map((p) => [p.key, p.max]));
const game = hitmeGameFor("normal", 3);
const over = (seed: number): HmState => ({ ...hitmeInit(seed, "normal", 3), tick: HM_RUN_TICKS, ended: 3, endTick: HM_RUN_TICKS, acted: 1 });
const SHIPS = hitmeInit(3, "normal", 3).ships.length;

export const entry: StdEntry = {
  type: "hitme",
  field: "hitRev",
  rev: 3,
  parts: HITME_STD_SPEC_V3.parts,
  spec: HITME_STD_SPEC_V3,
  perfect: () =>
    [0, 1].map((i) => {
      const seed = HITME_DEALS_V3.normal[i]!;
      const r = replayHitmeRun(seed, proof.win("normal", i).raw, "normal", undefined, 3);
      return { label: `Normal deal seed ${seed}'s proved run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a card dealt, then out of lives with nothing hit", score: game.score({ ...hitmeInit(4, "normal", 3), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3, acted: 1 }), want: 1 },
    { label: "a card dealt, then the buzzer", score: game.score(over(4)), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(hitmeInit(12, "normal", 3)) },
    { label: "no input, every life lost", score: game.score({ ...hitmeInit(12, "normal", 3), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3 }) },
  ],
  help: { terms: ["ship", "21", "lives"] },
  core: { fullAt: SHIPS, at: (killed) => ({ ...over(3), killed }), parts: hitmeStdParts },
  older: () => hitmeStdParts({ ...hitmeInit(5, "normal", 3), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = over(5);
    const part = (st: HmState, key: string) => hitmeStdParts(st)!.find((p) => p.key === key)!.points;
    const goal = s.lv.goal;
    const first = s.lv.from!;
    ok(part({ ...s, by21: first }, "goals") === 0 && part({ ...s, by21: first + 1 }, "goals") === Math.trunc(110 / (goal - first)), "hitme: Twenty-ones starts after the level's first few");
    ok(part({ ...s, by21: goal }, "goals") === 110 && part({ ...s, by21: goal + 4 }, "goals") === 110, "hitme: Twenty-ones a share of 110, full at the level's goal and never over");
    ok(part({ ...s, made: 9 }, "goals") === 0, "hitme: a 21 that shoots nothing down earns nothing");
    ok(part({ ...s, ended: 1, lives: 3 }, "unhurt") === 20 && part({ ...s, ended: 1, lives: 2 }, "unhurt") === 13 && part({ ...s, ended: 1, lives: 1 }, "unhurt") === 6, "hitme: Unhurt a share of 20 for each life left");
    ok(part({ ...s, lives: 3 }, "unhurt") === 0, "hitme: no Unhurt with ships left");
  },
};
