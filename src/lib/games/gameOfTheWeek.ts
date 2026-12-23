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

/**
 * From this Monday (UK day key; 28 Dec 2026, the first Monday after the deploy that brings it) the pick is a rotation, not the
 * hash draw (19 Dec 2026, Joe: the draw never showed Coral Pop in 15 years, which is unfair). Every week before it, this week
 * (14 Dec 2026) and next included, keeps the draw exactly: no player's hero changes. If the deploy is later than this date, move
 * the date to the first Monday after the deploy.
 */
export const WEEK_ROTATION_FROM = "2026-12-28";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A cycle's raw order: the sorted live games shuffled by a seed from the cycle number alone (Fisher-Yates over mulberry32). */
function rawCycle(games: readonly PuzzleType[], cycle: number): PuzzleType[] {
  const order = [...games];
  const next = mulberry32(fnv1a(`weekcycle:${cycle}`));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** One cycle's order: the raw shuffle, the first game of a cycle never the last of the one before (no repeat at the seam). */
function cycleOrder(games: readonly PuzzleType[], cycle: number): PuzzleType[] {
  const order = rawCycle(games, cycle);
  if (cycle > 0 && order.length > 2) {
    const before = rawCycle(games, cycle - 1);
    if (order[0] === before[before.length - 1]) [order[0], order[1]] = [order[1]!, order[0]!];
  }
  return order;
}

function weeksSince(fromMonday: string, monday: string): number {
  const ms = (key: string) => {
    const [y, m, d] = key.split("-").map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(monday) - ms(fromMonday)) / (7 * 86_400_000));
}

/**
 * The game of the week for a week's Monday ("2026-10-26"), from `pool` (every playable game by default). Before
 * WEEK_ROTATION_FROM each playable game draws a score from the Monday and its id (FNV-1a) and the lowest wins. From it, the live
 * games (sorted) are dealt in cycles of one game each: a cycle is a seeded shuffle from its number alone, so every live game
 * is the hero once before any repeats. A game missing from `pool` is skipped to the next in the cycle's order.
 */
export function gameOfTheWeek(monday: string, pool: readonly PuzzleType[] = ACTIVE_PUZZLE_TYPES): PuzzleType | null {
  if (monday >= WEEK_ROTATION_FROM) {
    const games = ACTIVE_PUZZLE_TYPES.filter((t) => isPlayable(t)).sort();
    if (!games.length) return null;
    const n = weeksSince(WEEK_ROTATION_FROM, monday);
    const cycle = Math.floor(n / games.length);
    const order = cycleOrder(games, cycle);
    for (let k = 0; k < order.length; k++) {
      const game = order[(n - cycle * games.length + k) % order.length]!;
      if (pool.includes(game)) return game;
    }
    return null;
  }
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
