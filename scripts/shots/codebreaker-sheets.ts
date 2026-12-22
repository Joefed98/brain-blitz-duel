/**
 * Codebreaker's review sheets (Dec 2026), a tool: the registered stage in the real puzzle frame on the Practice route,
 * beside Joe's signed round-3 mockup pictures (PR 752: screenshots/new-games-dec-2026/codebreaker/; pass a checkout of
 * that branch), at 375×667 and 390×844.
 *
 * Each frame is real play on a real deal (seed 41 at the level, from the real generator): the tray keys are tapped and
 * Check pressed like a player's, the live check answered in the page from the same marks the server counts (the
 * harness's network edge has no server; the code never reaches the stage's puzzle). The grade is held (the harness's
 * latency) so the board stays, and its own finish then plays on it (the frame's test hook). The tries follow the
 * oracle's line (codebreakerOracle.ts) for the win, and a fixed wrong row for the loss.
 *
 *   bun scripts/shots/codebreaker-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [states…] [--2d]
 *
 * Writes screenshots/new-games-dec-2026/codebreaker/build/codebreaker-<state>-<size>.png (the build | the mockup) and
 * codebreaker-sheet-<size>.png. --2d draws the 2D fallback (window.__DUELZ_3D_OFF__) instead of the 3D board.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import type { CodebreakerPuzzleData } from "../../src/lib/duel/codebreaker";
import { CODEBREAKER_LEVELS, type CodebreakerLevelName } from "../../src/lib/duel/codebreakerLevels";
import { buildOracleTree, oracleLine } from "../../src/lib/duel/codebreakerOracle";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/new-games-dec-2026/codebreaker/build");
const RAW = resolve(OUT, "raw");
const mockArg = process.argv.find((a) => a.startsWith("--mock="))?.slice(7);
const MOCK = mockArg ? resolve(mockArg, "screenshots/new-games-dec-2026/codebreaker") : "";
if (!MOCK || !existsSync(MOCK)) throw new Error("pass --mock=<checkout of the mockup branch (PR 752)>");
const flat = process.argv.includes("--2d");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
mkdirSync(RAW, { recursive: true });

const deal = (level: CodebreakerLevelName) => withSeededRandom(41, () => generatePuzzle("codebreaker", level === "normal" ? {} : { level })) as CodebreakerPuzzleData;
const trees = new Map<CodebreakerLevelName, ReturnType<typeof buildOracleTree>>();
const lineFor = (level: CodebreakerLevelName, p: CodebreakerPuzzleData) => {
  if (!trees.has(level)) {
    const L = CODEBREAKER_LEVELS[level];
    trees.set(level, buildOracleTree({ pegs: L.pegs, colours: L.colours, repeats: L.repeats }));
  }
  return oracleLine(trees.get(level)!, p.code!);
};

type Shot = { state: string; label: string; level: CodebreakerLevelName };
const SHOTS: Shot[] = [
  { state: "start", label: "Start: Normal, nothing tried", level: "normal" },
  { state: "play-a", label: "Play 1: two tries in, the third row half filled", level: "normal" },
  { state: "play-b", label: "Play 2: tries in, tray notes struck and ticked", level: "normal" },
  { state: "full", label: "A full row: Check lit gold (beside the mockup's Play 2)", level: "normal" },
  { state: "win", label: "Win: cracked, the finish", level: "normal" },
  { state: "loss", label: "Loss: out of tries (practice: the lid forced open)", level: "normal" },
  { state: "reveal", label: "The answer", level: "normal" },
  { state: "easy", label: "Easy: 3 pegs, 4 colours, 7 tries", level: "easy" },
  { state: "normal", label: "Normal: 4 pegs, 6 colours, 8 tries", level: "normal" },
  { state: "hard", label: "Hard: 5 pegs, 7 colours, 9 tries", level: "hard" },
  { state: "expert", label: "Expert: 6 pegs, 8 colours, 9 tries (the tray in two rows)", level: "expert" },
].filter((s) => !only.length || only.includes(s.state));

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-codebreaker-sheets", buildId: "codebreaker-sheets" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

/**
 * Opens Practice on `puzzle` (its public half, or the whole puzzle for the reveal); the live check is answered in the page
 * from `code` (practice's rule: the code once cracked or every row used), and the grade is held unless `verdict` is given.
 */
