import { useEffect } from "react";
import { revealGroup } from "./revealGroup";
import { warmCardsPicture } from "./cardPicture";

const screens = revealGroup(() => import("./roomRevealParts"));
const clips = revealGroup(() => import("./roomReplayParts"));

/** The lobby, the game's own code and its sounds come first. */
export const ROOM_REVEAL_AFTER_MS = 2500;

export function useWarmRoomReveal(order?: string): void {
  const withReplays = order !== undefined;
  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => {
      void screens
        .load()
        .then(() => {
          // Async runs use the answer alone. Keep replay analysis off their connection.
          if (live && withReplays) void clips.load().catch(() => undefined);
        })
        .catch(() => undefined);
    }, ROOM_REVEAL_AFTER_MS);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [withReplays]);

  useEffect(() => {
    if (order) order.split(",").forEach(warmCardsPicture);
  }, [order]);
}

export const AnswerReveal = screens.part("AnswerReveal");
export const Podium = screens.part("Podium");
export const RoundHighlight = clips.part("RoundHighlight");
export const PlayOfTheGame = clips.part("PlayOfTheGame");
