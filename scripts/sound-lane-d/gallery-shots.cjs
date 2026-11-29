// Usage: node gallery-shots.cjs <origin> <outdir> <tag>
const { chromium } = require(require("node:fs").existsSync(process.cwd() + "/node_modules/playwright") ? process.cwd() + "/node_modules/playwright" : "playwright");
const [origin, out, tag, group] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const [w, h] of [[375, 667], [390, 844]]) {
    for (const scheme of ["dark", "light"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" })); } catch {} });
      await page.goto(`${origin}/dev-design`, { waitUntil: "networkidle", timeout: 120000 });
      await page.evaluate((s) => document.documentElement.setAttribute("data-theme", s), scheme);
      const target = group ? page.locator(`[data-dev-sound-group="${group}"]`) : page.locator("[data-dev-sounds]");
      await target.scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
      // The section lists every game's sounds (30,000 px): the top is Lane D's groups, then the November sounds.
      const box = await target.boundingBox();
      await page.screenshot({ path: `${out}/sounds-gallery-${group ? group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" : ""}${w}x${h}-${scheme}-${tag}.png`, clip: { x: 0, y: box.y + (await page.evaluate(() => window.scrollY)), width: w, height: group ? Math.ceil(box.height) : Math.min(h, 1000) }, fullPage: true });
      await ctx.close();
    }
  }
  await browser.close();
})();
