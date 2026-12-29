/**
 * The race games whose strip goes on progress along the course with no ghost drawn (22 Dec 2026, the agreed gameplay
 * changes: "with the progress strip; live ghosts later"). Their stage publishes `pr` (0 to 1000) through liveGhost.ts with no
 * position of its own, and the room's feed (raceFeed.ts `progress`) sends the progress alone. Older stamps of these games
 * publish nothing and stay on the live score.
 */
export const COURSE_PROGRESS_GAMES: ReadonlySet<string> = new Set(["vertigo"]);

export function courseProgressGame(type: string): boolean {
  return COURSE_PROGRESS_GAMES.has(type);
}
