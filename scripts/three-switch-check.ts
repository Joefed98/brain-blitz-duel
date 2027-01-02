/**
 * three-switch-check (24 Dec 2026, Joe's decision to switch the 3D view on; headless Chromium): every game in
 * THREE_ENGINE_GAMES on the real practice screen at 390x844, with the shipped switch and no override.
 *
 *  1. Each listed game has a 3D view (THREE_VIEWS); its 3D canvas shows with no page error and paints a picture of its own
 *     (the play screen loses it when that canvas alone is hidden). Nothing here is a claim about speed.
 *  2. Each falls back to its 2D renderer with reduced motion, with Battery saver, on a phone the low-end step-down has
 *     lowered, without WebGL, and after a lost WebGL context.
 *
 *   bun scripts/three-switch-check.ts [<id> ...] [--part=k/n] [--url=<origin>] [--shots=<folder>]
 * In parts since 2 Jan 2027 (.github/ci/shards.ts): with 19 games, seven rounds each, one run alone no longer ended inside its limit
 * on a busy machine. Every game is in exactly one part.
 */
import { mkdirSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { Browser, Page } from "playwright";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { RETIRED_TYPES } from "../src/lib/duel/catalogue";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { startServer } from "./arcade-perf";
import { warmUp } from "./browser-load";

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
/** The game a view belongs to, where they are not the same name: Swerve's race (swerveRev 6) has a view of its own. */
const PAGE: Readonly<Record<string, string>> = { swerverace: "swerve" };
/** The 3D games Practice deals in 3D: no retired game (it can't be opened), nor Roofbound (drawn in 2D since flipRev 19). Joe's yes, 2 Jan 2027. */
const DEALT = THREE_ENGINE_GAMES.filter((g) => !RETIRED_TYPES.has((PAGE[g] ?? g) as never) && g !== "flip");
const games = asked.length ? asked : DEALT.filter((_, i) => i % parts === part - 1);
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

/** How much of the 3D canvas's place on screen it paints (0 to 1), and in how many colours: the screen with and without it. */
async function painted(page: Page): Promise<{ share: number; colours: number }> {
  const clip = await page.evaluate(() => {
    const b = document.querySelector("canvas[data-three-view]")!.getBoundingClientRect();
    const [x, y] = [Math.max(0, b.x), Math.max(0, b.y)];
    return {
      x,
      y,
      width: Math.min(innerWidth, b.right) - x,
      height: Math.min(innerHeight, b.bottom) - y,
    };
  });
  const pixels = async () => {
    const img = await loadImage(await page.screenshot({ clip }));
    const g = createCanvas(img.width, img.height).getContext("2d");
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, img.width, img.height).data;
  };
  const hide = (value: string) =>
    page.evaluate((v) => {
      const c = document.querySelector<HTMLCanvasElement>("canvas[data-three-view]");
      if (c) c.style.opacity = v;
    }, value);
  const on = await pixels();
  await hide("0");
  const off = await pixels();
  await hide("");
  let changed = 0;
  const colours = new Set<number>();
  for (let i = 0; i < on.length; i += 4) {
    const far =
      Math.abs(on[i]! - off[i]!) +
      Math.abs(on[i + 1]! - off[i + 1]!) +
      Math.abs(on[i + 2]! - off[i + 2]!);
    if (far <= 12) continue;
    changed++;
    colours.add(((on[i]! >> 4) << 8) | ((on[i + 1]! >> 4) << 4) | (on[i + 2]! >> 4));
  }
  return { share: changed / (on.length / 4), colours: colours.size };
}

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
        await page.goto(`${origin}/practice?game=${PAGE[game] ?? game}`, { timeout: 60_000 });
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
    const paint = mode === "3D" && before.three ? await painted(page) : { share: 0, colours: 0 };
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
    return { ...before, paint, lost, errors };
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
  await warmUp(browser, `${origin}/practice?game=${PAGE[games[0]!] ?? games[0]}`, (p: Page) =>
    p.getByRole("button", { name: /ready/i }).first().waitFor({ timeout: 300_000 }),
  );
  for (const game of games) {
    const on = await open(browser, origin, game, "3D");
    const errs = (e: string[]) => (e.length ? ` (errors: ${e.slice(0, 2).join("; ")})` : "");
    ok(
      on.three && !on.errors.length,
      `${game}: the 3D view starts with the shipped switch${errs(on.errors)}`,
    );
    ok(
      on.paint.share > 0.25 && on.paint.colours > 16,
      `${game}: the 3D view draws (${Math.round(on.paint.share * 100)}% of its place on screen, ${on.paint.colours} colours)`,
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
