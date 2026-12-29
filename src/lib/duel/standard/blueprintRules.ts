/**
 * Blueprint's scoring numbers (Dec 2026, blueprintRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most
 * 200). Each number is one named constant here, read by the server's grade (blueprint.server.ts in this folder), the help
 * text and the checks. Pure, shared.
 *
 *  - Matched on a Check: 150 + speed (30, full by the level's `fullByMs`, nothing at the buzzer) + cubes (20, full at the
 *    fewest cubes that cast the shadows, nothing at twice that). From Normal up each missed Check before it costs 5, off
 *    the speed part first and then the cubes part, so a finish never drops below 150.
 *  - Not matched: up to 120 by the best share of the shadows' squares the stack reached (hits less extras, over the
 *    goal's squares) plus up to 10 for how early it got there; capped at 130 by the standard.
 *
 * The design page proposed 25 + 25; Joe's build message set the standard's 30 speed + 20 bonus for the three new games.
 */

import { scoreList } from "../scoreList";
import { BLUEPRINT_MISSED_CHECK } from "../blueprint";
import { prePatternDec22Pinned } from "../patternDec22";
import { prePuzzlesBPinned } from "../puzzlesB";
import { BLUEPRINT_KEPT_LEVELS } from "../puzzlesB/blueprint";
import { STANDARD_FINISH } from "./shape";

export const BLUEPRINT_SPEED_MAX = 30;
export const BLUEPRINT_CUBES_MAX = 20;
export const BLUEPRINT_SHARE_MAX = 120;
export const BLUEPRINT_EARLY_MAX = 10;
/** blueprintRev 2: an unfinished round earns this times the last checked build's share (blueprintViewShare). */
export const BLUEPRINT_CHECKED_MAX = 130;

/** The help's SCORE list ("?"), in plain words from the numbers above. */
export function blueprintHelpScore(live = false): string {
  const before = prePatternDec22Pinned();
  if (!before && !prePuzzlesBPinned()) {
    const by = (level: keyof typeof BLUEPRINT_KEPT_LEVELS) => `${BLUEPRINT_KEPT_LEVELS[level].fullByMs / 1000} s`;
    return scoreList(
      [
        { label: "Finish", how: "match every shadow once", fixed: STANDARD_FINISH },
        { label: "Speed", how: `your first match within ${by("normal")} for all of it, falling to 0 at the buzzer (Easy ${by("easy")}, Hard ${by("hard")}, Expert ${by("expert")})`, max: BLUEPRINT_SPEED_MAX },
        { label: "Cubes", how: "the fewest cubes in any match: par for all of it, falling to 0 for the fullest stack that works (Expert: twice par)", max: BLUEPRINT_CUBES_MAX },
        { label: "Not matched", how: "the share of shadow squares right in your last Check or at the buzzer, less wrong extras", max: BLUEPRINT_CHECKED_MAX },
      ],
      { total: "{max}" as unknown as number },
    );
  }
  return scoreList(
    [
      { label: "Finish", how: "Check with every shadow matching", fixed: STANDARD_FINISH },
      { label: "Speed", how: "match sooner for more, falling to 0 at the buzzer", max: BLUEPRINT_SPEED_MAX },
      { label: "Cubes", how: "use the fewest cubes that cast the shadows for all of it, falling to 0 at twice that", max: BLUEPRINT_CUBES_MAX },
      !before
        ? { label: "Not matched", how: "the share of shadow squares right in your last Check, less wrong extras; no Check scores 0", max: BLUEPRINT_CHECKED_MAX }
        : { label: "Not matched", how: "the share of shadow squares you got right, and how early", max: BLUEPRINT_SHARE_MAX + BLUEPRINT_EARLY_MAX },
    ],
    { total: "{max}" as unknown as number, ...(live || !before ? {} : { penalties: [`a missed Check costs ${BLUEPRINT_MISSED_CHECK} from Normal up, never below the finish`] }) },
  );
}

/** The round intro's one SCORE line. */
export const BLUEPRINT_INTRO_SCORE = "Match the shadows; bonuses for speed and for few cubes. Up to {max}.";
