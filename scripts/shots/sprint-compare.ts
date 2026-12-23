/**
 * Hundred Metres' build beside its signed gallery (Dec 2026, the second half), a tool, not a check: the registered game
 * in the real practice route at 375×667 and 390×844, one round per level on Playwright's fake clock, played on the
 * keyboard (F / J to step, Space to jump, S to dip) from a kit runner's log, each key pressed when the round clock
 * reaches its time. Frames: set (before GO), play (mid-race), hurdle (in the air), dip (the last metres), photo finish,
 * RUN BANKED and the reveal; then a second round stopped at 80 m for the buzzer, its RUN BANKED and its reveal; and at
 * Normal a stumble. Writes .shots/sprint-compare/<frame>-<level>-<w>x<h>.png.
 *
 *   bun scripts/shots/sprint-compare.ts [--url=<origin>] [--levels=easy,normal,hard,expert] [--sizes=375x667,390x844]
 */
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";

import { replaySprint, type SprintInput, type SprintPuzzleData } from "../../src/lib/duel/sprint";
import { sprintKitInputs } from "../sprint-kits";
import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(".shots/sprint-compare");
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const ORIGIN = (arg("url") ?? "http://127.0.0.1:5194").replace(/\/$/, "");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const KEY: Record<string, string> = { L: "f", R: "j", J: " ", D: "s" };

