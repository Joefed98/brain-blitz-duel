import { ONEBOLT3_DEALS } from "../../../src/lib/duel/oneboltDeal3.server";
import { readFeelWitness, unpackEvents } from "../../feel-deal-lib";
import { ONEBOLT3_WITNESS } from "../../onebolt3-deal";
import { onebolt2RunOf } from "../../onebolt2-lib";
import { dealtWith, type Proof } from "../proof";

const rows = readFeelWitness(ONEBOLT3_WITNESS);
export const proof: Proof = {
  type: "onebolt",
  field: "boltRev",
  rev: 3,
  before: 2,
  count: (level) => ONEBOLT3_DEALS[level].length,
  win: (level, n) => {
    const seed = ONEBOLT3_DEALS[level][n]!;
    const row = rows[level].find((r) => r.seed === seed)!;
    return { puzzle: dealtWith("onebolt", level, { seed }), raw: onebolt2RunOf(seed, level, unpackEvents(row.log), 3).raw };
  },
  holds: (level, p) => ONEBOLT3_DEALS[level].includes(p.seed),
};
