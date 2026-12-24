/** The Reactor's pictures by real play (recipe.ts): the proved run for the win, no hands on the keys for the meltdown. */
import { provedRun } from "../../reactor2-lib";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const hold = async ({ page, wait }: DriverCtx) => {
  await wait(3000);
  await page.keyboard.down("a");
  await wait(2500);
};

export default {
  easy: { level: "easy", play: hold },
  expert: { level: "expert", play: hold },
  win: { audit: (p) => ({ events: provedRun(p.seed as number, "normal").events }) },
  "loss-meltdown": { audit: () => ({ events: [] }) },
} satisfies Recipes;
