/** Legacy rooms still use category lists. The lobby count must agree with the actual draw. */
import assert from "node:assert/strict";
import { challengeRoundChoices } from "../src/lib/duel/challenge";
import { readRoomSettings } from "../src/lib/duel/roomSettings";
import { categoryOrderFor, pickRoundOrder, roomRoundCount } from "../src/lib/duel/selection";
import type { PuzzleCategory } from "../src/lib/duel/types";

const categories: PuzzleCategory[] = ["attention"];
const expected = ["bomb", "maze", "pairmatch", "spotdiff"];
assert.equal(roomRoundCount(categories), 4);
assert.equal(readRoomSettings(categories).settings.rounds, 4);
assert.deepEqual(challengeRoundChoices(categories), [3, 4]);
for (let seed = 0; seed < 1000; seed++) {
  const draw = pickRoundOrder({ categories, seed });
  assert.deepEqual(categoryOrderFor(categories, seed), Array(4).fill("attention"));
  assert.deepEqual([...draw].sort(), expected);
  assert.deepEqual(pickRoundOrder({ categories, seed }), draw);
}
console.log("PASS 1,000 Attention-only legacy draws, lobby count and challenge choices");
