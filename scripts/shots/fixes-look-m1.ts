/**
 * Look fixes M1 (Dec 2026): a frame strip of the room settings sheet closing (Page.startScreencast, frames stamped by the
 * browser). Before the fix the sheet is gone in the first frame; after it slides out and the scrim fades.
 * `bun scripts/shots/fixes-look-m1.ts [--out=<dir>] [--tag=after] [--reduced]`
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = flag("out", ".shots/m1");
const tag = flag("tag", "after");
const reduced = args.includes("--reduced");
mkdirSync(out, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))!;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "fixes-look-m1" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const screen: ThemeScreen = { name: "lobby", mode: "room", room: room("waiting", "starting", { players: 3 }), waitMs: 600 };
  const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: "390x844", w: 390, h: 844, ...(reduced ? { reducedMotion: true } : {}) });
  await page.locator("[data-room-settings]").click();
  await page.locator("[data-room-settings-sheet]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(700);
  const client = await context.newCDPSession(page);
  const frames: { t: number; data: string }[] = [];
  client.on("Page.screencastFrame", (f: { data: string; metadata: { timestamp: number }; sessionId: number }) => {
    frames.push({ t: f.metadata.timestamp * 1000, data: f.data });
    void client.send("Page.screencastFrameAck", { sessionId: f.sessionId });
  });
  await client.send("Page.startScreencast", { format: "jpeg", quality: 60, everyNthFrame: 1 });
  await page.waitForTimeout(150);
  const closeAt = Date.now();
  const t0 = frames.length ? frames[frames.length - 1]!.t : 0;
  await page.locator("[data-room-settings-sheet] button[aria-label^='Close']").first().click();
  await page.waitForTimeout(700);
  await client.send("Page.stopScreencast");
  // Frames from the click on: pick up to six spread across the first 450 ms.
  const start = frames.find((f) => f.t >= t0)?.t ?? t0;
  const after = frames.filter((f) => f.t >= start);
  const wanted = [0, 60, 120, 180, 260, 400];
  const picks = wanted.map((ms) => after.find((f) => f.t - after[0]!.t >= ms) ?? after[after.length - 1]!).filter(Boolean);
  const imgs = await Promise.all(picks.map((f) => loadImage(Buffer.from(f.data, "base64"))));
  const w = 195;
  const h = Math.round((imgs[0]!.height / imgs[0]!.width) * w);
  const canvas = createCanvas(w * imgs.length, h + 22);
  const g = canvas.getContext("2d");
  g.fillStyle = "#04060C";
  g.fillRect(0, 0, canvas.width, canvas.height);
  imgs.forEach((img, i) => {
    g.drawImage(img, i * w, 22, w, h);
    g.fillStyle = "#F2C75C";
    g.font = "13px sans-serif";
    g.fillText(`+${Math.round(picks[i]!.t - after[0]!.t)} ms`, i * w + 6, 15);
  });
  writeFileSync(`${out}/sheet-close-strip-${tag}${reduced ? "-reduced" : ""}.png`, canvas.toBuffer("image/png"));
  console.log(`${frames.length} frames; strip written (${picks.length} frames, ${Date.now() - closeAt} ms)`);
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
