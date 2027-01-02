import { BASTION10_DEALS } from "../../../src/lib/duel/bastionDeal10.server";
import { VALLEY_LEVELS_V10 } from "../../../src/lib/arcade/bastionValley";
import { BASTION10_WITNESS } from "../../bastion-armour-deal";
import { readFeelWitness, unpackEvents } from "../../feel-deal-lib";
import { logOf } from "../bands";
import { dealtWith, type Proof } from "../proof";

/** The defences the deal was proved with, stored beside it in the deal's own order. */
const witness = readFeelWitness(BASTION10_WITNESS);

export const proof: Proof = {
  type: "bastion",
  field: "bastionRev",
  rev: 10,
  before: 9,
  count: (level) => BASTION10_DEALS[level].length,
  win: (level, n) => {
    const seed = BASTION10_DEALS[level][n]!;
    const puzzle = dealtWith("bastion", level, { seed });
    return { puzzle, raw: logOf(puzzle, { events: unpackEvents(witness[level].find((w) => w.seed === seed)!.log) }).raw };
  },
  holds: (level, p) => BASTION10_DEALS[level].includes(p.seed) && VALLEY_LEVELS_V10[level].waves.length === 5,
};
