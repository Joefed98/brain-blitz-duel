/**
 * Word Thief's levels (Dec 2026, thiefRev 1, the first half), plain data. The second half lists them in GAME_LEVELS;
 * nothing reads this table but the deal (wordThief.server.ts), the kits and the check.
 *
 * Each level sets the letter feed (how many letters, how often), the clock, the shortest word that banks, which rare
 * letters may come up, the points that finish the round (`goal`) and the points beyond it that fill the bonus
 * (`bonusSpan`), the rejected tries that cost nothing (`freeRejects`) and the slack over the deal's own proved goal time
 * before speed points start to fall (`fullBySpareMs`). Every deal is proved: the oracle (every word known, 1.2 s a
 * move, the best of eight runs) reaches goal + bonusSpan on it, or the feed is drawn again
 * (wordThief.server.ts). The goals sit below what the oracle reaches on most feeds (its median net: Easy 17, Normal 21,
 * Hard 21, Expert 23), since people know fewer words and take longer than 1.2 s a move.
 */
import type { Level } from "@/lib/levels/levels";

export interface ThiefLevel {
  name: Level;
  letters: number;
  firstMs: number;
  everyMs: number;
  timeLimitMs: number;
  minLen: number;
  /** Rare letters this level may deal (J, Q, X, Z); none on Easy and Normal. */
  rare: string;
  goal: number;
  bonusSpan: number;
  freeRejects: number;
  fullBySpareMs: number;
}

export const THIEF_LEVELS: Record<Level, ThiefLevel> = {
  easy: { name: "easy", letters: 20, firstMs: 1500, everyMs: 2600, timeLimitMs: 90_000, minLen: 3, rare: "", goal: 8, bonusSpan: 6, freeRejects: 6, fullBySpareMs: 25_000 },
  normal: { name: "normal", letters: 24, firstMs: 1500, everyMs: 2400, timeLimitMs: 90_000, minLen: 3, rare: "", goal: 12, bonusSpan: 6, freeRejects: 4, fullBySpareMs: 20_000 },
  hard: { name: "hard", letters: 26, firstMs: 1500, everyMs: 2200, timeLimitMs: 80_000, minLen: 4, rare: "JXZ", goal: 13, bonusSpan: 5, freeRejects: 3, fullBySpareMs: 16_000 },
  expert: { name: "expert", letters: 28, firstMs: 1500, everyMs: 2000, timeLimitMs: 75_000, minLen: 4, rare: "JQXZ", goal: 15, bonusSpan: 5, freeRejects: 2, fullBySpareMs: 12_000 },
};

export function thiefLevelOf(level: Level | null | undefined): ThiefLevel {
  return THIEF_LEVELS[level ?? "normal"] ?? THIEF_LEVELS.normal;
}

/** One plain line a level, for the intro and help in the second half. */
export const THIEF_LEVEL_ABOUT: Record<Level, string> = {
  easy: "20 letters, slower; 3-letter words bank; 8 points to finish.",
  normal: "24 letters; 3-letter words bank; 12 points to finish.",
  hard: "26 faster letters, J, X and Z can come up; 4-letter words and up; 13 points to finish.",
  expert: "28 fast letters, Q too; 4-letter words and up; 15 points to finish.",
};
