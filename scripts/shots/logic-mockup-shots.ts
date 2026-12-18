/**
 * The signed-off Logic mockups (Joe's gallery, draft #721: round 3, which is round 2 with Lamplighter, Loopline,
 * Minefield, Shikaku and Mosaic changed) drawn as frames the review sheet can lay beside the build: each game's Easy,
 * Normal, Expert, win and loss at 375×667 and 390×844, at 2×, as `<game id>-<state>-<w>x<h>-mockup.png`.
 *
 *   git archive origin/claude/logic-gallery-dec-2026 docs/mockups/logic-galleries | tar -x -C <dir>
 *   bun scripts/shots/logic-mockup-shots.ts --gallery=<dir>/docs/mockups/logic-galleries --out=<dir> [game ids…]
 *   python3 -I scripts/shots/logic-mockup-sheet.py <mockup dir> <build dir> <out dir> [game ids…]
 *
 * The build's frames come from logic-redesign-shots.ts (`--tag=after`). A tool, not a check.
 */
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import type { Browser } from "playwright";

import { CHROMIUM_PATHS } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GALLERY = resolve(opt("gallery") ?? "/home/user/logic-mockups/docs/mockups/logic-galleries");
const ROUND = opt("round") ?? "round-3";
const OUT = opt("out") ?? ".shots/logic-mockup";
mkdirSync(OUT, { recursive: true });

/** Game id → the gallery's page name. */
export const MOCKUP_PAGE: Record<string, string> = {
  shikaku: "shikaku",
  flood: "flood",
  nonogram: "mosaic",
  lightup: "lamplighter",
  tents: "tents",
  bridges: "islandlink",
  fences: "loopline",
  fillomino: "regions",
  trail: "trail",
  tubes: "polypotions",
  safe: "safecracker",
  minesweeper: "minefield",
  tower: "hanoi",
  sudoku: "boxsix",
};
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named.length ? named : Object.keys(MOCKUP_PAGE);
const STATES = ["easy", "normal", "expert", "win", "loss"];
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];

const TYPES: Record<string, string> = { ".html": "text/html", ".png": "image/png", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer((req, res) => {
  const p = join(GALLERY, decodeURIComponent((req.url ?? "/").split("?")[0]));
  if (!p.startsWith(GALLERY) || !existsSync(p)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
const address = server.address();
const ORIGIN = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
for (const [w, h] of SIZES) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  for (const game of GAMES) {
    const name = MOCKUP_PAGE[game];
    if (!name) {
      console.log(`${game}: no mockup page`);
      continue;
    }
    for (const state of STATES) {
      try {
        await page.goto(`${ORIGIN}/${ROUND}/${name}.html?s=${state}`, { waitUntil: "load" });
        await page.waitForFunction(() => (window as unknown as { __mock?: { ready?: boolean } }).__mock?.ready, null, { timeout: 30_000 });
        await page.evaluate(() => document.fonts.ready);
        // The win and loss pages animate: the same moments the build's frames are taken at.
        await page.waitForTimeout(state === "win" ? 900 : state === "loss" ? 1200 : 200);
        await page.screenshot({ path: `${OUT}/${game}-${state}-${w}x${h}-mockup.png` });
        console.log(`${game} ${state} ${w}x${h}`);
      } catch (e) {
        console.log(`${game} ${state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
  await context.close();
}
await browser.close();
server.close();
process.exit(0);
