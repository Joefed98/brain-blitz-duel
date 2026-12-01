/**
 * Shots of the race strip on /dev-design (stage 2a PR 4): `bun scripts/shots/race-strip-shots.ts [--url=<origin>] [--out=<dir>]`.
 * Starts its own dev server unless --url is given. Dark and light at 375×667, 390×844 and 1366×768.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const out = arg("out") ?? "screenshots/frame-2a-nov-2026/pr4-race-strip";
mkdirSync(out, { recursive: true });
let url = arg("url");
let server: ReturnType<typeof spawn> | undefined;
if (!url) {
  const port = 5190 + Math.floor(Math.random() * 50);
  server = spawn("bunx", ["vite", "dev", "--port", String(port), "--strictPort"], { stdio: "ignore" });
  url = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(url)).ok) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
}
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
try {
  for (const [w, h] of [[375, 667], [390, 844], [1366, 768]] as const) {
    for (const theme of ["dark", "light"] as const) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      await ctx.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", "{}"); } catch { /* none */ } });
      const page = await ctx.newPage();
      await page.goto(`${url}/dev-design`, { waitUntil: "networkidle", timeout: 90_000 });
      await page.evaluate((t) => { if (t === "light") document.documentElement.setAttribute("data-theme", "light"); }, theme);
      const section = page.locator("[data-race-strip-showcase]");
      await section.waitFor({ timeout: 60_000 });
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await section.screenshot({ path: join(out, `race-strip-${w}x${h}-${theme}.png`) });
      await ctx.close();
    }
  }
  console.log(`wrote shots to ${out}`);
} finally {
  await browser.close();
  server?.kill();
}
