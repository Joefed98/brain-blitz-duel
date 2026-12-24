/**
 * The Action finishes' one clock (December 2026; display only). A finish is drawn by its game's own renderer from the shared
 * round end (src/lib/roundEnd/moment.ts). Where no shared moment is running the stage's own end hold plays the same finish
 * from the first frame drawn after the run ended, so a round always ends on its finish.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { reducedMotion } from "./art.renderer";

export interface ActionEnd {
  outcome: RoundOutcome;
  /** 0 to 1 through the finish; held at 1 after it. */
  p: number;
  /** Seconds into the finish. */
  t: number;
  still: boolean;
}

let local: { key: string; start: number } | null = null;

/** The finish as it stands now, for a run that ended (`key` names the run and its end), or null while it is played. */
export function actionEndNow(type: string, key: string, outcome: RoundOutcome | null, finishMs: number): ActionEnd | null {
  if (!outcome) return null;
  const now = performance.now();
  const moment = roundEndNow(type);
  if (moment) {
    const p = moment.phase === "finish" && !moment.still ? roundEndProgress(moment, now) : 1;
    return { outcome: moment.outcome, p, t: moment.phase === "finish" && !moment.still ? Math.min(moment.ms, now - moment.startedAt) / 1000 : finishMs / 1000, still: moment.still };
  }
  if (local?.key !== key) local = { key, start: now };
  const still = reducedMotion();
  const p = still ? 1 : Math.min(1, (now - local.start) / finishMs);
  return { outcome, p, t: (p * finishMs) / 1000, still };
}
