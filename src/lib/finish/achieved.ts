/**
 * What a round achieved, in plain words (stage 12's shared puzzle finish, 4 Dec 2026; Joe: the miss headline says what
 * was achieved, "3 of 15 pairs", never "Not solved" beside a red cross and never "Exploded at step 4").
 *
 * Each puzzle's definition gives `achieved(puzzle, answer)` (src/puzzles/<game>.tsx, beside its Reveal and from the same
 * decoders and replays), worked out on the phone from the puzzle it holds and an answer: the stage's draft at the buzzer
 * (the time-out finish, FeedbackStage, public half only) or the stored answer on the reveal (the full puzzle). A game
 * whose count needs the solution counts what the public half shows when that is all it has (squares filled, pieces
 * placed). Display only: nothing here grades, scores or is stored.
 */

import { stripTimeline } from "@/lib/duel/standard/timeline";

/** A count ("3 of 15 pairs", "14 words") or, for a game whose result is a measure, a short line ("230 ms average"). */
export type Achieved =
  | {
      /** What was done. */
      done: number;
      /** Out of; null for an open count ("14 words"). */
      of: number | null;
      /** The unit, plural ("pairs"). */
      unit: string;
      /** The unit, singular; the plural less its final "s" when left out. */
      one?: string;
      /** A word before the count ("Defused" in "Defused 3 of 6 steps"). */
      verb?: string;
    }
  | {
      /** The whole line, at most ACHIEVED_MAX_CHARS. */
      text: string;
    };

/** The longest line a finish or headline may carry: it must fit one line at 375 px without an ellipsis. */
export const ACHIEVED_MAX_CHARS = 24;

export function isCount(a: Achieved): a is Extract<Achieved, { done: number }> {
  return "done" in a;
}

function unitFor(a: Extract<Achieved, { done: number }>): string {
  // "1 of 15 pairs" reads by the total; an open count by what was done ("1 word", "14 words").
  const n = a.of ?? a.done;
  if (n === 1) return a.one ?? a.unit.replace(/s$/, "");
  return a.unit;
}

/** The line in plain words: "3 of 15 pairs", "Defused 3 of 6 steps", "14 words", "230 ms average". */
export function achievedText(a: Achieved): string {
  if (!isCount(a)) return a.text;
  const count = a.of === null ? `${a.done}` : `${a.done} of ${a.of}`;
  return [a.verb, count, unitFor(a)].filter(Boolean).join(" ");
}

/** The share done (0–1), for the finish's ring; null for an open count or a line. */
export function achievedShare(a: Achieved): number | null {
  if (!isCount(a) || a.of === null || a.of <= 0) return null;
  return Math.max(0, Math.min(1, a.done / a.of));
}

/** A count clamped to sense (whole, never negative, never past its total): what every game's function returns through. */
export function count(done: number, of: number | null, unit: string, extra?: { one?: string; verb?: string }): Achieved {
  const total = of === null ? null : Math.max(0, Math.round(of));
  let d = Math.max(0, Math.round(Number.isFinite(done) ? done : 0));
  if (total !== null) d = Math.min(d, total);
  return { done: d, of: total, unit, ...(extra?.one ? { one: extra.one } : {}), ...(extra?.verb ? { verb: extra.verb } : {}) };
}

/** Runs a game's function safely: a decoder that throws on a partial draft gives no figure, never a crash. */
export function safeAchieved<P, A>(fn: ((puzzle: P, answer: A) => Achieved | null) | undefined, puzzle: P, answer: A): Achieved | null {
  if (!fn) return null;
  try {
    // A timed standard stamp's answer carries its draft timeline after a mark (standard/timeline.ts); the figure reads
    // the plain answer, as the grader does (the timeline's numbers once read as Tents' cells).
    const plain = (typeof answer === "string" ? stripTimeline(answer) : answer) as A;
    const a = fn(puzzle, plain);
    if (!a) return null;
    if (!isCount(a) && (!a.text || a.text.length > ACHIEVED_MAX_CHARS)) return null;
    return a;
  } catch {
    return null;
  }
}
