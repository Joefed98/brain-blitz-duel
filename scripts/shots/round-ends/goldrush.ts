/** Gold Rush's pictures by real play: the 200 proof's mine, and the same dig stopped with a load still aboard. */
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import { goldrush2GameFor, GOLDRUSH_REV_DEEP } from "../../../src/lib/arcade/goldrush2";
import { goldrush2OracleRun } from "../../goldrush2-oracle";
import { kept, playedOut, press, stoppedAt } from "./play";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const mine = (seed: number) => goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_DEEP).events;
const game = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
const digs = async ({ page, wait }: DriverCtx) => {
  for (const [key, ms] of [["ArrowDown", 2600], ["ArrowRight", 700], ["ArrowDown", 2200]] as const) {
    await page.keyboard.down(key);
    await wait(ms);
    await page.keyboard.up(key);
  }
};

export default {
  easy: { level: "easy", play: digs },
  expert: { level: "expert", play: digs },
  win: { audit: kept(mine) },
  "loss-clock": {
    audit: kept((seed) => {
      const events = mine(seed);
      const stop = (until: number) => playedOut(game, seed, events, until, (_, t) => (t === until + 1 ? press(t, ARCADE_INPUT_BUTTON, 0) : null));
      return stoppedAt(3400, 60, stop, (s) => game.score(s) < 150 && s.load > 10);
    }),
  },
} satisfies Recipes;
