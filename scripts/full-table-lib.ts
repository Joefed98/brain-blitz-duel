/**
 * The Cards & Board games whose felt runs to the screen's bottom edge (Joe, 24 Dec 2026): 0 px under the table, never the
 * 16 px strip, and only the phone's own home-bar inset where it has one. In return nothing a player taps is drawn in the
 * table's last 16 px, which card-table-foot-check proves. Every other arcade game keeps the strip.
 */
import type { PuzzleType } from "../src/lib/duel/types";

export const FULL_TABLES: ReadonlySet<string> = new Set<PuzzleType>(["freecell", "mahjong", "tripeaks", "fivehands", "rummy"]);

/** Px from the bottom of the screen to the end of a game's play column (`strip`: every other game's; `inset`: the home bar's). */
export const columnFoot = (game: string, strip: number, inset = 0): number => (FULL_TABLES.has(game) ? inset : strip);
