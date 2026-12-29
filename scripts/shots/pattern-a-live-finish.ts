/**
 * One Pattern part A game's finish as a live round plays it today (the frame's board finish), for the looks build's
 * review (a tool, not a check): `bun scripts/shots/pattern-a-live-finish.ts <url> <game> <level> <out folder> [reduced]`.
 */
import { existsSync } from "node:fs";
import { chromium } from "playwright";

import { CHROMIUM_PATHS } from "../theme-screens";
import { openLook } from "./pattern-a-open";

const [url, game, level, out, reduced] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))! });
for (const [kind, scene] of [["win", "solved"], ["loss", "near"]] as const) {
  const { page, close, look, errors } = await openLook(browser, url!, game!, level!, 390, 844);
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await look(scene);
  const ms = await page.evaluate(([k, g]) => (window as unknown as { __duelzBoardFinish?: (k: string, g: string) => number }).__duelzBoardFinish?.(k!, g!), [kind, game!]);
  await page.waitForTimeout(reduced ? 200 : 1500);
  await page.screenshot({ path: `${out}/live-${game}-${kind}.png` });
  console.log(game, kind, "runs", ms, "ms", errors.length ? errors : "");
  await close();
}
await browser.close();
process.exit(0);
