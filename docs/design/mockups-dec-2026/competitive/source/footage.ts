/**
 * Photographs real game screens playing stored runs, a frame at a time on a stopped clock:
 * bun footage.ts <origin> <out dir> <fps> <json of {id, shot, frames}…>. The pictures are the mockups' screens: nothing is drawn by hand.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen } from "../../../../../scripts/theme-screens";
import { BASES } from "./jobs";
const [origin, out, fps, list] = process.argv.slice(2) as [string, string, string, string];
const jobs = JSON.parse(list) as { id: string; frames: number; shot: { w: number; h: number } }[]; fixThemeClock();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) {
  const { page, context } = await openThemeScreen(b, origin, BASES.bare!(), { name: "f", w: 390, h: 844, scale: 2, reducedMotion: false } as never);
  page.on("pageerror", (e) => console.log("ERR", j!.id, e.message)); page.on("console", (m) => m.type() === "error" && console.log("console", j!.id, m.text().slice(0, 200)));
  mkdirSync(`${out}/${j.id}`, { recursive: true });
  await page.evaluate(async () => { await import(/* @vite-ignore */ "/docs/design/mockups-dec-2026/competitive/source/play-mount.tsx" as string); });
  await page.evaluate(() => document.fonts.ready);
  await page.clock.install(); await page.clock.pauseAt(Date.now() + 1000).catch(() => 0);
  await page.addStyleTag({ content: "[data-demo-marks]{display:none!important}.intro-demo{height:100%!important;max-height:none!important;aspect-ratio:auto!important;border:0!important;border-radius:0!important}" });
  void page.evaluate((s) => void (window as never as { play: (s: unknown) => Promise<void> }).play(s), j.shot);
  const now = () => page.evaluate(() => Number(document.querySelector("[data-staged-at]")?.getAttribute("data-staged-at")?.split(":")[2] ?? -1));
  for (let i = 0; i < 400 && (await now()) < 0; i++) { await page.clock.runFor(17); await page.waitForTimeout(60); }
  const cdp = await context.newCDPSession(page), at: string[] = [];
  for (let i = 0; i < j.frames; i++) {
    await page.clock.runFor(1000 / Number(fps));
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88, clip: { x: 0, y: 0, width: j.shot.w, height: j.shot.h, scale: 1 } });
    writeFileSync(`${out}/${j.id}/${String(i).padStart(4, "0")}.jpg`, Buffer.from(data, "base64"));
    at.push(await page.evaluate(() => document.querySelector("[data-staged-at]")!.getAttribute("data-staged-at")!));
  }
  writeFileSync(`${out}/${j.id}/at.json`, JSON.stringify(at)); console.log(j.id, j.frames, at[0], at.at(-1));
  await context.close();
} };
await Promise.all([run(), run(), run()]); await b.close(); process.exit(0);
