/**
 * The build sheets for practice with no clock (docs/build-dec-2026/no-clock/README.md): each signed frame beside the built
 * screen, and the lights coming up as a clip, with motion and with Reduce Motion on. A tool, not a check.
 *
 *   bun scripts/no-clock/sheets.ts <390x844|375x667> --url=<dev server> [--signed=<ref>] [--only=page,gridlock,nucleus,end,clip]
 *   bun scripts/no-clock/sheets.ts <size> --url=<dev server> --answers=<k/n>, then --answers=sheet: all 47 answers
 *   bun scripts/no-clock/sheets.ts <size> --url=<dev server> --states: the screens the signed sheets do not draw
 *
 * The signed frames are read from their own branch (never copied here). The clips run on a clock the script steps by 1/30 s,
 * so they show the app's own timings however slow the machine is.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { launch } from "../round-flow/session";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { NO_CLOCK_TYPES } from "../../src/lib/duel/noClock";
import { fillBoxSix, fnName, noClockPage, NO_CLOCK, openRound } from "./drive";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const size = process.argv[2] ?? "390x844";
const [width, height] = size.split("x").map(Number) as [number, number];
const origin = arg("url") ?? "http://127.0.0.1:5391";
const signedRef = arg("signed") ?? "origin/claude/rooms-practice-mockups-dec25";
const only = arg("only")?.split(",");
const OUT = `${import.meta.dir}/../../docs/build-dec-2026/no-clock`;
const TMP = `${process.env["TMPDIR"] ?? "/tmp"}/no-clock-sheets-${size}`;
mkdirSync(`${OUT}/frames`, { recursive: true });
mkdirSync(TMP, { recursive: true });

const run = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 4).join(" ")}: ${r.stderr.toString().slice(-400)}`);
  return r.stdout;
};
const shot = (page: Page, name: string) => page.screenshot({ path: `${TMP}/${name}.png` });
const phone = (b: Browser, type: string, reducedMotion = false) => noClockPage(b, origin, type, { width, height, reducedMotion, scale: 2 });

/** The board as it stands once Show answer has been pressed and answered, and everything has settled. */
async function answer(page: Page, ask: string | null, to: string, settle = 1_500) {
  await page.click("[data-no-clock-show]");
  await page.waitForTimeout(250);
  if (ask) await shot(page, ask);
  await page.click("[data-no-clock-show-it]");
  await page.waitForSelector("[data-no-clock-answer-foot]", { timeout: 30_000 });
  await page.waitForTimeout(settle);
  await shot(page, to);
}

