/**
 * Coral Pop's round intro still (public/intro/bubble-v17.webp, 2 Jan 2027): a frame of the staged demo's own run, its third
 * shot aimed off the wall at two greens, with the Mine and the Torpedo already in their seats.
 *
 *   bun scripts/shots/coral-intro-still.ts [--tick=n]
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

import staged from "../fixtures/staged-demos/bubble.json";
import { startSafeAreaServer } from "../safe-area-server";

const tick = Number(process.argv.find((a) => a.startsWith("--tick="))?.slice(7) ?? 555);
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-coral-still", buildId: "coral-still" });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 760 } });
  await page.goto(`${server.origin}/robots.txt`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  // (Strings, so nothing in the page is bundled from here.)
  const image = (await page.evaluate(`(async () => {
    const { ARCADE_REVEAL_RENDERERS, revealWorldH } = await import("/src/lib/arcade/revealRenderers.ts");
    const { runAtTick } = await import("/src/lib/arcade/introDemo.ts");
    const puzzle = ${JSON.stringify(staged.puzzle)}, run = ${JSON.stringify(staged.log.runs[0])}, r = ARCADE_REVEAL_RENDERERS.bubble;
    const c = document.createElement("canvas"), ctx = c.getContext("2d");
    c.width = 420;
    c.height = Math.round((c.width * revealWorldH(r, puzzle)) / r.worldW);
    // Drawn again until its art has loaded.
    for (let i = 0; i < 30; i++) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.scale(c.width / r.worldW, c.width / r.worldW);
      r.drawFinal(ctx, puzzle, runAtTick(run, ${tick}), "demo");
      await new Promise((done) => setTimeout(done, 100));
    }
    for (let q = 90; q >= 40; q -= 4) {
      const data = c.toDataURL("image/webp", q / 100).split(",")[1];
      if (data.length < 80000) return data;
    }
    throw Error("still too large");
  })()`)) as string;
  writeFileSync("public/intro/bubble-v17.webp", Buffer.from(image, "base64"));
  console.log(`public/intro/bubble-v17.webp: tick ${tick}`);
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
