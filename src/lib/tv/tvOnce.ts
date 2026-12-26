/**
 * The TV's own record of what it has already sounded (Joe, 25 Dec 2026: a doubled sound is not acceptable). Every sound the TV
 * plays for something that happened goes through `once`, under that thing's name: the round it belongs to and what it is
 * ("reveal:timesUp"). However the TV hears of it again (the show channel, a poll, a view that arrives late, a line that came
 * back, a phase whose start was corrected), it has been played. A new game in the same room starts afresh.
 *
 * Music isn't an event: the sound engine already plays one bed at a time, and asking for the one that is playing does nothing.
 */
import { createContext } from "react";
import type { TvView } from "./tv";

export interface TvSounds {
  /** The view now on the screen: which game, and which round, the next sounds belong to. */
  follow(view: Pick<TvView, "roomCode" | "status" | "round">): void;
  /** Plays it, the first time only. False: it had been. */
  once(event: string, play: () => void): boolean;
}

export function createTvSounds(): TvSounds {
  let at: Pick<TvView, "roomCode" | "status" | "round"> | null = null;
  const played = new Set<string>();
  return {
    follow({ roomCode, status, round }) {
      const again = at !== null && (roomCode !== at.roomCode || round < at.round || (at.status === "finished" && status !== "finished"));
      if (again) played.clear();
      at = { roomCode, status, round };
    },
    once(event, play) {
      const name = `${at?.round ?? 0}:${event}`;
      if (played.has(name)) return false;
      played.add(name);
      play();
      return true;
    },
  };
}

/** How a room moment's cues are played on this screen (useRoomMoments.ts): on the TV, once each. Null, a phone: as they come. */
export const MomentSoundsContext = createContext<TvSounds["once"] | null>(null);

/** An answer that left the server before the one on the screen: a slow poll, or the channel's kept view. It is never shown. */
export const tvViewIsOlder = (shown: Pick<TvView, "serverNowMs"> | null, next: Pick<TvView, "serverNowMs">): boolean => shown !== null && next.serverNowMs < shown.serverNowMs;
