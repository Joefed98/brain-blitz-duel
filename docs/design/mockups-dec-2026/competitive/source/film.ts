/** The search clips, a frame at a time so none is dropped: bun film.ts <origin> <out dir> <A|B|C> */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen } from "../../../../../scripts/theme-screens";
import { BASES } from "./jobs";
const [origin, out, dir] = process.argv.slice(2) as [string, string, string], FPS = 30;
mkdirSync(out, { recursive: true }); fixThemeClock();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
/** Found after 5.6 s; and a wait of 31 s, joined at 0:27. */
const CLIPS = [{ id: "found", from: 0, to: 8600, foundAt: 5600 }, { id: "long-wait", from: 27000, to: 34000, foundAt: 31000 }];
await Promise.all(CLIPS.map(async (k) => {
  const { page } = await openThemeScreen(b, origin, BASES.bare!(), { name: "f", w: 390, h: 844, scale: 2, reducedMotion: true } as never);
  await page.evaluate(async () => { await import(/* @vite-ignore */ "/docs/design/mockups-dec-2026/competitive/source/mount.tsx" as string); });
  const seek = (t: number) => page.evaluate(([d, t, f]) => (window as never as { mock: (a: string, b: object) => void }).mock("search", { dir: d, t, foundAt: f, again: 1 }), [dir, t, k.foundAt] as const);
  await seek(k.from); await page.waitForTimeout(900);
  const cdp = await page.context().newCDPSession(page);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${out}/4${dir}-${k.id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  for (let t = k.from; t <= k.to; t += 1000 / FPS) {
    await seek(t);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 95 });
    if (!ff.stdin.write(Buffer.from(data, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r));
}));
await b.close(); console.log("filmed", dir); process.exit(0);
