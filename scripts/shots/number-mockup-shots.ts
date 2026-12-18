/**
 * The signed-off Number gallery's frames (draft #717, docs/mockups/number-galleries/), for sheets that put each mockup
 * beside the build (Joe's rule of 14 Dec 2026: every game looks like its signed-off mockup). A tool, not a check.
 *
 *   git fetch origin claude/number-gallery-dec-2026
 *   git archive FETCH_HEAD docs/mockups/number-galleries | tar -x -C <dir>
 *   bun scripts/shots/number-mockup-shots.ts <dir>/docs/mockups/number-galleries <out dir>
 *   python3 -I scripts/shots/number-mockup-sheet.py <out dir> <after dir> <sheet dir>
 *
 * Each game is drawn from the round it is built from (README: Integer Pyramid round 5, Checkout round 3, the rest
 * round 2) at 375×667 and 390×844, 2×, frames <game>-<state>-<w>x<h>-mockup.png named as the build's frames are.
 */
import { existsSync, mkdirSync } from "node:fs";
import { CHROMIUM_PATHS } from "../theme-screens";

const [GALLERY, OUT] = process.argv.slice(2);
if (!GALLERY || !OUT) throw new Error("usage: number-mockup-shots.ts <gallery dir> <out dir>");
mkdirSync(OUT, { recursive: true });
/** The build's id, the gallery page and its states (the build's easy / expert are mid-play, as the gallery's). */
const PAGES: [string, string][] = [
  ["target", "round-2/exact.html"],
  ["numline", "round-2/ballpark.html"],
  ["numpyramid", "round-5/pyramid.html"],
  ["balance", "round-2/counterweight.html"],
  ["kakuro", "round-2/kakuro.html"],
  ["checkout", "round-3/checkout.html"],
];
const STATES = ["easy", "expert", "win", "loss"];
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
for (const [w, h] of [
  [375, 667],
  [390, 844],
] as const) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  for (const [game, file] of PAGES)
    for (const state of STATES) {
      // &t=9 freezes the finishes on their settled frame.
      await page.goto(`file://${GALLERY}/${file}?s=${state}&t=9`);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${game}-${state}-${w}x${h}-mockup.png` });
    }
  await context.close();
}
await browser.close();
console.log(`frames in ${OUT}`);
