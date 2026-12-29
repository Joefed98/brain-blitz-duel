/**
 * The answer reveal of one Pattern part A game after a live practice round, for the looks build's review (a tool, not
 * a check): the round's clock is run out from the board the stage's dev hook sets, or the solved board is sent.
 *
 *   bun scripts/shots/pattern-a-reveal.ts <url> <game> <level> <WxH> <solved|near> <out.png> [view name]
 */
import { existsSync } from "node:fs";
import { chromium } from "playwright";

import { CHROMIUM_PATHS } from "../theme-screens";
import { openLook } from "./pattern-a-open";

const [url, game, level, size, scene, out, view] = process.argv.slice(2);
const [w, h] = size!.split("x").map(Number) as [number, number];
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))! });
const { page, close, look, errors } = await openLook(browser, url!, game!, level!, w, h);
await look(scene as "near");
// The buzzer: the page's clock jumps past the round's end.
await page.evaluate(() => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + 200_000;
});
await page.waitForTimeout(6000);
if (view) await page.getByText(view, { exact: true }).first().click({ timeout: 2000 }).catch(() => console.log("no such view"));
await page.waitForTimeout(500);
await page.screenshot({ path: out! });
if (errors.length) console.log(errors);
await close();
await browser.close();
process.exit(0);
