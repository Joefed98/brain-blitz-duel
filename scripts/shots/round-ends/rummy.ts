/** Rummy Rush's ends by real play: the deal's own proof line, and the same line left before its last turns as the clock runs out. */
import { RUMMY_INPUT_DISCARD, RUMMY_INPUT_DRAW, RUMMY_REV_PAR, rummyGameAt } from "../../../src/lib/arcade/cards/rummy";
import { rummySolutionsV2 } from "../../rummy-kits";
import { CARD_DRIVERS } from "../drivers/cards";
import { dealOf, midPlay, played } from "./cardsPlay";
import type { Recipe, Recipes } from "./recipe";

const turns =
  (left: number): Recipe["audit"] =>
  (puzzle) => {
    const { seed, level } = dealOf(puzzle);
    const own = level ?? "normal";
    const { deal } = rummyGameAt(own, RUMMY_REV_PAR).init(seed);
    const { line } = rummySolutionsV2(own)[deal]!;
    return played(line.slice(0, line.length - left).flatMap(([from, card]) => [{ k: RUMMY_INPUT_DRAW, a: from }, { k: RUMMY_INPUT_DISCARD, a: card }]), 45);
  };

export default {
  easy: midPlay("easy", CARD_DRIVERS.rummy!),
  expert: midPlay("expert", CARD_DRIVERS.rummy!),
  win: { audit: turns(0) },
  "loss-clock": { audit: turns(2) },
} satisfies Recipes;
