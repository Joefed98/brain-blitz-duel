import { MOON12_DEALS } from "../../../src/lib/duel/moonDeal12.server";
import { readFeelWitness, unpackEvents } from "../../feel-deal-lib";
import { MOON12_WITNESS } from "../../moon-tall-deal";
import { logOf } from "../bands";
import { dealtWith, type Proof } from "../proof";

/** The climbs the deal was proved with, stored beside it in the deal's own order. */
const witness = readFeelWitness(MOON12_WITNESS);

export const proof: Proof = {
  type: "ricochet",
  field: "ricoRev",
  rev: 12,
  before: 11,
  count: (level) => MOON12_DEALS[level].length,
  win: (level, n) => {
    const seed = MOON12_DEALS[level][n]!;
    const puzzle = dealtWith("ricochet", level, { seed });
    return { puzzle, raw: logOf(puzzle, { events: unpackEvents(witness[level].find((w) => w.seed === seed)!.log) }).raw };
  },
  holds: (level, p) => MOON12_DEALS[level].includes(p.seed),
};
