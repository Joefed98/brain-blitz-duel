/** Blockzone's pictures by real play: the 200 proof's stack, one that is only ever dropped, and one left to the clock. */
import { BF_INPUT_DROP, BF_INPUT_MOVE, blockfallGameFor, BLOCKFALL_REV_CASCADE, type BfState } from "../../../src/lib/arcade/blockfall";
import { blockzone6OracleRun } from "../../blockzone6-oracle";
import { kept, playedOut, press, stoppedAt } from "./play";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const game = blockfallGameFor(BLOCKFALL_REV_CASCADE, "normal");
/** Straight down, every third piece moved aside: the middle fills to the top. */
export const heap = (s: BfState, t: number) => {
  if (s.chain) return null;
  return s.pieces % 3 === 0 && s.piece.x === 3 ? press(t, BF_INPUT_MOVE, s.pieces % 2 ? -3 : 3) : press(t, BF_INPUT_DROP, 0);
};
const drops = async ({ page, wait }: DriverCtx) => {
  for (let i = 0; i < 9; i++) {
    for (let n = 0; n < Math.abs((i % 5) - 2) + 1; n++) await page.keyboard.press(i % 5 < 2 ? "ArrowLeft" : "ArrowRight");
    await page.keyboard.press(" ");
    await wait(450);
  }
};

export default {
  easy: { level: "easy", play: drops },
  expert: { level: "expert", play: drops },
  win: { audit: kept((seed) => blockzone6OracleRun(seed, "normal").events) },
  "loss-clock": { audit: kept((seed) => {
      const { events } = blockzone6OracleRun(seed, "normal");
      return stoppedAt(3600, 60, (until) => playedOut(game, seed, events, until), (s) => s.ended !== 2 && game.score(s) < 150);
    }) },
  "loss-entry": { audit: kept((seed) => playedOut(game, seed, blockzone6OracleRun(seed, "normal").events, 1800, heap).events) },
} satisfies Recipes;
