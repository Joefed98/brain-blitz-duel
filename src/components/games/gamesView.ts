/**
 * The Games page's view (Joe, 24 Dec 2026: the platform Final): the front (`shelves`: the game of the week, the personal
 * shelves and the pills), All (every game of a side, by category) or one list (`list:<id>`: a mood's or a personal
 * shelf's games). The tab always opens on the front; the Puzzles | Arcade side is what the device remembers
 * (practiceSide.ts).
 */
export type GamesView = "shelves" | "all" | `list:${string}`;
