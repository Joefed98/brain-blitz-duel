/**
 * fixes-look-g2g5 (look fixes G2 and G5, Dec 2026): pictures of the round intro, practice mode, at 320x568, 375x667 and
 * 390x844: the header's category line (Box Six, "Logic, Practice", Don’t Break the Chain's two-line name at 320, and the longest real line, "Attention, Practice", drawn by
 * swapping the text) and the score chips of the games with more than four parts (Iron Wall, Coral Pop, Orbit, Summit).
 * Run it on the branch (`--tag=after`) and in a worktree of the commit before (`--tag=before`).
 *
 *   bun scripts/shots/fixes-look-g2g5.ts --tag=after [--out=screenshots/fixes-dec-2026/look] [--only=g5]
 *   (--only=g5: just the score chips, of Orbit, Iron Wall and Strikeout, at all three sizes)
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { DEVICE_INIT } from "../device-emulation";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { bankedIntroExample } from "../../src/lib/duel/puzzleBank.server";
import { bundledIntroDemo } from "../../src/lib/duel/bundledDemos";
import { INTRO_EXAMPLE_SEED } from "../../src/lib/duel/puzzleDemo";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { CHROMIUM_PATHS, fixThemeClock } from "../theme-screens";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const tag = arg("tag") ?? "after";
const out = arg("out") ?? "screenshots/fixes-dec-2026/look";
mkdirSync(out, { recursive: true });
const SIZES = [
  { name: "320x568", w: 320, h: 568 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const only = arg("only");
const G5_GAMES = only === "g5" ? ["orbit", "bastion", "strikeout"] : ["bastion", "bubble", "orbit", "tripeaks"];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-g2g5-${tag}`, buildId: `fixes-look-g2g5-${tag}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const viewport of SIZES) {
    for (const type of [...(only === "g5" ? [] : ["sudoku", "chain"]), ...G5_GAMES] as PuzzleType[]) {
      if (!only && viewport.w !== 320 && type === "chain") continue;
      if (!only && viewport.w === 320 && type !== "sudoku" && type !== "chain" && type !== "bastion") continue;
      const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      await context.addInitScript(DEVICE_INIT);
      const example = bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type));
      const bundled = bundledIntroDemo(type);
      await context.addInitScript(
        (r) => {
          (window as unknown as { __harness: unknown }).__harness = r.harness;
          localStorage.setItem(r.key, "1");
        },
        {
          key: ONBOARDING_KEY,
          harness: {
            puzzles: { [type]: pub(withSeededRandom(41, () => generatePuzzle(type))) },
            verdict: { isCorrect: true, score: 150 },
            latencyMs: 50,
            submissions: [],
            verdictAt: null,
            room: null,
            search: { game: type },
            demos: bundled ? { [type]: bundled } : {},
            demoDelayMs: 200,
            example: pub(example),
          },
        },
      );
      const page = await context.newPage();
      try {
        await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
        await page.locator(".round-intro").waitFor({ timeout: 120_000 });
        await page.waitForTimeout(1500);
        if (type === "sudoku" || type === "chain") {
          await page.screenshot({ path: `${out}/g2-wordbreak-${type}-${tag}-${viewport.name}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 96 } });
          // The longest real line: "Attention," is the longest category word.
          await page.evaluate(() => {
            document.querySelector(".round-intro .game-frame-context-text")!.textContent = "Attention, Practice";
          });
          await page.setViewportSize({ width: viewport.w + 1, height: viewport.h });
          await page.setViewportSize({ width: viewport.w, height: viewport.h });
          await page.waitForTimeout(500);
          await page.screenshot({ path: `${out}/g2-wordbreak-${type}-attention-${tag}-${viewport.name}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 96 } });
        } else {
          await page.screenshot({ path: `${out}/g5-chips-${type}-${tag}-${viewport.name}.png` });
        }
        console.log(`${tag} ${type} ${viewport.name}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
