/**
 * Common Ground's deal and grade (working name; 11 Dec 2026), server only. The deal is `dealCommonGround` from the room
 * seed (salted by type and level), stored once, the same for every player. The grade replays the phone's tap log
 * against the stored sequence (commonGround.ts `replayCommonGround`): every right and wrong tap is the server's own
 * finding; the phone sends only which symbols it tapped and when, never a count or a score.
 *
 * Taps are bounded by the round: none after the clock (or after the server received the log, plus the 1.5 s network
 * allowance, as tapLog.ts); out-of-order taps are moved up, unreadable ones dropped and counted.
 */
import { commonGroundPlay, commonGroundSlowest, scoreCommonGroundPlay } from "./attentionPlay/commonGround";
import {
  COMMON_GROUND_TIME_MS,
  dealCommonGround,
  decodeCommonGroundTaps,
  replayCommonGround,
  scoreCommonGround,
  type CommonGroundLevel,
  type CommonGroundPuzzleData,
} from "./commonGround";

/** Network allowance between a player's tap and the server receiving it (grade.ts TIME_CLAIM_TOLERANCE_MS). */
const TIME_CLAIM_TOLERANCE_MS = 1_500;

export function generateCommonGround(seed: number, level: CommonGroundLevel = "normal"): CommonGroundPuzzleData {
  return dealCommonGround(seed, level);
}

/** The last round-clock ms a tap may carry: the clock's end, or the receipt time plus the network allowance. */
export function commonGroundLatestMs(puzzle: Pick<CommonGroundPuzzleData, "timeLimitMs">, receivedMsRemaining?: number): number {
  const limit = puzzle.timeLimitMs || COMMON_GROUND_TIME_MS;
  if (receivedMsRemaining === undefined || !Number.isFinite(receivedMsRemaining)) return limit;
  return Math.min(limit, Math.round(limit - receivedMsRemaining) + TIME_CLAIM_TOLERANCE_MS);
}

export interface CommonGroundGrade {
  answer: string;
  /** A count game has no finish: "correct" when the Pairs part is full. */
  isCorrect: boolean;
  score: number;
  reactionAvgMs: number | null;
  correctCount: number;
  errors: number;
  storedMs: number;
  extra: Record<string, unknown>;
}

export function gradeCommonGround(args: {
  puzzle: CommonGroundPuzzleData;
  answer: string;
  receivedMsRemaining?: number;
}): CommonGroundGrade {
  const { puzzle } = args;
  const latestMs = commonGroundLatestMs(puzzle, args.receivedMsRemaining);
  const { taps, diag } = decodeCommonGroundTaps(String(args.answer ?? ""), latestMs);
  const r = replayCommonGround(puzzle, taps, latestMs);
  const play = commonGroundPlay(puzzle);
  const s = scoreCommonGround(puzzle.fullAt, r.right, r.wrong);
  // The average time to clear a pair (from the pair appearing), for summaries.
  let sum = 0;
  let prev = 0;
  for (const t of r.clearedAt) {
    sum += t - prev;
    prev = t;
  }
  const avg = r.clearedAt.length ? Math.round(sum / r.clearedAt.length) : null;
  if (play) {
    const p = scoreCommonGroundPlay(puzzle, play, r);
    return {
      answer: String(args.answer ?? ""),
      isCorrect: r.right >= puzzle.fullAt,
      score: p.score,
      reactionAvgMs: avg,
      correctCount: r.right,
      errors: r.wrong,
      storedMs: p.msLeft,
      extra: {
        standard: 1,
        parts: p.parts,
        pairs: r.right,
        goal: puzzle.fullAt,
        wrong: r.wrong,
        offScreen: r.offScreen,
        ignored: r.ignored,
        slowest: commonGroundSlowest(r),
        taps: diag.received,
        repaired: diag.dropped + diag.clamped,
        ...(diag.first ? { repair: diag.first } : {}),
      },
    };
  }
  return {
    answer: String(args.answer ?? ""),
    isCorrect: r.right >= puzzle.fullAt,
    score: s.score,
    reactionAvgMs: avg,
    correctCount: r.right,
    errors: r.wrong,
    storedMs: 0,
    extra: {
      pairs: r.right,
      wrong: r.wrong,
      offScreen: r.offScreen,
      ignored: r.ignored,
      parts: { pairs: s.pairs, clean: s.clean, cost: s.cost },
      taps: diag.received,
      repaired: diag.dropped + diag.clamped,
      ...(diag.first ? { repair: diag.first } : {}),
    },
  };
}

/** The public half: the whole deal (the sequence holds no secret: the common symbol is the phone's to find). */
export function commonGroundPublic(p: CommonGroundPuzzleData): CommonGroundPuzzleData {
  return p;
}
