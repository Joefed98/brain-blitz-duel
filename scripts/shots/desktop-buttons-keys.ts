/**
 * Live proof for the hidden pads (stage 2a PR 5, 29 Nov 2026). A review tool, not a check:
 *   bun scripts/shots/desktop-buttons-keys.ts --url=<origin> [--out=<dir>]
 * For each hidden-pad game at 1366×768: the pad is not on screen, an arrow key still changes the board (the same frame differs after
 * the key), and in the Mouse scheme the pad is back for Topsy-Turvy and Fission (the games whose pad is the mouse's only mover) and
 * still hidden for Labyrinth, Skid and Heave (a drag moves them).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? ".shots/desktop-buttons-keys";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const CASES: { game: string; pad: string; key: string; hold: number }[] = [
  { game: "gravity", pad: '[data-game-controls="arrows"]', key: "ArrowRight", hold: 80 },
  { game: "iceslide", pad: '[data-game-controls="arrows"]', key: "ArrowRight", hold: 80 },
  { game: "push", pad: '[data-game-controls="arrows"]', key: "ArrowRight", hold: 80 },
  { game: "maze", pad: '[data-game-controls="arrows"]', key: "ArrowRight", hold: 80 },
  { game: "burst", pad: '[data-game-controls="pad"]', key: "ArrowRight", hold: 900 },
];
let failed = 0;
for (const scheme of ["keys", "mouse"] as const) {
  for (const c of CASES) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(([g, s]) => { try { localStorage.setItem("duelz-game-controls:v1", JSON.stringify({ games: { [g!]: s } })); localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* none */ } }, [c.game, scheme] as const);
    const page = await ctx.newPage();
    await page.goto(practiceGameUrl(origin, c.game), { waitUntil: "domcontentloaded" });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 90_000 });
    await ready.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(3500);
    const padShown = await page.locator(c.pad).first().isVisible().catch(() => false);
    const expectShown = scheme === "mouse" && (c.game === "gravity" || c.game === "burst");
    const stage = page.locator("[data-game-stage]").first();
    const before = await stage.screenshot();
    let moved = "n/a";
    if (scheme === "keys") {
      await page.keyboard.down(c.key);
      await page.waitForTimeout(c.hold);
      await page.keyboard.up(c.key);
      await page.waitForTimeout(400);
      moved = Buffer.compare(before, await stage.screenshot()) !== 0 ? "yes" : "NO";
    }
    const ok = padShown === expectShown && (scheme !== "keys" || moved === "yes");
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} ${c.game.padEnd(9)} scheme=${scheme.padEnd(5)} pad ${padShown ? "shown" : "hidden"} (want ${expectShown ? "shown" : "hidden"}) key moved the board: ${moved}`);
    await page.screenshot({ path: join(out, `${c.game}-${scheme}.png`) });
    await ctx.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
