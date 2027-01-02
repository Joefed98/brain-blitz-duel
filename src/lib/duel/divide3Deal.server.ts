/**
 * The Divide's deal on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): 1,000 boards a level, too many to learn, and
 * every one proved to reach 200 through the server's own replay (scripts/divide3-deal.ts; divide3-check replays all of the
 * proving runs). A room's own random seed picks one. Server-only, as every deal is.
 */
import type { Level } from "@/lib/levels/levels";

/** Boards a level. */
export const DIVIDE3_DEAL_SIZE = 1000;
const SALT: Readonly<Record<Level, number>> = { easy: 0x31a7, normal: 0x4c2b, hard: 0x67d5, expert: 0x7be9 };
/** Hash numbers whose board the proving player could not take to 200 (built: bun scripts/divide3-deal.ts). */
const SKIPPED: Readonly<Record<Level, readonly number[]>> = {
  easy: [],
  normal: [],
  hard: [],
  expert: [],
};

/** The seed of a level's `n`th board, skipped ones included. */
export function divide3HashSeed(n: number, level: Level): number {
  let x = Math.imul(n + 1 + SALT[level] * 7919, 0x9e3779b1);
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}
/** The seed of the `i`th board a level deals. */
export function divide3DealAt(i: number, level: Level): number {
  let n = i % DIVIDE3_DEAL_SIZE;
  for (const skip of SKIPPED[level]) if (skip <= n) n++;
  return divide3HashSeed(n, level);
}
/** The proved seed a room deals for its own random seed at a level. */
export const divide3DealSeed = (roomSeed: number, level: Level): number => divide3DealAt((roomSeed >>> 0) % DIVIDE3_DEAL_SIZE, level);
