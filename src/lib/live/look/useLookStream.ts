import { useEffect } from "react";

import { serverNow } from "@/lib/duel/clock";
import { readStageValues } from "@/lib/duel/stageState";
import { readLiveScore } from "@/lib/rated/liveScore";
import { readFollowLog } from "../follow/log";
import { openerFor } from "../follow/opener";
import type { LiveClock } from "../liveChannel";
import { forgetFar, readFar } from "../show/far";
import { startLookStream } from "./stream";

const CLOCK: LiveClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** This phone is playing a round others may look at (look/stream.ts). Null: it isn't, or nobody may. */
export function useLookStream(input: { roomId: string; round: number; seat: number; arcade: boolean; stateKey: string } | null): void {
  const key = input ? [input.roomId, input.round, input.seat, input.arcade, input.stateKey].join("|") : "";
  useEffect(() => {
    if (!input) return;
    let stop: (() => void) | null = null;
    let gone = false;
    void openerFor().then((opener) => {
      if (gone || !opener) return;
      stop = startLookStream(input, { opener, clock: CLOCK, serverNow, readLog: readFollowLog, readBoard: () => readStageValues(input.stateKey), readScore: readLiveScore, readFar });
    });
    return () => {
      gone = true;
      stop?.();
      forgetFar();
    };
    // `key` carries every field of `input`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
