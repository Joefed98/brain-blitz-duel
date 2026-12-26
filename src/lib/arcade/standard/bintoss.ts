/**
 * The arcade scoring standard for `bintoss` (arcadeStandard.ts): its spec (the dealt revision's: binRev 12, the
 * natural controls, since 23 Dec 2026) and its parts, by the state's own stamp (binRev 12's, 11's or 10's, else binRev 9's; null for a
 * state on neither).
 */
import type { StdPart } from "../arcadeStandard";
import { binTossStdParts, type BinTossState } from "../binToss";
import { SW_MARK, swStdParts, type SwState } from "../swish10";

export { SW12_STD_SPEC as spec } from "../swish10";

export function parts(state: BinTossState): StdPart[] | null {
  return (state as SwState | null)?.sw === SW_MARK ? swStdParts(state as SwState) : binTossStdParts(state);
}
