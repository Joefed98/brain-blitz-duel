/**
 * The signed looks' own finishes, won and lost for real (25 Dec 2026, display only).
 *
 * Kakuro, Pyramid, Exact, Lookout and Ascend draw their signed win and loss themselves, from the real end of the round
 * (lib/roundEnd/moment.ts), so puzzle-frame-check's shared light on the board's edge is not on their screens and its test hook
 * draws nothing. Each is played here instead, in practice at 390×844 on one fixed deal: solved by its own driver for the win,
 * left part-way to the clock for the loss, and solved again with prefers-reduced-motion. It fails if
 *  - the finish does not change the picture (the mean change a channel in its first second, against the last frame of play);
 *  - the performance box is over it within that second, or has not come within BOX_MS;
 *  - the frame's shared light shows on the screen over the game's own finish;
 *  - the box says the other result, or the win and the loss look alike.
 *
 *   bun scripts/signed-finish-check.ts [game ids…] [--part=k/n] [--shots=<dir>]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { checkLookoutSpacing, LOOKOUT_SPACE } from "../src/lib/duel/wordPlay/lookout";
import { checkWordSearchPath, wsRowsOf } from "../src/lib/duel/wordSearch";
import { startSafeAreaServer } from "./safe-area-server";
import type { FullPuzzle } from "./shots/driver";
import { SPEED_DRIVERS } from "./shots/drivers/speed";
import { LOOK_DRIVERS } from "./shots/number-looks/drivers";
import { SIGNED_FINISH } from "./signed-finish";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "./theme-screens";

/** How much a finish must change the screen in its first second (mean change a channel, 0–255); a still board reads 0. */
const MOVED = 1;
/** The longest the performance box may take to arrive (ms): the finish (at most 4 s) and the box's own entry. */
const BOX_MS = 6_000;
const W = 390, H = 844;

type Kind = "win" | "loss";
type Ctx = { page: Page; puzzle: FullPuzzle; wait: (ms: number) => Promise<void> };

/** Lookout's words dragged out one by one; the win then reads the message (the round-ends recipe). */
async function lookout(ctx: Ctx, kind: Kind): Promise<void> {
  const { page, puzzle, wait } = ctx;
  const words = puzzle.placements as { cells: number[] }[];
  // The page's stand-in for the server answers a dragged word and the message with practice's own two checks (practiceCheckWordFn).
  await page.exposeFunction("__lookoutCheck", (d: { word: string; found: string[]; path: number[] }) =>
    d.word === LOOKOUT_SPACE ? checkLookoutSpacing(puzzle, d.found, d.path) : checkWordSearchPath(puzzle.placements, puzzle.size, d.path, d.found, puzzle.bonus, wsRowsOf(puzzle)),
  );
  await page.evaluate(() => {
    type Call = (module: string, name: string) => (...args: { data: unknown }[]) => Promise<unknown>;
    const w = window as unknown as { __harness: { call: Call }; __lookoutCheck: (d: unknown) => Promise<unknown> };
    const rest = w.__harness.call;
    w.__harness.call = (module, name) => (name === "practiceCheckWordFn" ? (a) => w.__lookoutCheck(a!.data) : rest(module, name));
  });
  const cells = page.locator('[data-look="lookout"] [data-ws-cell]');
  const at = async (i: number) => {
    const b = (await cells.nth(i).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2] as const;
  };
  for (const w of words.slice(0, kind === "win" ? -1 : 3)) {
    await page.mouse.move(...(await at(w.cells[0]!)));
    await page.mouse.down();
    await page.mouse.move(...(await at(w.cells.at(-1)!)), { steps: 12 });
    await page.mouse.up();
    await wait(700);
  }
  if (kind === "win") await (await import("./shots/round-ends/wordsearch")).default.win.play(ctx as never);
}
async function ascend(ctx: Ctx, kind: Kind): Promise<void> {
  await SPEED_DRIVERS["numhunt"]!.partial!(ctx as never);
  if (kind === "win") await SPEED_DRIVERS["numhunt"]!.solve!(ctx as never);
}
const play = (game: string, ctx: Ctx, kind: Kind): Promise<void> =>
  game === "wordsearch" ? lookout(ctx, kind) : game === "numhunt" ? ascend(ctx, kind) : LOOK_DRIVERS[game]!(ctx.page, ctx.puzzle as never, kind);

type Shot = Uint8ClampedArray;
async function screen(page: Page, name: string): Promise<Shot> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const png = await page.screenshot({ scale: "css" });
  if (SHOTS) writeFileSync(`${SHOTS}/${name}.png`, png);
  const img = await loadImage(png);
  const g = createCanvas(img.width, img.height).getContext("2d");
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height).data;
}
/** The mean change a channel between two pictures (0–255). */
const change = (a: Shot, b: Shot): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return sum / a.length;
};

const SHOTS = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
const games = (only.length ? only : Object.keys(SIGNED_FINISH)).filter((_, i) => !part || i % part[1]! === part[0]! - 1);
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const failures: string[] = [];
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-signed-finish", buildId: "signed-finish-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

