/** Helpers for the sports, racing and card reviews: the running game behind a deal, and an older skill-band bot as a review player. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { followSourceFor } from "../../src/lib/replay/steppers";
import type { SkillBot } from "../arcade-skill-bands/bot";
import { Human, type SkillLevel } from "../arcade-skill-bands/human";
import { honestRun } from "../honest-logs";
import { eventsOf, fromEvents, type Level, type Player, type Rng, type Run, type Who } from "./lib";

export const gameOf = (puzzle: any) => followSourceFor(puzzle)!.game as any;
/** A standard normal from the review's own stream. */
export const gauss = (rng: Rng): number => {
  const r = rng as any;
  const u = () => (typeof r === "function" ? r() : (r.next ?? r.u ?? r.float).call(r)) as number;
  let a = 0;
  while (a <= 1e-9) a = u();
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * u());
};
/** A repo skill-band bot, its seeds drawn from the review's stream so no two goes are alike. */
export function band(bot: SkillBot, type: string, level: SkillLevel, facts?: (s: any) => Record<string, number>, rev = (p: any) => p[`${type}Rev`] ?? null): Who {
  return (puzzle, rng) => {
    const game = gameOf(puzzle);
    const out = bot({ game, seed: puzzle.seed, rev: rev(puzzle), human: new Human(type, Math.floor(Math.abs(gauss(rng)) * 1e6), level), fixes: true });
    const run = fromEvents(puzzle, out.events ?? []);
    return facts ? { ...run, facts: facts(endOf(puzzle, out.events ?? [])) } : run;
  };
}
export function endOf(puzzle: any, events: readonly any[]): any {
  const game = gameOf(puzzle), by = new Map(events.map((e) => [e.t, e]));
  let s = game.init(puzzle.seed);
  while (!game.isOver(s) && s.tick < game.runTicks) s = game.step(s, by.get(s.tick + 1) ?? null);
  return s;
}
/** Tick by tick, with facts read from the last state seen. */
export function live(make: (puzzle: any, rng: Rng, level: Level) => Player, facts?: (s: any) => Record<string, number>): Who {
  return (puzzle, rng, level): Run => {
    const inner = make(puzzle, rng, level);
    const answer = honestRun(puzzle, inner, []).at(-1)!.answer;
    return facts ? { answer, facts: facts(endOf(puzzle, eventsOf(answer).events)) } : { answer };
  };
}
