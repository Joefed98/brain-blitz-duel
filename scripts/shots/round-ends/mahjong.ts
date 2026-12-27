/** Mahjong Solitaire's ends by real play: the deal's own clearing order for the win, 19 pairs of it for the time-out. */
import { MAHJONG_INPUT_TAP, mahjongBridgeDeal, mahjongBridgeLevel } from "../../../src/lib/arcade/mahjong";
import { mahjongDriver } from "../drivers/cardsBoard";
import { dealOf, midPlay, played } from "./cardsPlay";
import type { Recipe, Recipes } from "./recipe";

const pairs =
  (count: number): Recipe["audit"] =>
  (puzzle) => {
    const { seed, level } = dealOf(puzzle);
    const { order } = mahjongBridgeDeal(puzzle.mahjongRev, seed, mahjongBridgeLevel(level));
    return played(order.slice(0, count).flatMap((pair) => pair.map((a) => ({ k: MAHJONG_INPUT_TAP, a }))), 24);
  };

export default {
  easy: midPlay("easy", mahjongDriver),
  expert: midPlay("expert", mahjongDriver),
  win: { audit: pairs(Infinity) },
  "loss-clock": { audit: pairs(19) },
} satisfies Recipes;
