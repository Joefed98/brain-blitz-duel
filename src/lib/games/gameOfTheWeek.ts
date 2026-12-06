import { ACTIVE_PUZZLE_TYPES, isPlayable } from "@/lib/duel/catalogue";
import { shiftDayKey, ukDayKey } from "@/lib/duel/daily";
import type { PuzzleType } from "@/lib/duel/types";

/**
 * The Games page's hero (stage 10 PR 10.3, Joe 4 Dec 2026; docs/stage10-tab-pages/README.md): one game a UK week,
 * from Monday 00:00 UK, the same for every player all week, worked out on the phone from the date alone (no server
 * call), as the game of the day is. Each playable game draws a score from the week's Monday and its id (FNV-1a) and
 * the lowest wins. The game of the day skips it (gameOfTheDay.ts), so Home's Featured and the Games hero never show
 * the same game.
 */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** The Monday (a UK day key) of the week a UK day key is in. */
export function ukWeekKey(day: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sunday … 6 Saturday
  return shiftDayKey(day, -((weekday + 6) % 7));
}

/** The game of the week for a week's Monday ("2026-10-26"), from `pool` (every playable game by default). */
export function gameOfTheWeek(monday: string, pool: readonly PuzzleType[] = ACTIVE_PUZZLE_TYPES): PuzzleType | null {
  let best: PuzzleType | null = null;
  let bestScore = Infinity;
  for (const type of pool) {
    if (!isPlayable(type)) continue;
    const score = fnv1a(`week:${monday}:${type}`);
    if (score < bestScore || (score === bestScore && best !== null && type < best)) {
      best = type;
      bestScore = score;
    }
  }
  return best;
}

/** This week's game (the UK week at `nowMs`). */
export function gameOfTheWeekAt(nowMs: number, pool?: readonly PuzzleType[]): PuzzleType | null {
  return gameOfTheWeek(ukWeekKey(ukDayKey(nowMs)), pool);
}
