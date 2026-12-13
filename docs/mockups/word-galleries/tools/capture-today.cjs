/**
 * Word galleries (mockups only): today's live board for each Word game at Easy, Normal and Expert, at 375x667 and
 * 390x844, from a running `vite dev` (practice, the level chosen on the device as rooms deal it). A design tool.
 *
 *   node docs/mockups/word-galleries/tools/capture-today.cjs <origin> <outDir> [games…]
 */
const { chromium } = require("playwright");
const [origin = "http://127.0.0.1:5190", out = "screenshots/word-galleries/today", ...only] = process.argv.slice(2);
const GAMES = only.length ? only : ["letterwheel", "strikeout", "swapword", "wordhunt", "wordsmith", "wordslide", "wordsearch", "tilegrid"];
const LEVELS = ["easy", "normal", "expert"];
const SIZES = [[375, 667], [390, 844]];
require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium" });
  for (const game of GAMES)
    for (const [w, h] of SIZES)
      for (const level of LEVELS) {
        const file = `${out}/${game}-${level}-${w}x${h}.png`;
        if (require("fs").existsSync(file)) continue;
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
        await ctx.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: "${level}", games: { "${game}": "${level}" } })); localStorage.setItem("duelz-level-intro:v1", "seen"); } catch {}`);
        const page = await ctx.newPage();
        try {
          await page.goto(`${origin}/practice?game=${game}`, { waitUntil: "domcontentloaded", timeout: 180000 });
          const ready = page.getByRole("button", { name: /^Ready/ }).first();
          await ready.waitFor({ timeout: 180000 });
          await page.waitForTimeout(1200);
          await ready.click();
          await page.locator("[data-game-stage]").first().waitFor({ timeout: 60000 });
          await page.waitForTimeout(2200);
          await page.screenshot({ path: file });
          console.log("shot", file);
        } catch (e) {
          console.log("MISS", file, String(e.message).split("\n")[0]);
        } finally {
          await ctx.close();
        }
      }
  await browser.close();
})();
