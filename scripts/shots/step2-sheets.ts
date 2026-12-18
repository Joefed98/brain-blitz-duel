/**
 * Step 2 of the second half (17 Dec 2026), a tool: the finished stage in the real puzzle frame (the practice game page on
 * the check harness, as scripts/shots/puzzle-frame-shots.ts opens it) beside its signed mockup, at 375×667 and 390×844,
 * for Crowns (id queens; the Crowns gallery, docs/mockups/crowns-gallery/, on the same boards: src/boards.json) and
 * Common Ground (round 2 of the Attention gallery, draft PR 719's docs/mockups/attention-galleries/: pass its checkout).
 *
 *   bun scripts/shots/step2-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026> [crowns|common-ground]
 *
 * Writes screenshots/step2-dec-2026/<game>-<state>-<size>.png (built | mockup) and <game>-sheet-<size>.png.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import { commonSymbol, type CommonGroundLevel, type CommonGroundPuzzleData } from "../../src/lib/duel/commonGround";
import { generateCommonGround } from "../../src/lib/duel/commonGround.server";
import { QUEENS_LEVEL_RULES, type QueensLevel } from "../../src/lib/duel/queens";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/step2-dec-2026");
const RAW = resolve(OUT, "raw");
const args = process.argv.slice(2);
const att = args.find((a) => a.startsWith("--attention="))?.slice(12);
if (!att || !existsSync(resolve(att, "docs/mockups/attention-galleries/common-ground.html"))) throw new Error("pass --attention=<checkout of claude/attention-gallery-dec-2026>");
const only = args.filter((a) => !a.startsWith("--"));
const ATT = resolve(att, "docs/mockups/attention-galleries");
const CROWNS = resolve("docs/mockups/crowns-gallery");
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const SIZES = [
  [375, 667],
  [390, 844],
] as const;
mkdirSync(RAW, { recursive: true });

type Board = { size: number; perLine: 1 | 2; regions: number[]; solution: number[]; timeLimitMs: number };
const boards = JSON.parse(readFileSync(resolve(CROWNS, "src/boards.json"), "utf8")) as Record<string, Board>;
/** The mockup's own board at the level, as the phone gets it (no solution). */
const crownsPuzzle = (lv: QueensLevel) => {
  const b = boards[lv]!;
  const rule = QUEENS_LEVEL_RULES[lv];
  return { type: "queens", queensRev: 1, ...(lv === "normal" ? {} : { level: lv }), timeLimitMs: rule.timeLimitMs, levelFullByS: rule.fullByS, size: b.size, perLine: b.perLine, regions: b.regions };
};

type Shot = { state: string; label: string; level: string; act: "mid" | "zoom" | "win" | "loss" | "play" | "wrong"; mock: string; wait?: number };
const CROWNS_SHOTS: Shot[] = [
  { state: "easy", label: "Easy 5×5", level: "easy", act: "mid", mock: "crowns.html?s=easy" },
  { state: "normal", label: "Normal 7×7", level: "normal", act: "mid", mock: "crowns.html?s=normal" },
  { state: "hard", label: "Hard 9×9", level: "hard", act: "mid", mock: "crowns.html?s=hard" },
  { state: "expert", label: "Expert 10×10, 2 a line", level: "expert", act: "mid", mock: "crowns.html?s=expert" },
  { state: "expert-zoom", label: "Expert close-up", level: "expert", act: "zoom", mock: "crowns.html?s=expert-zoom" },
  { state: "win", label: "Win (Normal)", level: "normal", act: "win", mock: "crowns.html?s=win&t=99", wait: 900 },
  { state: "loss", label: "Loss (Normal, time)", level: "normal", act: "loss", mock: "crowns.html?s=loss&t=99", wait: 900 },
];
const CG_SHOTS: Shot[] = [
  { state: "easy", label: "Easy, 6 a card", level: "easy", act: "play", mock: "common-ground.html?level=easy&state=play" },
  { state: "normal", label: "Normal, 8 a card", level: "normal", act: "play", mock: "common-ground.html?level=normal&state=play" },
  { state: "hard", label: "Hard, 9 a card", level: "hard", act: "play", mock: "common-ground.html?level=hard&state=play" },
  { state: "expert", label: "Expert, 10 a card", level: "expert", act: "play", mock: "common-ground.html?level=expert&state=play" },
  { state: "wrong", label: "A wrong tap", level: "normal", act: "wrong", mock: "common-ground.html?level=normal&state=wrong" },
  { state: "win", label: "Win (full count)", level: "normal", act: "win", mock: "common-ground.html?level=normal&state=win", wait: 1000 },
  { state: "loss", label: "Loss (time)", level: "normal", act: "loss", mock: "common-ground.html?level=normal&state=loss", wait: 1400 },
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-step2-shots", buildId: "step2-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, pub: unknown, w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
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
  page.on("pageerror", (e) => console.log(`page error ${game} ${w}x${h}:`, String(e)));
  return { page, close: () => context.close() };
}

async function boardFinish(page: Page, kind: "win" | "loss", type: string): Promise<number> {
  return page.evaluate(
    ([k, t]) => {
      const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
      return play ? play(k as string, t as string) : -1;
    },
    [kind, type] as const,
  );
}

