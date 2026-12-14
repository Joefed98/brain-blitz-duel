/**
 * Review frames for the Attention redesign (14 Dec 2026), on puzzle-frame-shots.ts's method: each game at Easy and
 * Expert at 375×667 and 390×844, and its win and loss on the board at both sizes. The same deal (seed 41 at the level)
 * in any tree, so the base in a worktree draws TODAY and the branch AFTER:
 *
 *   bun scripts/shots/attention-redesign-shots.ts --out=<dir> --tag=today|after [--wait=<ms>] [--3d] [games…]
 *
 * `--3d` turns the games' 3D views on (the engine's check switch, `__DUELZ_3D__`) at the full tier, on SwiftShader.
 *   python3 -I scripts/shots/attention-redesign-sheet.py <today dir> <after dir> <out dir> [games…]
 *
 * Frames are <out>/<game>-<level>-<w>x<h>-<tag>.png and <game>-win-<w>x<h>-<tag>.png, <game>-loss-390x844-<tag>.png. A tool, not a check.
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
const THREE_D = args.includes("--3d");
const GAMES = named.length ? named : ["pairmatch", "maze", "spotdiff", "bomb"];
/** How long after the stage shows before the frame (Matchmaker's preview is 3 s). */
const WAIT = Number(opt("wait") ?? 3800);
const LEVELS = ["easy", "expert"] as const;
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-attn-shots-${TAG}`, buildId: `attn-shots-${TAG}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM, ...(THREE_D ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } : {}) });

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
        await p.waitForTimeout(WAIT);
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ([g, p, three]) => {
          if (three) Object.assign(window, { __DUELZ_3D__: [g], __DUELZ_3D_FULL__: true });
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
        [game, pub, THREE_D] as const,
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
  // The finishes, on a Normal deal: the win at 375×667 and 390×844 just after its pulse (the light crossing the board),
  // the loss at 390×844 once it has pulsed.
  for (const [kind, at, w, h] of [
    ["win", 520, 375, 667],
    ["win", 520, 390, 844],
    ["loss", 900, 375, 667],
    ["loss", 900, 390, 844],
  ] as const) {
    try {
      const { page, close } = await open(game, "normal", w, h);
      const ms = await page.evaluate(([k, t]) => {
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
