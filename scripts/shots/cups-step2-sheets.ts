/**
 * Step 2 of the second half (18 Dec 2026), a tool: the registered Three Cups stage, in the real puzzle frame on the
 * Practice route, beside its signed-off mockup (the Attention gallery, signed 14 Dec, draft PR 719's
 * docs/mockups/attention-galleries/three-cups.html; pass its checkout), at 375×667 and 390×844.
 *
 * Each frame is real play on a real deal (seed 41 at the level, from the real generator), the cups tapped through the
 * stage like a player's: Easy as the charge shows, Normal mid-swap, Expert at its first five-cup pick (six rounds picked
 * right first), the win after 11 of 12 picked right and the loss at the third wrong pick (round 10, where the run ends). The grade is held (the
 * harness's latency) so the board stays, and its own finish then plays on it (the frame's test hook).
 *
 *   bun scripts/shots/cups-step2-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026> [states…]
 *
 * Writes screenshots/step2-dec-2026/three-cups-<state>-<size>.png (now | mockup) and three-cups-sheet-<size>.png.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import { cupsAnswerOf, type CupsPuzzleData } from "../../src/lib/duel/cups";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/step2-dec-2026");
const RAW = resolve(OUT, "raw");
const att = process.argv.find((a) => a.startsWith("--attention="))?.slice(12);
if (!att || !existsSync(resolve(att, "docs/mockups/attention-galleries/three-cups.html"))) throw new Error("pass --attention=<checkout of claude/attention-gallery-dec-2026>");
const ATT = resolve(att, "docs/mockups/attention-galleries");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
mkdirSync(RAW, { recursive: true });

const deal = (level: string) => withSeededRandom(41, () => generatePuzzle("cups", { level: level as never })) as CupsPuzzleData;

type Shot = { state: string; label: string; level: string; mock: string; wait?: number };
const SHOTS: Shot[] = [
  { state: "easy", label: "Easy, the charge shown (3 cups)", level: "easy", mock: "level=easy&state=show" },
  { state: "normal", label: "Normal, mid-swap", level: "normal", mock: "level=normal&state=swap" },
  { state: "expert", label: "Expert, the pick (5 cups)", level: "expert", mock: "level=expert&state=pick" },
  { state: "win", label: "Win: 11 of 12 right, the finish", level: "normal", mock: "level=normal&state=win", wait: 1600 },
  { state: "loss", label: "Loss: the third miss at round 10, the finish", level: "normal", mock: "level=normal&state=loss", wait: 1400 },
].filter((s) => !only.length || only.includes(s.state));

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-cups-step2", buildId: "cups-step2" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(puzzle: CupsPuzzleData, w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
  const pub = splitPuzzle(puzzle).pub;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "cups",
      mode: "practice",
      search: { page: "cups" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-cups-stage]").waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript((p) => {
        let held: { puzzles?: Record<string, unknown>; latencyMs?: number } | undefined;
        Object.defineProperty(window, "__harness", {
          configurable: true,
          get: () => held,
          set: (v) => {
            held = v;
            if (held?.puzzles) held.puzzles["cups"] = p;
            // Hold the grade: the board stays on screen for its finish.
            if (held) held.latencyMs = 600_000;
          },
        });
      }, pub);
    },
  );
  return { page, close: () => context.close() };
}

/** Plays rounds [0, n) through the stage: waits for each pick, taps the right cup (or a wrong one where `wrong` says). */
async function play(page: Page, puzzle: CupsPuzzleData, n: number, wrong: (i: number) => boolean = () => false): Promise<void> {
  for (let i = 0; i < n; i++) {
    const r = puzzle.rounds[i]!;
    await page.waitForSelector('[data-cups-stage][data-phase="pick"]', { timeout: 60_000 });
    const answer = cupsAnswerOf(r);
    const slot = wrong(i) ? (answer + 1) % r.cups : answer;
    const box = (await page.locator(`[data-cups-cup][data-slot="${slot}"]`).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6);
    await page.waitForSelector('[data-cups-stage]:not([data-phase="pick"])', { timeout: 10_000 });
  }
}

