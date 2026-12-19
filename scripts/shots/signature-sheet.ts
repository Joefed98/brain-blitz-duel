/**
 * The signature-mechanics sheet (docs/mockups/signature-dec-2026/index.html; a tool, not a check): writes one PNG per
 * mechanic to screenshots/action-build-dec-2026/signature/.
 *
 *   bun scripts/shots/signature-sheet.ts
 */
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

const OUT = "screenshots/action-build-dec-2026/signature";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await browser.newPage({ viewport: { width: 1290, height: 900 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.log("pageerror", e.message));
await page.goto(`file://${resolve("docs/mockups/signature-dec-2026/index.html")}`);
await page.waitForSelector("body[data-ready]");
const names = ["intro", "orbit-energy", "iron-wall-armour", "tilt-plates"];
const sections = await page.$$("section");
for (let i = 1; i < sections.length; i++) {
  await sections[i]!.screenshot({ path: `${OUT}/${names[i]}.png` });
  console.log(`wrote ${OUT}/${names[i]}.png`);
}
await browser.close();
