/**
 * Deals the Number games' agreed gameplay (numberGameplay.ts): each game whole, on its new stamp, from the round's seed
 * at the room's level. Null with any era pinned, on a pinned score revision and for every other game, which then deal as
 * before. Server only.
 */
import { BALLPARK_LINES_LEVELS, BALLPARK_REV_LINES } from "./ballparkLines";
import { BALLPARK_REV_BULLS } from "./ballparkBullseyes";
import { BALLPARK_REV_NAMES } from "./ballparkNames";
import { generateBallparkNames } from "./ballparkNames.server";
import { puzzlesANumbersLive } from "./puzzlesA";
import { generateBalanceShared } from "./balanceShared.server";
import { generateCheckoutWedges } from "./checkoutWedges.server";
import { numberDec22Dealt } from "./numberGameplay";
import { generateNumlineLevel } from "./numlineLevels.server";
import { EXACT_REV_PARTIAL } from "./partialCredit";
import { PUZZLE_SCORE_REV_DEALT } from "./puzzleScoreRev";
import { SPEED_PAR_VERSION } from "./speedPar";
import { generatePyramidPair, generatePyramidPairs } from "./pyramidPairs.server";
import { generateExactRounds } from "./exactRounds.server";
import { generateKakuroSupply } from "./kakuroSupply.server";
import { NORMAL, type Level } from "../levels/levels";
import type { PuzzleData, PuzzleType } from "./types";

type Dealer = (seed: number, level: Level) => object;

const DEALERS: Partial<Record<PuzzleType, Dealer>> = {
  numline: (seed, level) => puzzlesANumbersLive() ? { ...generateBallparkNames(seed, level), depthRev: BALLPARK_REV_BULLS, ballparkRev: BALLPARK_REV_NAMES, numberClockRev: 1 } : ({ ...generateNumlineLevel(seed, BALLPARK_LINES_LEVELS[level]), depthRev: BALLPARK_REV_BULLS, ballparkRev: BALLPARK_REV_LINES, numberClockRev: 1 }),
  target: (seed, level) => ({ ...generateExactRounds(seed, level), depthRev: EXACT_REV_PARTIAL, numberClockRev: 1 }),
  kakuro: generateKakuroSupply,
  checkout: generateCheckoutWedges,
  balance: generateBalanceShared,
  numpyramid: (seed, level) => (puzzlesANumbersLive() ? generatePyramidPair : generatePyramidPairs)(seed, level),
};

export function dealNumberGameplay(type: PuzzleType, level: Level | undefined, seed: () => number): PuzzleData | null {
  const deal = DEALERS[type];
  if (!deal || !numberDec22Dealt()) return null;
  return { ...deal(seed(), level ?? NORMAL), speedPar: SPEED_PAR_VERSION, puzzleScoreRev: PUZZLE_SCORE_REV_DEALT } as unknown as PuzzleData;
}
