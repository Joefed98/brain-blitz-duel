/**
 * Round Trip's deal and grade (Dec 2026), server only. The deal is `dealRoundTrip` from the room seed (salted by type and
 * level), stored once, the same for every player; its best loop is proved by Held–Karp on the server and kept off the
 * phone until the reveal (secrets.ts). The grade replays the phone's pen log against the stored map (roundTrip.ts
 * `replayRoundTrip`): the loop, its length and when it closed are the server's own findings; the phone sends only which
 * towns the pen joined and when, never a length or a score.
 *
 * Events are bounded by the round: none after the clock, or after the server received the log plus the 1.5 s network
 * allowance (as tapLog.ts); out-of-order events are moved up, unreadable ones dropped and counted.
 */
import {
  ROUND_TRIP_TOLERANCE_MS,
  dealRoundTrip,
  decodeRoundTrip,
  replayRoundTrip,
  scoreRoundTrip,
  type RoundTripLevel,
  type RoundTripPuzzleData,
} from "./roundTrip";

export function generateRoundTrip(seed: number, level: RoundTripLevel = "normal"): RoundTripPuzzleData {
  return dealRoundTrip(seed, level);
}

/** The last round-clock ms an event may carry: the clock's end, or the receipt time plus the network allowance. */
export function roundTripLatestMs(puzzle: Pick<RoundTripPuzzleData, "timeLimitMs">, receivedMsRemaining?: number): number {
  const limit = puzzle.timeLimitMs;
  if (receivedMsRemaining === undefined || !Number.isFinite(receivedMsRemaining)) return limit;
  return Math.min(limit, Math.round(limit - receivedMsRemaining) + ROUND_TRIP_TOLERANCE_MS);
}

export interface RoundTripGrade {
  answer: string;
  /** The loop closed through every town. */
  isCorrect: boolean;
  score: number;
  reactionAvgMs: number | null;
  correctCount: number;
  errors: number;
  storedMs: number;
  extra: Record<string, unknown>;
}

export function gradeRoundTrip(args: { puzzle: RoundTripPuzzleData; answer: string; receivedMsRemaining?: number }): RoundTripGrade {
  const { puzzle } = args;
  const answer = String(args.answer ?? "");
  const latestMs = roundTripLatestMs(puzzle, args.receivedMsRemaining);
  const { events, diag } = decodeRoundTrip(answer, latestMs);
  const r = replayRoundTrip(puzzle, events);
  const s = scoreRoundTrip(puzzle, r);
  const n = puzzle.towns.length;
  return {
    answer,
    isCorrect: s.closed,
    score: s.score,
    reactionAvgMs: null,
    correctCount: r.closed ? n : r.order.length,
    errors: 0,
    // Time left at the close (the reveal's "seconds left" note); 0 when the loop never closed.
    storedMs: r.closed && r.closedAt !== null ? Math.max(0, puzzle.timeLimitMs - r.closedAt) : 0,
    extra: {
      parts: s.parts,
      closed: s.closed,
      towns: r.closed ? n : r.order.length,
      legs: s.legs,
      lenKm: Math.round(s.lenKm * 1000) / 1000,
      bestKm: Math.round(puzzle.bestKm * 1000) / 1000,
      ...(s.over !== null ? { over: Math.round(s.over * 10000) / 10000 } : {}),
      undos: r.undos,
      clears: r.clears,
      ignored: r.ignored,
      events: diag.received,
      repaired: diag.dropped + diag.clamped,
      standard: 1,
    },
  };
}
