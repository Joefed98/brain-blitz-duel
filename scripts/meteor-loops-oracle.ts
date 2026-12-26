/**
 * The 200 proof for Meteor's snakeRev 18: the planner (meteor-loops-bot.ts) held to a person's limits, 0.25 s to see a
 * thing and 0.15 s between presses. A seed is proved when one of its tries scores exactly 200, unflagged, through the
 * server's own grade of the puzzle a room would deal.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SNAKE_REV_LOOPS } from "../src/lib/arcade/snakeLoops";
import type { Level } from "../src/lib/levels/levels";
import { levelPuzzle, proveLog } from "./ladder-deal-lib";
import { HUMAN_LIMITS, playLoops } from "./meteor-loops-bot";

export const LOOPS_TRIES = 10;
export const LOOPS_PLAN = { type: "snake", field: "snakeRev", rev: SNAKE_REV_LOOPS } as const;

export interface LoopsWitness { level: Level; seed: number; variant: number; seconds: number; captures: number; events: ArcadeInputEvent[] }

export const proveLoops = (level: Level, seed: number, events: readonly ArcadeInputEvent[]) => proveLog("snake", levelPuzzle(LOOPS_PLAN, seed, level), events);

/** The first try that takes the seed to 200, or null. The first is the plain plan; later ones choose targets more loosely. */
export function loopsProof(level: Level, seed: number): LoopsWitness | null {
  for (let variant = 0; variant < LOOPS_TRIES; variant++) {
    const run = playLoops(level, seed, "loops", { ...HUMAN_LIMITS, wander: variant ? 40 : 0, roomy: variant % 3 }, variant + 1);
    if (run.score !== 200) continue;
    const graded = proveLoops(level, seed, run.events);
    if (graded.score === 200 && !graded.flagged)
      return { level, seed, variant, seconds: Math.round((run.state.endedTick / 60) * 10) / 10, captures: run.state.lp.captures, events: run.events };
  }
  return null;
}
