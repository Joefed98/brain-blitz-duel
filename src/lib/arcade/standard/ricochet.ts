/**
 * The arcade scoring standard for `ricochet` (arcadeStandard.ts; docs/arcade-standard/ricochet.md): Moon Climb's live spec
 * (ricoRev 12, the 90 second race with the Captain at his signed size: moonRace.ts) and the parts of every ninja revision, each on its own spec (ricoRev 2's coins and
 * lanterns, ricoRev 3 to 8's flow, lantern rides and scrolls, ricoRev 9's climb and speed).
 * `parts` returns null for a state on the original shaft (unstamped), which never scored on the standard.
 */
import { moonRaceStdParts, type MoonRaceState } from "../moonRace";
import { ricochetStdParts } from "../ricochetNinja";

export { MOON_TALL_STD_SPEC as spec } from "../moonRace";
export const parts: typeof ricochetStdParts = (state) => ((state as Partial<MoonRaceState> | null)?.race ? moonRaceStdParts(state as MoonRaceState) : ricochetStdParts(state));
