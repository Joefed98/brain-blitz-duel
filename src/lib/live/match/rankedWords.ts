/** What a ranked live game's result says when there was no game to show (signed Dec 2026: 1-8, 1-10, 5-10 and 7-3). Any live game's screens may use it. */
import { DEPARTURE_GRACE_MS } from "@/lib/rated/matchmaking";
import type { LiveEnding, LiveRanked } from "./people";

export interface RankedWords {
  title: string;
  body: string;
  /** Whose faces stand over it; `lit`: in their own colours, for a game that was played. */
  faces: "me" | "them" | "both" | "none";
  lit?: boolean;
}

/** One of them never came: the game is the other's. `won`: this player's. */
export function rankedNoShow(won: boolean, rival: string, { over }: Pick<LiveRanked, "over">): RankedWords {
  if (won)
    return { title: `${rival} didn’t connect`, body: over ? "You win this game, and the match." : `You win this game. ${rival} has ${DEPARTURE_GRACE_MS / 1000} seconds to come back, or the match is yours too.`, faces: "them" };
  return { title: "You didn’t connect", body: over ? `${rival} wins this game, and the match.` : `${rival} wins this game. Stay here to play the next one.`, faces: "me" };
}

/** Nobody has a result. `ending` is this phone's own news of it, when it has any. */
export function rankedNoGame(ending: LiveEnding | null): RankedWords {
  if (ending === "held") return { title: "We’re checking this one", body: "The game is over, but its result needs a second look, so nobody scores it.", faces: "both", lit: true };
  if (ending === "void") return { title: "You both dropped out", body: "Neither of you got back in ten seconds, so nobody scores this game.", faces: "both" };
  if (ending === "never" || ending === "none") return { title: "We couldn’t start this game", body: "That was us, not either of you. Nobody scores, and your rating doesn’t move.", faces: "none" };
  return { title: "No result this time", body: "Nobody scores this game.", faces: "both" };
}
