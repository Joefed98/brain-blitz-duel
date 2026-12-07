import { useEffect, useRef, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";
import { REACTION_LIFETIME_MS, type FloatingReaction } from "@/lib/duel/chatConstants";
import type { ReactionRosterRow } from "@/lib/duel/reactionRoster";
import type { ChannelOpener } from "./liveChannel";
import { watchTopic } from "./topics";
import { takeWatchReaction, WATCH_FLOAT_MS } from "./watchReactions";

/**
 * A finished player's watch reactions for the round (stage 3 PR 6; rules in watchReactions.ts): while `on` (this
 * player's result is stored and the round is still being played), the round's private watch topic, where the server
 * sends the finished players' reactions, opened through the live channels' own opener (liveChannel.ts: always private);
 * and once, the number sent while this player played. The phone only listens; reactions are sent through useRoomChat's
 * `react` (sendReactionFn), which the server routes here. Under browser automation no channel is opened unless a page
 * sets `window.__DUELZ_ALLOW_LIVE__` (outside a production build), as the race feed.
 */
export function useWatchReactions(
  roomId: string | null,
  round: number,
  on: boolean,
  roster: readonly ReactionRosterRow[] | null,
): { reactions: FloatingReaction[]; sentWhilePlaying: number | null } {
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [sentWhilePlaying, setSent] = useState<number | null>(null);
  const rosterRef = useRef(roster);
  rosterRef.current = roster;

  useEffect(() => {
    setReactions([]);
    setSent(null);
    if (!on || !roomId) return;
    // Reactions come from players who have finished, never live data about a rival, so the watch topic is joined in
    // the room's last round too (the database allows it: public.room_topic_allowed's watch rule has no round limit).
    const topic = watchTopic(roomId, round, false);
    if (!topic) return;
    let live = true;
    let close: (() => void) | null = null;
    const lastAt = new Map<string, number>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    void openerFor().then((opener) => {
      if (!live || !opener) return;
      const channel = opener.open(topic, { private: true, self: false });
      channel
        .on("broadcast", { event: "reaction" }, ({ payload }) => {
          const now = Date.now();
          const float = takeWatchReaction(payload, rosterRef.current, lastAt, now, Math.random().toString(36).slice(2, 7));
          if (!float || !live) return;
          setReactions((prev) => [...prev.slice(-11), float]);
          const t = setTimeout(() => {
            timers.delete(t);
            setReactions((prev) => prev.filter((r) => r.id !== float.id));
          }, Math.max(WATCH_FLOAT_MS, REACTION_LIFETIME_MS));
          timers.add(t);
        })
        .subscribe();
      close = () => opener.close(channel);
    });
    void import("@/lib/duel/chat.functions")
      .then(({ watchReactionsSentFn }) => watchReactionsSentFn({ data: { roomId, round } }))
      .then((answer) => {
        if (live) setSent(typeof answer?.sent === "number" ? answer.sent : 0);
      })
      .catch(() => {
        /* the line is a nicety: none without an answer */
      });
    return () => {
      live = false;
      for (const t of timers) clearTimeout(t);
      close?.();
    };
  }, [roomId, round, on]);

  return { reactions, sentWhilePlaying };
}

async function openerFor(): Promise<ChannelOpener | null> {
  if (typeof window === "undefined") return null;
  const automated = typeof navigator !== "undefined" && navigator.webdriver;
  if (automated && checkOverride<boolean>("__DUELZ_ALLOW_LIVE__") !== true) return null;
  try {
    const { supabaseOpener } = await import("./liveChannel");
    return await supabaseOpener();
  } catch {
    return null;
  }
}
