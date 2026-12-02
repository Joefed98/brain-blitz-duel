/**
 * The screen edge's three emphatic effects, review frames (lane C, Joe 2 Dec 2026; a design tool, not a check): a live
 * practice round of Breaker with the shared edge driven through its own API (lib/feel/edge.ts), every animation paused at
 * each moment:
 *
 *  - go-<ms>: GO's green flash (`edgeFlash("green", "go")`) at 0, 300 and 700 ms;
 *  - beat-<s>s: the last ten seconds' red beat at its peak (18 % in) for 9, 5 and 1 s left (with the step's strength on a
 *    tree that has it: `surgeBeatStrength`);
 *  - oc-<ms>: Overcharge's held gold edge (`edgeHold("gold", "on")`) 300 and 1300 ms into the window (the pulse's top and
 *    its trough where it pulses).
 *
 *   bun scripts/shots/feel-edges-shots.ts [--tag=after|before] [--out=<dir>] [--size=390x844] [--port=5301] [--reduced]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel-edges";
const [W, H] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
const PORT = Number(arg("port") ?? 5301);
const REDUCED = process.argv.includes("--reduced");

const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true });
const origin = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 180; i++) {
  try {
    if ((await fetch(`${origin}/practice`)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 1000));
}
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
mkdirSync(OUT, { recursive: true });

/** Runs `call` in the page (with the edge module as `E` and the surge module as `S`), waits `ms`, pauses every animation. */
async function moment(page: Page, call: string, ms: number): Promise<void> {
  await page.evaluate(
    async ({ call, ms }) => {
      const E = await import(/* @vite-ignore */ "/src/lib/feel/edge.ts");
      const S = await import(/* @vite-ignore */ "/src/lib/feel/surge.ts");
      document.getAnimations().forEach((a) => a.cancel());
      new Function("E", "S", call)(E, S);
      await new Promise((r) => setTimeout(r, ms));
      document.getAnimations().forEach((a) => a.pause());
    },
    { call, ms },
  );
}

try {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: "dark", reducedMotion: REDUCED ? "reduce" : "no-preference", hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(practiceGameUrl(origin, "breaker"), { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 180_000 });
  await page.getByRole("button", { name: /^Ready/ }).first().click();
  await page.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(4500);
  // The game itself frozen first, so every frame shows the same board.
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });
  const name = (label: string) => join(OUT, `edge-${W}x${H}-dark${REDUCED ? "-reduced" : ""}-${TAG}-${label}.png`);
  for (const ms of [0, 300, 700]) {
    await moment(page, `E.edgeFlash("green", "go")`, ms);
    await page.screenshot({ path: name(`go-${ms}`) });
  }
  // 10 s left is the gold flash (at its peak, 10 % into its 1.8 s); the red beats from 9 s.
  await moment(page, `E.edgeFlash("gold", "flash", 1800)`, 180);
  await page.screenshot({ path: name(`beat-10s`) });
  for (const s of [9, 7, 5, 4, 1]) {
    await moment(page, `E.edgeFlash("red", "beat", undefined, S.surgeBeatStrength ? S.surgeBeatStrength(${s}) : undefined)`, Math.round(960 * 0.18));
    await page.screenshot({ path: name(`beat-${s}s`) });
  }
  for (const ms of [300, 1000, 1300]) {
    await moment(page, `E.edgeHold("gold", "off"); E.edgeHold("gold", "on")`, ms);
    await page.screenshot({ path: name(`oc-${ms}`) });
  }
  console.log(`${TAG}: done`);
  await context.close();
} finally {
  await browser.close();
  try {
    process.kill(-proc.pid!);
  } catch {
    /* gone */
  }
}