const FPS = 30;
/** Steps the page's clock, and every running CSS transition and animation with it, one picture a step. */
async function clip(b: Browser, name: string, reducedMotion: boolean, stills: boolean) {
  const { page, context } = await phone(b, "sudoku", reducedMotion);
  const dir = `${TMP}/${name}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1_000);
  let n = 0;
  const step = async () => {
    await page.clock.runFor(1000 / FPS);
    await page.evaluate(() => {
      type Held = Animation & { from?: number };
      for (const a of document.getAnimations() as Held[]) {
        if (a.from === undefined) {
          a.from = performance.now();
          a.pause();
        }
        const end = a.effect?.getComputedTiming().endTime;
        const at = performance.now() - a.from;
        if (typeof end === "number" && at >= end) a.finish();
        else a.currentTime = at;
      }
    });
    await page.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.png` });
  };
  for (let i = 0; i < 12; i++) await step();
  await page.locator(NO_CLOCK("sudoku")).click({ noWaitAfter: true });
  const pressed = n;
  let playing = -1;
  // On until the board has been in play for a second.
  while (n < pressed + 180 && (playing < 0 || n < playing + FPS)) {
    await step();
    if (playing < 0 && (await page.locator("[data-no-clock-show]").count()) && !(await page.locator("[data-no-clock-lights]").count())) playing = n;
  }
  if (stills) {
    // The spread half way over the page, and the words with the board coming through, as the signed frames show them.
    run("cp", [`${dir}/${String(pressed + 6).padStart(4, "0")}.png`, `${TMP}/2-press.png`]);
    run("cp", [`${dir}/${String(Math.max(pressed, playing - 17)).padStart(4, "0")}.png`, `${TMP}/3-lights.png`]);
  }
  run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%04d.png`, "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-movflags", "+faststart", `${OUT}/${name}-${size}.mp4`]);
  console.log(`${name}-${size}.mp4: ${n} frames, pressed at ${pressed}, in play at ${playing}`);
  await context.close();
}

const PARTS: Record<string, (b: Browser) => Promise<void>> = {
  async page(b) {
    const p = await phone(b, "sudoku");
    await shot(p.page, "1-page");
    await openRound(p.page, "sudoku");
    const solution = (await p.secret())["solution"] as number[];
    await fillBoxSix(p.page, solution, 20);
    await p.page.waitForTimeout(600);
    await shot(p.page, "4-play-box-six");
    await answer(p.page, "7-ask", "8-answer");
    await p.context.close();
  },
  async gridlock(b) {
    const p = await phone(b, "unblock");
    await openRound(p.page, "unblock");
    await p.page.waitForTimeout(500);
    await shot(p.page, "5-play-gridlock");
    await answer(p.page, null, "9-answer-gridlock", 7_500);
    await p.context.close();
  },
  async nucleus(b) {
    const p = await phone(b, "wordsmith");
    await openRound(p.page, "wordsmith");
    await p.page.waitForTimeout(500);
    await shot(p.page, "6-play-nucleus");
    await answer(p.page, null, "10-answer-nucleus");
    await p.context.close();
  },
  async end(b) {
    const p = await phone(b, "sudoku");
    await openRound(p.page, "sudoku");
    await fillBoxSix(p.page, (await p.secret())["solution"] as number[]);
    await p.page.waitForSelector("[data-no-clock-end]", { timeout: 20_000 });
    await p.page.waitForTimeout(700);
    await shot(p.page, "11-end");
    await p.context.close();
  },
  clip: (b) => clip(b, "lights-up", false, true),
  still: (b) => clip(b, "lights-up-reduced", true, false),
};

const FRAMES = [
  ["1-page", "The page"],
  ["2-press", "The press"],
  ["3-lights", "The lights up"],
  ["4-play-box-six", "Box Six"],
  ["5-play-gridlock", "Gridlock"],
  ["6-play-nucleus", "Nucleus"],
  ["7-ask", "Show answer, asked once"],
  ["8-answer", "The answer, Box Six"],
  ["9-answer-gridlock", "The answer, Gridlock"],
  ["10-answer-nucleus", "The answer, Nucleus"],
  ["11-end", "The end"],
] as const;

/** One picture of many, each under its name. */
async function grid(b: Browser, out: string, columns: number, cells: { title: string; file: string; width: number }[]) {
  const page = await b.newPage({ viewport: { width: columns * (Math.max(...cells.map((c) => c.width)) + 18) + 40, height: 800 }, deviceScaleFactor: 1.5 });
  const html = cells.map((c) => `<figure><figcaption>${c.title}</figcaption><img style="width:${c.width}px" src="data:image/png;base64,${run("cat", [c.file]).toString("base64")}"></figure>`).join("");
  await page.setContent(`<style>body{margin:0;padding:20px;background:#5a5f6b;color:#fff;font:600 15px sans-serif;display:grid;grid-template-columns:repeat(${columns},max-content);gap:18px}figure{margin:0}figcaption{margin-bottom:4px}img{display:block}</style>${html}`);
  await page.screenshot({ path: `${TMP}/${out}.png`, fullPage: true });
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", `${TMP}/${out}.png`, "-quality", "80", `${OUT}/${out}.webp`]);
  await page.close();
  console.log(`${out}.webp`);
}

/** Every qualifying puzzle's answer, asked for on an untouched board (`--answers=k/n` shoots a share, skipping any already shot; `--answers=sheet` joins them). */
async function answers(b: Browser, part: string) {
  const file = (t: string) => `${TMP}/answer-${t}.png`;
  if (part === "sheet") return grid(b, `answers-${size}`, 8, NO_CLOCK_TYPES.map((t) => ({ title: gameDisplayName(t), file: file(t), width: 200 })));
  const [k, n] = part.split("/").map(Number) as [number, number];
  const queue = NO_CLOCK_TYPES.filter((t, i) => i % n === k - 1 && !existsSync(file(t)));
  await Promise.all([0, 1, 2].map(async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      const p = await noClockPage(b, origin, t, { width, height });
      await openRound(p.page, t);
      await p.page.click("[data-no-clock-show]");
      await p.page.click("[data-no-clock-show-it]");
      await p.page.waitForSelector("[data-no-clock-answer-foot]", { timeout: 30_000 });
      await p.page.waitForFunction(() => !document.querySelector("[data-no-clock-answer] [data-loading-line]"), undefined, { timeout: 30_000 });
      await p.page.waitForTimeout(t === "unblock" ? 6_500 : 1_200);
      await p.page.screenshot({ path: file(t) });
      if (p.errors.length) console.log(`${t}: ${p.errors.join(" | ")}`);
      await p.context.close();
    }
  }));
}

