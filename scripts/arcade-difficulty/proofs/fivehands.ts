import { FH_REV_TIMED } from "../../../src/lib/arcade/cards/fiveHandsDraft";
import { FH_DRAFT_DECKS } from "../../../src/lib/duel/fiveHandsDraftDecks.server";
import { fhDraftEncode, fhDraftProofs } from "../../cards/fiveHandsDraftBots";
import { dealtWith, type Proof } from "../proof";

/** fiveHandsRev 5's decks and proving lines, a card every 0.4 s, on fiveHandsRev 6. */
export const proof: Proof = {
  type: "fivehands",
  field: "fiveHandsRev",
  rev: FH_REV_TIMED,
  before: 5,
  count: (level) => FH_DRAFT_DECKS[level].length,
  win: (level, n) => {
    const { seed, line } = fhDraftProofs(level)[n]!;
    return { puzzle: dealtWith("fivehands", level, { seed }), raw: fhDraftEncode(seed, level, line, 24, undefined, FH_REV_TIMED) };
  },
  holds: (level, p) => FH_DRAFT_DECKS[level].includes(p.seed),
};
