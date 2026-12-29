/** Landing Lights for the compare tool: the deal's own planned run for the win, nobody at the desk for the loss. */
import { dealLanding } from "../../../src/lib/arcade/landingDeal";
import type { LandingPuzzleData } from "../../../src/lib/duel/landing";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const planned = (p: LandingPuzzleData) => ({ events: dealLanding(p.seed, p.level ?? "normal", p.landingRev).events.map((e) => ({ ...e, d: e.d ?? 0 })) });

const ended = (page: DriverCtx["page"]) =>
  page.evaluate(async () => ((await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown }).roundEndNow("landing") !== null);

/** Lets the run play out: the tool would jump the clock past its end. */
const toTheEnd = async ({ page }: DriverCtx) => {
  for (let i = 0; i < 900 && !(await ended(page)); i++) await page.clock.runFor(250);
};

export default { win: { audit: (p) => planned(p as LandingPuzzleData), play: toTheEnd }, "loss-collision": { audit: () => ({ events: [] }), play: toTheEnd } } satisfies Recipes;
