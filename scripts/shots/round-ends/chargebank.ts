/** Charge & Bank's pictures by real play (recipe.ts): the steady player's run for the win, the weak bot's for the loss. */
import { bot2Run, steadyRun } from "../../chargebank2-lib";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const charge = async ({ page, wait }: DriverCtx) => {
  const pad = page.getByRole("button", { name: /charge/i }).first();
  for (let i = 0; i < 12; i++) {
    await pad.dispatchEvent("pointerdown").catch(() => {});
    await wait(420);
  }
};

export default {
  easy: { level: "easy", play: charge },
  expert: { level: "expert", play: charge },
  win: { audit: (p) => ({ events: steadyRun(p.seed as number, "normal").events }) },
  "loss-wiped": { audit: (p) => ({ events: bot2Run(p.seed as number, "normal", "weak").events }) },
} satisfies Recipes;