async function built(game: "queens" | "commonground", shot: Shot, w: number, h: number, file: string) {
  if (game === "queens") {
    const lv = shot.level as QueensLevel;
    const b = boards[lv]!;
    const { page, close } = await open(game, crownsPuzzle(lv), w, h);
    const N = b.size;
    const tap = (c: number) => page.locator(`[data-queens-board] [data-cell="${c}"]`).first().click();
    // Mid play: some of the solution's crowns, the squares round them crossed out; the loss adds a clash.
    const share = shot.act === "win" ? b.solution.length - 1 : { easy: 2, normal: 3, hard: 4, expert: 9 }[lv];
    const placed = b.solution.slice(0, share);
    for (const q of placed) {
      await tap(q);
      await tap(q);
    }
    if (shot.act === "mid" || shot.act === "zoom") {
      const near = (a: number, c: number) => a !== c && Math.abs(Math.floor(a / N) - Math.floor(c / N)) <= 1 && Math.abs((a % N) - (c % N)) <= 1;
      for (let x = 0; x < N * N; x++) if (!placed.includes(x) && placed.some((q) => near(q, x))) await tap(x);
    }
    if (shot.act === "zoom") await page.locator('[aria-label="Close-up"]').first().click();
    if (shot.act === "loss") {
      // A crown touching the first one: both ring red, linked in the loss.
      const q = placed[0]!;
      const clash = [q + N + 1, q + N - 1, q - N + 1].find((c) => c >= 0 && c < N * N && Math.abs((c % N) - (q % N)) === 1)!;
      await tap(clash);
      await tap(clash);
      await boardFinish(page, "loss", "queens");
    }
    if (shot.act === "win") {
      const last = b.solution[b.solution.length - 1]!;
      await tap(last);
      await tap(last);
    }
    await page.waitForTimeout(shot.wait ?? 400);
    await page.screenshot({ path: file });
    await close();
    return;
  }
  const lv = shot.level as CommonGroundLevel;
  const cg = generateCommonGround(41, lv) as CommonGroundPuzzleData;
  const { page, close } = await open(game, cg, w, h);
  const tapSym = async (card: number, s: number) => {
    await page.locator(`[data-card="${card}"] [data-symbol="${s}"]`).first().dispatchEvent("pointerdown");
    await page.waitForTimeout(170);
  };
  const pairs = shot.act === "win" ? cg.fullAt : shot.act === "play" ? (lv === "expert" ? 7 : 9) : shot.act === "wrong" ? 11 : 14;
  for (let i = 0; i < pairs; i++) await tapSym(i, commonSymbol(cg.cards[i]!, cg.cards[i + 1]!));
  if (shot.act === "wrong" || shot.act === "loss") {
    const i = pairs;
    const s = commonSymbol(cg.cards[i]!, cg.cards[i + 1]!);
    await tapSym(i + 1, cg.cards[i + 1]!.find((x) => x !== s)!);
  }
  if (shot.act === "loss") {
    await page.waitForTimeout(900);
    await boardFinish(page, "loss", "commonground");
  }
  await page.waitForTimeout(shot.wait ?? 250);
  await page.screenshot({ path: file });
  await close();
}

async function mock(dir: string, href: string, w: number, h: number, file: string, wait = 0) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`mockup page error ${href}:`, String(e)));
  await pg.goto(pathToFileURL(resolve(dir, href.split("?")[0]!)).href + "?" + href.split("?")[1]);
  await pg
    .waitForFunction(() => (window as unknown as { __agReady?: boolean }).__agReady === true || (window as unknown as { __mock?: { ready: boolean } }).__mock?.ready === true, null, { timeout: 30_000 })
    .catch(() => undefined);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(wait || 300);
  await pg.screenshot({ path: file });
  await ctx.close();
}

const comp = await browser.newPage({ deviceScaleFactor: 1 });
async function compose(html: string, file: string) {
  const page = resolve(RAW, "compose.html");
  writeFileSync(
    page,
    `<!doctype html><html><head><style>
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: system-ui, sans-serif; }
    h1 { margin: 18px 24px 0; font-size: 28px; } h1 small { font-size: 18px; color: #BDBDCC; font-weight: 500; margin-left: 10px; }
    .grid { display: grid; gap: 18px 28px; padding: 16px 24px 24px; }
    .pair { display: flex; gap: 10px; } .cell { display: flex; flex-direction: column; gap: 6px; }
    .tag { font-size: 18px; font-weight: 800; } .tag.t { color: #7CFFB2; } .tag.m { color: #F2C75C; }
    .st { font-size: 20px; font-weight: 800; grid-column: 1 / -1; margin-top: 6px; }
    img { display: block; border-radius: 14px; box-shadow: 0 0 0 2px #2A2A36; }
  </style></head><body>${html}</body></html>`,
  );
  await comp.setViewportSize({ width: 1600, height: 900 });
  await comp.goto(pathToFileURL(page).href);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}

const written: string[] = [];
for (const [game, name, shots, dir] of [
  ["queens", "crowns", CROWNS_SHOTS, CROWNS],
  ["commonground", "common-ground", CG_SHOTS, ATT],
] as const) {
  if (only.length && !only.includes(name)) continue;
  for (const [w, h] of SIZES) {
    const cells: string[] = [];
    for (const shot of shots) {
      const t = resolve(RAW, `${name}-built-${shot.state}-${w}x${h}.png`);
      const m = resolve(RAW, `${name}-mock-${shot.state}-${w}x${h}.png`);
      try {
        await built(game, shot, w, h, t);
      } catch (e) {
        console.log(`${name} ${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
        continue;
      }
      await mock(dir, shot.mock, w, h, m, shot.wait);
      const pair = `<div class="pair"><div class="cell"><span class="tag t">Built (in the frame)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
      const f = resolve(OUT, `${name}-${shot.state}-${w}x${h}.png`);
      await compose(`<h1>${name === "crowns" ? "Crowns" : "Common Ground"} · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
      written.push(f);
      cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
      console.log(`${name} ${shot.state} ${w}x${h}`);
    }
    const f = resolve(OUT, `${name}-sheet-${w}x${h}.png`);
    await compose(`<h1>${name === "crowns" ? "Crowns" : "Common Ground"}: built beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
