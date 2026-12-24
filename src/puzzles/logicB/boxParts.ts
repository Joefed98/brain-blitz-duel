import type { PerformanceBox } from "@/components/roundEnd/performanceBox";

/** Small readings every one of the six boxes shares (values only; each box draws its own object). */

/** A part's figure as it is drawn: a dash until it has arrived. */
export const partFigure = (shown: number | null): string => (shown === null ? "–" : String(shown));

/** The count has run out (or there is nothing to count yet): the button stands. */
export const boxReady = (box: PerformanceBox): boolean => box.score.shown === box.score.value && box.parts.every((p) => p.shown === p.value);
