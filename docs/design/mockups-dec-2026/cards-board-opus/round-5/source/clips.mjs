/**
 * Films the clips: every frame is drawn at its own time and pictured, then joined with ffmpeg.
 *   node clips.mjs [game-win|game-loss …]   ../clips/<game>-<win|loss>-390x844.mp4, 30 frames a second, 780 × 1688
 */
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../clips"), FPS = 30, W = 390, H = 844;
mkdirSync(out, { recursive: true });
const jobs = process.argv.length > 2 ? process.argv.slice(2) : ["tripeaks", "freecell", "fivehands", "rummy", "mahjong"].flatMap((g) => [`${g}-win`, `${g}-loss`]);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let j; (j = jobs.shift()); ) {
    const [g, kind] = j.split("-"), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => { console.log(j, "page error:", e.message); process.exitCode = 1; });
    await page.goto(`${pathToFileURL(join(here, "page.html"))}?game=${g}&clip=${kind}&w=${W}&h=${H}`);
    await page.waitForFunction(() => window.READY);
    await page.evaluate(() => document.fonts.ready);
    const frames = Math.round((await page.evaluate(() => window.LENGTH)) * FPS);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", FPS, "-c:v", "mjpeg", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", join(out, `${j}-390x844.mp4`)].map(String), { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())));
    for (let i = 0; i < frames; i++) {
      await page.evaluate((t) => window.at(t), i / FPS);
      if (!ff.stdin.write(await page.screenshot({ type: "jpeg", quality: 95 }))) await new Promise((ok) => ff.stdin.once("drain", ok));
    }
    ff.stdin.end();
    await done;
    await page.close();
    console.log(j, `${(frames / FPS).toFixed(1)} s`);
  }
}));
await browser.close();
