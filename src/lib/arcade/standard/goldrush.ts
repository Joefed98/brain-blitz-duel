/**
 * The arcade scoring standard for `goldrush` (arcadeStandard.ts): its spec (goldrushRev 3: banked value, 200) and a final
 * state's parts, by the state's own sim (goldrushRev 1: gems out 120, escape 40, lives 25, depth 15).
 */
import type { StdPart } from "../arcadeStandard";
import { goldrushStdParts, type GoldrushState } from "../goldrush";
import { goldrush2StdParts, isGoldrush2 } from "../goldrush2";

export { GOLDRUSH3_STD_SPEC as spec } from "../goldrush2";

export function parts(state: unknown): StdPart[] | null {
  return isGoldrush2(state) ? goldrush2StdParts(state) : goldrushStdParts(state as GoldrushState);
}
