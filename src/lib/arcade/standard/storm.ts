/**
 * The arcade scoring standard for `storm` (The Storm, Joulz, Dec 2026; arcadeStandard.ts): stormRev 4's spec and parts,
 * re-exported from the sim (docs/arcade-standard/storm.md); `specFor` keeps a stored stormRev 2 or 3 round on its own parts.
 */
import type { StdSpec } from "../arcadeStandard";
import { STORM_REV_KINDER, STORM_REV_SURVIVAL, STORM_REV_THREE, STORM_STD_SPEC_V2, STORM_STD_SPEC_V3, STORM_STD_SPEC_V4 } from "../storm";

export { STORM_STD_SPEC_V4 as spec, stormStdParts as parts } from "../storm";

export function specFor(rev: number): StdSpec | null {
  return rev >= STORM_REV_KINDER ? STORM_STD_SPEC_V4 : rev === STORM_REV_THREE ? STORM_STD_SPEC_V3 : rev === STORM_REV_SURVIVAL ? STORM_STD_SPEC_V2 : null;
}
