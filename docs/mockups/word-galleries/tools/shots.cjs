/**
 * Word galleries (mockups only): screenshots every new-layout frame a page lists (window.__frames) at its real size,
 * device scale 2, into screenshots/word-galleries/<page>/<id>.png, and turns today's captures into the pages' webp
 * copies (assets/today/). A design tool.
 *
 *   node docs/mockups/word-galleries/tools/shots.cjs <page.html…>
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const dir = path.resolve(__dirname, "..");
const repo = path.resolve(dir, "../../..");
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7);
const pages = process.argv.slice(2).filter((a) => !a.startsWith("--"));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium" });
  for (const pg of pages) {
    const name = path.basename(pg, ".html");
    // Round 2's pages (r2-<game>.html) shoot into screenshots/word-galleries/round-2/<game>/.
    const out = name.startsWith("final-") ? path.join(repo, "screenshots/word-galleries/final", name.slice(6)) : name.startsWith("r3-") ? path.join(repo, "screenshots/word-galleries/round-3", name.slice(3)) : name.startsWith("r2-") ? path.join(repo, "screenshots/word-galleries/round-2", name.slice(3)) : path.join(repo, "screenshots/word-galleries", name);
    fs.mkdirSync(out, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 860, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("pageerror", name, e.message));
    await page.goto("file://" + path.join(dir, pg));
    await page.waitForTimeout(300);
    const frames = await page.evaluate(() => window.__frames || []);
    await ctx.close();
    for (const f of frames.filter((f) => !only || new RegExp(only).test(f.id))) {
      const c = await browser.newContext({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 2 });
      const p = await c.newPage();
      p.on("pageerror", (e) => console.log("pageerror", f.id, e.message));
      await p.goto("file://" + path.join(dir, pg) + "?shot=" + encodeURIComponent(f.id));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250 + (f.wait || 0));
      await p.locator("#shot").screenshot({ path: path.join(out, f.id + ".png") });
      await c.close();
      console.log("shot", name, f.id);
    }
  }
  await browser.close();
})();
