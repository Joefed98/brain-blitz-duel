/**
 * Blueprint's review sheets (Dec 2026), a tool: the registered stage in the real puzzle frame on the Practice route,
 * beside Joe's signed round-3 mockup pictures (PR 752: screenshots/new-games-dec-2026/blueprint/; pass a checkout of
 * that branch), at 375×667 and 390×844.
 *
 * Each frame is real play on a real deal (seed 41 at the level, from the real generator): columns are tapped on the
 * build where a player's finger lands (the board's own isometric numbers, data-blu-iso), shadow cards tapped for the lamp
 * and Check pressed like a player's. The dealt par stack stands in for the stack the player pictures. The grade is held
 * (the harness's latency) so the board stays, and its own finish then plays on it (the frame's test hook).
 *
 *   bun scripts/shots/blueprint-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [states…] [--2d]
 *
 * Writes screenshots/new-games-dec-2026/blueprint/build/blueprint-<state>-<size>.png (the build | the mockup) and
 * blueprint-sheet-<size>.png. --2d draws the 2D fallback (window.__DUELZ_3D_OFF__) instead of the 3D build.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import type { BlueprintPuzzleData } from "../../src/lib/duel/blueprint";
import type { BlueprintLevelName } from "../../src/lib/duel/blueprintLevels";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/new-games-dec-2026/blueprint/build");
const RAW = resolve(OUT, "raw");
const mockArg = process.argv.find((a) => a.startsWith("--mock="))?.slice(7);
const MOCK = mockArg ? resolve(mockArg, "screenshots/new-games-dec-2026/blueprint") : "";
if (!MOCK || !existsSync(MOCK)) throw new Error("pass --mock=<checkout of the mockup branch (PR 752)>");
const flat = process.argv.includes("--2d");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
mkdirSync(RAW, { recursive: true });

const deal = (level: BlueprintLevelName) => withSeededRandom(41, () => generatePuzzle("blueprint", level === "normal" ? {} : { level })) as BlueprintPuzzleData;

type Shot = { state: string; label: string; level: BlueprintLevelName };
const SHOTS: Shot[] = [
  { state: "start", label: "Start: Normal, a blank base, the lamp to spend", level: "normal" },
  { state: "play-a", label: "Play 1: just checked, the lamp on Side, a column picked", level: "normal" },
  { state: "play-b", label: "Play 2: two cubes since the Check (stale), Side still live", level: "normal" },
  { state: "win", label: "Win: every shadow matches, one spare cube", level: "normal" },
  { state: "loss", label: "Loss: Hard, time out, the shadows marked", level: "hard" },
  { state: "reveal", label: "The answer: the par stack, the spare in amber", level: "normal" },
  { state: "easy", label: "Easy: 3 × 3, up to 2 high, live shadows", level: "easy" },
  { state: "normal", label: "Normal: 4 × 4, up to 3 high, on Check; lamp unspent", level: "normal" },
  { state: "hard", label: "Hard: 4 × 4, up to 4 high, stale; the lamp on Front", level: "hard" },
  { state: "expert", label: "Expert: 5 × 5, up to 5 high, front and side only", level: "expert" },
].filter((s) => !only.length || only.includes(s.state));

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-blueprint-sheets", buildId: "blueprint-sheets" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

/** Opens Practice on `puzzle` (its public half, or the whole puzzle for the reveal); the grade is held unless `verdict` is given. */
async function open(puzzle: BlueprintPuzzleData, w: number, h: number, verdict?: { isCorrect: boolean; score: number }, whole = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const pub = whole ? puzzle : splitPuzzle(puzzle as never).pub;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "blueprint",
      mode: "practice",
      search: { page: "blueprint" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-blu-stage]").waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ({ p, flat: off, verdict: v }) => {
          if (off) (window as unknown as { __DUELZ_3D_OFF__: boolean }).__DUELZ_3D_OFF__ = true;
          else (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
          let held: Record<string, unknown> | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (val: Record<string, unknown>) => {
              held = val;
              if (!held) return;
              (held["puzzles"] as Record<string, unknown>)["blueprint"] = p;
              if (v) held["verdict"] = v;
              held["latencyMs"] = v ? 50 : 600_000;
            },
          });
        },
        { p: pub, flat, verdict: verdict ?? null },
      );
    },
  );
  return { page, close: () => context.close() };
}

/** Taps column c's top (its current height) where a finger would land on the build. */
async function tap(page: Page, c: number, height: number): Promise<void> {
  const board = page.locator("[data-blu-board]").first();
  const [e, ox, oy, n] = (await board.getAttribute("data-blu-iso"))!.split(",").map(Number) as [number, number, number, number];
  const box = (await board.boundingBox())!;
  const x = Math.floor(c / n) + 0.5, y = (c % n) + 0.5;
  await page.mouse.click(box.x + ox + (x - y) * e * 0.866, box.y + oy + (x + y) * e * 0.5 - height * e);
  await page.waitForTimeout(90);
}

