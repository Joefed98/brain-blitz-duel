import { useEffect, useState } from "react";

import type { PuzzleType } from "@/lib/duel/types";
import { openerFor } from "../follow/opener";
import { decodePacket, liveScoreMax } from "../packet";
import { liveTopic } from "../topics";

const NONE: ReadonlyMap<number, number> = new Map();

/** The live scores the room's phones tell each other, for a friend looking on (who is let in to hear them, and can say nothing). */
export function useLiveScores(input: { roomId: string; round: number; type: PuzzleType; seats: number[]; startMs: number; endMs: number } | null): ReadonlyMap<number, number> {
  const [scores, setScores] = useState(NONE);
  const key = input ? `${input.roomId}:${input.round}` : "";
  useEffect(() => {
    setScores(NONE);
    const topic = input && liveTopic(input.roomId, input.round, false);
    if (!input || !topic) return;
    const ctx = { seats: new Set(input.seats.map(String)), mySeat: "", roundStartMs: input.startMs, roundEndMs: input.endMs, scoreMax: liveScoreMax(input.type) };
    let close: (() => void) | null = null;
    let gone = false;
    void openerFor().then((opener) => {
      if (gone || !opener) return;
      const channel = opener.open(topic, { private: true, self: false });
      channel
        .on("broadcast", { event: "live" }, ({ payload }) => {
          const packet = decodePacket(payload, ctx);
          const sc = packet?.sc;
          if (packet && sc !== undefined) setScores((was) => (was.get(Number(packet.k)) === sc ? was : new Map(was).set(Number(packet.k), sc)));
        })
        .subscribe();
      close = () => opener.close(channel);
    });
    return () => {
      gone = true;
      close?.();
    };
    // `key` is the round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return scores;
}
