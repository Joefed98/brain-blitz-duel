/** One game's line in the identity slot's data (games.data.ts). */
export interface GameIdentityEntry {
  /** The game's round-end payoff today, a pointer to what exists (null where none was found in the stage). */
  finish: string | null;
  /** The finish its family PR adds (null when the existing payoff is wired as it is). */
  finishGap: string | null;
  /** The named moments and feel the game already shows (null for none). */
  has: string | null;
  /** The game's FEEL_LOOK line: "pilot" for the five feel-pilot games, null until its family PR writes one. */
  feel: string | null;
  /** Overcharge (Joe's list, rule 5): on main, to add, or not for this game. */
  overcharge: "done" | "yes" | "no";
  /** Joe's game note for this game (N1–N3), if any. */
  note: string | null;
}
