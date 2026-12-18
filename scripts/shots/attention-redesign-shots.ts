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
// `--only=win|loss|levels` draws only those frames (a redraw of one moment).
const ONLY = opt("only");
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

/**
 * `--midplay`: a few moves into the round before the Easy / Expert frames, for the mockup sheets (the same moment as the
 * gallery's pictures): Double Take two (Expert three) differences found, Labyrinth ten steps along the route, Bomb
 * Defusal its first two steps, Matchmaker two (Expert six) pairs. Taps go through the stage like a player's.
 */
const MIDPLAY = args.includes("--midplay");
async function drive(page: Page, game: string, level: string, all = false): Promise<void> {
  const full = withSeededRandom(41, () => generatePuzzle(game as never, { level: level as never })) as unknown as Record<string, unknown>;
  const pause = (ms: number) => page.waitForTimeout(ms);
  if (game === "spotdiff") {
    const { PAINT_W, PAINT_PLAY_H, PAINT_Y0, PAINT_Y1, PAINT_CELL, PAINT_COLS } = await import("../../src/lib/duel/doubleTakePainted");
    for (const scene of all ? [0, 1] : [0]) {
    const diffs = ((full.differences ?? []) as { scene?: number; cells: number[] }[]).filter((d) => (d.scene ?? 0) === scene).slice(0, all ? 99 : level === "expert" ? 3 : 2);
    for (const d of diffs) {
      const xs = d.cells.map((c) => (c % PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
      const ys = d.cells.map((c) => Math.floor(c / PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
      const wx = xs.reduce((a, b) => a + b, 0) / xs.length;
      const wy = ys.reduce((a, b) => a + b, 0) / ys.length;
      const panel = page.locator('[data-game-stage] [data-dt-paint-panel=""]').first();
      const box = await panel.boundingBox({ timeout: 5000 });
      if (!box) return;
      const sc = box.width / PAINT_W;
      const visH = box.height / sc;
      const y0 = Math.max(PAINT_Y0, Math.min(PAINT_Y1 - visH, PAINT_PLAY_H / 2 - visH / 2));
      // the lower panel may be mirrored: tap the upper one (the same scene unmirrored)
      const top = page.locator('[data-game-stage] [data-dt-paint-panel=""]').first();
      await top.click({ position: { x: wx * sc, y: (wy - y0) * sc } });
      await pause(500);
    }
    if (all && scene === 0) {
      await page.getByRole("button", { name: /Next picture/ }).first().click();
      await pause(900);
    }
    }
    if (all) await page.getByRole("button", { name: /Done/ }).first().click({ timeout: 3000 }).catch(() => undefined);
  } else if (game === "maze") {
    const route = (full.solution ?? []) as number[];
    const cols = Number(full.cols ?? 0);
    for (let i = 1; i <= (all ? route.length - 2 : 10) && i < route.length; i++) {
      const a = route[i - 1]!;
      const b = route[i]!;
      const name = b === a + 1 ? "Right" : b === a - 1 ? "Left" : b === a + cols ? "Down" : "Up";
      // A shut gate refuses the step: press again until the moves figure counts it (the gates open within 2 s).
      const moves = () => page.evaluate(() => Number(document.querySelector("[data-figure-value]")?.textContent ?? "0"));
      const was = await moves();
      for (let tries = 0; tries < 16 && (await moves()) <= was; tries++) {
        await page.getByRole("button", { name, exact: true }).first().click();
        await pause(250);
      }
    }
    await pause(400);
  } else if (game === "bomb") {
    const seq = String(full.sequence ?? "").split(",").filter(Boolean).slice(0, all ? 99 : 2);
    for (const a of seq) {
      if (a.startsWith("w")) await page.locator(`[data-bomb-wire-row="${Number(a.slice(1)) + 1}"]`).first().click();
      else await page.locator(`[aria-label^="Button ${a.slice(1)},"]`).first().click();
      await pause(500);
    }
    if (all) await page.getByRole("button", { name: /Defuse/i }).first().click();
  } else if (game === "pairmatch") {
    const cards = (full.cards ?? []) as { shape: string; colour: string }[];
    const done = new Set<number>();
    let pairs = 0;
    for (let i = 0; i < cards.length && pairs < (all ? 99 : level === "expert" ? 6 : 2); i++) {
      if (done.has(i)) continue;
      const j = cards.findIndex((c, k) => k > i && !done.has(k) && c.shape === cards[i]!.shape && c.colour === cards[i]!.colour);
      if (j < 0) continue;
      done.add(i).add(j);
      await page.locator("[data-pair-card]").nth(i).click();
      await pause(250);
      await page.locator("[data-pair-card]").nth(j).click();
      await pause(700);
      pairs++;
    }
    // one card left face up, as the gallery's picture has
    const k = all ? -1 : cards.findIndex((_, i) => !done.has(i));
    if (k >= 0) await page.locator("[data-pair-card]").nth(k).click();
    await pause(500);
  }
}

for (const game of GAMES) {
  for (const level of ONLY && ONLY !== "levels" ? [] : LEVELS) {
    for (const [w, h] of SIZES) {
      try {
        const { page, close } = await open(game, level, w, h);
        if (MIDPLAY) await drive(page, game, level).catch((e) => console.log(`${game} ${level} drive: ${String((e as Error).message).split("\n")[0]}`));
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
    if (ONLY && ONLY !== kind) continue;
    try {
      const { page, close } = await open(game, "normal", w, h);
      if (MIDPLAY && kind === "win") {
        // The real win: the round solved through the stage, then its own finish once the verdict lands.
        // Matchmaker: the grade is held so the reveal waits, and the board stays solved, every card face up (the
        // gallery's moment); its own win then plays on it.
        if (game === "pairmatch") await page.evaluate(() => Object.assign((window as unknown as { __harness: object }).__harness, { latencyMs: 600_000 }));
        await drive(page, game, "normal", true);
        // Labyrinth stops one step short of the exit (a solve moves straight on to the reveal): its own win then traces
        // the trail to the exit.
        if (game === "maze" || game === "pairmatch")
          await page.evaluate((t) => (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish?.("win", t), game);
        await page.waitForTimeout(game === "spotdiff" ? 700 : game === "maze" ? 900 : game === "pairmatch" ? 900 : 1500);
        await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
        console.log(`${game} ${kind} ${w}x${h} (solved)`);
        await close();
        continue;
      }
      // --midplay: the loss a few moves in, as the gallery's (a route or finds on the board when the time runs out).
      if (MIDPLAY && kind === "loss") await drive(page, game, "normal", false);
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
