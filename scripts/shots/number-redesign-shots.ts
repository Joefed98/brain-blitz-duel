/**
 * Review frames for the Number redesign (14 Dec 2026): each game at Easy and Expert mid-play, and the win and the loss
 * on a Normal deal, at 375×667 and 390×844, the same deal (seed 41) in any tree, so the base in a worktree draws TODAY
 * and the branch AFTER:
 *
 *   bun scripts/shots/number-redesign-shots.ts --out=<dir> --tag=today|after [games…]
 *   python3 -I scripts/shots/number-redesign-sheet.py <today dir> <after dir> <out dir> [games…]
 *
 * Frames are <out>/<game>-<state>-<w>x<h>-<tag>.png (state easy, expert, win, loss). A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";
import { DRIVERS, type DriveKind } from "./number-redesign/drivers";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/number-redesign";
const TAG = opt("tag") ?? "after";
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named.length ? named : Object.keys(DRIVERS);
/** How long after the winning move each game's win is photographed (its finish is still on the board). */
const WIN_AT: Record<string, number> = { target: 650, numline: 520, numpyramid: 250, balance: 300, kakuro: 300, checkout: 300 };
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-number-shots-${TAG}`, buildId: `number-shots-${TAG}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; puzzle: PuzzleData; close: () => Promise<void> }> {
  const puzzle = withSeededRandom(41, () => generatePuzzle(game as never, level === "normal" ? {} : { level: level as never }));
  const pub = splitPuzzle(puzzle).pub;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
        await p.locator("[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 }).catch(() => undefined);
        await p.waitForTimeout(1800);
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ([g, p]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
            },
          });
        },
        [game, pub] as const,
      );
    },
  );
  return { page, puzzle, close: () => context.close() };
}

const finish = (page: Page, kind: string, game: string) =>
  page.evaluate(([k, t]) => {
    const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
    return play ? play(k as string, t as string) : -1;
  }, [kind, game] as const);

for (const game of GAMES) {
  const drive = DRIVERS[game];
  for (const [state, level, kind] of [
    ["easy", "easy", "mid"],
    ["expert", "expert", "mid"],
    ["win", "normal", "win"],
    ["loss", "normal", "loss"],
  ] as const) {
    for (const [w, h] of SIZES) {
      try {
        const { page, puzzle, close } = await open(game, level, w, h);
        if (drive) await drive(page, puzzle, kind as DriveKind);
        // The win plays from the practice verdict (the shared solve signal) and the reveal follows it, so the frame is
        // taken mid-finish; the loss is the buzzer's finish, played here as the buzzer plays it.
        if (kind === "win") await page.waitForTimeout(WIN_AT[game] ?? 650);
        else await page.waitForTimeout(400);
        if (kind === "loss") {
          await finish(page, kind, game);
          await page.waitForTimeout(1200);
        }
        if (process.env["SHOT_PROBE"]) console.log(await page.evaluate((q) => q.split(",").map((sel) => { const e = document.querySelector<HTMLElement>(sel); if (!e) return sel + " none"; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return `${sel} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.top)} bg=${cs.backgroundImage.slice(0, 40)} ${cs.backgroundColor} mw=${cs.maxWidth} mh=${cs.maxHeight}`; }).join("\n"), process.env["SHOT_PROBE"]));
        await page.screenshot({ path: `${OUT}/${game}-${state}-${w}x${h}-${TAG}.png` });
        await close();
        console.log(`${game} ${state} ${w}x${h}`);
      } catch (e) {
        console.log(`${game} ${state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
