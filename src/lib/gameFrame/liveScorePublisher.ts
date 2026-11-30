/**
 * The live run score from a stage that runs its own frame loop (stage 2a PR 2b, 29 Nov 2026; Joe's decision of the same day).
 * ArcadeCanvasStage already publishes `game.score(state)` once a second while something asks (src/lib/rated/liveScore.ts); the
 * eleven stages that draw their world themselves (Breaker, Tempo, Hover, Rally, Meteor, Pinball, Spacewalk, High Rise, Coral
 * Pop, Gemstone, Ball Tracker) call this once, so the score bug, the Cabinet and a rated room's header can read their running
 * score too.
 *
 * Read only: it calls the sim's own pure `score` on the state the stage already holds, never writes to the sim, its input log,
 * its score or its replay, and does nothing unless a reader has asked (`liveScoreWanted`). The callback may throw or return null
 * (a state not ready yet): the reading is then simply not published.
 */
import { useEffect, useRef } from "react";

import { liveScoreWanted, publishLiveScore } from "@/lib/rated/liveScore";

export function useLiveScorePublisher(read: () => number | null): void {
  const readRef = useRef(read);
  readRef.current = read;
  useEffect(() => {
    const tick = () => {
      if (!liveScoreWanted() || (typeof document !== "undefined" && document.hidden)) return;
      try {
        publishLiveScore(readRef.current());
      } catch {
        /* not ready: nothing published */
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
}
