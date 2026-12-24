/** Hover's pictures by real play: the 200 proof's race, and the same race with the taps stopped short of the line. */
import { hoverRaceGameFor } from "../../../src/lib/arcade/hoverRace";
import { hoverRaceOracleRun } from "../../hoverRace-oracle";
import { kept, playedOut, stoppedAt } from "./play";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const game = hoverRaceGameFor("normal");
const race = (seed: number) => hoverRaceOracleRun(seed, "normal")?.events ?? null;
const taps = async ({ page, wait }: DriverCtx) => {
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press("ArrowUp");
    await wait(330);
  }
};

export default {
  easy: { level: "easy", play: taps },
  expert: { level: "expert", play: taps },
  win: { audit: kept(race) },
  "loss-clock": { audit: kept((seed) => {
      const events = race(seed) ?? [];
      return stoppedAt(2600, 120, (until) => playedOut(game, seed, events, until), (s) => s.ended !== 1);
    }) },
} satisfies Recipes;
