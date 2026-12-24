/**
 * One moment for a look's finish, whoever plays it: the shared round-end sequence (lib/roundEnd/moment.ts) when it runs,
 * else the puzzle frame's own board finish. It only says what to draw and how far it has run; a stage draws from it and
 * holds the last frame once it is over.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import type { BoardFinishHandlers } from "@/lib/frame/puzzleFrame";
import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";

export interface LookFinish {
  kind: "win" | "loss";
  progress: (now: number) => number;
}

/** A finish under reduced motion holds its settled picture this long before the round moves on. */
const STILL_MS = 500;

/** `old`: a stage that also draws its older stamps hands their finish over here, and it is played instead. */
export function useLookFinish(type: string, lengths: { win: number; loss: number }, onStart?: (kind: "win" | "loss") => void, old?: BoardFinishHandlers): LookFinish | null {
  const shared = useRoundEnd(type);
  const [own, setOwn] = useState<{ kind: "win" | "loss"; at: number; still: boolean } | null>(null);
  const started = useRef(onStart);
  started.current = onStart;
  const begun = useRef(false);
  const start = (kind: "win" | "loss", reduced: boolean) => {
    if (begun.current) return 0;
    begun.current = true;
    setOwn({ kind, at: performance.now(), still: reduced });
    started.current?.(kind);
    return reduced ? STILL_MS : lengths[kind];
  };
  useBoardFinish(old ?? { win: ({ reduced }) => start("win", reduced), loss: ({ reduced }) => start("loss", reduced) });
  const heard = useRef(false);
  useEffect(() => {
    if (old || shared?.phase !== "finish" || heard.current) return;
    heard.current = true;
    if (!begun.current) started.current?.(shared.outcome.result);
  }, [shared, old]);
  const off = Boolean(old);
  return useMemo(() => {
    if (off) return null;
    if (shared) return { kind: shared.outcome.result, progress: (now) => (shared.phase === "finish" ? roundEndProgress(shared, now) : 1) };
    if (own) return { kind: own.kind, progress: (now) => (own.still ? 1 : Math.min(1, Math.max(0, (now - own.at) / lengths[own.kind]))) };
    return null;
  }, [shared, own, off, lengths.win, lengths.loss]); // eslint-disable-line react-hooks/exhaustive-deps
}
