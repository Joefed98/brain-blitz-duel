/** One Match for the compare tool: the bomb that clears each board for the win, the worst one for the loss. */
import type { OneMatchPuzzleData } from "../../../src/lib/duel/onematch";
import { oneMatchLog, oneMatchWorst } from "../../onematch-run";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const ended = (page: DriverCtx["page"]) =>
  page.evaluate(async () => ((await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown }).roundEndNow("onematch") !== null);
/** Lets the run play out: the tool would jump the clock past its end. */
const toTheEnd = async ({ page }: DriverCtx) => {
  for (let i = 0; i < 900 && !(await ended(page)); i++) await page.clock.runFor(250);
};
const log = (p: OneMatchPuzzleData, ...rest: [number?, typeof oneMatchWorst?]) => ({ events: oneMatchLog(p, ...rest).map((e) => ({ ...e, d: e.d ?? 0 })) });

export default {
  win: { audit: (p) => log(p as OneMatchPuzzleData, 60), play: toTheEnd },
  "loss-short": { audit: (p) => log(p as OneMatchPuzzleData, 60, oneMatchWorst), play: toTheEnd },
} satisfies Recipes;
