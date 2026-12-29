/**
 * Untangle's scoring numbers (Dec 2026, untangleRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most 200).
 * Each number is one named constant here, read by the server's grade (untangle.server.ts in this folder), the help text
 * and the checks. Pure, shared.
 *
 *  - Untangled (the drop that leaves no crossing): 150 + speed (30, full by the level's `fullByMs`, nothing at the
 *    buzzer) + moves (20, full at par or under, nothing at twice par). Undo and Reset take moves back and are free.
 *  - Not untangled: up to 120 by the best share of the starting crossings removed, plus up to 10 for how early it got
 *    there; capped at 130 by the standard.
 *
 * The design page proposed 25 + 25; Joe's build message set the standard's 30 speed + 20 bonus for the three new games.
 */
import { prePatternDec22Pinned } from "../patternDec22";
import { scoreList } from "../scoreList";
import { STANDARD_FINISH } from "./shape";

export const UNTANGLE_SPEED_MAX = 30;
export const UNTANGLE_MOVES_MAX = 20;
export const UNTANGLE_SHARE_MAX = 120;
export const UNTANGLE_EARLY_MAX = 10;
/** untangleRev 2: an unfinished round earns this times the share of the starting crossings gone from its final layout. */
export const UNTANGLE_FINAL_MAX = 130;

/** The help's SCORE list ("?"), in plain words from the numbers above. */
export function untangleHelpScore(): string {
  return scoreList(
    [
      { label: "Finish", how: "leave no two threads crossing", fixed: STANDARD_FINISH },
      { label: "Speed", how: "untangle sooner for more, falling to 0 at the buzzer", max: UNTANGLE_SPEED_MAX },
      { label: "Moves", how: "untangle in par drags or fewer for all of it, falling to 0 at twice par", max: UNTANGLE_MOVES_MAX },
      prePatternDec22Pinned()
        ? { label: "Not untangled", how: "the share of the starting crossings you cleared, and how early", max: UNTANGLE_SHARE_MAX + UNTANGLE_EARLY_MAX }
        : { label: "Not untangled", how: "the share of the starting crossings gone from the layout you leave", max: UNTANGLE_FINAL_MAX },
    ],
    { total: "{max}" as unknown as number },
  );
}

/** The round intro's one SCORE line. */
export const UNTANGLE_INTRO_SCORE = "Uncross every thread; bonuses for speed and few moves. Up to {max}.";
