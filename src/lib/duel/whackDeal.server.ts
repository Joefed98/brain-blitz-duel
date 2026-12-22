/**
 * Bonk's deal from whackRev 8 (the agreed gameplay, 22 Dec 2026; docs/gameplay/games/whack.md): a seed is dealt only when
 * a person's own pace (WHACK_PACE) earns 200 on it, played through the game itself. Server only.
 */
import { whackGameFor, WHACK_INPUT_TAP, WHACK_REV_AGREED, WHACK_REV_LAWN, WHACK_STATUS_UP, type WhackLevel } from "@/lib/arcade/whack";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { NORMAL, puzzleLevel, type Level } from "@/lib/levels/levels";
import { speedPreAgreedPinned } from "./speedGameplay";
import type { PuzzleData } from "./types";

/** The proof's player, in ticks: from a target being on to its tap at the soonest, and between two taps. */
export const WHACK_PACE = { reactTicks: 20, moveTicks: 12 } as const;

/** Every tap of the proof's player on a deal: the target that goes soonest first, never early, never a mistake. */
export function whackRoute(seed: number, level: WhackLevel | null): { taps: ArcadeInputEvent[]; score: number } {
  const game = whackGameFor(WHACK_REV_AGREED, level);
  let state = game.init(seed);
  const taps: ArcadeInputEvent[] = [];
  let free = 0;
  while (!game.isOver(state)) {
    const t = state.tick + 1;
    const { from, to, hole } = state.schedule;
    let pick = -1;
    if (t >= free) {
      for (let i = 0; i < state.next; i++) {
        if (state.status[i] !== WHACK_STATUS_UP || !to![i] || t < from![i]! + WHACK_PACE.reactTicks || t >= to![i]!) continue;
        if (pick < 0 || to![i]! < to![pick]!) pick = i;
      }
    }
    const input = pick >= 0 ? { t, k: WHACK_INPUT_TAP, a: hole[pick]!, b: 0, c: 0, d: 0 } : null;
    if (input) {
      taps.push(input);
      free = t + WHACK_PACE.moveTicks;
    }
    state = game.step(state, input);
  }
  return { taps, score: game.score(state) };
}

/** Deals that the proof has already passed, for the case that no other candidate does (whack-agreed-check plays them). */
export const WHACK_PROVED_SEED: Readonly<Record<Level, number>> = { easy: 1000, normal: 1000, hard: 1000, expert: 1000 };
const TRIES = 60;
const nextSeed = (seed: number) => (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b) & 0x7fffffff;

export function dealWhackAgreed(puzzle: PuzzleData): PuzzleData {
  if (puzzle.type !== "whack" || puzzle.whackRev !== WHACK_REV_LAWN || speedPreAgreedPinned()) return puzzle;
  const level = puzzle.bonkLevel ?? null;
  let seed = puzzle.seed;
  for (let i = 0; i < TRIES; i++) {
    if (whackRoute(seed, level).score === 200) return { ...puzzle, seed, whackRev: WHACK_REV_AGREED };
    seed = nextSeed(seed);
  }
  return { ...puzzle, seed: WHACK_PROVED_SEED[puzzleLevel(puzzle) ?? NORMAL], whackRev: WHACK_REV_AGREED };
}

