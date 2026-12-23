/**
 * Untangle's review sheets (Dec 2026), a tool: the registered stage in the real puzzle frame on the Practice route,
 * beside Joe's signed round-3 mockup pictures (PR 752: screenshots/new-games-dec-2026/untangle/; pass a checkout of
 * that branch), at 375×667 and 390×844.
 *
 * Each frame is real play on a real deal (seed 41 at the level, from the real generator): beads are dragged with the
 * pointer from where the board draws them (data-ut-layout, data-ut-dots) to the dealt par layout, the par drags standing
 * in for the ones the player finds. A drag can be held mid-way (the lifted bead, its live delta). The grade is held (the
 * harness's latency) so the board stays, and its own finish then plays on it (the frame's test hook).
 *
 *   bun scripts/shots/untangle-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [states…]
 *
 * Writes screenshots/new-games-dec-2026/untangle/build/untangle-<state>-<size>.png (the build | the mockup) and
 * untangle-sheet-<size>.png. The mockup is 2D, so the build is too.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import type { UntanglePuzzleData } from "../../src/lib/duel/untangle";
import type { UntangleLevelName } from "../../src/lib/duel/untangleLevels";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/new-games-dec-2026/untangle/build");
const RAW = resolve(OUT, "raw");
const mockArg = process.argv.find((a) => a.startsWith("--mock="))?.slice(7);
const MOCK = mockArg ? resolve(mockArg, "screenshots/new-games-dec-2026/untangle") : "";
if (!MOCK || !existsSync(MOCK)) throw new Error("pass --mock=<checkout of the mockup branch (PR 752)>");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
mkdirSync(RAW, { recursive: true });

const deal = (level: UntangleLevelName) => withSeededRandom(41, () => generatePuzzle("untangle", level === "normal" ? {} : { level })) as UntanglePuzzleData;

type Shot = { state: string; label: string; level: UntangleLevelName };
const SHOTS: Shot[] = [
  { state: "start", label: "Start: Normal, one steel bead pinned", level: "normal" },
  { state: "play-a", label: "Play 1: one drag made, the next bead lifted", level: "normal" },
  { state: "play-b", label: "Play 2: one drag to go, the bead held with its live delta", level: "normal" },
  { state: "win", label: "Win: no crossing left, on par", level: "normal" },
  { state: "loss", label: "Loss: time up with crossings left", level: "normal" },
  { state: "reveal", label: "The answer: the par drags, numbered from where each bead started", level: "normal" },
  { state: "easy", label: "Easy: 6 beads, nothing pinned", level: "easy" },
  { state: "normal", label: "Normal: 9 beads, 1 pinned", level: "normal" },
  { state: "hard", label: "Hard: 12 beads, 2 pinned", level: "hard" },
  { state: "expert", label: "Expert: 16 beads, 3 pinned", level: "expert" },
].filter((s) => !only.length || only.includes(s.state));

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-untangle-sheets", buildId: "untangle-sheets" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

/** Opens Practice on `puzzle` (its public half, or the whole puzzle for the reveal); the grade is held unless `verdict` is given. */
async function open(puzzle: UntanglePuzzleData, w: number, h: number, verdict?: { isCorrect: boolean; score: number }, whole = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const pub = whole ? puzzle : splitPuzzle(puzzle as never).pub;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "untangle",
      mode: "practice",
      search: { page: "untangle" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-ut-stage]").waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ({ p, verdict: v }) => {
          let held: Record<string, unknown> | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (val: Record<string, unknown>) => {
              held = val;
              if (!held) return;
              (held["puzzles"] as Record<string, unknown>)["untangle"] = p;
              if (v) held["verdict"] = v;
              held["latencyMs"] = v ? 50 : 600_000;
            },
          });
        },
        { p: pub, verdict: verdict ?? null },
      );
    },
  );
  return { page, close: () => context.close() };
}

/** Board px of a spot in units, from the board's own layout numbers. */
async function px(page: Page, q: readonly number[]): Promise<[number, number]> {
  const board = page.locator("[data-ut-stage] [data-ut-board]").first();
  const [bw, bh, pad] = (await board.getAttribute("data-ut-layout"))!.split(",").map(Number) as [number, number, number];
  const box = (await board.boundingBox())!;
  return [box.x + pad + (q[0]! / 1000) * (bw - 2 * pad), box.y + pad + (q[1]! / 1000) * (bh - 2 * pad)];
}
/** Drags bead k from `from` to `to` (units); `hold` stops short of letting go, `part` of the way there. */
async function drag(page: Page, from: readonly number[], to: readonly number[], opts: { hold?: boolean; part?: number } = {}): Promise<void> {
  const [ax, ay] = await px(page, from);
  const [bx0, by0] = await px(page, to);
  const k = opts.part ?? 1;
  const bx = ax + (bx0 - ax) * k, by = ay + (by0 - ay) * k;
  await page.mouse.move(ax, ay);
  await page.mouse.down();
  await page.mouse.move(bx, by, { steps: 8 });
  if (!opts.hold) {
    await page.mouse.up();
    await page.waitForTimeout(150);
  }
}
const finishHook = (page: Page, k: "win" | "loss") => page.evaluate((kind) => (window as unknown as { __duelzBoardFinish?: (k: string, t: string) => number }).__duelzBoardFinish?.(kind, "untangle"), k);

async function now(shot: Shot, w: number, h: number, file: string): Promise<void> {
  const p = deal(shot.level);
  const reveal = shot.state === "reveal";
  const { page, close } = await open(p, w, h, reveal ? { isCorrect: true, score: 194 } : undefined, reveal);
  page.on("pageerror", (e) => console.log(`page error ${shot.state} ${w}x${h}:`, String(e)));
  try {
    await page.waitForTimeout(600);
    const order = p.order!;
    const home = p.home!;
    const dots = p.dots.map((q) => q.slice());
    const put = async (k: number, opts: { hold?: boolean; part?: number } = {}) => {
      await drag(page, dots[k]!, home[k]!, opts);
      if (!opts.hold) dots[k] = home[k]!.slice();
    };
    if (shot.state === "play-a") {
      await put(order[0]!);
      await put(order[1]!, { hold: true, part: 0.15 });
    } else if (shot.state === "play-b") {
      for (const k of order.slice(0, -1)) await put(k);
      await put(order[order.length - 1]!, { hold: true, part: 0.7 });
    } else if (shot.state === "win" || reveal) {
      for (const k of order) await put(k);
      if (reveal) {
        await page.waitForSelector("[data-ut-reveal]", { timeout: 30_000 });
        await page.waitForTimeout(900);
      } else {
        await page.waitForTimeout(300);
        await finishHook(page, "win");
        await page.waitForTimeout(1700);
      }
    } else if (shot.state === "loss") {
      for (const k of order.slice(0, -1)) await put(k);
      await finishHook(page, "loss");
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
  } finally {
    await close();
  }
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
    const t = resolve(RAW, `untangle-build-${shot.state}-${w}x${h}.png`);
    const m = resolve(MOCK, `untangle-${shot.state}-${w}x${h}.png`);
    try {
      await now(shot, w, h, t);
    } catch (e) {
      console.log(`${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const tag = "The build";
    const pair = `<div class="pair"><div class="cell"><span class="tag t">${tag}</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `untangle-${shot.state}-${w}x${h}.png`);
    await compose(`<h1>Untangle · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`${shot.state} ${w}x${h}`);
  }
  if (!only.length) {
    const f = resolve(OUT, `untangle-sheet-${w}x${h}.png`);
    await compose(`<h1>Untangle: the build beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
