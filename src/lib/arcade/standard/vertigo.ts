/**
 * The arcade scoring standard for `vertigo` (arcadeStandard.ts): its live spec (vertigoRev 5, the rolling race) and its parts from
 * either sim: a rolling race's state scores on vertigoRoll.ts's parts, an older round's (revs 1 to 3) on vertigo.ts's own, as always.
 */
import type { StdPart } from "../arcadeStandard";
import { VERTIGO_REV_ROLL, vertigoStdParts, type VgState } from "../vertigo";
import { VG_STD_SPEC_LEVELS, vrStdParts, type VrState } from "../vertigoRoll";

export const spec = VG_STD_SPEC_LEVELS;
export const parts = (s: VgState | VrState): StdPart[] | null => ((s as { rev?: number }).rev ?? 1) >= VERTIGO_REV_ROLL ? vrStdParts(s as VrState) : vertigoStdParts(s as VgState);
