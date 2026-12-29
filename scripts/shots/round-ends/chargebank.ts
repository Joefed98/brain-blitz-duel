/** Charge & Bank's pictures by real play (recipe.ts): the steady player's run for the win, the weak bot's for the loss. */
import { bot2Run, steadyRun } from "../../chargebank2-lib";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** Charges, banks once, then charges again, so the picture is a run half way: a bank, a multiplier and the ring part lit. */
const charge = async ({ page, wait }: DriverCtx) => {
  const key = (name: RegExp) => page.getByRole("button", { name }).first();
  const press = async (name: RegExp, times: number) => {
    for (let i = 0; i < times; i++) {
      await key(name).dispatchEvent("pointerdown").catch(() => {});
      await wait(300);
    }
  };
  await press(/charge/i, 5);
  await press(/bank/i, 1);
  await press(/charge/i, 5);
};

export default {
  easy: { level: "easy", play: charge },
  expert: { level: "expert", play: charge },
  win: { audit: (p) => ({ events: steadyRun(p.seed as number, "normal").events }) },
  "loss-wiped": { audit: (p) => ({ events: bot2Run(p.seed as number, "normal", "weak").events }) },
} satisfies Recipes;
