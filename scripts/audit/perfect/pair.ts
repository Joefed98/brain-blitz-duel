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
const full = withSeededRandom(seed, () =>
  generatePuzzle(game, { bankSeed: seed, level: "normal" }),
);
if (!option("before")) {
  writeFileSync(file, JSON.stringify(full), { flag: "wx" });
} else {
  const prev = JSON.parse(readFileSync(file, "utf8")) as PuzzleData;
  if (prev.type !== game) throw Error("Wrong original deal");
  const a = serveHarness(option("before")!),
    b = serveHarness(option("after")!);
  const browser = await chromium.launch({
    executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium",
  });
  const starts = { before: [] as number[], after: [] as number[] };
  try {
    const sequence: ("before" | "after")[] = [
      "before",
      "after",
      "after",
      "before",
      "before",
      "after",
    ];
    if (args.includes("--reverse")) sequence.reverse();
    for (const order of sequence) {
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
        const steps = args.includes("--steps");
        if (steps)
          await page.evaluate(() => {
            type Sample = { intro?: number; stage?: number; go?: number; request?: number };
            const local = window as typeof window & {
              __harness: { call: (...args: unknown[]) => unknown; pressed: number; opened: number };
              timeline: Sample;
            };
            const h = local.__harness;
            const call = h.call;
            const marks: Sample = {};
            local.timeline = marks;
            const relative = () => Math.round(performance.now() - h.pressed);
            h.call = (...a: unknown[]) => {
              if (a[1] === "practiceGenerateFn") marks.request = relative();
              return call(...a);
            };
            const watch = new MutationObserver(() => {
              if (!h.pressed) return;
              if (!marks.intro && document.querySelector("[data-intro-header]"))
                marks.intro = relative();
              if (!marks.stage && document.querySelector("[data-game-stage]"))
                marks.stage = relative();
              if (h.opened) {
                marks.go = Math.round(h.opened - h.pressed);
                watch.disconnect();
              }
            });
            watch.observe(document.body, { childList: true, subtree: true });
          });
        const ms = await play(page);
        if (steps)
          console.log(
            "timeline",
            order,
            JSON.stringify(
              await page.evaluate(() => (window as typeof window & { timeline: object }).timeline),
            ),
          );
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