async function open(puzzle: CodebreakerPuzzleData, w: number, h: number, verdict?: { isCorrect: boolean; score: number }, whole = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const pub = whole ? puzzle : splitPuzzle(puzzle as never).pub;
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "codebreaker",
      mode: "practice",
      search: { page: "codebreaker" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-cb-stage]").waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ({ p, code, tries, colours, flat: off, verdict: v }) => {
          if (off) (window as unknown as { __DUELZ_3D_OFF__: boolean }).__DUELZ_3D_OFF__ = true;
          // What a phone's GPU draws (host.ts: dev builds only), not headless Chromium's software light tier.
          else (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
          const marks = (guess: number[]): [number, number] => {
            let b = 0;
            const cs = new Array<number>(colours).fill(0);
            const cg = new Array<number>(colours).fill(0);
            guess.forEach((g, i) => {
              if (g === code[i]) b++;
              else {
                cs[code[i]!]!++;
                cg[g]!++;
              }
            });
            let r = 0;
            for (let c = 0; c < colours; c++) r += Math.min(cs[c]!, cg[c]!);
            return [b, r];
          };
          const check = async ({ data }: { data: { moves: string } }) => {
            const body = data.moves.replace(/^cb1:/, "");
            const rows = body ? body.split(",").map((t) => [...t.split("@")[0]!].map(Number)) : [];
            const out: [number, number][] = [];
            let cracked = false;
            for (const g of rows.slice(0, tries)) {
              const m = marks(g);
              out.push(m);
              if (m[0] === code.length) {
                cracked = true;
                break;
              }
            }
            const over = !cracked && out.length >= tries;
            await new Promise((res) => setTimeout(res, 120));
            return { type: "codebreaker", marks: out, cracked, out: over, ...(cracked || over ? { code } : {}) };
          };
          let held: Record<string, unknown> | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (val: Record<string, unknown>) => {
              held = val;
              if (!held) return;
              (held["puzzles"] as Record<string, unknown>)["codebreaker"] = p;
              if (v) held["verdict"] = v;
              held["latencyMs"] = v ? 50 : 600_000;
              let inner: ((m: string, n: string, a: unknown[]) => unknown) | undefined;
              Object.defineProperty(held, "call", {
                configurable: true,
                get: () => (m: string, n: string, a: unknown[]) => (n === "practiceCheckMovesFn" ? check : inner?.(m, n, a)),
                set: (f: typeof inner) => {
                  inner = f;
                },
              });
            },
          });
        },
        { p: pub, code: puzzle.code!, tries: puzzle.tries, colours: puzzle.colours, flat, verdict: verdict ?? null },
      );
    },
  );
  return { page, close: () => context.close() };
}

/** Places a row through the tray (key taps), then Check unless `check` is false; waits for its marks. */
async function row(page: Page, pegs: readonly number[], check = true): Promise<void> {
  const before = Number(await page.locator("[data-cb-stage]").getAttribute("data-cb-marks"));
  for (const c of pegs) {
    await page.locator(`[data-cb-key="${c}"]`).click();
    await page.waitForTimeout(60);
  }
  if (!check) return;
  await page.locator("[data-cb-check]").click();
  await page.waitForFunction((n) => Number(document.querySelector("[data-cb-stage]")?.getAttribute("data-cb-marks")) > n, before, { timeout: 10_000 });
  await page.waitForTimeout(900);
}

