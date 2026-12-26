/**
 * The arcade scoring standard for `bullseye` (arcadeStandard.ts): its spec (the dealt revision's: Flightpath's comeback,
 * bullRev 10 since 18 Dec 2026) and its parts, by the state's own stamp (bullRev 10's, else bullRev 9's; null for a
 * state on neither). docs/arcade-standard/bullseye.md.
 */
import type { StdPart } from "../arcadeStandard";
import { bullseyeStdParts, type BullseyeState } from "../bullseye";
import { FP_MARK, fpStdParts, type FpState } from "../flight10";

export { FP11_STD_SPEC as spec } from "../flight10";

export function parts(state: BullseyeState): StdPart[] | null {
  return (state as unknown as FpState | null)?.fp === FP_MARK ? fpStdParts(state as unknown as FpState) : bullseyeStdParts(state);
}
