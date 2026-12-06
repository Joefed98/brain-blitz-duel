import { useEffect } from "react";

import { serverNow } from "@/lib/duel/clock";
import type { LiveClock } from "../liveChannel";
import { readFollowLog } from "./log";
import { openerFor } from "./opener";
import { readWatchedBy } from "./state";
import { startFollowStream, type FollowStreamInput } from "./stream";

const CLOCK: LiveClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/**
 * The followed phone (stage 3 PR 8; stream.ts): streams this phone's input log while someone follows it, for the round in
 * `input` (null when this phone isn't playing a followable round). Under browser automation no channel is opened unless a
 * page sets `window.__DUELZ_ALLOW_LIVE__` (outside a production build), as the race feed.
 */
export function useFollowStream(input: FollowStreamInput | null): void {
  const key = input ? [input.roomId, input.round, input.roundCount, input.seat, input.quietFromMs].join("|") : "";
  useEffect(() => {
    if (!input) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void openerFor().then((opener) => {
      if (cancelled) return;
      stop = startFollowStream(input, { opener, clock: CLOCK, serverNow, readLog: readFollowLog, watchers: readWatchedBy });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
    // `key` carries every field of `input` the stream reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export type { FollowStreamInput };
