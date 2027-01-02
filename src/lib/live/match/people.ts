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

/** How this phone's line to a match ended. `never`: it was over before it began. `none`: there was no match here for it. */
export type LiveEnding = "stored" | "void" | "never" | "held" | "none";
