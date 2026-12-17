/** Verify Normal intro deals without replacing historical recordings. */
import assert from "node:assert/strict";
import { CARDS_DEMO_STAMPS, CARDS_DEMO_TABLE, cardsDemoPlays } from "../src/lib/duel/cardsDemoRules";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { exampleDeal } from "./cards-demos-record";

for (const type of ["freecell", "tripeaks", "mahjong"] as const) {
  const pub = splitPuzzle(exampleDeal(type)).pub;
  const { field } = CARDS_DEMO_STAMPS[type]!;
  const rev = CARDS_DEMO_TABLE[type]!;
  assert.equal(Reflect.get(pub, field), rev, type);
  assert(cardsDemoPlays(type, pub));
  assert(!cardsDemoPlays(type, { ...pub, [field]: undefined }));
  assert(!cardsDemoPlays(type, { ...pub, [field]: rev + 1 }));
  assert(!cardsDemoPlays(type, { ...pub, level: "hard" }));
  assert(!cardsDemoPlays(type, { ...pub, type: "other" }));
  console.log(type, rev, "Normal intro accepted, invalid stamps, levels and types rejected");
}
