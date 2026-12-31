/**
 * The arcade scoring standard for `snake` (arcadeStandard.ts): its spec (snakeRev 19, the rush: stars 150, gold stars 50)
 * and a final state's parts. A round on snakeRev 18 (the bright tail's loops: stars 140, gold stars 40, enclosed stars 20)
 * keeps its own three. A round on snakeRev 11 to 17 reads its parts from snakeStdParts (arcadeBandStd.ts), so `parts` is
 * null for it.
 */
import type { StdPart } from "../arcadeStandard";
import { meteorRushParts } from "../meteorRush";
import type { SnakeState } from "../snake";
import { snakeLoopsParts } from "../snakeLoops";

export { METEOR_RUSH_STD_SPEC as spec } from "../meteorRush";
export const parts = (state: SnakeState): StdPart[] | null => meteorRushParts(state) ?? snakeLoopsParts(state);
