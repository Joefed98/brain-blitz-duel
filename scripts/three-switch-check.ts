/**
 * three-switch-check (24 Dec 2026, Joe's decision to switch the 3D view on; headless Chromium): every game in
 * THREE_ENGINE_GAMES on the real practice screen at 390x844, with the shipped switch and no override.
 *
 *  1. Each listed game has a 3D view (THREE_VIEWS), and its 3D canvas shows with no page error.
 *  2. Each falls back to its 2D renderer with reduced motion, with Battery saver, on a phone the low-end step-down has
 *     lowered, without WebGL, and after a lost WebGL context.
 *
 *   bun scripts/three-switch-check.ts [<id> ...] [--url=<origin>] [--shots=<folder>]
 */
import { mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { startServer } from "./arcade-perf";
import { warmUp } from "./browser-load";

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = asked.length ? asked : [...THREE_ENGINE_GAMES];
const SHOTS = arg("shots");
let failures = 0;
const ok = (good: boolean, what: string) => {
  if (!good) failures++;
  console.log(`${good ? "PASS" : "FAIL"} ${what}`);
};

type Mode =
  "3D" | "reduced motion" | "Battery saver" | "low-end" | "no WebGL" | "a lost WebGL context";
const FALLBACKS: Mode[] = ["reduced motion", "Battery saver", "low-end", "no WebGL"];

const shown = (page: Page) =>
  page.evaluate(() => {
    const three = document.querySelector<HTMLCanvasElement>("canvas[data-three-view]");
    return {
      stage: !!document.querySelector("[data-game-stage] canvas"),
      three:
        !!three &&
        getComputedStyle(three).visibility === "visible" &&
        !!document.querySelector("[data-three-shown]"),
    };
  });

async function open(browser: Browser, origin: string, game: string, mode: Mode) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: mode === "reduced motion" ? "reduce" : "no-preference",
  });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]!));
    await page.addInitScript(`window.__duelzEffects = ${mode === "low-end" ? 1 : '"full"'};`);
    if (mode === "Battery saver")
      await page.addInitScript(
        `try { localStorage.setItem("duelz-battery-saver:v1", "1"); } catch {}`,
      );
    if (mode === "no WebGL")
      await page.addInitScript(
        `(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : get.call(this, k, o); }; })();`,
      );
    const ready = page.getByRole("button", { name: /ready/i }).first();
    // A dev server still compiling can leave a page waiting for good: loaded again, up to twice, before anything is judged.
    for (let tries = 0; ; tries++) {
      try {
        await page.goto(`${origin}/practice?game=${game}`, { timeout: 60_000 });
        await ready.waitFor({ timeout: 40_000 });
        break;
      } catch (error) {
        if (tries === 2) throw error;
      }
    }
    await ready.click();
    await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 60_000 });
    for (let i = 0; i < (mode === "3D" ? 60 : 6) && !(await shown(page)).three; i++)
      await page.waitForTimeout(500);
    const before = await shown(page);
    if (SHOTS && mode === "3D") {
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${SHOTS}/${game}.png` });
    }
    const lost = { stage: false, three: true };
    if (mode === "3D" && before.three) {
      // The phone takes the picture away mid-round: the same round carries on in 2D.
      await page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>("canvas[data-three-view]");
        c?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      });
      for (let i = 0; i < 20 && (await shown(page)).three; i++) await page.waitForTimeout(300);
      Object.assign(lost, await shown(page));
    }
    return { ...before, lost, errors };
  } finally {
    await context.close();
  }
}

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
ok(
  THREE_ENGINE_GAMES.length > 0 && THREE_ENGINE_GAMES.every((g) => g in THREE_VIEWS),
  `every game switched on has a 3D view (${THREE_ENGINE_GAMES.join(", ")})`,
);
const { chromium } = await import("playwright");
const { origin, proc } = await startServer(arg("url"), 5196);
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium",
});
try {
  await warmUp(browser, `${origin}/practice?game=${games[0]}`, (p: Page) =>
    p.getByRole("button", { name: /ready/i }).first().waitFor({ timeout: 300_000 }),
  );
  for (const game of games) {
    const on = await open(browser, origin, game, "3D");
    const errs = (e: string[]) => (e.length ? ` (errors: ${e.slice(0, 2).join("; ")})` : "");
    ok(
      on.three && !on.errors.length,
      `${game}: the 3D view draws with the shipped switch${errs(on.errors)}`,
    );
    ok(on.lost.stage && !on.lost.three, `${game}: a lost WebGL context carries on in 2D`);
    // One page at a time: several at once run the dev server out of memory.
    for (const mode of FALLBACKS) {
      const r = await open(browser, origin, game, mode);
      ok(r.stage && !r.three && !r.errors.length, `${game}: ${mode} draws in 2D${errs(r.errors)}`);
    }
  }
} finally {
  await browser.close();
  if (proc?.pid)
    try {
      process.kill(-proc.pid);
    } catch {
      /* gone */
    }
}
console.log(failures ? `three-switch-check: ${failures} FAIL` : "three-switch-check: all PASS");
process.exit(failures ? 1 : 0);
