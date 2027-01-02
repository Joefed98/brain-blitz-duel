/** Writes live Word Thief's word fingerprints (src/lib/live/games/thief/words.data.ts) from the solo game's own list. `--check`: only says whether they are up to date. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { thiefWords } from "../src/lib/duel/wordThief.server";
import { thiefPack } from "../src/lib/live/games/thief/words";

const FILE = join(import.meta.dir, "..", "src/lib/live/games/thief/words.data.ts");
export const thiefPrintsFile = (): string => `/** Made by scripts/live-thief-words.ts: a fingerprint of every word that counts in live Word Thief. Don't edit. */\nexport const THIEF_WORD_PRINTS =\n  "${thiefPack(thiefWords().map((x) => x.w))}";\n`;
export const thiefPrintsSaved = (): string => readFileSync(FILE, "utf8");
if (import.meta.main) {
  if (process.argv.includes("--check")) {
    const same = thiefPrintsSaved() === thiefPrintsFile();
    console.log(same ? "live-thief-words: up to date" : "live-thief-words: FAIL: run bun scripts/live-thief-words.ts");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(FILE, thiefPrintsFile());
}
