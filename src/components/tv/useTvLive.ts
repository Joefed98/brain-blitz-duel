import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { openerFor } from "@/lib/live/follow/opener";
import { EMPTY_FEED, onShowFeed, readShowFeed } from "@/lib/live/show/tvFeed";
import type { TvView } from "@/lib/tv/tv";
import { startTvLive } from "@/lib/tv/tvLive";

/**
 * The TV's live scores (and, where a game sends them, the points each player is holding at risk) while the server's view names the round's live topic (tvLive.ts): slot → live score for the
 * players still playing; empty otherwise. Under browser automation no channel opens unless a page stands one in
 * (`__DUELZ_LIVE_OPENER__`) or allows it (`__DUELZ_ALLOW_LIVE__`), as the race feed and Follow.
 */
export function useTvLive(view: TvView): { scores: Record<number, number>; risks: Record<number, number> } {
  const [risks, setRisks] = useState<Record<number, number>>({});
  const [scores, setScores] = useState<Record<number, number>>({});
  const playing = useRef<ReadonlySet<number>>(new Set());
  playing.current = new Set(view.players.filter((p) => !p.finished).map((p) => p.slot));
  // While the show channel is up the scores come on it, and Supabase's topic stays shut (live/show/tvFeed.ts).
  const show = useSyncExternalStore(onShowFeed, readShowFeed, () => EMPTY_FEED);
  const live = show.on ? null : view.live;
  const seats = view.players.map((p) => p.slot).join(",");
  const key = live ? `${live.topic}|${live.startMs}|${live.endMs}|${live.scoreMax}|${seats}` : "";
  useEffect(() => {
    if (!live) {
      setRisks({});
      setScores({});
      return;
    }
    let stop: (() => void) | null = null;
    let cancelled = false;
    void openerFor().then((opener) => {
      if (cancelled || !opener) return;
      stop = startTvLive(live, seats.split(",").map(Number), () => playing.current, {
        opener,
        clock: { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) },
        publish: setScores,
        publishRisks: setRisks,
      });
    });
    return () => {
      cancelled = true;
      stop?.();
      setRisks({});
      setScores({});
    };
    // `key` carries every field of `live` and the seats the feed reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return show.on ? { scores: show.scores, risks: show.risks } : { scores, risks };
}
