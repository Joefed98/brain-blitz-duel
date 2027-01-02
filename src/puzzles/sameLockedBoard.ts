import { roundEndNow } from "@/lib/roundEnd/moment";
import type { PuzzleStageProps } from "./types";

// These boards no longer consult the clock or accept input once
// locked. Their own moment subscriptions, state and resize observers stay live.
export function sameLockedBoard(a: PuzzleStageProps, b: PuzzleStageProps): boolean {
  return a.locked && b.locked && a.puzzle === b.puzzle && a.stateKey === b.stateKey
    && a.practice === b.practice && a.phaseStartedAt === b.phaseStartedAt && roundEndNow(b.puzzle.type) !== null;
}