async function openRound(browser: Browser, level: string, size: readonly [number, number]) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {}`);
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(practiceGameUrl(ORIGIN, "sprint"), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  for (let i = 0; i < 400 && !(await ready.isVisible().catch(() => false)); i++) {
    await page.clock.runFor(500);
    await page.waitForTimeout(500);
  }
  return { page, close: () => context.close() };
}

const roundNow = (page: Page) => page.evaluate(() => (window as unknown as { __duelzSprintNow?: () => number }).__duelzSprintNow?.() ?? -1);

/** Runs the round clock to `until`, pressing each input's key exactly when the round clock reaches its time. */
/** Real ms at round-clock 0: the server grades against real time, so the fake clock must never run ahead of it. */
const realZero = new WeakMap<Page, number>();

async function play(page: Page, inputs: readonly SprintInput[], from: { i: number }, until: number) {
  if (!realZero.has(page)) realZero.set(page, Date.now() - Math.max(0, await roundNow(page)));
  for (let guard = 0; guard < 20_000; guard++) {
    const now = await roundNow(page);
    const next = from.i < inputs.length ? inputs[from.i]!.t : Infinity;
    if (next <= now) {
      await page.keyboard.press(KEY[inputs[from.i]!.k]!);
      from.i++;
      continue;
    }
    if (now >= until) break;
    const step = Math.max(1, Math.min(next, until) - now);
    const ahead = now + Math.min(step, 40) - (Date.now() - realZero.get(page)!);
    if (ahead > 0) await page.waitForTimeout(ahead);
    await page.clock.runFor(Math.min(step, 40));
  }
  await page.waitForTimeout(120);
}

async function shot(page: Page, name: string, level: string, size: readonly [number, number]) {
  await page.screenshot({ path: join(OUT, `${name}-${level}-${size[0]}x${size[1]}.png`) });
}

async function settle(page: Page, ms: number) {
  for (let t = 0; t < ms; t += 50) await page.clock.runFor(Math.min(50, ms - t));
  await page.waitForTimeout(150);
}

async function toReveal(page: Page) {
  for (let i = 0; i < 400 && !(await page.locator("[data-sprint-reveal]").count()); i++) await page.clock.runFor(100);
  await settle(page, 2500);
  await page.waitForTimeout(600);
}

/** The race as the stage dealt it (the stage's dev hook). */
async function dealOf(page: Page): Promise<SprintPuzzleData> {
  for (let i = 0; i < 200; i++) {
    const d = await page.evaluate(() => (window as unknown as { __duelzSprintDeal?: unknown }).__duelzSprintDeal ?? null);
    if (d) return d as SprintPuzzleData;
    await page.clock.runFor(50);
  }
  throw new Error("no deal");
}

async function run() {
  mkdirSync(OUT, { recursive: true });
  const { chromium } = await import("playwright");
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  try {
    for (const size of SIZES) {
      for (const level of LEVELS) {
        // The win.
        {
          const { page, close } = await openRound(browser, level, size);
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await page.waitForSelector("[data-sprint-stage]", { timeout: 60_000 });
          // The fake clock runs at real pace once installed: hold it, so each key lands on its exact ms.
          await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
          const deal = await dealOf(page);
          const inputs = sprintKitInputs(deal, "perfect", 3);
          const r = replaySprint(deal, inputs);
          const cross = deal.goMs + (r.splits[9] ?? 11_000);
          const at = { i: 0 };
          await play(page, inputs, at, deal.goMs - 700);
          if (level === "normal") await shot(page, "set", level, size);
          // Mid-race just before a hurdle's window (the gold strip ahead).
          const h3 = deal.hurdles[Math.min(2, deal.hurdles.length - 1)]!;
          const tAt = (mm: number) => {
            const s = r.splits;
            const k = Math.floor(mm / 10_000);
            const a = k > 0 ? (s[k - 1] ?? 0) : 0;
            const b = s[k] ?? a + 1000;
            return deal.goMs + a + ((b - a) * (mm % 10_000)) / 10_000;
          };
          await play(page, inputs, at, tAt(h3 - deal.zoneFarMm - 1_500));
          await shot(page, "play", level, size);
          const jump = inputs.find((x) => x.k === "J" && x.t > tAt(h3 - deal.zoneFarMm - 1_500));
          if (jump && level === "normal") {
            await play(page, inputs, at, jump.t + 150);
            await shot(page, "hurdle", level, size);
          }
          const dip = inputs.find((x) => x.k === "D");
          await play(page, inputs, at, dip ? dip.t + 140 : tAt(99_400));
          if (level === "normal") await shot(page, "dip", level, size);
          await play(page, inputs, at, cross + 900);
          if (process.env.SC_DEBUG) {
            const got = (await page.evaluate(() => (window as unknown as { __duelzSprintLog?: SprintInput[] }).__duelzSprintLog ?? [])) as SprintInput[];
            const diffs = inputs.map((x, k) => [x.k + x.t, got[k] ? got[k]!.k + got[k]!.t : "-"]).filter(([a, b]) => a !== b);
            console.log(level, "inputs", inputs.length, "log", got.length, "diffs", JSON.stringify(diffs.filter(([a, b]) => a[0] !== b[0] || Math.abs(Number(a.slice(1)) - Number(b.slice(1))) > 15)), "replay", JSON.stringify({ s: r.stumbles, m: r.mistimed }), JSON.stringify((({ stumbles, mistimed, finished }) => ({ stumbles, mistimed, finished }))(replaySprint(deal, got) as never)));
          }
          await shot(page, "win-photo", level, size);
          await settle(page, 1200);
          await shot(page, "win-banked", level, size);
          await toReveal(page);
          await shot(page, "reveal-win", level, size);
          if (process.env.SC_DEBUG) console.log(await page.evaluate(() => {
            const el = document.querySelector("[data-sprint-race]") as HTMLElement | null;
            const out: string[] = [];
            for (let e: HTMLElement | null = el; e && out.length < 8; e = e.parentElement) out.push(`${e.tagName}.${e.className} cw=${e.clientWidth} st=${e.getAttribute("style") ?? ""} tf=${getComputedStyle(e).transform} zoom=${getComputedStyle(e).zoom}`);
            return out.join("\n");
          }));
          await close();
        }
        // The buzzer: a good runner who stops at 80 m (and, at Normal, a stumble first).
        {
          const { page, close } = await openRound(browser, level, size);
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await page.waitForSelector("[data-sprint-stage]", { timeout: 60_000 });
          // The fake clock runs at real pace once installed: hold it, so each key lands on its exact ms.
          await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
          const deal = await dealOf(page);
          const all = sprintKitInputs(deal, "good", 5);
          const full = replaySprint(deal, all);
          const stopT = deal.goMs + (full.splits[7] ?? 9_000);
          const inputs = all.filter((x) => x.t < stopT);
          if (level === "normal") {
            // A same-thumb stumble at about 50 m.
            const mid = deal.goMs + (full.splits[4] ?? 6_000);
            const k = inputs.findIndex((x, i) => x.t > mid && (x.k === "L" || x.k === "R") && i > 0 && (inputs[i - 1]!.k === "L" || inputs[i - 1]!.k === "R"));
            if (k > 0) inputs[k] = { ...inputs[k]!, k: inputs[k - 1]!.k === "L" ? "L" : "R" };
            const at = { i: 0 };
            await play(page, inputs, at, (inputs[k]?.t ?? mid) + 60);
            await shot(page, "stumble", level, size);
            await play(page, inputs, at, 25_050);
          } else await play(page, inputs, { i: 0 }, 25_050);
          await settle(page, 100);
          await shot(page, "loss-buzzer", level, size);
          await settle(page, 1300);
          await shot(page, "loss-banked", level, size);
          await toReveal(page);
          await shot(page, "reveal-loss", level, size);
          await close();
        }
        console.log(`${size[0]}x${size[1]} ${level}: done`);
      }
    }
  } finally {
    await browser.close();
  }
}

await run();
process.exit(0);
