/**
 * True Colours' deal and grade (Dec 2026), server only. The deal is `dealTrueColours` from the room seed (salted by type
 * and level), stored once, the same twenty cards in the same order for every player; each card's one right grab is kept
 * off the phone until the reveal (secrets.ts). The grade replays the phone's tap log against the stored cards
 * (trueColours.ts `replayTrueColours`): which grabs were right, the strikes, the streak and each reaction are the
 * server's own findings from the taps; the phone never sends a verdict or a score.
 *
 * Taps are bounded by the round: none after the clock, or after the server received the log plus the 1.5 s network
 * allowance (as tapLog.ts); out-of-order taps are moved up, unreadable ones dropped and counted.
 */
import { speedPreAgreedPinned } from "./speedGameplay";
import {
  TC_CARDS,
  TC_TOLERANCE_MS,
  TRUE_COLOURS_REV,
  TRUE_COLOURS_REV_AGREED,
  tcAgreed,
  dealTrueColours,
  decodeTrueColours,
  replayTrueColours,
  scoreTrueColours,
  type TrueColoursLevel,
  type TrueColoursPuzzleData,
} from "./trueColours";

export function generateTrueColours(seed: number, level: TrueColoursLevel = "normal"): TrueColoursPuzzleData {
  // trueColoursRev 2 (22 Dec 2026) unless a check pins the era before it.
  return dealTrueColours(seed, level, speedPreAgreedPinned() ? TRUE_COLOURS_REV : TRUE_COLOURS_REV_AGREED);
}

/** The last round-clock ms a tap may carry: the clock's end, or the receipt time plus the network allowance. */
export function trueColoursLatestMs(puzzle: Pick<TrueColoursPuzzleData, "timeLimitMs">, receivedMsRemaining?: number): number {
  const limit = puzzle.timeLimitMs;
  if (receivedMsRemaining === undefined || !Number.isFinite(receivedMsRemaining)) return limit;
  return Math.min(limit, Math.round(limit - receivedMsRemaining) + TC_TOLERANCE_MS);
}

export interface TrueColoursGrade {
  answer: string;
  /** All twenty cards grabbed right with fewer than three strikes. */
  isCorrect: boolean;
  score: number;
  reactionAvgMs: number | null;
  correctCount: number;
  errors: number;
  storedMs: number;
  extra: Record<string, unknown>;
}

export function gradeTrueColours(args: { puzzle: TrueColoursPuzzleData; answer: string; receivedMsRemaining?: number }): TrueColoursGrade {
  const { puzzle } = args;
  const answer = String(args.answer ?? "");
  const latestMs = trueColoursLatestMs(puzzle, args.receivedMsRemaining);
  const { taps, diag } = decodeTrueColours(answer, latestMs);
  // Cards run out up to the round's end on the clock, whenever the log arrived.
  const r = replayTrueColours(puzzle, taps, puzzle.timeLimitMs);
  const s = scoreTrueColours(puzzle, r);
  const reactions = r.cards.flatMap((c) => (c.reaction === null ? [] : [c.reaction]));
  const avg = reactions.length ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length) : null;
  return {
    answer,
    isCorrect: s.finished,
    score: s.score,
    reactionAvgMs: avg,
    correctCount: r.right,
    errors: r.strikes,
    // Time left at the last grab (the reveal's "seconds left" note); 0 when the round was not finished.
    storedMs: r.finished && r.endedAt !== null ? Math.max(0, puzzle.timeLimitMs - r.endedAt) : 0,
    extra: {
      parts: s.parts,
      finished: s.finished,
      right: r.right,
      total: TC_CARDS,
      strikes: r.strikes,
      wrong: r.cards.reduce((a, c) => a + c.wrong.length, 0),
      timeouts: r.cards.filter((c) => c.timedOut).length,
      ...(tcAgreed(puzzle) ? { reaction: s.reaction } : { bestStreak: r.bestStreak, multSum: r.multSum, reaction: s.reaction, streakPoints: s.streakPoints }),
      ...(avg !== null ? { avgMs: avg } : {}),
      ignored: r.ignored,
      tooFast: r.tooFast,
      events: diag.received,
      repaired: diag.dropped + diag.clamped,
      standard: 1,
    },
  };
}
