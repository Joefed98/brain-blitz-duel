/** The players of a live round as its screens name and draw them (the room's own names and cards). */
import type { CardPlayer } from "@/design/identity/card";

export interface LivePerson {
  /** The room's player slot. */
  slot: number;
  name: string;
  player: CardPlayer;
  /** Their colour in this room, an index into `PLAYER_COLOURS` (playerLook.ts). */
  colour?: number | undefined;
}

/** What a live game's screens say differently in a ranked match (docs/rated/live-ranked.md). */
export interface LiveRanked {
  /** Games won so far, this one included once it is scored: this player's and the rival's. */
  games: readonly [number, number];
  /** The match is over with this game. */
  over: boolean;
  /** Who never came to this one, and so lost it. */
  missed: "me" | "them" | null;
  /** The rival came and then went, and so lost it. */
  rivalLeft: boolean;
}

/** How this phone's line to a match ended. `never`: it was over before it began. `none`: there was no match here for it. */
export type LiveEnding = "stored" | "void" | "never" | "held" | "none";
