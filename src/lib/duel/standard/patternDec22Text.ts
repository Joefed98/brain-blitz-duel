/**
 * The Pattern games' words on their 22 Dec 2026 stamps (patternDec22.ts; docs/gameplay/games/<type id>.md): the "?" help's
 * SCORE text and the round intro's SCORE line (at most 90 characters), from the numbers the graders use. Shared, pure.
 */
import { puzzleScoreList } from "../scoreList";
import { PATTERN_STD } from "./patternRules";

const total = "{max}" as unknown as number;

export const PATTERN_DEC22_HELP = {
  unblock: puzzleScoreList({
    finish: "every marked car at its gate at the same time",
    speed: { max: PATTERN_STD.unblock.speed, fullByS: PATTERN_STD.unblock.fullByS },
    bonuses: [{ label: "Moves", how: "the fewest slides (par, shown) for all of it, less for each one over, nothing at twice that", max: PATTERN_STD.unblock.par! }],
    unfinished: "how many fewer slides the lot now needs than at the start; a car at its gate earns nothing by itself",
    total,
  }),
} as const;

export const PATTERN_DEC22_INTRO = {
  unblock: "Every marked car home at once; bonuses for speed and the fewest moves. Up to {max}.",
} as const;
