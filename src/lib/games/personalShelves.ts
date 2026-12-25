import type { PuzzleType } from "@/lib/duel/types";
import type { PracticeProgressView } from "@/lib/practice/progress";
import { STAR_LEVELS, STAR_SCORE } from "@/lib/practice/progressRules";

import { MOODS } from "./moods";

/**
 * The Games page's two personal shelves (stage 10 PR 10.3, Joe 4 Dec 2026), above the moods, from the server's own
 * practice progress (never the device). They are the only shelves a game may share with its mood; each hides when
 * it has nothing to show, and each holds at most PERSONAL_SHELF_MAX games so a shelf stays one short row.
 *
 *   - Close to a star: a level with a star to earn (Easy, Classic or Hard) whose best is CLOSE_FROM to 174 and whose
 *     star isn't earned; the nearest first (the highest best), then the catalogue's order.
 *   - Not tried yet: games with no counted play on any level, only once the player has played something (to a new
 *     player every game is new, so the shelf would only repeat the page); one from each mood in turn, so it samples
 *     every mood, in the moods' order.
 */
export const PERSONAL_SHELF_MAX = 10;
export const CLOSE_FROM = 150;

/** A game's highest best from CLOSE_FROM to 174 on a level whose star isn't earned; null when it has none. */
export function nearestStar(progress: PracticeProgressView | null | undefined, type: PuzzleType): number | null {
  let best: number | null = null;
  for (const level of STAR_LEVELS) {
    const entry = progress?.games[type]?.[level];
    if (entry && !entry.star && entry.best >= CLOSE_FROM && entry.best < STAR_SCORE) best = Math.max(best ?? 0, entry.best);
  }
  return best;
}

/** Close to a star: the games (from `games`, in its order) with a best of 150 to 174 on a level without its star. */
export function closeToStar(progress: PracticeProgressView | null | undefined, games: readonly PuzzleType[]): PuzzleType[] {
  if (!progress) return [];
  const near: { type: PuzzleType; best: number; at: number }[] = [];
  games.forEach((type, at) => {
    const best = nearestStar(progress, type);
    if (best !== null) near.push({ type, best, at });
  });
  return near
    .sort((a, b) => b.best - a.best || a.at - b.at)
    .slice(0, PERSONAL_SHELF_MAX)
    .map((n) => n.type);
}

/** Whether a game has a counted play on any level. */
function played(progress: PracticeProgressView, type: string): boolean {
  return Object.values(progress.games[type] ?? {}).some((entry) => entry !== undefined);
}

/**
 * Not tried yet: the games (from `games`) with no counted play, one from each mood in turn; none until the player has
 * a counted play. A game in `games` but in no mood comes after the moods' games.
 */
export function notTriedYet(progress: PracticeProgressView | null | undefined, games: readonly PuzzleType[]): PuzzleType[] {
  if (!progress || !Object.keys(progress.games).some((type) => played(progress, type))) return [];
  const offered = new Set(games);
  const queues = MOODS.map((mood) => mood.games.filter((type) => offered.has(type) && !played(progress, type)));
  const inMood = new Set(MOODS.flatMap((mood) => mood.games));
  queues.push(games.filter((type) => !inMood.has(type) && !played(progress, type)));
  const out: PuzzleType[] = [];
  for (let round = 0; out.length < PERSONAL_SHELF_MAX && queues.some((q) => q.length > round); round++)
    for (const queue of queues) if (queue[round] && out.length < PERSONAL_SHELF_MAX) out.push(queue[round]!);
  return out;
}
