import { useEffect, useRef, useState } from "react";

import { clearStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { openerFor } from "../follow/opener";
import type { LiveClock } from "../liveChannel";
import { LookFeed, type LookAnswer } from "./feed";

const CLOCK: LiveClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** Looks at these seats in this round. The page is drawn again when something but a picture's next frame changes. */
export function useLook(
  input: { roomId: string; round: number; puzzle: PuzzleData; arcade: boolean } | null,
  seats: readonly number[],
  ask: (seats: number[], fresh: boolean) => Promise<LookAnswer>,
): LookFeed | null {
  const [feed, setFeed] = useState<LookFeed | null>(null);
  const [, draw] = useState(0);
  const asking = useRef(ask);
  asking.current = ask;
  const key = input ? [input.roomId, input.round].join("|") : "";
  useEffect(() => {
    if (!input) return;
    let made: LookFeed | null = null;
    let gone = false;
    void openerFor().then((opener) => {
      if (gone || !opener) return;
      made = new LookFeed(input, { opener, clock: CLOCK, ask: (s, fresh) => asking.current(s, fresh), onChange: () => !gone && draw((n) => n + 1) });
      setFeed(made);
    });
    return () => {
      gone = true;
      setFeed(null);
      made?.stop();
      for (const seat of made?.seats.values() ?? []) clearStageState(seat.boardKey);
    };
    // `key` is the round; its puzzle never changes under it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const wanted = seats.join();
  useEffect(() => {
    feed?.want(wanted ? wanted.split(",").map(Number) : []);
  }, [feed, wanted]);
  return feed;
}
