/** Free Cell's ends by real play: the deal's own par line for the win, two thirds of it for the time-out. */
import { FC_INPUT_MOVE } from "../../../src/lib/arcade/cards/freecell";
import { CARD_DRIVERS, freecellMoves } from "../drivers/cards";
import { dealOf, midPlay, played } from "./cardsPlay";
import type { Recipe, Recipes } from "./recipe";

const line =
  (share: number): Recipe["audit"] =>
  (puzzle) => {
    const moves = freecellMoves(dealOf(puzzle));
    return played(
      moves.slice(0, Math.floor(moves.length * share)).map(([a, b, c]) => ({ k: FC_INPUT_MOVE, a, b, c })),
      45,
    );
  };

export default {
  easy: midPlay("easy", CARD_DRIVERS.freecell!),
  expert: midPlay("expert", CARD_DRIVERS.freecell!),
  win: { audit: line(1) },
  "loss-clock": { audit: line(0.66) },
} satisfies Recipes;
