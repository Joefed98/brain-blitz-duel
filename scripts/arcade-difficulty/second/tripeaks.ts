/**
 * Summit's second pair of hands (2 Jan 2027, after a second review found a master averaging 170 to a good player's 167), written apart
 * from the first: nobody here looks for the longest run. Quick hands take the play that leaves another and opens most; the master
 * weighs each thing they could do by how the deal usually ends from there (summitFeel.ts).
 */
import { TP_INPUT_TAP, TP_STOCK_PILE, summitSeen, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { tripeaksScore } from "../../../src/lib/arcade/cards/tripeaks";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { gameOf, play } from "../bands";
import type { Player, Strength } from "../lib";
import { summitFeel, summitQuick } from "../summitFeel";

/**
 * Ticks to choose, ticks a tap, how often the stock is turned with a play showing, how many endings are pictured, and how many cards
 * they see follow on. tripeaksRev 9 pays for runs of five and more, so a good player there looks three cards on for one, not one.
 */
const HANDS: Record<Strength, { think: number; tap: number; careless: number; tries: number; look: number }> = {
  beginner: { think: 92, tap: 20, careless: 0.17, tries: 0, look: 1 },
  good: { think: 46, tap: 13, careless: 0.04, tries: 0, look: 3 },
  master: { think: 30, tap: 10, careless: 0.004, tries: 40, look: 1 },
};

export const player: Player = (puzzle, strength) => {
  const me = HANDS[strength];
  const game = gameOf(puzzle);
  let r = (puzzle.seed ^ 0x2545f491) >>> 0;
  const rnd = (): number => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  let due = 100;
  const { events } = driveEvents<TpState>(game, (s, t) => {
    if (t < due) return null;
    due = t + me.tap + Math.round(me.think * (0.7 + 0.6 * rnd()));
    const draw = s.stockPos < s.stock.length ? { k: TP_INPUT_TAP, a: TP_STOCK_PILE } : null;
    const act = draw && rnd() < me.careless ? draw : me.tries ? summitFeel(s, me.tries, (end) => tripeaksScore({ ...end, ended: end.clearedCount === 28 ? 1 : end.ended }), rnd, summitSeen(s)) : summitQuick(s, rnd, strength === "good", s.climb === undefined ? 1 : me.look);
    return act ? { ...act, b: 0, c: 0, d: 0 } : null;
  }, game.init(puzzle.seed));
  return play(puzzle, { events });
};
