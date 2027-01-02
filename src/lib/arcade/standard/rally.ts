/**
 * The arcade scoring standard for `rally` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard revisions (rallyRev 12, 13 and 14). The spec is the dealt
 * stamp's (rallyRev 14 since 23 Nov 2026, D5's ladder: rallyRev 13's lives and spin shots on lowered lines); `specFor`
 * gives rallyRev 13's and 12's parts for their own rounds.
 */
import { RALLY_REV_LADDER, RALLY_REV_LIVES, RALLY_REV_OVERCHARGE, RALLY_REV_PLACE, RALLY_REV_STD, RALLY_STD_SPEC, RALLY_STD_SPEC_V13, RALLY_STD_SPEC_V14, RALLY_STD_SPEC_V15, RALLY_STD_SPEC_V16 } from "../rally";
import { RALLY_ATTACK_STD, RALLY_BUILD_STD, RALLY_REV_ATTACK, RALLY_REV_BUILD } from "../rallyAttack";
import type { StdSpec } from "../arcadeStandard";

// rallyRev 15 since 4 Dec 2026 (Overcharge, stage 12 O2): rallyRev 14's parts with one seeded window of double gold-ball hits.
// rallyRev 16 since 18 Dec 2026 (the Retro redesign): Points (every return placed) 150 + Best streak 50.
// rallyRev 17 since 22 Dec 2026 (the gameplay build): finishes 80, gold returns 50, setups 40, blue returns 30.
// rallyRev 18 since 2 Jan 2027 (the difficulty pass): finishes 130, setups 20, gold returns 30, blue returns 20.
export { RALLY_BUILD_STD as spec } from "../rallyAttack";
export { rallyStdParts as parts } from "../rally";

export function specFor(rev: number): StdSpec | null {
  // rallyRev 14 (D5's ladder, 23 Nov 2026): the same four parts on Normal's lowered lines.
  if (rev >= RALLY_REV_BUILD) return RALLY_BUILD_STD;
  if (rev >= RALLY_REV_ATTACK) return RALLY_ATTACK_STD;
  if (rev >= RALLY_REV_PLACE) return RALLY_STD_SPEC_V16;
  if (rev >= RALLY_REV_OVERCHARGE) return RALLY_STD_SPEC_V15;
  if (rev >= RALLY_REV_LADDER) return RALLY_STD_SPEC_V14;
  if (rev >= RALLY_REV_LIVES) return RALLY_STD_SPEC_V13;
  return rev >= RALLY_REV_STD ? RALLY_STD_SPEC : null;
}
