import { BULLSEYE_REV_BUILD, FP13_LEVELS, FP13_STD_SPEC, flightGame } from "../../../src/lib/arcade/flight10";
import type { PuzzleData } from "../../../src/lib/duel/types";
import type { GameplayProof } from "../../sports-gameplay/proof";
import { flight12Oracle, proof as feel } from "../../sports-feel/bullseye";
import { fromGameplay } from "../gameplay";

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
export const proof = fromGameplay(build, 12);
