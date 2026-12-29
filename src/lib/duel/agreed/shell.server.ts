/**
 * The shared outside of the agreed games' grades (22 Dec 2026), server only: the answer split from its timeline, the
 * times held to the round and the receipt, and a Graded built on the scoring standard's shape (150 + speed + skill,
 * unfinished at most 130). Each game's own numbers are in its agreed/<game>.ts.
 */
import { latestTapMs, type Graded } from "../grade";
import { puzzleTimeLimitMs } from "../catalogue";
import type { PuzzleData } from "../types";
import { standardFinish, standardUnfinished } from "../standard/shape";
import { decodeTimeline, type TimedDraft } from "../standard/timeline";

export interface AgreedRun<P = PuzzleData> {
  puzzle: P;
  /** The plain answer. */
  body: string;
  /** Every draft the round went through, or null when none (or none that reads) came with the answer. */
  drafts: TimedDraft[] | null;
  limitMs: number;
  /** The trusted time left. */
  msLeft: number;
  /** The last round-clock ms anything in the answer may carry. */
  latestMs: number;
}

export function agreedRun(puzzle: PuzzleData, parts: { body: string; timeline: string | null }, msRemaining: number, receivedMsRemaining?: number): AgreedRun {
  const limitMs = puzzleTimeLimitMs(puzzle);
  const latestMs = latestTapMs(limitMs, receivedMsRemaining);
  return {
    puzzle,
    body: parts.body,
    drafts: decodeTimeline(parts.timeline, parts.body, latestMs),
    limitMs,
    msLeft: Number.isFinite(msRemaining) ? Math.max(0, Math.min(limitMs, msRemaining)) : 0,
    latestMs,
  };
}

interface Counts {
  correctCount: number | null;
  errors: number | null;
  facts: Record<string, unknown>;
  /** The answer to store, when it is not the body as sent. */
  answer?: string;
}

/** `msLeft`: the time left at the finish, when the game's own log says (else the run's). */
export function agreedFinish(run: AgreedRun<unknown>, r: { speed: number; bonus: number; measure: string; msLeft?: number } & Counts): Graded {
  const s = standardFinish({ speed: r.speed, bonus: r.bonus, measure: r.measure });
  return graded(run, r, true, s.score, s.parts, Math.max(0, Math.min(run.limitMs, r.msLeft ?? run.msLeft)));
}

export function agreedUnfinished(run: AgreedRun<unknown>, r: { credit: number } & Counts): Graded {
  const s = standardUnfinished(r.credit);
  return graded(run, r, false, s.score, s.parts, 0);
}

function graded(run: AgreedRun<unknown>, r: Counts, isCorrect: boolean, score: number, parts: unknown, storedMs: number): Graded {
  return {
    answer: r.answer ?? run.body,
    isCorrect,
    score,
    reactionAvgMs: null,
    correctCount: r.correctCount,
    errors: r.errors,
    storedMs,
    extra: { ...r.facts, parts, standard: 1, ...(run.drafts ? { timeline: run.drafts.length } : {}) },
  };
}
