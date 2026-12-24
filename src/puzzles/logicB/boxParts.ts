import { useRef } from "react";

import type { BoxPart, PerformanceBox } from "@/components/roundEnd/performanceBox";

/** Small readings every one of the six boxes shares (values only; each box draws its own object). */

/** What a part's row draws: its counting figure or its fact in words, and a dash until it has arrived. */
export const partFigure = (part: BoxPart): string => part.text || "–";

/** The part has something to draw. */
export const partIn = (part: BoxPart): boolean => part.text !== "";

/**
 * The button stands: everything has counted, or the score is still on its way and the object is in place (offline it may not
 * come before the player moves on). Once up it stays up.
 */
export function useBoxReady(box: PerformanceBox): boolean {
  const up = useRef(false);
  if (box.stage === "ready" || (box.stage === "counting" && box.score.pending)) up.current = true;
  return up.current;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** A stored count in words, as the signed lines write it ("five"); past twelve, its figures. */
export const countWord = (n: number): string => WORDS[n] ?? String(n);
export const capital = (text: string): string => text.slice(0, 1).toUpperCase() + text.slice(1);
