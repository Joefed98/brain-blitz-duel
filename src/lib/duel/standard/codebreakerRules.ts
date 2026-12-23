/**
 * Codebreaker's scoring numbers (Dec 2026, codebreakerRev 1, on the puzzle scoring standard: 150 + speed + bonus, at
 * most 200). Each number is one named constant here, read by the server's grade (codebreaker.server.ts in this folder),
 * the help text and the checks. Pure, shared.
 *
 *  - Cracked inside the tries: 150 + speed (30, full by the level's `fullByMs`, nothing at the buzzer) + tries (20,
 *    full at the level's par or under, nothing at the try limit).
 *  - Not cracked: up to 120 by the best row's marks (a bead 1, a ring half, over the pegs) plus up to 10 for how early
 *    that row came; capped at 130 by the standard.
 *
 * The design page proposed 25 + 25; Joe's build message set the standard's 30 speed + 20 bonus for the three new games.
 */

import { scoreList } from "../scoreList";
import { STANDARD_FINISH } from "./shape";

export const CODEBREAKER_SPEED_MAX = 30;
export const CODEBREAKER_TRIES_MAX = 20;
export const CODEBREAKER_MARKS_MAX = 120;
export const CODEBREAKER_EARLY_MAX = 10;
/** A ring counts this much of a bead in the unfinished credit. */
export const CODEBREAKER_RING_WORTH = 0.5;

/** The best row's share (0 … 1): beads plus half the rings, over the pegs. */
export function codebreakerRowShare(beads: number, rings: number, pegs: number): number {
  if (!(pegs > 0)) return 0;
  return Math.max(0, Math.min(1, (beads + CODEBREAKER_RING_WORTH * rings) / pegs));
}

/** The help's SCORE list ("?"), in plain words from the numbers above. */
export function codebreakerHelpScore(par = 5, tries = 8): string {
  return scoreList(
    [
      { label: "Finish", how: "crack the code within the tries", fixed: STANDARD_FINISH },
      { label: "Speed", how: "crack it sooner for more, falling to 0 at the buzzer", max: CODEBREAKER_SPEED_MAX },
      { label: "Tries", how: `crack it in ${par} tries or fewer for all of it, falling to 0 at ${tries}`, max: CODEBREAKER_TRIES_MAX },
      { label: "Not cracked", how: "your best row's marks (a bead 1, a ring a half, over the pegs) and how early it came", max: CODEBREAKER_MARKS_MAX + CODEBREAKER_EARLY_MAX },
    ],
    { total: "{max}" as unknown as number },
  );
}

/** The round intro's one SCORE line. */
export const CODEBREAKER_INTRO_SCORE = "Crack the code; bonuses for speed and for few tries. Up to {max}.";
