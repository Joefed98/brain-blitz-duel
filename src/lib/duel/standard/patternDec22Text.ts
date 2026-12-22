/**
 * The Pattern games' words on their 22 Dec 2026 stamps (patternDec22.ts; docs/gameplay/games/<type id>.md): the "?" help's
 * SCORE text and the round intro's SCORE line (at most 90 characters), from the numbers the graders use. Shared, pure.
 */
import { puzzleScoreList } from "../scoreList";
import { PAR_MOVES_STD, PAR_STRICT_FULL_BY_S } from "../parMoves";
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
  iceslide: puzzleScoreList({
    finish: "reach the exit",
    speed: { max: PAR_MOVES_STD.speed, fullByS: PAR_STRICT_FULL_BY_S.iceslide },
    bonuses: [{ label: "Slides", how: "reach it in the fewest slides (par, shown), less for each one over, nothing at twice that", max: PAR_MOVES_STD.par }],
    unfinished: "how many fewer slides the exit now needs than at the start, counting the ice you broke",
    total,
  }),
} as const;

export const PATTERN_DEC22_INTRO = {
  iceslide: "Reach the exit; bonuses for speed and the fewest slides. Up to {max}.",
  unblock: "Every marked car home at once; bonuses for speed and the fewest moves. Up to {max}.",
} as const;
