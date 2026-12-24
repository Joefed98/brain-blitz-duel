/**
 * What a look draws its finish from: the shared round end's live moment (lib/roundEnd/moment.ts), as which finish it is and
 * how far it has run. The last frame is held from the box on, until the stage itself goes: the shared moment ends a few
 * frames before the answer reveal is up, and the board must not drop back to its play look in between.
 */
import { useEffect, useMemo, useRef } from "react";

import { playBoardFinish } from "@/lib/frame/boardFinish";
import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";

export interface LookFinish {
  kind: "win" | "loss";
  progress: (now: number) => number;
}

/** `older`: the round was dealt before these looks, so its own board finish plays in that time instead and this is null. */
export function useLookFinish(type: string, older = false): LookFinish | null {
  const moment = useRoundEnd(type);
  const kind = moment?.outcome.result ?? null;
  const played = useRef(false);
  const start = older && moment?.phase === "finish";
  useEffect(() => {
    if (!start || !kind || played.current) return;
    played.current = true;
    playBoardFinish(kind, type);
  }, [start, kind, type]);
  const ending = useMemo<LookFinish | null>(
    () => (moment && !older ? { kind: moment.outcome.result, progress: (now) => (moment.phase === "finish" ? roundEndProgress(moment, now) : 1) } : null),
    [moment, older],
  );
  const last = useRef<LookFinish | null>(null);
  useEffect(() => {
    if (ending) last.current = ending;
  }, [ending]);
  return ending ?? last.current;
}
