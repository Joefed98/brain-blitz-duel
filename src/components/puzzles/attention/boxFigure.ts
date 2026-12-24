import type { BoxPart, PerformanceBox } from "@/components/roundEnd/performanceBox";

/**
 * What a part's place shows: nothing while the object lands, then its counting figure (a true minus sign) or its stored
 * fact in words ("53 s of 90").
 */
export const boxFigure = (part: BoxPart, stage: PerformanceBox["stage"]): string =>
  stage === "arriving" ? "" : part.shown === null ? part.text : part.shown < 0 ? `−${Math.abs(part.shown)}` : String(part.shown);

/** A part's row: `data-empty` as the object lands, `data-fact` when it holds words, which every box draws smaller. */
export const boxRow = (part: BoxPart, stage: PerformanceBox["stage"]) => ({
  "data-empty": stage === "arriving" ? "" : undefined,
  "data-fact": part.shown === null ? "" : undefined,
});
