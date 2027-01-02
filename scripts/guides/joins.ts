/**
 * How smooth the changes of step are: the longest gap between two drawn frames in the 900 ms round each, and how many frames
 * its dissolve had. A tool, not a check (the numbers are this machine's). `--slow=4`: with the processor slowed so many times.
 *   bun scripts/guides/joins.ts <type ...> [--slow=1]
 */
import { readFileSync } from "node:fs";
import type { PuzzleType } from "../../src/lib/duel/types";
import type { Guide } from "../../src/lib/guides/types";
import { openGuide, startPages } from "./page";

const types = process.argv.slice(2).filter((a) => !a.startsWith("--")) as PuzzleType[];
const slow = Number(process.argv.find((a) => a.startsWith("--slow="))?.slice(7) ?? 1);
const pages = await startPages("guides");
for (const type of types) {
  const guide = JSON.parse(readFileSync(`public/guides/${type}.json`, "utf8")) as Guide;
  const { page } = await openGuide(pages, guide, { size: [375, 667] });
  await page.locator("[data-guide='alone']").waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1500);
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: slow });
  const out: string[] = [];
  for (let i = 1; i < guide.steps.length; i++) {
    const got = await page.evaluate(async () => {
      const frames: number[] = [];
      let melt = 0;
      let begun = 0;
      const t0 = performance.now();
      document.querySelector<HTMLElement>('[aria-label="Next step"]')!.click();
      let last = performance.now();
      while (performance.now() - t0 < 900) {
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        frames.push(now - last);
        last = now;
        const ghost = document.querySelector("[data-guide-ghost]");
        const o = ghost ? Number(getComputedStyle(ghost).opacity) : 1;
        if (ghost && o < 1) {
          melt++;
          begun ||= now - t0;
        }
      }
      return { worst: Math.max(...frames), melt, begun };
    });
    out.push(`${i + 1}: gap ${Math.round(got.worst)} ms, melt ${got.melt} frames from ${Math.round(got.begun)}`);
    await page.waitForTimeout(500);
  }
  console.log(`${type} (x${slow} slower): ${out.join(" | ")}`);
  await page.context().close();
}
await pages.close();
process.exit(0);
