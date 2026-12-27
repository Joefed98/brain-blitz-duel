/**
 * The fair-play rule of matches dealt from 27 Dec 2026 (`fairRev: 1` on every puzzle of a rated match, live or recorded, and
 * of a tournament duel; docs/rated/fair-play.md; the outside audit docs/audit-dec26/game-fairness.md). The server decides
 * from what it saw while the clock ran:
 *
 *  - play closes on the server's own deadline (`playCutoffMs`). An answer that arrives after it is graded on the last play
 *    the phone had sent in time, never on what it brings;
 *  - an arcade run counts once its own length has passed on the server's clock;
 *  - match time is the verified time that places a round (placeRule.ts), or the whole clock.
 *
 * Only a stamped puzzle is graded or timed this way: every match dealt before it, and every ordinary room, Practice, the
 * Daily and challenges read exactly as they did. Pure; phone and server.
 */
import { usesArcadeClock } from "./catalogue";
import { roomTimeoutMs } from "./roomClose";
import type { PuzzleData } from "./types";

export const FAIR_REV = 1;

/** The network allowance after the phone's own time-out: the same 1.5 s a time claim gets (grade.ts TIME_CLAIM_TOLERANCE_MS). */
export const LATE_PLAY_MS = 1_500;

export function stampFairRev<T extends PuzzleData>(puzzle: T): T {
  return { ...puzzle, fairRev: FAIR_REV };
}

/** The puzzle without the rule: a friend challenge copied from a rated match isn't one. */
export function dropFairRev<T extends PuzzleData>(puzzle: T): T {
  if (!puzzleUsesFairRev(puzzle)) return puzzle;
  const copy: T & { fairRev?: unknown } = { ...puzzle };
  delete copy.fairRev;
  return copy;
}

export function puzzleUsesFairRev(puzzle: unknown): boolean {
  return (puzzle as { fairRev?: unknown } | null | undefined)?.fairRev === FAIR_REV;
}

/** Ms from the round's start past which nothing new is taken: the phone's time-out plus the network allowance. */
export function playCutoffMs(puzzle: PuzzleData): number {
  return roomTimeoutMs(puzzle) + LATE_PLAY_MS;
}

/** One piece of play the server received while the round ran. */
export interface Commit {
  seq: number;
  /** Ms from the round's start to its arrival. */
  atMs: number;
  answer: string;
}

/** The last play received in time, in the order the phone sent it; null when none was. */
export function lastInTime(puzzle: PuzzleData, commits: readonly Commit[]): Commit | null {
  const cutoff = playCutoffMs(puzzle);
  let last: Commit | null = null;
  for (const c of commits) if (c.atMs <= cutoff && (!last || c.seq > last.seq)) last = c;
  return last;
}

/** An arcade run's log grows with the run and only its last matters; a puzzle's drafts are kept, one by one. */
export function keepsLatestOnly(puzzle: PuzzleData): boolean {
  return usesArcadeClock(puzzle.type);
}
