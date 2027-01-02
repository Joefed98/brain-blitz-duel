import { useEffect } from "react";

import { checkOverride } from "@/lib/checkOverride";
import { serverNow } from "@/lib/duel/clock";
import { readLiveRisk, readLiveScore, wantLiveScore } from "@/lib/rated/liveScore";

import { setLiveGhostSource } from "./ghosts";
import { readLiveGhost, wantLiveGhost } from "./liveGhost";
import { showLive } from "./show/phoneShow";
import { startRaceFeed, type RaceFeedInput } from "./raceFeed";
import type { ChannelOpener } from "./liveChannel";

/**
 * Feeds the race strip for a room's arcade round while `input` is set (stage 3 PR 2; raceFeed.ts). The room route passes the
 * round's details during its live play phase and null otherwise; a new round, seat list or clock restarts it. Under browser
 * automation no channel is opened (your own dot is still fed) unless a page sets `window.__DUELZ_ALLOW_LIVE__` (outside a
 * production build), so checks that stub the network never hold a socket.
 */
export function useRaceFeed(input: RaceFeedInput | null): void {
  const key = input
    ? [input.roomId, input.round, input.roundCount, input.me.key, input.me.colour, input.seats.map((s) => `${s.key}:${s.colour}:${s.name ?? ""}:${s.character ?? ""}`).join(","), input.scoreMax, input.roundStartMs, input.roundEndMs, input.quietFromMs, input.ghosts?.snap ?? "", input.progress ? "progress" : "", String(input.dark), input.rival ? "rival" : ""].join("|")
    : "";
  useEffect(() => {
    if (!input) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void openerFor().then((opener) => {
      if (cancelled) return;
      stop = startRaceFeed(input, {
        opener,
        clock: { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) },
        serverNow,
        readScore: () => {
          const score = readLiveScore();
          // The room's TV on the show channel, when there is one (show/phoneShow.ts); the server keeps a dark round off it too.
          if (score !== null && !input.dark) showLive(score, readLiveRisk());
          return score;
        },
        readRisk: readLiveRisk,
        wantScore: wantLiveScore,
        readGhost: readLiveGhost,
        wantGhost: wantLiveGhost,
        publishGhosts: setLiveGhostSource,
      });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
    // `key` carries every field of `input` the feed reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

async function openerFor(): Promise<ChannelOpener | null> {
  if (typeof window === "undefined") return null;
  const automated = typeof navigator !== "undefined" && navigator.webdriver;
  const allowed = checkOverride<boolean>("__DUELZ_ALLOW_LIVE__") === true;
  if (automated && !allowed) return null;
  try {
    const { supabaseOpener } = await import("./liveChannel");
    return await supabaseOpener();
  } catch {
    return null;
  }
}
