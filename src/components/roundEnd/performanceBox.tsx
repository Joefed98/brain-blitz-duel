/**
 * The performance box's shared logic (docs/build-dec-2026/README.md "The performance box"): the values and behaviour, never
 * a look. Each game draws its own object and reads everything from `usePerformanceBox()`. Every figure is the server's
 * stored one; the phone never works a score out.
 */
import { createContext, useContext } from "react";

import type { RoundOutcome } from "@/lib/roundEnd/types";

/** One of the stored parts the box shows (two to five). */
export interface BoxPart {
  /** The part's stored name ("Speed"). */
  name: string;
  /** The figure now: it counts up to `value`. Null for a fact in words, and while the score has not arrived. */
  shown: number | null;
  /** The stored figure, or null while it has not arrived. */
  value: number | null;
  /** The part's stored maximum, or null for a part with none. */
  max: number | null;
  /** What to draw: the counting figure, or a stored fact in words ("53 s of 120") for a round with too few scored parts. */
  text: string;
}

export interface PerformanceBox {
  outcome: RoundOutcome;
  /** "arriving" as the object lands, "counting" while figures rise (or are awaited), "ready" once everything is in. */
  stage: "arriving" | "counting" | "ready";
  /** `text` is what to draw: the counting score, or the app's waiting words ("Scoring…", offline "Score pending"). */
  score: {
    shown: number | null;
    value: number | null;
    max: number;
    text: string;
    pending: boolean;
  };
  parts: readonly BoxPart[];
  /**
   * Every figure the server stored with this result, by its stored name, as stored: the grade's own detail
   * (`stored.wrong`, `stored.misses`) and the row's `correctCount`, `errors`, `reactionAvgMs` and `msRemaining`. Empty until
   * the score is in, and offline. Never the answer.
   */
  stored: Readonly<Record<string, unknown>>;
  /** One stored count, rising with the box's own count and ending on the stored figure; null when it is not stored. */
  count: (name: string) => number | null;
  /** The one result line, in words the app already uses. Empty while the verdict has not arrived. */
  line: string;
  /** The one button, on to the answer reveal. Draw it from the start: a press before the score is in still counts. */
  button: { label: string; onPress: () => void };
  /** Reduced motion: the object in place at once, no movement. */
  still: boolean;
}

export const PerformanceBoxContext = createContext<PerformanceBox | null>(null);

/** Inside a game's `Box` only: the values and the behaviour. */
export function usePerformanceBox(): PerformanceBox {
  const box = useContext(PerformanceBoxContext);
  if (!box) throw new Error("usePerformanceBox: only inside a game's registered Box");
  return box;
}
