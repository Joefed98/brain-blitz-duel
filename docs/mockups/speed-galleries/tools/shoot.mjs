// Speed galleries: draws every phone screen at 375x667 and 390x844 (@2x) into screenshots/speed-galleries/,
// and each gallery page (1440 wide, 1x) into screenshots/speed-galleries/gallery-<game>.png.
// Run from the repo root:  node docs/mockups/speed-galleries/tools/shoot.mjs [--round=2|3] [game ...]
// Round N (2, 3) reads assets/screens<N>.js and round-<N>/phones/, and writes to screenshots/speed-galleries/round-<N>/.
// Round 3 draws every screen at 390x844, and at 375x667 only the screens marked small.
// It also fails on any visible text under 10 px or any text that ends in "…".
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const roundArg = process.argv.find((a) => a.startsWith("--round="));
const round = roundArg ? Number(roundArg.slice(8)) : 1, round2 = round > 1;
const out = path.join(root, "screenshots/speed-galleries", round2 ? `round-${round}` : "");
fs.mkdirSync(out, { recursive: true });
const GAMES = round2
  ? new Function(fs.readFileSync(path.join(here, `../assets/screens${round}.js`), "utf8") + `; return GAMES${round};`)()
  : new Function(fs.readFileSync(path.join(here, "../assets/screens.js"), "utf8") + "; return GAMES;")();
const phones = path.join(here, "..", round2 ? `round-${round}/phones` : "phones");
const SCREENS = Object.fromEntries(Object.entries(GAMES).map(([k, v]) => [k, v.screens]));

const want = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = Object.keys(SCREENS).filter((g) => !want.length || want.includes(g));
const browser = await chromium.launch();
const problems = [];
for (const size of [[375, 667], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2 });
  for (const g of games) {
    for (const sc of SCREENS[g]) {
      // round 3 draws every screen at 390x844 and only the ones marked small at 375x667
      if (round >= 3 && size[0] === 375 && !sc.small) continue;
      const url = pathToFileURL(path.join(phones, `${g}.html`)).href + "?" + sc.q;
      await page.goto(url);
      await page.waitForSelector("body[data-ready]");
      const bad = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll("body *")) {
          const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
          if (!t) continue;
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          if (cs.visibility === "hidden" || r.width === 0) continue;
          if (parseFloat(cs.fontSize) < 10) out.push(`${t.slice(0, 20)}: ${cs.fontSize}`);
          if (t.includes("…") || t.includes("...")) out.push(`${t.slice(0, 20)}: ellipsis`);
          if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") out.push(`${t.slice(0, 20)}: cut`);
        }
        for (const el of document.querySelectorAll("svg text")) {
          const fs = parseFloat(el.getAttribute("font-size") || getComputedStyle(el).fontSize);
          const sc = el.getScreenCTM ? el.getScreenCTM().a : 1;
          if (fs * sc < 10) out.push(`svg ${el.textContent.slice(0, 12)}: ${(fs * sc).toFixed(1)}px`);
        }
        return out;
      });
      if (bad.length) problems.push(`${g} ${sc.q} ${size.join("x")}: ${bad.join("; ")}`);
      await page.screenshot({ path: path.join(out, `${g}-${sc.id}-${size[0]}x${size[1]}.png`) });
    }
  }
  await page.close();
}
const gp = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const g of round2 ? [] : games) {
  await gp.goto(pathToFileURL(path.join(here, "..", `${g}.html`)).href);
  await gp.waitForTimeout(500);
  const fullH = await gp.evaluate(() => document.documentElement.scrollHeight);
  await gp.setViewportSize({ width: 1440, height: fullH });
  await gp.waitForTimeout(2500);
  await gp.screenshot({ path: path.join(out, `gallery-${g}.png`) });
  await gp.setViewportSize({ width: 1440, height: 900 });
}
await browser.close();
if (problems.length) { console.log("PROBLEMS\n" + problems.join("\n")); process.exitCode = 1; }
else console.log("ok: " + games.join(", "));
