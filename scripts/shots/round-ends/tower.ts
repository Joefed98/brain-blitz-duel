import { all, at, but, half, tower } from "./_logicC";
import type { Recipes } from "./recipe";

/** The shortest route by taps on the posts; the loss stops three moves short as the clock runs out. */
export default {
  easy: at("easy", tower, half),
  expert: at("expert", tower, half),
  win: at("easy", tower, all),
  "loss-clock": at("easy", tower, but(3)),
} satisfies Recipes;
