/**
 * The arcade scoring standard for `bastion` (Iron Wall; docs/arcade-standard/bastion.md): the dealt spec (bastionRev 9's
 * at Normal: River Valley, armour and the base's health) and the parts, re-exported from the sim. `parts` scores each
 * state on its own revision's (and level's) spec and returns null for the original (unstamped) Bastion's state.
 */
import { BASTION_STD_SPEC_V9 } from "../bastionValley";

export const spec = BASTION_STD_SPEC_V9.normal;
export { bastionParts as parts } from "../bastionValley";
