/**
 * How far above the bottom of the screen an arcade play column (and its arena box) ends: 16 px, except the games whose signed
 * scenery runs to the screen's edge, on under the home bar (Joe, 24 Dec 2026: "Swish, Ringer and Flightpath may run their
 * scenery to the bottom edge as signed, so the bottom-clearance lines for those three may expect 0 px, on one condition:
 * nothing a player must tap or watch to play sits in the bottom 16 px"). The condition: a control still ends 16 px up in every
 * game (these checks), and what those three draw to be tapped or watched stands at least 16 px up (sports-looks-check).
 */
export const ARCADE_BOTTOM_PX = 16;
export const EDGE_SCENERY_GAMES: ReadonlySet<string> = new Set(["bintoss", "alleyroll", "bullseye"]);
export const columnBottomPx = (game: string): number => (EDGE_SCENERY_GAMES.has(game) ? 0 : ARCADE_BOTTOM_PX);
