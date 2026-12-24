/** Layout probe for the Pattern part A looks: prints the boxes of selectors on a live round. A tool, not a check. */
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../theme-screens";
import { openLook } from "./pattern-a-open";
const [url, game, level, size, scene, ...sel] = process.argv.slice(2);
const [w, h] = size!.split("x").map(Number) as [number, number];
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))! });
const { page, close, look } = await openLook(browser, url!, game!, level!, w, h);
if (scene !== "start") await look(scene as "mid");
console.log(
  JSON.stringify(
    await page.evaluate((ss) => ss.map((s) => [s, Array.from(document.querySelectorAll(s)).slice(0, 6).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(" "); })]), sel),
    null,
    1,
  ),
);
await close();
await browser.close();
process.exit(0);
