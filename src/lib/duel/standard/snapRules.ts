/**
 * Snap's scoring numbers (Dec 2026, snapRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most 200).
 * Joe's decisions of 11 Dec 2026, every figure a starting point: each number is one named constant here, read by the
 * server's grade (snap.server.ts), the help text and the checks. Pure, shared.
 */
import { scoreList } from "../scoreList";
import { fullOnlyWhenEarned } from "../speedGameplay";

/** A finish: every match caught except at most this many… */
export const SNAP_FINISH_MAX_MISSES = 2;
/** …with at most this many wrong taps. */
export const SNAP_FINISH_MAX_WRONG = 3;

/** Speed points on a finish. */
export const SNAP_SPEED_MAX = 30;
/** The average reaction (ms from the flip) that earns all the speed points… */
export const SNAP_SPEED_FULL_MS = 300;
/** …and the one that earns none. A missed match counts as this slow, so a miss costs speed too. */
export const SNAP_SPEED_ZERO_MS = 900;

/** snapRev 2 (22 Dec 2026, docs/gameplay/games/snap.md, a trial value): full speed at this average; none at 900 ms, as before. */
export const SNAP_AGREED_SPEED_FULL_MS = 450;

/** The clean-taps bonus on a finish, and what each wrong tap takes off it (three wrong taps take all of it). */
export const SNAP_CLEAN_MAX = 20;
export const SNAP_CLEAN_PER_WRONG = 7;

/** Short of a finish: up to this many points by (matches caught − wrong taps × SNAP_WRONG_COST) ÷ matches, at most 130. */
export const SNAP_UNFINISHED_MAX = 130;
/** What a wrong tap takes off the matches caught, in matches (1: a wrong tap cancels a catch). */
export const SNAP_WRONG_COST = 1;

/** The speed points for an average reaction in ms (missed matches already counted at SNAP_SPEED_ZERO_MS). */
export function snapSpeedPoints(avgReactionMs: number): number {
  if (!Number.isFinite(avgReactionMs)) return 0;
  const share = (SNAP_SPEED_ZERO_MS - avgReactionMs) / (SNAP_SPEED_ZERO_MS - SNAP_SPEED_FULL_MS);
  return SNAP_SPEED_MAX * Math.max(0, Math.min(1, share));
}

/**
 * snapRev 2's speed points: full at SNAP_AGREED_SPEED_FULL_MS on average, falling evenly to none at SNAP_SPEED_ZERO_MS,
 * and never more than the share of the matches caught, so a missed match always leaves the run short of 200.
 */
export function snapAgreedSpeedPoints(avgReactionMs: number, caught: number, total: number): number {
  if (!Number.isFinite(avgReactionMs) || !(total > 0)) return 0;
  const share = (SNAP_SPEED_ZERO_MS - avgReactionMs) / (SNAP_SPEED_ZERO_MS - SNAP_AGREED_SPEED_FULL_MS);
  return fullOnlyWhenEarned(SNAP_SPEED_MAX * Math.max(0, Math.min(1, share, caught / total)), SNAP_SPEED_MAX);
}

/** The unfinished credit (before rounding) for `caught` of `total` matches and `wrong` wrong taps. */
export function snapUnfinishedCredit(caught: number, wrong: number, total: number): number {
  if (!(total > 0)) return 0;
  const net = Math.max(0, caught - SNAP_WRONG_COST * wrong);
  return Math.min(SNAP_UNFINISHED_MAX, (SNAP_UNFINISHED_MAX * net) / total);
}

/** The help's SCORE list, in plain words from the numbers above, ending with the round's total. */
export function snapScoreHelp(total: number): string {
  return scoreList(
    [
      { label: "Finish", how: `catch every match but ${SNAP_FINISH_MAX_MISSES} at most, with no more than ${SNAP_FINISH_MAX_WRONG} wrong taps`, fixed: 150 },
      { label: "Speed", how: `quicker taps score more, all of it at ${SNAP_AGREED_SPEED_FULL_MS / 1000} s on average and none at ${SNAP_SPEED_ZERO_MS / 1000} s; a missed match counts as ${SNAP_SPEED_ZERO_MS / 1000} s, so all of it needs every match`, max: SNAP_SPEED_MAX },
      { label: "Clean taps", how: `${SNAP_CLEAN_PER_WRONG} less for each wrong tap`, max: SNAP_CLEAN_MAX },
      { label: "Not finished", how: "the matches you caught, less one for each wrong tap", max: SNAP_UNFINISHED_MAX },
    ],
    { total },
  );
}
