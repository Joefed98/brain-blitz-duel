import { all, at, but, half, shikaku } from "./_logicC";
import type { Recipes } from "./recipe";

/** Boxes drawn corner to corner on a real deal; the loss leaves two boxes undrawn as the clock runs out. */
export default {
  easy: at("easy", shikaku, half),
  expert: at("expert", shikaku, half),
  win: at("easy", shikaku, all),
  "loss-clock": at("easy", shikaku, but(2)),
} satisfies Recipes;
