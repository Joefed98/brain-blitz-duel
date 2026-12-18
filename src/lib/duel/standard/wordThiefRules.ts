/**
 * Word Thief's numbers on the puzzle scoring standard (Dec 2026, thiefRev 1). Shared, so the reveal and the help read
 * the same figures the grader uses.
 *
 *  - Finish (the bank's net points reached the goal): 150 + speed (up to 30: full when the goal fell by the deal's
 *    fullByMs, then even to 0 at the buzzer) + bonus (up to 20: the net points beyond the goal, full at goal +
 *    bonusSpan).
 *  - Short of the goal: 130 × net ÷ goal (net = points less each rejected try beyond the free ones), at least 0.
 *  - Random letters are almost never words, so their rejected tries drive net below 0 (cups-style "random never pays").
 */
export const THIEF_SPEED_MAX = 30;
export const THIEF_BONUS_MAX = 20;
export const THIEF_UNFINISHED_MAX = 130;

export function thiefBonusPoints(net: number, goal: number, span: number): number {
  if (!(span > 0)) return 0;
  return THIEF_BONUS_MAX * Math.max(0, Math.min(1, (net - goal) / span));
}

export function thiefUnfinishedCredit(net: number, goal: number): number {
  if (!(goal > 0)) return 0;
  return Math.min(THIEF_UNFINISHED_MAX, (THIEF_UNFINISHED_MAX * Math.max(0, net)) / goal);
}

/** The "?" help's score line, in the scoring standard's form (the round intro's score chips are read from it). */
export function thiefScoreHelp(): string {
  return `Finish: reach the goal in points, 150. Speed: reach it early for all of it, falling to 0 at the buzzer, up to ${THIEF_SPEED_MAX}. Extra points: points past the goal, up to ${THIEF_BONUS_MAX}. Not finished: the share of the goal you reached, less a point for each wrong try past the free ones, up to ${THIEF_UNFINISHED_MAX}. Total 200.`;
}

/** The intro's one-line score text (at most 90 characters). */
export function thiefScoreLine(): string {
  return "Reach the goal: 150, plus up to 30 for speed and 20 for extra points. Up to 200.";
}
