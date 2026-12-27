/** Tight Fit for the compare tool: every wall in its fewest turns for the win; four walls and then no more turns for the loss. */
import { tfWinEvents } from "../../../src/lib/arcade/tightfitDeal";
import type { TightFitPuzzleData } from "../../../src/lib/duel/tightfit";
import { tightFitLog } from "../../tightfit-run";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const ended = (page: DriverCtx["page"]) =>
  page.evaluate(async () => ((await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown }).roundEndNow("tightfit") !== null);
/** Lets the run play out: the tool would jump the clock past its end. */
const toTheEnd = async ({ page }: DriverCtx) => {
  for (let i = 0; i < 900 && !(await ended(page)); i++) await page.clock.runFor(250);
};
const log = (p: TightFitPuzzleData, walls = 99) => ({ events: tightFitLog(p, 12, (tick, i) => (i < walls ? tfWinEvents(p.walls, i, tick) : [])).map((e) => ({ ...e, d: e.d ?? 0 })) });

export default {
  win: { audit: (p) => log(p as TightFitPuzzleData), play: toTheEnd },
  "loss-crash": { audit: (p) => log(p as TightFitPuzzleData, 4), play: toTheEnd },
} satisfies Recipes;
