/**
 * How the six Logic A games' stages read their finish (December 2026 looks: Ball Tracker, Island Link, Codebreaker,
 * Loopline, Regions, Colour Flood). Their count and bottom buttons are the shared ones (components/frame/Placement.tsx),
 * with the signed Logic button's face from src/polish-logic/look-a.css. Presentation only.
 */
import { useMemo, type CSSProperties } from "react";

import "@/polish-logic/look-a.css";
import { useRoundEnd } from "@/lib/roundEnd/moment";

/** How a round's finish stands on the board: the win, or the loss and why. */
export interface LookFinish {
  win: boolean;
  /** The loss's cause ("clock", "tries", "moves"); "" on a win. */
  cause: string;
  /**
   * Put on the stage: `--at` is the time already run, as a negative delay, so every part of the finish is a CSS animation
   * that starts where the moment stands (`animation-delay: calc(var(--d) + var(--at))`). Reduced motion and the box hold
   * the settled last frame.
   */
  style: CSSProperties;
}

/** The round end's moment for a stage: null while the round is played. Observes only (src/lib/roundEnd/moment.ts). */
export function useLookFinish(type: string): LookFinish | null {
  const moment = useRoundEnd(type);
  return useMemo(() => {
    if (!moment) return null;
    const settled = moment.still || moment.phase !== "finish";
    const at = settled ? 60_000 : Math.max(0, Math.round(performance.now() - moment.startedAt));
    return {
      win: moment.outcome.result === "win",
      cause: moment.outcome.result === "win" ? "" : moment.outcome.cause,
      style: { "--at": `${-at}ms` } as CSSProperties,
    };
  }, [moment]);
}
