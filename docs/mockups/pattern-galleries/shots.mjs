// Draws the Pattern gallery pictures: every game × Easy, Normal, Hard, Expert, Win, Loss at 375×667 and 390×844
// (device scale 2), plus the gallery overview. Fails on a page error, a network request leaving the page's own
// server, or a square under 44 px.
//   cd docs/mockups/pattern-galleries && python3 -m http.server 8123 --bind 127.0.0.1 &
//   node docs/mockups/pattern-galleries/shots.mjs [--url=http://127.0.0.1:8123] [--out=screenshots/pattern-galleries]
import { createRequire } from "node:module";
// require, not import: it finds a globally installed Playwright (NODE_PATH) as well as a local one.
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const URL0 = arg("url", "http://127.0.0.1:8123");
const OUT = arg("out", "screenshots/pattern-galleries");
const GAMES = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
const STATES = ["easy", "normal", "hard", "expert", "win", "loss"];
const SIZES = [[375, 667], [390, 844]];
// Where each finish is frozen for its picture (a fraction of the 4 s cycle).
const WIN_AT = { gridlock: 0.42, tessellate: 0.52, pipeline: 0.7, chroma: 0.6, skid: 0.62, heave: 0.5, lightbender: 0.62, topsy: 0.5 };

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const made = [];
for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") problems.push(`${w}×${h} console: ${m.text()}`); });
  page.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  for (const g of GAMES) {
    for (const s of STATES) {
      const at = s === "win" ? WIN_AT[g] : s === "loss" ? 0.5 : 0.3;
      await page.goto(`${URL0}/index.html?solo=1&game=${g}&state=${s}&freeze=${at}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      const cell = await page.$eval(".phone", (e) => Number(e.dataset.cell));
      if (cell < 44) problems.push(`${g} ${s} at ${w}×${h}: ${cell} px squares`);
      const file = `${OUT}/${g}-${s}-${w}x${h}.png`;
      await page.screenshot({ path: file });
      made.push(`${file} (${cell} px squares)`);
    }
  }
  await page.close();
}
const wide = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
await wide.goto(`${URL0}/index.html`);
await wide.evaluate(() => document.fonts.ready);
await wide.waitForTimeout(600);
await wide.evaluate(() => window.PG.freezeAt(0.55, document));
await wide.screenshot({ path: `${OUT}/gallery-overview.png`, fullPage: true });
made.push(`${OUT}/gallery-overview.png`);
await browser.close();
console.log(made.join("\n"));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
