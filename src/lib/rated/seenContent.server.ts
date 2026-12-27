/**
 * A match deals boards its players have not met (the outside audit's finding 7; docs/rated/fair-play.md). Every room, Daily
 * and Practice play kept for a player says which boards they have seen (public.mm_seen_puzzles); a round drawn from a bank
 * onto one of them is drawn again from the same room seed. When a bank has nothing new left for these players it deals the
 * board seen longest ago, so a match is never refused or kept waiting. Server only.
 */
import type { Db } from "@/lib/data/db.server";
import { readSeenPuzzles } from "@/lib/data/rated.server";
import { contentKey } from "@/lib/duel/contentKey";
import { saltSeed } from "@/lib/duel/seededRng";
import type { PuzzleData } from "@/lib/duel/types";

/** How many further draws a repeated round gets. Only bank games repeat, and a bank draw takes no measurable time. */
const REDRAWS = 40;

/** The boards these players have seen, each with how recently (0 = the last). Unreadable: none, as before this rule. */
export async function seenContent(client: Db, userIds: readonly string[], types: readonly string[]): Promise<ReadonlyMap<string, number>> {
  const seen = new Map<string, number>();
  const { data, error } = await readSeenPuzzles(client, userIds, types);
  if (error) console.warn(`[rated] seen boards: ${error.message}`);
  for (const [i, puzzle] of (data ?? []).entries()) {
    const key = contentKey(puzzle as unknown as PuzzleData);
    if (key !== null && !seen.has(key)) seen.set(key, i);
  }
  return seen;
}

/** The match's rounds with every seen board drawn again; `draw` deals one round of a type on a seed. */
export function unseenRounds(
  puzzles: readonly PuzzleData[],
  seen: ReadonlyMap<string, number>,
  seed: number,
  draw: (type: PuzzleData["type"], seed: number) => PuzzleData,
): PuzzleData[] {
  return puzzles.map((dealt, i) => {
    let best = dealt;
    let bestAge = ageOf(dealt, seen);
    for (let k = 1; k <= REDRAWS && bestAge !== Infinity; k++) {
      const again = draw(dealt.type, saltSeed(seed, `unseen:${i}:${k}`));
      const age = ageOf(again, seen);
      if (age > bestAge) [best, bestAge] = [again, age];
    }
    return best;
  });
}

/** How long ago a board was seen: Infinity when it never was. */
function ageOf(puzzle: PuzzleData, seen: ReadonlyMap<string, number>): number {
  const key = contentKey(puzzle);
  return key === null ? Infinity : (seen.get(key) ?? Infinity);
}

/** Whether any of a recorded run's rounds is a board its viewer has met. */
export const repeatsSeen = (puzzles: readonly PuzzleData[], seen: ReadonlyMap<string, number>): boolean => puzzles.some((p) => ageOf(p, seen) !== Infinity);
