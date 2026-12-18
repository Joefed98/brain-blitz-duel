/**
 * Three Cups' scoring numbers (Dec 2026, cupsRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most 200).
 * Every figure a starting point: each number is one named constant here, read by the server's grade (cups.server.ts in
 * this folder), the help text and the checks. Pure, shared.
 *
 *  - A finish is every round played with at most the run's `allowedErrors` wrong or missed picks (the level's, stored).
 *  - Speed: the standard's line on the time left when the last round is settled, full when every pick came within
 *    CUPS_FAST_PICK_MS of the cups stopping (cupsFullByMs), nothing at the buzzer.
 *  - Clean picks: CUPS_CLEAN_MAX, less CUPS_CLEAN_PER_ERROR for each wrong or missed pick.
 *  - Short of a finish: up to 130 by right picks LESS wrong ones (a miss costs nothing), over the run's rounds: a
 *    guess is right at most one time in three, so guessing loses more than it wins and never pays.
 */

import { scoreList } from "../scoreList";
import { STANDARD_FINISH } from "./shape";

export const CUPS_SPEED_MAX = 30;
export const CUPS_CLEAN_MAX = 20;
export const CUPS_CLEAN_PER_ERROR = 8;
export const CUPS_UNFINISHED_MAX = 130;
/** Each wrong pick takes back this many right ones in the unfinished credit. */
export const CUPS_WRONG_COST = 1;

/** The bonus on a finish: clean picks. */
export function cupsBonusPoints(errors: number): number {
  return Math.max(0, CUPS_CLEAN_MAX - CUPS_CLEAN_PER_ERROR * Math.max(0, errors));
}

/** The unfinished credit (before rounding): right picks less wrong ones, over the run's rounds. */
export function cupsUnfinishedCredit(correct: number, wrong: number, rounds: number): number {
  if (!(rounds > 0)) return 0;
  const net = Math.max(0, correct - CUPS_WRONG_COST * Math.max(0, wrong));
  return Math.min(CUPS_UNFINISHED_MAX, (CUPS_UNFINISHED_MAX * net) / rounds);
}

/** The help's SCORE lines, in plain words from the numbers above. */
export function cupsScoreLines(allowedErrors = 2): string[] {
  return [
    `Finish: play every round with ${allowedErrors} or fewer wrong or missed picks for 150.`,
    `Speed: up to ${CUPS_SPEED_MAX}, full if you pick within a moment of the cups stopping.`,
    `Clean picks: ${CUPS_CLEAN_MAX}, ${CUPS_CLEAN_PER_ERROR} off for each wrong or missed pick.`,
    `Short of a finish: up to ${CUPS_UNFINISHED_MAX} for right picks, less one for each wrong one.`,
  ];
}

/**
 * The chance that guessing every round (one cup in `cups[r]`, evenly) finishes: at most `allowedErrors` wrong picks over
 * the run. Exact, by the distribution of wrong picks; cups-check holds every level under 1 in 1,000.
 */
export function cupsGuessFinishChance(cups: readonly number[], allowedErrors: number): number {
  let dist = [1];
  for (const n of cups) {
    const p = 1 / Math.max(1, n);
    const next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((v, e) => {
      next[e]! += v * p;
      next[e + 1]! += v * (1 - p);
    });
    dist = next;
  }
  return dist.slice(0, Math.max(0, allowedErrors) + 1).reduce((a, b) => a + b, 0);
}

/**
 * The "?" help's SCORE list (the standard's form, scoreList.ts: one part a sentence), in plain words from the numbers
 * above. `{max}` is filled with the round's top by instructions.ts.
 */
export function cupsHelpScore(allowedErrors = 2): string {
  return scoreList(
    [
      { label: "Finish", how: `play every round with ${allowedErrors} or fewer wrong or missed picks`, fixed: STANDARD_FINISH },
      { label: "Speed", how: "pick each cup within a moment of the cups stopping for all of it, falling to 0 at the buzzer", max: CUPS_SPEED_MAX },
      { label: "Clean picks", how: `${CUPS_CLEAN_PER_ERROR} off for each wrong or missed pick`, max: CUPS_CLEAN_MAX },
      { label: "Not finished", how: "right picks, less one for each wrong one", max: CUPS_UNFINISHED_MAX },
    ],
    { total: "{max}" as unknown as number },
  );
}

/** The round intro's one SCORE line. */
export const CUPS_INTRO_SCORE = "Pick the right cup every round; bonuses for quick, clean picks. Up to {max}.";