/** The screens the signed sheets do not draw. */
async function states(b: Browser) {
  const cells: { title: string; file: string; width: number }[] = [];
  const keep = async (page: Page, title: string, w: number) => {
    const file = `${TMP}/state-${cells.length}.png`;
    cells.push({ title, file, width: w });
    await page.screenshot({ path: file });
  };
  const flood = await phone(b, "flood");
  await openRound(flood.page, "flood");
  await flood.page.click("[data-game-menu-button]");
  await flood.page.waitForTimeout(500);
  await keep(flood.page, "The menu, with the way out", 300);
  await flood.page.keyboard.press("Escape");
  await flood.page.waitForTimeout(400);
  for (let i = 0; i < 60 && !(await flood.page.locator("[data-no-clock-end]").count()); i++) {
    await flood.page.locator("[data-game-stage] button:not([aria-label*='locked']):not([aria-label*='in use'])").nth(i % 6).click({ timeout: 1_000 }).catch(() => undefined);
    await flood.page.waitForTimeout(150);
  }
  await flood.page.waitForTimeout(700);
  await keep(flood.page, "Not solved", 300);
  await flood.context.close();
  const slow = await phone(b, "sudoku");
  await slow.page.route((u) => u.href.includes("_serverFn/"), (r) => (fnName(r.request().url()).startsWith("practiceNoClockDealFn") ? new Promise(() => undefined) : r.continue()));
  await slow.page.click(NO_CLOCK("sudoku"));
  await slow.page.waitForTimeout(12_000);
  await keep(slow.page, "A slow connection", 300);
  await slow.context.close();
  for (const [title, w, h, shown] of [["A computer, 1280 × 800", 1280, 800, 560], ["A tablet, 834 × 1194", 834, 1194, 454]] as const) {
    const p = await noClockPage(b, origin, "sudoku", { width: w, height: h });
    await openRound(p.page, "sudoku");
    await p.page.waitForTimeout(400);
    await keep(p.page, title, shown);
    await p.context.close();
  }
  await grid(b, `other-screens-${size}`, 5, cells);
}

const browser = await launch();
const share = arg("answers");
if (share || process.argv.includes("--states")) {
  if (share) await answers(browser, share);
  else await states(browser);
  await browser.close();
  process.exit(0);
}
try {
  const names = Object.keys(PARTS).filter((k) => !only || only.includes(k));
  // Two pages at a time: more slows every page past its own timings.
  const queue = [...names];
  await Promise.all([0, 1].map(async () => {
    for (let k = queue.shift(); k; k = queue.shift()) await PARTS[k]!(browser);
  }));
  // The sheet: signed on the left of each pair, built on the right.
  const W = Math.round(width * 0.62);
  const cells = FRAMES.map(([id, title]) => {
    run("ffmpeg", ["-y", "-loglevel", "error", "-i", `${TMP}/${id}.png`, "-quality", "86", `${OUT}/frames/${id}-${size}.webp`]);
    const signed = run("git", ["show", `${signedRef}:docs/design/mockups-dec-2026/rooms-practice/frames/r2-nc-${id}-${size}.webp`]).toString("base64");
    const built = run("cat", [`${OUT}/frames/${id}-${size}.webp`]).toString("base64");
    return `<figure><figcaption>${title}</figcaption><div><p>Signed</p><p>Built</p><img src="data:image/webp;base64,${signed}"><img src="data:image/webp;base64,${built}"></div></figure>`;
  }).join("");
  const page = await browser.newPage({ viewport: { width: 4 * (2 * W + 34) + 40, height: 800 }, deviceScaleFactor: 1.5 });
  await page.setContent(`<style>body{margin:0;padding:20px;background:#5a5f6b;color:#fff;font:600 15px sans-serif;display:grid;grid-template-columns:repeat(4,max-content);gap:22px 26px}figure{margin:0}figcaption{font-size:18px;margin-bottom:4px}div{display:grid;grid-template-columns:auto auto;gap:0 8px}p{margin:0 0 4px;color:#d8deea}img{width:${W}px;display:block}</style>${cells}`);
  await page.screenshot({ path: `${TMP}/sheet.png`, fullPage: true });
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", `${TMP}/sheet.png`, "-quality", "84", `${OUT}/sheet-${size}.webp`]);
  console.log(`sheet-${size}.webp`);
} finally {
  await browser.close();
}
writeFileSync(`${TMP}/done`, "");
