/**
 * Recheck the Play gate with the two bundles interleaved. Generate the previous
 * deal in the original checkout with --deal=<path>, never with the new generator.
 * Then --deal=<path> --before=<old bundle> --after=<new bundle>.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { serveHarness } from "../../harness-bundle";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../../../src/lib/duel/types";
import { openPractice, play } from "./opening";

const args = process.argv.slice(2);
const game = args[0] as PuzzleType;
const option = (k: string) => args.find((a) => a.startsWith("--" + k + "="))?.slice(k.length + 3);
const file = option("deal")!;
const seed = 41030;
const full = withSeededRandom(seed, () => generatePuzzle(game, { bankSeed: seed, level: "normal" }));
if (!option("before")) {
  writeFileSync(file, JSON.stringify(full), { flag: "wx" });
} else {
  const prev = JSON.parse(readFileSync(file, "utf8")) as PuzzleData;
  if (prev.type !== game) throw Error("Wrong original deal");
  const a = serveHarness(option("before")!),
    b = serveHarness(option("after")!);
  const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium" });
  const starts = { before: [] as number[], after: [] as number[] };
  try {
    for (const order of ["before", "after", "after", "before", "before", "after"] as const) {
      const prior = order === "before";
      const { page, context, errors } = await openPractice(
        browser,
        (prior ? a : b).originFor("paired"),
        game,
        "normal",
        390,
        844,
        seed,
        prior ? prev : full,
      );
      try {
        const ms = await play(page);
        if (errors.length) throw Error(errors.join("\n"));
        console.log(game, order, ms);
        starts[order].push(ms);
      } finally {
        await context.close();
      }
    }
    console.log(JSON.stringify(starts));
  } finally {
    await browser.close();
    a.stop();
    b.stop();
  }
}