async function longPress(page: Page, c: number): Promise<void> {
  const box = (await page.locator(`[data-cb-key="${c}"]`).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await page.waitForTimeout(80);
}

/** A wrong row for the loss: every peg a colour away from the code's. */
const wrongRow = (p: CodebreakerPuzzleData, k: number) => p.code!.map((c, i) => (c + 1 + ((i + k) % 2)) % p.colours);

async function now(shot: Shot, w: number, h: number, file: string): Promise<{ threeD: boolean }> {
  const puzzle = deal(shot.level);
  const line = lineFor(shot.level, puzzle);
  const reveal = shot.state === "reveal";
  const { page, close } = await open(puzzle, w, h, reveal ? { isCorrect: true, score: 196 } : undefined, reveal);
  page.on("pageerror", (e) => console.log(`page error ${shot.state} ${w}x${h}:`, String(e)));
  try {
    await page.waitForTimeout(500);
    if (shot.state === "start") {
      // Nothing tried.
    } else if (["play-a", "easy", "normal", "hard", "expert"].includes(shot.state)) {
      // Two tries in and the third row half placed (never the code: the line's first two are not it at any level here).
      for (const g of line.slice(0, 2)) if (g.join("") !== puzzle.code!.join("")) await row(page, g);
      await row(page, (line[2] ?? line[0]!).slice(0, Math.ceil(puzzle.pegs / 2)), false);
    } else if (shot.state === "play-b") {
      for (const g of line.slice(0, Math.min(line.length - 1, 4))) await row(page, g);
      // The player's notes: strike out two colours no row showed, tick one every row proves.
      const code = new Set(puzzle.code);
      const outs = [...Array(puzzle.colours).keys()].filter((c) => !code.has(c)).slice(0, 2);
      for (const c of outs) await longPress(page, c);
      const tick = [...code][0]!;
      await longPress(page, tick);
      await longPress(page, tick);
      await row(page, [tick, tick], false);
    } else if (shot.state === "full") {
      for (const g of line.slice(0, Math.min(line.length - 1, 4))) await row(page, g);
      await row(page, line[line.length - 1]!, false);
    } else if (shot.state === "win") {
      for (const g of line) await row(page, g);
      await page.evaluate(() => (window as unknown as { __duelzBoardFinish?: (k: string, t: string, o: { score: number }) => number }).__duelzBoardFinish?.("win", "codebreaker", { score: 196 }));
      await page.waitForTimeout(1600);
    } else if (shot.state === "loss") {
      for (let k = 0; k < puzzle.tries; k++) await row(page, k < 4 && line[k] && line[k]!.join("") !== puzzle.code!.join("") ? line[k]! : wrongRow(puzzle, k));
      await page.evaluate(() => (window as unknown as { __duelzBoardFinish?: (k: string, t: string, o: { score: number }) => number }).__duelzBoardFinish?.("loss", "codebreaker", { score: 38 }));
      await page.waitForTimeout(1300);
    } else if (reveal) {
      for (const g of line) await row(page, g);
      await page.waitForSelector("[data-cb-reveal]", { timeout: 30_000 });
      await page.waitForTimeout(800);
    }
    await page.evaluate(() => document.fonts.ready);
    const threeD = (await page.locator("[data-cb-board][data-cb-3d]").count()) > 0;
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
    const t = resolve(RAW, `codebreaker-build-${shot.state}-${w}x${h}${flat ? "-2d" : ""}.png`);
    const m = resolve(MOCK, `codebreaker-${shot.state === "full" ? "play-b" : shot.state}-${w}x${h}.png`);
    let threeD = false;
    try {
      threeD = (await now(shot, w, h, t)).threeD;
    } catch (e) {
      console.log(`${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const tag = `The build (${threeD ? "3D board" : "2D board"})`;
    const pair = `<div class="pair"><div class="cell"><span class="tag t">${tag}</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `codebreaker-${shot.state}-${w}x${h}${flat ? "-2d" : ""}.png`);
    await compose(`<h1>Codebreaker · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`${shot.state} ${w}x${h} ${threeD ? "3D" : "2D"}`);
  }
  if (!only.length) {
    const f = resolve(OUT, `codebreaker-sheet-${w}x${h}${flat ? "-2d" : ""}.png`);
    await compose(`<h1>Codebreaker: the build beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
