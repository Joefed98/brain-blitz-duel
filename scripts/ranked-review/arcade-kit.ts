/**
 * Shared by the review's arcade players: the repo's own computer players (scripts/arcade-skill-bands/bots) set to the review's three
 * strengths, on the very game the deal stamps. `weak` reacts in 0.38 s with 65 ms timing and lapses, `good` in 0.23 s with 30 ms, `near`
 * in 0.16 s with 12 ms (human.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { followSourceFor } from "../../src/lib/replay/steppers";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { SkillBot } from "../arcade-skill-bands/bot";
import { Human, type SkillLevel } from "../arcade-skill-bands/human";
import { fromEvents, type Who } from "./lib";

export const gameOf = (puzzle: any): any => (followSourceFor(puzzle) as any).game;
/** A band bot at one strength. `facts` reads the finished state. */
export const band = (bot: SkillBot, name: string, skill: SkillLevel, rev: number, facts?: (s: any) => Record<string, number>): Who => (puzzle, rng) => {
  const game = gameOf(puzzle);
  const human = new Human(name, rng.below(1e9), skill);
  const { events } = bot({ game, seed: puzzle.seed, rev, human, fixes: true } as never);
  const run = fromEvents(puzzle, events!);
  if (facts) run.facts = facts(endOf(puzzle, events!));
  return run;
};
/** The state a log ends in. */
export function endOf(puzzle: any, events: readonly ArcadeInputEvent[]): any {
  const game = gameOf(puzzle), at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(puzzle.seed);
  while (!game.isOver(s) && s.tick < game.runTicks) s = game.step(s, at.get(s.tick + 1) ?? null);
  return s;
}
