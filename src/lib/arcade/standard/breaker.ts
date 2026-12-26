/**
 * The arcade scoring standard for `breaker` (arcadeStandard.ts): its spec (brkRev 17: bricks 100, charged hits 60, wall
 * cleared 20, speed 20) and a final state's parts, brkRev 16's own for a round on it. A round on brkRev 11 to 15 reads its own parts from breakerStdParts (arcadeBandStd.ts), so
 * `parts` is null for it.
 */
import { brkArcParts, type BrkState } from "../breaker";
import type { StdPart } from "../arcadeStandard";

export { BRK17_SPEC as spec } from "../breaker";
export const parts = (state: BrkState): StdPart[] | null => (state.arc ? brkArcParts(state) : null);
