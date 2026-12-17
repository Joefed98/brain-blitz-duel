/**
 * Word galleries (mockups only): deals each Word game at Easy, Normal and Expert from fixed seeds through the real
 * generator, and writes the boards the mockups draw (docs/mockups/word-galleries/assets/boards.js). A design tool.
 *
 *   bun docs/mockups/word-galleries/tools/deal-boards.ts
 */
import { writeFileSync } from "node:fs";
import { generatePuzzle } from "../../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../../src/lib/duel/random";

const GAMES = ["letterwheel", "strikeout", "swapword", "wordhunt", "wordsmith", "wordslide", "wordsearch", "tilegrid"] as const;
const LEVELS = ["easy", "normal", "expert"] as const;
const out: Record<string, Record<string, unknown>> = {};
for (const g of GAMES) {
  out[g] = {};
  for (const l of LEVELS) {
    try {
      out[g]![l] = withSeededRandom(41, () => generatePuzzle(g as never, { bankSeed: 41, roomSeed: "word-gallery", level: l } as never));
    } catch (e) {
      out[g]![l] = { error: String((e as Error).message) };
    }
  }
}
writeFileSync(
  new URL("../assets/boards.js", import.meta.url),
  "/* Real deals (generatePuzzle, seed 41, room seed word-gallery), written by tools/deal-boards.ts. */\nwindow.BOARDS = " +
    JSON.stringify(out) +
    ";\n",
);
console.log("ok", Object.keys(out).map((g) => g + ":" + Object.keys(out[g]!).join("/")).join(" "));
