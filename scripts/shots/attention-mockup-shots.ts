/**
 * The Attention gallery's mockups (#719, docs/mockups/attention-galleries on claude/attention-gallery-dec-2026), drawn
 * for the mockup sheets (scripts/shots/attention-mockup-sheet.py) at 390×844 and 375×667, 2×: each game's Easy and
 * Expert a few moves in (the pages' `state=play`), the win and the loss. A tool, not a check.
 *
 *   git archive origin/claude/attention-gallery-dec-2026 docs/mockups/attention-galleries | tar -x -C <dir>
 *   bun scripts/shots/attention-mockup-shots.ts --mock=<dir>/docs/mockups/attention-galleries --out=<out dir>
 *
 * Frames are <out>/<game>-<moment>-<w>x<h>-mock.png.
 */
import { existsSync, mkdirSync } from "node:fs";
import { CHROMIUM_PATHS } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const MOCK = opt("mock");
const OUT = opt("out") ?? ".shots/attention-mockups";
if (!MOCK || !existsSync(MOCK)) throw new Error("--mock=<docs/mockups/attention-galleries from #719> is required");
mkdirSync(OUT, { recursive: true });

/** [game, moment, page, query, wait ms]: the latest round each game has (README "Round 3"; Matchmaker round 2). */
const JOBS: [string, string, string, string, number][] = [
  ["pairmatch", "easy", "matchmaker.html", "level=easy&state=play", 600],
  ["pairmatch", "expert", "matchmaker.html", "level=expert&state=play", 600],
  ["pairmatch", "win", "matchmaker.html", "level=normal&state=win", 900],
  ["pairmatch", "loss", "matchmaker.html", "level=normal&state=loss", 1200],
  ["maze", "easy", "labyrinth.html", "level=easy", 600],
  ["maze", "expert", "labyrinth.html", "level=expert", 600],
  ["maze", "gates", "labyrinth-gates.html", "demo=play", 600],
  ["maze", "win", "labyrinth.html", "level=normal&state=win", 1500],
  ["maze", "loss", "labyrinth.html", "level=normal&state=loss", 1500],
  ["spotdiff", "easy", "double-take.html", "scene=camp&state=play&level=easy", 600],
  ["spotdiff", "expert", "double-take.html", "scene=harbour&state=play&level=expert", 600],
  ["spotdiff", "win", "double-take.html", "scene=harbour&state=win&at=4300", 600],
  ["spotdiff", "loss", "double-take.html", "scene=market&state=loss", 1500],
  ["bomb", "easy", "bomb-defusal.html", "level=easy&state=play", 600],
  ["bomb", "expert", "bomb-defusal.html", "level=expert&state=play", 600],
  ["bomb", "win", "bomb-defusal.html", "level=normal&state=win", 1500],
  ["bomb", "loss", "bomb-defusal.html", "level=normal&state=loss", 1500],
];
const want = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
for (const [game, moment, page, query, wait] of JOBS) {
  if (want.length && !want.includes(game)) continue;
  for (const [w, h] of [
    [390, 844],
    [375, 667],
  ] as const) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(`file://${MOCK}/${page}?${query}`);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `${OUT}/${game}-${moment}-${w}x${h}-mock.png` });
    await ctx.close();
  }
  console.log(`${game} ${moment}`);
}
await browser.close();
