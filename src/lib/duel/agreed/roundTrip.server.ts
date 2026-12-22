/** Round Trip's agreed grade (roundTripRev 2, 22 Dec 2026), server only: agreed/roundTrip.ts's replay on roundTrip.ts's score. */
import type { Graded } from "../grade";
import { decodeRoundTrip, scoreRoundTrip, type RoundTripPuzzleData } from "../roundTrip";
import { roundTripLatestMs } from "../roundTrip.server";
import { replayRoundTripAgreed } from "./roundTrip";

export function gradeRoundTripAgreed(puzzle: RoundTripPuzzleData, answer: string, receivedMsRemaining?: number): Graded {
  const { events, diag } = decodeRoundTrip(answer, roundTripLatestMs(puzzle, receivedMsRemaining), true);
  const r = replayRoundTripAgreed(puzzle, events);
  const s = scoreRoundTrip(puzzle, r);
  const towns = r.closed ? puzzle.towns.length : r.order.length;
  return {
    answer,
    isCorrect: s.closed,
    score: s.score,
    reactionAvgMs: null,
    correctCount: towns,
    errors: 0,
    storedMs: r.closed && r.closedAt !== null ? Math.max(0, puzzle.timeLimitMs - r.closedAt) : 0,
    extra: {
      parts: s.parts,
      closed: s.closed,
      towns,
      legs: s.legs,
      lenKm: Math.round(s.lenKm * 1000) / 1000,
      bestKm: Math.round(puzzle.bestKm * 1000) / 1000,
      ...(s.over !== null ? { over: Math.round(s.over * 10000) / 10000 } : {}),
      undos: r.undos,
      clears: r.clears,
      reopened: r.reopened,
      finished: r.finished,
      ignored: r.ignored,
      events: diag.received,
      repaired: diag.dropped + diag.clamped,
      standard: 1,
    },
  };
}