/** One round of `game` played to its end; the picture a second into the finish. */
async function round(game: string, kind: Kind, still: boolean): Promise<Shot | null> {
  const where = `${game} ${kind}${still ? " (reduced motion)" : ""}`;
  const full = withSeededRandom(41, () => generatePuzzle(game as never)) as FullPuzzle;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
        await p.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 60_000 });
        await p.waitForTimeout(1500);
      },
    },
    { name: `${W}x${H}`, w: W, h: H, scale: 1 },
    async (ctx) => {
      // The loss runs its clock out: the page's clock can be moved on.
      if (kind === "loss") await ctx.clock.install();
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
        [game, game === "wordsearch" ? full : splitPuzzle(full).pub] as const,
      );
    },
  );
  try {
    if (still) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(async ([won, game]) => {
      const w = window as unknown as { __harness: { verdict: unknown }; __end?: number; __box?: number };
      const { roundEndNow: now } = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown };
      // What the page's stand-in for the server stores, as the real one would grade it.
      w.__harness.verdict = won ? { isCorrect: true, score: 190 } : { isCorrect: false, score: 80 };
      // When the round's end reached the game (moment.ts, the page's own copy), and when the box arrived.
      const watch = () => {
        if (now(game)) w.__end ??= performance.now();
        if (document.querySelector("[data-round-end-box]")) w.__box ??= performance.now();
        if (w.__box === undefined) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
      // The box is timed, not looked at: it stays off the pictures, so what moves in them is the game's own finish.
      document.head.appendChild(document.createElement("style")).textContent = "[data-round-end-box] { visibility: hidden !important; } [data-round-end-box] * { visibility: hidden !important; }";
    }, [kind === "win", game] as const);
    await play(game, { page, puzzle: full, wait: (ms) => page.waitForTimeout(ms) }, kind);
    if (kind === "loss") {
      // Moved on in big steps to its last seconds (the header's timer says them), then let run: a jump past the end would land after the finish.
      const left = () => page.evaluate(() => Number(/\d+/.exec(document.querySelector('.game-timer[role="timer"]')?.getAttribute("aria-label") ?? "")?.[0] ?? NaN));
      for (let i = 0, s = await left(); i < 60 && s > 4; i++, s = await left()) {
        await page.clock.fastForward(s > 14 ? 10_000 : s > 6 ? 2_000 : 500);
        await page.waitForTimeout(30);
      }
    }
    await page.waitForFunction(() => (window as unknown as { __end?: number }).__end !== undefined, undefined, { timeout: 20_000, polling: 50 });
    const first = await screen(page, `${where}-1`);
    await page.waitForTimeout(1000);
    const shared = await page.evaluate(sharedLight);
    const then = await screen(page, `${where}-2`);
    const at = await page
      .waitForFunction(() => (window as unknown as { __box?: number }).__box !== undefined, undefined, { timeout: BOX_MS, polling: 50 })
      .then(() => page.evaluate(() => { const w = window as unknown as { __end: number; __box: number }; return { ms: w.__box - w.__end, says: document.querySelector("[data-round-end-box]")?.getAttribute("data-outcome") ?? "nothing" }; }), () => null);
    const moved = change(first, then);
    console.log(`  ${where}: moves ${moved.toFixed(1)}; box ${at ? `${at.says} after ${(at.ms / 1000).toFixed(1)} s` : "never"}`);
    if (shared) failures.push(`${where}: the frame's shared light shows over the game's own finish`);
    if (!still && moved < MOVED) failures.push(`${where}: its finish changes the screen by only ${moved.toFixed(2)} (want ${MOVED}+)`);
    if (!at) failures.push(`${where}: no performance box ${BOX_MS / 1000} s after the end`);
    else {
      if (!still && at.ms < 1000) failures.push(`${where}: the performance box covers the finish after ${at.ms.toFixed(0)} ms (want 1000+)`);
      if (at.says !== kind) failures.push(`${where}: the box says ${at.says}`);
    }
    return then;
  } catch (e) {
    failures.push(`${where}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
    return null;
  } finally {
    await context.close();
  }
}
/** True where the frame's shared edge light is on top at the edge it is drawn on, so a player would see it. In the page. */
function sharedLight(): boolean {
  const el = document.querySelector<HTMLElement>("[data-board-finish-fx]");
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const old = el.style.pointerEvents;
  el.style.pointerEvents = "auto";
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + 2);
  el.style.pointerEvents = old;
  return top === el || el.contains(top);
}

try {
  for (const game of games) {
    const win = await round(game, "win", false);
    const loss = await round(game, "loss", false);
    if (win && loss && change(win, loss) < MOVED) failures.push(`${game}: the win and the loss look alike (${change(win, loss).toFixed(2)} apart, want ${MOVED}+)`);
    const calm = await round(game, "win", true);
    if (calm && loss && change(calm, loss) < MOVED) failures.push(`${game}: with reduced motion the win looks like the loss (${change(calm, loss).toFixed(2)} apart, want ${MOVED}+)`);
  }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  for (const f of failures) console.log(`  ${f}`);
  console.log(`FAIL: signed-finish-check: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(`PASS: signed-finish-check: ${games.length} games won and lost for real at ${W}×${H}: each draws its own finish for a second or more, then its box, and a loss never looks like a win`);
process.exit(0);
