/**
 * How an Attention game's stage reads its round end (docs/build-dec-2026/README.md): the shared moment
 * (src/lib/roundEnd/moment.ts), and, where the shared sequence is not playing one, the puzzle frame's own board finish
 * (useBoardFinish) as the same moment, so the game's finish is drawn either way. Display only.
 */
import { useEffect, useRef, useState } from "react";

import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import type { PuzzleType } from "@/lib/duel/types";
import { useRoundEnd, type RoundEndMoment } from "@/lib/roundEnd/moment";
import { finishLength, type FinishLengths, type RoundOutcome } from "@/lib/roundEnd/types";

/** The moment to draw, or null while the round is played. `onStart` hears the finish begin, once; `on` false: an old stamp, which keeps its own finish. */
export function useLooksEnd(type: PuzzleType, lengths: FinishLengths, onStart?: (outcome: RoundOutcome) => void, lossCause = "clock", on = true): RoundEndMoment | null {
  const shared = useRoundEnd(type);
  const [local, setLocal] = useState<RoundEndMoment | null>(null);
  const told = useRef(false);
  const tell = (outcome: RoundOutcome) => {
    if (told.current || !on) return;
    told.current = true;
    onStart?.(outcome);
  };
  const begun = shared?.phase === "finish" ? shared : null;
  useEffect(() => {
    if (begun) tell(begun.outcome);
  }, [begun]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = (outcome: RoundOutcome, still: boolean) => {
    const ms = finishLength(lengths, outcome);
    setLocal({ type, phase: "finish", outcome, startedAt: performance.now(), ms, still });
    tell(outcome);
    return still ? 240 : ms;
  };
  useBoardFinish(
    on
      ? {
          win: (fin) => start({ result: "win" }, fin.reduced),
          loss: (fin) => start({ result: "loss", cause: lossCause }, fin.reduced),
        }
      : {},
  );
  return shared ?? local;
}

/** Seconds into the finish; its whole length once the finish is over (the box is up) or under reduced motion. */
export function looksEndSeconds(end: RoundEndMoment, lengths: FinishLengths, now: number): number {
  const full = finishLength(lengths, end.outcome) / 1000;
  if (end.still || end.phase !== "finish") return full;
  return Math.max(0, Math.min(full, (now - end.startedAt) / 1000));
}

/** True while the finish is still moving. */
export function looksEndMoving(end: RoundEndMoment | null, now: number): boolean {
  return !!end && !end.still && end.phase === "finish" && now - end.startedAt < end.ms + 60;
}

/** 0 … 1 from `from` for `over` seconds, eased in and out. */
export function step(s: number, from: number, over: number): number {
  const v = Math.max(0, Math.min(1, (s - from) / over));
  return v * v * (3 - 2 * v);
}
