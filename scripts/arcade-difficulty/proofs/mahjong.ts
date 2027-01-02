import { MAHJONG_INPUT_TAP, MAHJONG_REV_CLOCKS, mahjongTwoBuild } from "../../../src/lib/arcade/mahjong";
import { MAHJONG_TWO_DEALS } from "../../../src/lib/duel/mahjongTwoDeals.server";
import { MAHJONG_TWO_GAP } from "../../arcade-b/mahjong";
import { play } from "../bands";
import { dealtWith, type Proof } from "../proof";

/** mahjongRev 7's deals on rev 8's clocks: each one's own clearing order, a tap every 0.9 s (43.3 s). */
export const proof: Proof = {
  type: "mahjong",
  field: "mahjongRev",
  rev: MAHJONG_REV_CLOCKS,
  before: 7,
  count: (level) => MAHJONG_TWO_DEALS[level].length,
  win: (level, n) => {
    const seed = MAHJONG_TWO_DEALS[level][n]!;
    const puzzle = dealtWith("mahjong", level, { seed });
    const events = mahjongTwoBuild(seed, level).order.flat().map((a, i) => ({ t: 60 + i * MAHJONG_TWO_GAP, k: MAHJONG_INPUT_TAP, a, b: 0, c: 0, d: 0 }));
    return { puzzle, raw: play(puzzle, { events }).raw };
  },
  holds: (level, p) => MAHJONG_TWO_DEALS[level].includes(p.seed),
};
