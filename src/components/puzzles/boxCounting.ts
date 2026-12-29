import { useRef } from "react";

import type { PerformanceBox } from "@/components/roundEnd/performanceBox";

/**
 * True while a box counts a score that was there from the start: the signed Speed boxes bring in their result line and
 * button once the count has settled. A box that has had to wait for its score keeps its button in reach throughout.
 */
export function useBoxCounting(box: PerformanceBox): boolean {
  const waited = useRef(false);
  if (box.score.pending) waited.current = true;
  return box.stage !== "ready" && !waited.current;
}
