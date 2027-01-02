/**
 * Summit without thinking (scripts only): the ranked review's rules (scripts/ranked-review/players/tripeaks.ts) and their near
 * relatives. Tap a card that plays, whichever comes, or always the lowest or the highest; else turn the stock. Never plan, never
 * keep a run alive. `parks` puts any card in the slot the first time nothing plays.
 */
import { summitCanPark, summitParkPlays, TP_CARDS, TP_INPUT_PARK, TP_INPUT_TAP, TP_PARK_PILE, TP_STOCK_PILE, tpPlayable, type TpState } from "../../src/lib/arcade/cards/tripeaks";
import { summitRandom } from "../cards/summitParkBots";
import { driveEvents } from "../arcade-skill-bands/bot";
import { gameOf, play } from "./bands";
import type { Who } from "../ranked-review/lib";
import review from "../ranked-review/players/tripeaks";
import type { NoSkill } from "./noSkill";

export type Tap = "any" | "low" | "high";
export function summitTap(s: TpState, which: Tap, rnd: () => number, parks = false): { k: number; a: number } | null {
  const on = Array.from({ length: TP_CARDS }, (_, i) => i).filter((i) => tpPlayable(s, i));
  if (on.length) return { k: TP_INPUT_TAP, a: which === "low" ? on.at(-1)! : which === "high" ? on[0]! : on[Math.floor(rnd() * on.length)]! };
  if (parks && summitParkPlays(s)) return { k: TP_INPUT_TAP, a: TP_PARK_PILE };
  const free = parks && !s.parkUsed ? Array.from({ length: TP_CARDS }, (_, i) => i).filter((i) => summitCanPark(s, i)) : [];
  if (free.length) return { k: TP_INPUT_PARK, a: free[Math.floor(rnd() * free.length)]! };
  return s.stockPos < s.stock.length ? { k: TP_INPUT_TAP, a: TP_STOCK_PILE } : null;
}
/** One tap every `every` ticks. */
const rule = (every: number, which: Tap, parks = false): Who => (puzzle: Parameters<typeof gameOf>[0]) => {
  const game = gameOf(puzzle);
  const rnd = summitRandom(puzzle.seed * 31 + every);
  let at = every;
  const { events } = driveEvents<TpState>(game, (s, t) => {
    if (t < at) return null;
    at = t + every;
    const act = summitTap(s, which, rnd, parks);
    return act ? { ...act, b: 0, c: 0, d: 0 } : null;
  }, game.init(puzzle.seed));
  return { answer: play(puzzle, { events }).raw };
};
/** The review's three rules and their near relatives. */
export const summitNoSkill: NoSkill = {
  ...review.rules,
  "the highest card that plays, one a second": rule(60, "high"),
  "any card that plays, two a second": rule(30, "any"),
  "the lowest card that plays, two a second": rule(30, "low"),
  "the lowest card that plays, parking any when stuck": rule(45, "low", true),
  "any card that plays, parking any when stuck": rule(45, "any", true),
};
