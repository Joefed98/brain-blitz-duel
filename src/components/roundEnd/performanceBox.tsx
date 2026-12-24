/**
 * The performance box's shared logic (docs/build-dec-2026/README.md "The performance box"): the values and behaviour, never
 * a look. Each game draws its own object and reads everything from `usePerformanceBox()`. Every figure is the server's
 * stored one; the phone never works a score out.
 */
import { createContext, useContext } from "react";

import type { RoundOutcome } from "@/lib/roundEnd/types";

/** One of the stored parts the box shows (two to four). */
export interface BoxPart {
  /** The part's stored name ("Speed"). */
  name: string;
  /** The figure to draw now: it counts up to `value`. Null while the score has not arrived. */
  shown: number | null;
  /** The stored figure, or null while it has not arrived. */
  value: number | null;
  /** The part's stored maximum, or null for a part with none. */
  max: number | null;
}

export interface PerformanceBox {
  outcome: RoundOutcome;
  /** `text` is what to draw: the counting score, or the app's waiting words ("Scoring…", offline "Score pending"). */
  score: {
    shown: number | null;
    value: number | null;
    max: number;
    text: string;
    pending: boolean;
  };
  parts: readonly BoxPart[];
  /** The one result line, in words the app already uses. Empty while the verdict has not arrived. */
  line: string;
  /** The one button, on to the answer reveal. */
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
