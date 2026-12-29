/**
 * The four Word looks' finishes in the real app and in real time (the December looks build, Word part B), a tool: each round
 * is played through Practice with its recipe (round-ends/<id>.ts) to its real end, then photographed as the finish, the
 * performance box and the answer reveal run. signed-compare.ts steps a fake clock, which CSS motion does not follow, so its
 * half-way frames and boxes are not these games' own timing.
 *
 *   bun scripts/shots/looks-word-b-live.ts <type>:<win|loss-clock|loss-stuck>[,...] [--size=390x844] --out=<dir> [--url=<dev server>]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import type { PuzzleType } from "../../src/lib/duel/types";
import { newRun, ready, startServer } from "./capture";
import { exampleFor } from "./examples";
import type { Recipe, Recipes } from "./round-ends/recipe";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const jobs = process.argv[2]!.split(",");
const size = arg("size", "390x844").split("x").map(Number) as [number, number];
const OUT = arg("out", "screenshots/looks-word-b-live");
mkdirSync(OUT, { recursive: true });
const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
try {
  await (await newRun(browser, origin, "wordsearch", size, {})).close();
  for (const job of jobs) {
    const [id, shot] = job.split(":") as [PuzzleType, string];
    const recipe = ((await import(`./round-ends/${id}.ts`)) as { default: Recipes }).default[shot as keyof Recipes] as Recipe;
    const puzzle = exampleFor(id);
    const run = await newRun(browser, origin, id, size, { clock: true, level: recipe.level ?? null, seed: recipe.seed?.(puzzle) });
    const { page } = run;
    try {
      await ready(run);
      page.setDefaultTimeout(8000);
      await recipe.play?.({ page, puzzle, wait: (ms) => page.waitForTimeout(ms) });
      const now = () =>
        page.evaluate(async (type) => {
          const m = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts")) as typeof import("../../src/lib/roundEnd/moment");
          const at = m.roundEndNow(type);
          return at ? { phase: at.phase, age: performance.now() - at.startedAt, outcome: at.outcome } : null;
        }, id);
      const shoot = (name: string) => page.screenshot({ path: `${OUT}/${id}-${shot}-${size.join("x")}-${name}.png` });
      let end = await now();
      if (shot === "loss-clock") for (let k = 0; k < 200 && !end; k++, end = await now()) await page.clock.runFor(1000);
      for (let k = 0; k < 600 && !end; k++, end = await now()) await page.waitForTimeout(30);
      for (const at of [300, 1000, 1800, 3300]) {
        const c = await now();
        if (c?.phase === "finish" && c.age < at) await page.waitForTimeout(at - c.age);
        await shoot(`finish-${at}`);
      }
      const box = page.locator("[data-round-end-box]");
      await box.waitFor();
      const from = Date.now();
      for (const at of [300, 900, 2400]) {
        await page.waitForTimeout(Math.max(0, at - (Date.now() - from)));
        await shoot(`box-${at}`);
      }
      const words = (await box.innerText()).replace(/\s*\n\s*/g, " | ");
      await box.getByRole("button").click();
      await page.waitForTimeout(1500);
      await shoot("reveal");
      console.log(`${job}: ${JSON.stringify(end?.outcome)}; box: ${words}; cues: ${run.cues.filter((c) => /finish|\.box/.test(c)).join(", ")}; page errors: ${run.errors.length}`);
    } catch (error) {
      await page.screenshot({ path: `${OUT}/${id}-${shot}-failed.png` }).catch(() => {});
      console.log(`${job}: FAILED ${String(error).split("\n")[0]}`);
    } finally {
      await run.close();
    }
  }
} finally {
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
}
process.exit(0);