async function now(shot: Shot, w: number, h: number, file: string): Promise<void> {
  const puzzle = deal(shot.level);
  const { page, close } = await open(puzzle, w, h);
  page.on("pageerror", (e) => console.log(`page error ${shot.state} ${w}x${h}:`, String(e)));
  try {
    if (shot.state === "easy") {
      await page.waitForSelector('[data-cups-stage][data-phase="show"]', { timeout: 60_000 });
      await page.waitForTimeout(450);
    } else if (shot.state === "normal") {
      await play(page, puzzle, 1);
      await page.waitForSelector('[data-cups-stage][data-phase="shuffle"]', { timeout: 60_000 });
      await page.waitForTimeout(Math.round(puzzle.rounds[1]!.swapMs * 1.5));
    } else if (shot.state === "expert") {
      const five = puzzle.rounds.findIndex((r) => r.cups === 5);
      await play(page, puzzle, five);
      await page.waitForSelector('[data-cups-stage][data-phase="pick"]', { timeout: 60_000 });
      await page.waitForTimeout(150);
    } else {
      // The mockup's figures: the win 11 of 12 right (one miss), the loss out of misses at round 10 (7 right), where
      // the run now ends.
      const loss = shot.state === "loss";
      await play(page, puzzle, loss ? 10 : puzzle.rounds.length, (i) => (loss ? i === 3 || i === 6 || i === 9 : i === 7));
      await page.waitForTimeout(1500);
      await page.evaluate((k) => (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish?.(k, "cups"), shot.state);
      await page.waitForTimeout(loss ? 1000 : 1300);
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
  } finally {
    await close();
  }
}

async function mock(q: string, w: number, h: number, file: string, wait = 0): Promise<void> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  await pg.goto(`${pathToFileURL(resolve(ATT, "three-cups.html")).href}?${q}`);
  await pg.waitForFunction(() => (window as unknown as { __agReady?: boolean }).__agReady === true, null, { timeout: 30_000 });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(wait || 300);
  await pg.screenshot({ path: file });
  await ctx.close();
}

const comp = await browser.newPage({ deviceScaleFactor: 1 });
async function compose(html: string, file: string): Promise<void> {
  const page = resolve(RAW, "compose.html");
  writeFileSync(page, `<!doctype html><html><head><style>
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: system-ui, sans-serif; }
    h1 { margin: 18px 24px 0; font-size: 28px; } h1 small { font-size: 18px; color: #BDBDCC; font-weight: 500; margin-left: 10px; }
    .grid { display: grid; gap: 18px 28px; padding: 16px 24px 24px; }
    .pair { display: flex; gap: 10px; } .cell { display: flex; flex-direction: column; gap: 6px; }
    .tag { font-size: 18px; font-weight: 800; } .tag.t { color: #BDBDCC; } .tag.m { color: #F2C75C; }
    .st { font-size: 20px; font-weight: 800; margin: 6px 0; }
    img { display: block; border-radius: 14px; box-shadow: 0 0 0 2px #2A2A36; }
  </style></head><body>${html}</body></html>`);
  await comp.setViewportSize({ width: 1600, height: 900 });
  await comp.goto(pathToFileURL(page).href);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}

const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const cells: string[] = [];
  for (const shot of SHOTS) {
    const t = resolve(RAW, `three-cups-now-${shot.state}-${w}x${h}.png`);
    const m = resolve(RAW, `three-cups-mock-${shot.state}-${w}x${h}.png`);
    try {
      await now(shot, w, h, t);
    } catch (e) {
      console.log(`${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    await mock(shot.mock, w, h, m, shot.wait);
    const pair = `<div class="pair"><div class="cell"><span class="tag t">Step 2 (in the frame)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `three-cups-${shot.state}-${w}x${h}.png`);
    await compose(`<h1>Three Cups · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`${shot.state} ${w}x${h}`);
  }
  if (!only.length) {
    const f = resolve(OUT, `three-cups-sheet-${w}x${h}.png`);
    await compose(`<h1>Three Cups: step 2 beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
