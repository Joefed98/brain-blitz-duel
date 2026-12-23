/**
 * The arcade scoring standard for `breaker` (arcadeStandard.ts): its spec (brkRev 16: bricks 180, wall cleared 10, speed 10)
 * and a final state's parts. A round on brkRev 11 to 15 reads its own parts from breakerStdParts (arcadeBandStd.ts), so
 * `parts` is null for it.
 */
import { brk16Parts, type BrkState } from "../breaker";
import type { StdPart } from "../arcadeStandard";

export { BRK16_SPEC as spec } from "../breaker";
export const parts = (state: BrkState): StdPart[] | null => (state.arc ? brk16Parts(state) : null);
