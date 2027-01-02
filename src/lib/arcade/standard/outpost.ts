/**
 * The arcade scoring standard for `outpost` (arcadeStandard.ts): its spec (outpostRev 3) and its parts, from whichever sim the
 * state is of: outpostRev 3's (outpostValleys.ts) or the older stamps' (outpost.ts).
 */
import type { StdPart } from "../arcadeStandard";
import { outpostStdParts, type OpState } from "../outpost";
import { OUTPOST_REV_VALLEYS, vyParts, type VyState } from "../outpostValleys";

export { VY_STD as spec } from "../outpostValleys";
export function parts(state: OpState | VyState): StdPart[] | null {
  return state.rev === OUTPOST_REV_VALLEYS ? vyParts(state as VyState) : outpostStdParts(state as OpState);
}
