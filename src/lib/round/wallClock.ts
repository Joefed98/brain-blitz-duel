/**
 * The arcade wall-clock trial (13 Nov 2026, log only; docs/security/arcade-wall-clock.md): how long an arcade run took
 * on the server's own clock, from the server's start for the round to the answer's arrival, against the run's length.
 * A run past `run length × WALL_CLOCK_SHARE + WALL_CLOCK_SLACK_MS` is recorded (analytics `arcade_run_slow`), never
 * flagged, regraded or refused; after a week Joe approves the number and a follow-up turns on the existing flag.
 * Pure; the server records (wallClock.server.ts).
 */
import { puzzlePrepMs, puzzleRunMs } from "@/lib/duel/catalogue";
import type { PuzzleData } from "@/lib/duel/types";

export const WALL_CLOCK_SHARE = 1.3;
export const WALL_CLOCK_SLACK_MS = 15_000;

export interface WallClockReading {
  /** The run's length (ms; the clock it shows). */
  runMs: number;
  /** From the server's start to the answer's arrival (ms). */
  elapsedMs: number;
  /** The line past which a run is recorded (ms). */
  limitMs: number;
  /** How far past the line (ms), 0 when inside it. */
  overMs: number;
}

/** The reading for an arcade run; null for a puzzle, or with no start. */
export function arcadeWallClock(puzzle: PuzzleData, startMs: number | undefined | null, nowMs: number): WallClockReading | null {
  const runMs = puzzleRunMs(puzzle);
  if (runMs === null || startMs === undefined || startMs === null || !Number.isFinite(startMs)) return null;
  const elapsedMs = Math.max(0, nowMs - startMs);
  const limitMs = Math.round(runMs * WALL_CLOCK_SHARE + WALL_CLOCK_SLACK_MS);
  return { runMs, elapsedMs, limitMs, overMs: Math.max(0, elapsedMs - limitMs) };
}

/**
 * The early-arrival trial (load and safety audit L8, Joe's decision of 11 Dec 2026, log only): an arcade run whose answer
 * arrived before its own play could have finished, so before start + the run's played length − EARLY_SLACK_MS. The
 * played length is the server replay's own (`extra.endedSeconds`: a run that crashed at 20 s took 20 s), else the
 * run's full length. Recorded as `arcade_run_early`, never flagged, regraded or refused; after the trial Joe decides
 * whether it becomes a flag. Until it has run clean, no prizes beyond coins on arcade games (the rule, not code).
 */
export const EARLY_SLACK_MS = 2_000;

export interface EarlyReading {
  /** The run's length (ms; the clock it shows). */
  runMs: number;
  /** How long the replayed run lasted (ms). */
  playedMs: number;
  /** From the run's start to the answer's arrival (ms). */
  elapsedMs: number;
  /** How far ahead of the earliest honest arrival (ms), 0 when not early. */
  earlyMs: number;
}

/** The reading for an arcade run; null for a puzzle, or with no start. */
export function arcadeEarlyArrival(
  puzzle: PuzzleData,
  startMs: number | undefined | null,
  nowMs: number,
  extra?: Record<string, unknown> | null,
): EarlyReading | null {
  const runMs = puzzleRunMs(puzzle);
  if (runMs === null || startMs === undefined || startMs === null || !Number.isFinite(startMs)) return null;
  const ended = extra?.["endedSeconds"];
  const playedMs =
    typeof ended === "number" && Number.isFinite(ended) ? Math.max(0, Math.min(runMs, Math.round(ended * 1000))) : runMs;
  const runStart = startMs + puzzlePrepMs(puzzle);
  const elapsedMs = Math.max(0, nowMs - runStart);
  return { runMs, playedMs, elapsedMs, earlyMs: Math.max(0, playedMs - EARLY_SLACK_MS - elapsedMs) };
}
