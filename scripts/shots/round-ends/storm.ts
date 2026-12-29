/** The Storm's pictures by real play (recipe.ts): the oracle's run for the win, a still spark for the loss. */
import { stormOracleRun } from "../../storm-oracle";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** Round and round under a finger: a spark that keeps moving lives long enough for its picture. */
const circle = async ({ page, wait }: DriverCtx) => {
  const box = (await page.locator("[data-arcade-arena] canvas, [data-arcade-play] canvas").first().boundingBox())!;
  const at = (i: number) => [box.x + box.width * (0.5 + 0.26 * Math.sin(i * 0.5)), box.y + box.height * (0.62 - 0.18 * Math.cos(i * 0.5))] as const;
  await page.mouse.move(...at(0));
  await page.mouse.down();
  for (let i = 1; i <= 14; i++) {
    await page.mouse.move(...at(i));
    await wait(60);
  }
};

export default {
  easy: { level: "easy", play: circle },
  expert: { level: "expert", play: circle },
  win: { audit: (p) => ({ events: stormOracleRun(p.seed as number, "normal", 2).events }) },
  "loss-struck": { audit: () => ({ events: [] }) },
} satisfies Recipes;
