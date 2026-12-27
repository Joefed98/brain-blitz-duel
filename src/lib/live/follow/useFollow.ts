import { useEffect, useRef, useState } from "react";

import type { PuzzleData } from "@/lib/duel/types";
import { liveDark } from "../finalRound";
import type { ChannelLike } from "../liveChannel";
import { followTopic } from "../topics";
import { openerFor } from "./opener";
import { setFollowing } from "./state";
import { FOLLOW_EVENT } from "./stream";
import { FollowSim } from "./watch";
import { decodeFollowChunk } from "./wire";

export interface FollowWatch {
  sim: FollowSim | null;
  /** When the newest chunk arrived (wall ms), for followTarget. */
  receivedAt: number;
  /** Whether anything has arrived yet. */
  heard: boolean;
}

/**
 * The watcher (stage 3 PR 8; watch.ts): while `seat` is set, this phone names it in its live packet (state.ts) and joins
 * that seat's Follow topic, feeding what arrives into a FollowSim built from the round's puzzle. Returns a ref the view's
 * frame loop reads (no re-render per chunk) and whether anything has arrived. Nothing in a dark round (the last, unless a party room shows it: ../lastRound.ts).
 */
export function useFollowWatch(
  roomId: string | null,
  round: number,
  roundCount: number,
  seat: number | null,
  puzzle: PuzzleData | null,
  dark = liveDark(round, roundCount),
): { watch: React.MutableRefObject<FollowWatch>; heard: boolean } {
  const watch = useRef<FollowWatch>({ sim: null, receivedAt: 0, heard: false });
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    watch.current = { sim: null, receivedAt: 0, heard: false };
    setHeard(false);
    if (!roomId || seat === null || !puzzle || dark) return;
    const topic = followTopic(roomId, round, false, seat);
    const sim = FollowSim.for(puzzle);
    if (!topic || !sim) return;
    watch.current = { sim, receivedAt: Date.now(), heard: false };
    setFollowing(seat);
    let live = true;
    let close: (() => void) | null = null;
    void openerFor().then((opener) => {
      if (!live || !opener) return;
      const channel: ChannelLike = opener.open(topic, { private: true, self: false });
      channel
        .on("broadcast", { event: FOLLOW_EVENT }, ({ payload }) => {
          const chunk = decodeFollowChunk(payload, String(seat));
          if (!live || !chunk || !sim.buffer.accept(chunk)) return;
          watch.current = { sim, receivedAt: Date.now(), heard: true };
          setHeard(true);
        })
        .subscribe();
      close = () => opener.close(channel);
    });
    return () => {
      live = false;
      close?.();
      setFollowing(null);
    };
  }, [roomId, round, dark, seat, puzzle]);
  return { watch, heard };
}

