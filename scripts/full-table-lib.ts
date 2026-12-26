/**
 * The Cards & Board games whose felt runs to the screen's bottom edge (Joe, 24 Dec 2026): 0 px under the table, never the
 * 16 px strip, and only the phone's own home-bar inset where it has one. In return nothing a player taps is drawn in the
 * table's last 16 px, which card-table-foot-check proves. Every other arcade game keeps the strip.
 *
 * Top Bins (`freekick`) is with them (Joe, 25 Dec 2026): its signed stadium runs to the bottom edge, or to the home bar, and
 * its two buttons still end 16 px up (bottom-clearance-check).
 */
import type { PuzzleType } from "../src/lib/duel/types";

export const FULL_TABLES: ReadonlySet<string> = new Set<PuzzleType>(["freecell", "mahjong", "tripeaks", "fivehands", "rummy", "freekick"]);

/**
 * The Sports games whose signed scenery runs to the screen's edge, on under a home bar (Joe, 24 Dec 2026: "Swish, Ringer and
 * Flightpath may run their scenery to the bottom edge as signed, so the bottom-clearance lines for those three may expect 0 px,
 * on one condition: nothing a player must tap or watch to play sits in the bottom 16 px"). sports-looks-check proves the
 * condition, above the home bar too; a control under the box still ends 16 px up (bottom-clearance-check).
 */
export const EDGE_SCENES: ReadonlySet<string> = new Set<PuzzleType>(["bullseye", "bintoss", "alleyroll"]);

/** Px from the bottom of the screen to the end of a game's play column (`strip`: every other game's; `inset`: the home bar's). */
export const columnFoot = (game: string, strip: number, inset = 0): number => (EDGE_SCENES.has(game) ? 0 : FULL_TABLES.has(game) ? inset : strip);
