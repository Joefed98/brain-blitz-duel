/**
 * The arcade scoring standard for `breaker` (arcadeStandard.ts): its spec (brkRev 18: bricks 85, charged hits 55, wall
 * cleared 35, speed 25) and a final state's parts, brkRev 16's and 17's own for a round on them. A round on brkRev 11 to 15 reads its own parts from breakerStdParts (arcadeBandStd.ts), so
 * `parts` is null for it.
 */
import { brkArcParts, type BrkState } from "../breaker";
import type { StdPart } from "../arcadeStandard";

export { BRK18_SPEC as spec } from "../breaker";
export const parts = (state: BrkState): StdPart[] | null => (state.arc ? brkArcParts(state) : null);
