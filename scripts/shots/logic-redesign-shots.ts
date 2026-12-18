/**
 * Review frames for the Logic redesign (Dec 2026), from the puzzle frame's tool: each Logic game at Easy and Expert at
 * 375×667 and 390×844, and the win and the loss on the board at both sizes. The same deal (seed 41 at the level) in any
 * tree, so the base in a worktree draws TODAY and the branch AFTER:
 *
 *   bun scripts/shots/logic-redesign-shots.ts --out=<dir> --tag=today|after [games…]
 *   python3 -I scripts/shots/logic-redesign-sheet.py <today dir> <after dir> <out dir> [games…]
 *
 * A stage may register `window.__duelzSolveForShots` (development only) to put its own deal's answer on the board
 * before the win is played, so the win frame shows a finished board. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/puzzle-frame";
const TAG = opt("tag") ?? "after";
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named.length
  ? named
  : ["shikaku", "flood", "nonogram", "lightup", "tents", "bridges", "fences", "fillomino", "trail", "tubes", "safe", "minesweeper", "tower", "sudoku"];
const LEVELS = (args.find((a) => a.startsWith("--levels="))?.slice(9).split(",") ?? ["easy", "normal", "expert"]) as string[];
const FINISHES = !args.includes("--no-finish");
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-logic-shots-${opt("cache") ?? TAG}`, buildId: `logic-shots-${TAG}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
  const pub = splitPuzzle(withSeededRandom(41, () => generatePuzzle(game as never, { level: level as never }))).pub;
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
  return { page, close: () => context.close() };
}

for (const game of GAMES) {
  for (const level of LEVELS) {
    for (const [w, h] of SIZES) {
      try {
        const { page, close } = await open(game, level, w, h);
        await page.screenshot({ path: `${OUT}/${game}-${level}-${w}x${h}-${TAG}.png` });
        await close();
        console.log(`${game} ${level} ${w}x${h}`);
      } catch (e) {
        console.log(`${game} ${level} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
  if (!FINISHES) continue;
  // The finishes, on a Normal deal at both sizes: the win once its pulse is under way, the loss once it has pulsed.
  for (const [kind, at, w, h] of [
    ["win", 900, 375, 667],
    ["win", 900, 390, 844],
    ["loss", 1200, 375, 667],
    ["loss", 1200, 390, 844],
  ] as const) {
    try {
      const { page, close } = await open(game, "normal", w, h);
      const ms = await page.evaluate(async ([k, t]) => {
        const solve = (window as unknown as { __duelzSolveForShots?: () => void | Promise<void> }).__duelzSolveForShots;
        if (k === "win" && solve) {
          await solve();
          await new Promise((r) => setTimeout(r, 400));
        }
        const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
        return play ? play(k as string, t as string) : -1;
      }, [kind, game] as const);
      if (ms >= 0) {
        await page.waitForTimeout(at);
        await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
        console.log(`${game} ${kind} ${w}x${h}`);
      }
      await close();
    } catch (e) {
      console.log(`${game} ${kind}: ${String((e as Error).message).split("\n")[0]}`);
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
