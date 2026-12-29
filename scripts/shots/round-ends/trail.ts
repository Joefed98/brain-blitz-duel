import { all, at, but, half, trail } from "./_logicC";
import type { Recipes } from "./recipe";

/** The path by a tap on each square in turn; the loss stops six squares short as the clock runs out. */
export default {
  easy: at("easy", trail, half),
  expert: at("expert", trail, half),
  win: at("easy", trail, all),
  "loss-clock": at("easy", trail, but(6)),
} satisfies Recipes;
