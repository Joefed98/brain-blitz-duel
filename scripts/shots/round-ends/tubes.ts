import { all, at, but, half, tubes, tubesSpent } from "./_logicC";
import type { Recipes } from "./recipe";

/** Real pours; one loss stops two short as the clock runs out, the other spends every pour. */
export default {
  easy: at("easy", tubes, half),
  expert: at("expert", tubes, half),
  win: at("easy", tubes, all),
  "loss-clock": at("easy", tubes, but(2)),
  "loss-pours": { level: "easy", play: ({ page }) => tubesSpent(page) },
} satisfies Recipes;
