import { all, at, but, half, tents } from "./_logicC";
import type { Recipes } from "./recipe";

/** Tents pitched by a tap each on a real deal; the loss leaves two unpitched as the clock runs out. */
export default {
  easy: at("easy", tents, half),
  expert: at("expert", tents, half),
  win: at("easy", tents, all),
  "loss-clock": at("easy", tents, but(2)),
} satisfies Recipes;
