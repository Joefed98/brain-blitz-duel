/** Blockzone's pictures by real play: the 200 proof's stack, one that is only ever dropped, and one left to the clock. */
import { BF_INPUT_DROP, BF_INPUT_MOVE, blockfallGameFor, BLOCKFALL_REV_CASCADE, type BfState } from "../../../src/lib/arcade/blockfall";
import { blockzone6OracleRun } from "../../blockzone6-oracle";
import { kept, mid, playedOut, press, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const game = blockfallGameFor(BLOCKFALL_REV_CASCADE, "normal");
/** Straight down, every third piece moved aside: the middle fills to the top. */
export const heap = (s: BfState, t: number) => {
  if (s.chain) return null;
  return s.pieces % 3 === 0 && s.piece.x === 3 ? press(t, BF_INPUT_MOVE, s.pieces % 2 ? -3 : 3) : press(t, BF_INPUT_DROP, 0);
};
/** The signed moment: light running along the full rows. Easy's proof clears four at once, Expert's first is one row, as signed. */
const clearing = (level: "easy" | "expert", rows: number) =>
  mid<BfState>(
    () => blockfallGameFor(BLOCKFALL_REV_CASCADE, level),
    (seed) => blockzone6OracleRun(seed, level).events,
    (s) => (rows === 4 ? s.cleared.length === 4 : s.cleared.length <= 2 && s.cleared.length > 0 && s.board.filter(Boolean).length > 28) && s.tick === s.clearTick + 7,
  );

export default {
  easy: { level: "easy", play: clearing("easy", 4) },
  expert: { level: "expert", play: clearing("expert", 1) },
  win: { audit: kept((seed) => blockzone6OracleRun(seed, "normal").events) },
  "loss-clock": { audit: kept((seed) => {
      const { events } = blockzone6OracleRun(seed, "normal");
      return stoppedAt(3600, 60, (until) => playedOut(game, seed, events, until), (s) => s.ended !== 2 && game.score(s) < 150);
    }) },
  "loss-entry": { audit: kept((seed) => playedOut(game, seed, blockzone6OracleRun(seed, "normal").events, 1800, heap).events) },
} satisfies Recipes;
