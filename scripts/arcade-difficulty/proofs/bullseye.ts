import { BULLSEYE_REV_BUILD, BULLSEYE_REV_TRUE, FP12_DRAW_TICKS, FP13_LEVELS, FP13_STD_SPEC, FP_FLY, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, flightGame, fpBossAt, fpInit, fpReticle, fpStep } from "../../../src/lib/arcade/flight10";
import type { PuzzleData } from "../../../src/lib/duel/types";
import type { GameplayProof } from "../../sports-gameplay/proof";
import { flight12Oracle, proof as feel } from "../../sports-feel/bullseye";
import { fromGameplay } from "../gameplay";
import type { Proof } from "../proof";

/** bullRev 13: bullRev 12's deal and archer, shot on bullRev 13's levels for twelve Xs. */
export const build: GameplayProof = {
  ...feel,
  rev: BULLSEYE_REV_BUILD,
  spec: FP13_STD_SPEC,
  game: (level) => flightGame(level, BULLSEYE_REV_BUILD),
  puzzle: (level, seed) => ({ ...feel.puzzle(level, seed), bullRev: BULLSEYE_REV_BUILD }) as PuzzleData,
  oracle: (level, seed) => flight12Oracle(level, seed, BULLSEYE_REV_BUILD),
  levels: FP13_LEVELS,
};
/** A bow drawn for `ticks` and let go: what the sight showed on that tick, and the state after it. */
function loosed(rev: number, ticks: number) {
  const input = (t: number, k: number) => ({ t, k, a: 0, b: 40, c: 24, d: 0 });
  let s = fpStep(fpInit(9, "normal", rev), input(1, FP_INPUT_HOLD));
  while (s.tick < ticks) s = fpStep(s, null);
  const shown = fpReticle({ ...s, tick: s.tick + 1 });
  const boss = fpBossAt(s.setup.arrows[0]!, s.tick + 1);
  s = fpStep(s, input(s.tick + 1, FP_INPUT_RELEASE));
  const went = s.phase;
  while (s.phase === FP_FLY) s = fpStep(s, null);
  return { went, arrow: s.arrows[0], x: shown.x - boss.x, y: shown.y - boss.y };
}
export const proof: Proof = {
  ...fromGameplay(build, 12),
  // A lift in the draw's last moments (15 of its 22 ticks on) looses, at the dot; one sooner lowers the bow. bullRev 12 lowered it until the draw was full.
  also: (ok) => {
    for (let n = 1; n <= FP12_DRAW_TICKS + 4; n++) {
      const now = loosed(BULLSEYE_REV_BUILD, n);
      ok(now.went === (n >= 15 ? FP_FLY : FP_READY), `a lift ${n} ticks into the draw ${n >= 15 ? "looses" : "lowers the bow"}`);
      ok(n < 15 || (!!now.arrow && Math.abs(now.arrow.lx - now.x) <= 1 && Math.abs(now.arrow.ly - now.y) <= 1), `loosed ${n} ticks into the draw, the arrow strikes at the dot`);
      ok(loosed(BULLSEYE_REV_TRUE, n).went === (n >= 21 ? FP_FLY : FP_READY), `bullRev 12 is as it was, ${n} ticks into the draw`);
    }
  },
};