/** Builds `stack` from empty, back to front (so no cube in front covers the next tap). */
async function build(page: Page, n: number, stack: readonly number[], from: number[] = new Array(n * n).fill(0)): Promise<number[]> {
  const H = from.slice();
  const order = [...stack.keys()].sort((a, b) => Math.floor(a / n) + (a % n) - (Math.floor(b / n) + (b % n)));
  for (const c of order) while (H[c]! < stack[c]!) await tap(page, c, H[c]++);
  await page.waitForTimeout(400);
  return H;
}
const half = (p: BlueprintPuzzleData) => {
  const S = p.stack!.slice();
  let drop = Math.floor(S.reduce((a, b) => a + b, 0) / 2);
  for (let c = S.length - 1; c >= 0 && drop > 0; c--) while (S[c]! > 0 && drop > 0) (S[c]!--, drop--);
  return S;
};
/** A cube that changes no shadow on the par stack (the win's spare), or −1. */
const spareOf = (p: BlueprintPuzzleData): number => {
  const S = p.stack!;
  const shadows = (H: number[]) => {
    const f = new Array(p.n).fill(0), s = new Array(p.n).fill(0);
    H.forEach((h, i) => {
      f[i % p.n] = Math.max(f[i % p.n], h);
      s[Math.floor(i / p.n)] = Math.max(s[Math.floor(i / p.n)], h);
    });
    return `${f}|${s}|${H.map((h) => (h > 0 ? 1 : 0)).join("")}`;
  };
  const want = shadows(S);
  for (let c = 0; c < S.length; c++) {
    if (S[c]! === 0 || S[c]! >= p.hm) continue;
    const M = S.slice();
    M[c]!++;
    if (shadows(M) === want) return c;
  }
  return -1;
};
const press = (page: Page, sel: string) => page.locator(sel).first().click();
const finishHook = (page: Page, k: "win" | "loss") => page.evaluate((kind) => (window as unknown as { __duelzBoardFinish?: (k: string, t: string) => number }).__duelzBoardFinish?.(kind, "blueprint"), k);

async function now(shot: Shot, w: number, h: number, file: string): Promise<{ threeD: boolean }> {
  const p = deal(shot.level);
  const reveal = shot.state === "reveal";
  const { page, close } = await open(p, w, h, reveal ? { isCorrect: true, score: 190 } : undefined, reveal);
  page.on("pageerror", (e) => console.log(`page error ${shot.state} ${w}x${h}:`, String(e)));
  try {
    await page.waitForTimeout(600);
    const n = p.n;
    const sp = spareOf(p);
    const withSpare = p.stack!.map((h, c) => h + (c === sp ? 1 : 0));
    if (shot.state === "start") {
      // Nothing built.
    } else if (shot.state === "play-a") {
      await press(page, '[data-blu-lamp-btn="Side"]');
      await build(page, n, half(p));
      await press(page, "[data-blu-check]");
      await page.keyboard.press("ArrowUp");
    } else if (shot.state === "play-b" || shot.state === "hard") {
      await press(page, `[data-blu-lamp-btn="${shot.state === "hard" ? "Front" : "Side"}"]`);
      const H = await build(page, n, half(p));
      await press(page, "[data-blu-check]");
      const more = p.stack!.map((s, c) => (s > H[c]! ? H[c]! + 1 : H[c]!));
      let k = 0;
      const two = H.map((x, c) => (more[c]! > x && k < (shot.state === "hard" ? 3 : 2) ? (k++, more[c]!) : x));
      await build(page, n, two, H);
    } else if (shot.state === "win" || reveal) {
      await press(page, '[data-blu-lamp-btn="Side"]');
      await build(page, n, withSpare);
      await press(page, "[data-blu-check]");
      if (reveal) {
        await page.waitForSelector("[data-blu-reveal]", { timeout: 30_000 });
        await page.waitForTimeout(900);
      } else {
        await page.waitForTimeout(300);
        await finishHook(page, "win");
        await page.waitForTimeout(1500);
      }
    } else if (shot.state === "loss") {
      await press(page, '[data-blu-lamp-btn="Front"]');
      const H = half(p);
      // A wrong cube or two on top: a column the par stack leaves empty, where the top shadow says nothing stands.
      const off = p.stack!.findIndex((s) => s === 0);
      if (off >= 0) H[off] = 1;
      await build(page, n, H);
      await press(page, "[data-blu-check]");
      await finishHook(page, "loss");
      await page.waitForTimeout(1200);
    } else if (shot.state === "easy" || shot.state === "normal") {
      await build(page, n, half(p));
      await page.keyboard.press("ArrowUp");
    } else if (shot.state === "expert") {
      await build(page, n, half(p));
      await press(page, "[data-blu-check]");
      await page.keyboard.press("ArrowUp");
    }
    await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready);
    const threeD = (await page.locator("[data-blu-board][data-blu-3d]").count()) > 0;
    await page.screenshot({ path: file });
    return { threeD };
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
    const t = resolve(RAW, `blueprint-build-${shot.state}-${w}x${h}${flat ? "-2d" : ""}.png`);
    const m = resolve(MOCK, `blueprint-${shot.state}-${w}x${h}.png`);
    let threeD = false;
    try {
      threeD = (await now(shot, w, h, t)).threeD;
    } catch (e) {
      console.log(`${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const tag = `The build (${threeD ? "3D build" : "2D build"})`;
    const pair = `<div class="pair"><div class="cell"><span class="tag t">${tag}</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `blueprint-${shot.state}-${w}x${h}${flat ? "-2d" : ""}.png`);
    await compose(`<h1>Blueprint · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`${shot.state} ${w}x${h} ${threeD ? "3D" : "2D"}`);
  }
  if (!only.length) {
    const f = resolve(OUT, `blueprint-sheet-${w}x${h}${flat ? "-2d" : ""}.png`);
    await compose(`<h1>Blueprint: the build beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
