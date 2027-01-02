/**
 * The 200 proof for Meteor's snakeRev 19: the prover (meteor-rush-bot.ts) held to a person's limits, 0.25 s to see a thing
 * and 0.15 s between presses. A seed is proved when one of its tries scores exactly 200, unflagged, through the server's
 * own grade of the puzzle a room would deal.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SNAKE_REV_RUSH } from "../src/lib/arcade/meteorRush";
import type { Level } from "../src/lib/levels/levels";
import { levelPuzzle, proveLog } from "./ladder-deal-lib";
import { playRush, PROVER, type RushPlayer } from "./meteor-rush-bot";

export const RUSH_LIMITS = { react: PROVER.react, gap: PROVER.gap } as const;
export const RUSH_PLAN = { type: "snake", field: "snakeRev", rev: SNAKE_REV_RUSH } as const;
export const RUSH_TRIES = 36;

export interface RushWitness { level: Level; seed: number; variant: number; seconds: number; stars: number; golds: number; skims: number; events: ArcadeInputEvent[] }

/** The tries differ in what they weigh (time against points, room, a clear way out), never in how fast they are. */
export function rushTry(variant: number): RushPlayer {
  return { ...PROVER, haste: [500, 350, 700, 900][variant % 4]!, care: [0.6, 1.2, 0.2][Math.trunc(variant / 4) % 3]!, room: [60, 100, 36][Math.trunc(variant / 12) % 3]! };
}

export const proveRush = (level: Level, seed: number, events: readonly ArcadeInputEvent[]) => proveLog("snake", levelPuzzle(RUSH_PLAN, seed, level), events);

/** The first try that takes the seed to 200, or null. */
export function rushProof(level: Level, seed: number, tries = RUSH_TRIES): RushWitness | null {
  for (let variant = 0; variant < tries; variant++) {
    const run = playRush(level, seed, rushTry(variant));
    if (run.score !== 200) continue;
    const graded = proveRush(level, seed, run.events);
    if (graded.score === 200 && !graded.flagged)
      return { level, seed, variant, seconds: Math.round((run.state.endedTick / 60) * 10) / 10, stars: run.state.eaten, golds: run.state.goldsEaten ?? 0, skims: run.state.ru.skims, events: run.events };
  }
  return null;
}
