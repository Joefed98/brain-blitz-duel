/**
 * Past Lives' levels as plain data (pastRev 1, 27 Dec 2026; docs/arcade-standard/pastlives.md). No import of game code, so the
 * levels registry and the level pictures read them without loading the sim.
 */
import type { Level } from "@/lib/levels/levels";

export interface PastLevel {
  /** How many lives the run is, and the cells in each: the first lives are short, so ghosts arrive at once. */
  lives: readonly number[];
  /** Ghost touches that end the run. */
  shields: number;
  /** The Captain's running speed, 1/256 px a tick. */
  speed: number;
  /** Wall bars on the deck. */
  walls: number;
  /** How far ahead a ghost's dots show its next steps, ticks (0: dots only when a ghost is about to cross you). */
  look: number;
  /** True: a ghost at the end of its run turns round and runs it back, so no ghost ever leaves the deck. */
  back: boolean;
  /** Speed's points: full at this many ticks or fewer. */
  fullAt: number;
  /** Nothing for speed from this tick (absent: the end of the clock). */
  noneAt?: number;
  /** pastRev 3: shields still held at the end that are paid in full (absent: all of them). */
  keep?: number;
}

const lives = (first: readonly number[], each: number, total: number): number[] => [...first, ...Array.from({ length: total - first.length }, () => each)];

/** pastRev 1 and 2. */
export const PAST_LEVELS: Readonly<Record<Level, PastLevel>> = {
  easy: { lives: lives([3, 4], 5, 10), shields: 4, speed: 1126, walls: 2, look: 60, back: false, fullAt: 2400 },
  normal: { lives: lives([3, 4], 5, 11), shields: 4, speed: 1254, walls: 3, look: 30, back: false, fullAt: 2520 },
  hard: { lives: lives([3, 5], 6, 12), shields: 4, speed: 1382, walls: 4, look: 0, back: false, fullAt: 2700 },
  expert: { lives: lives([3, 5], 6, 12), shields: 4, speed: 1510, walls: 4, look: 0, back: true, fullAt: 2700 },
};

/**
 * pastRev 3 (2 January 2027; docs/arcade-standard/pastlives.md "Rev 3"): fewer lives, so the deck is at its fullest as the run ends and
 * not long before it; more shields where the ghosts run faster; and speed is paid between two times each level can be run in.
 */
export const PAST_LEVELS_V3: Readonly<Record<Level, PastLevel>> = {
  easy: { lives: lives([3, 4], 5, 9), shields: 5, speed: 1126, walls: 2, look: 60, back: false, fullAt: 2400, noneAt: 3600, keep: 4 },
  normal: { lives: lives([3, 4], 5, 10), shields: 4, speed: 1254, walls: 3, look: 30, back: false, fullAt: 2700, noneAt: 4320, keep: 3 },
  hard: { lives: lives([3, 5], 6, 10), shields: 5, speed: 1382, walls: 4, look: 0, back: false, fullAt: 2880, noneAt: 4320, keep: 3 },
  expert: { lives: lives([3, 5], 6, 10), shields: 4, speed: 1510, walls: 4, look: 0, back: true, fullAt: 2700, noneAt: 4320, keep: 3 },
};
