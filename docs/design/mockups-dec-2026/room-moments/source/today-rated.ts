/** Films rated's moments as they are today: the search, then a promotion, a division up and a demotion. bun today-rated.ts --out=<dir> [--size=WxH] [--fps=30] */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startSafeAreaServer } from "../../../../../scripts/safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../../../../../scripts/theme-screens";
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = arg("out")!,
  FPS = Number(arg("fps") ?? 30),
  [W, H] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({
  cacheDir: `node_modules/.vite-today-rated-${W}`,
  buildId: "today",
});
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
});
for (const [screen, ms] of [
  ["searching", 3000],
  ["result-promoted", 4500],
  ["result-division-up", 4000],
  ["result-demoted", 4000],
] as const) {
  const { page, context } = await openThemeScreen(
    browser,
    server.origin,
    { name: "today", mode: "rated", globals: { __harnessRated: { screen } } } as never,
    { name: "phone", w: W, h: H, scale: 2 } as never,
    async (ctx) => {
      await ctx.clock.install({ time: Date.parse("2026-12-24T20:00:00.000Z") });
    },
  );
  const cdp = await context.newCDPSession(page);
  await page.evaluate(() => {
    const seen = new WeakMap<Animation, number>();
    (window as never as { __step: (ms: number) => void }).__step = (ms) => {
      for (const a of document.getAnimations()) {
        let at = seen.get(a);
        if (at === undefined) {
          at = 0;
          a.pause();
        } else at += ms;
        seen.set(a, at);
        const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity);
        if (at >= end && Number.isFinite(end)) {
          try {
            a.finish();
          } catch {
            a.currentTime = end;
          }
        } else a.currentTime = at;
      }
    };
  });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-r",
      String(FPS),
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      `${OUT}/${screen}.mp4`,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const n = Math.round((ms / 1000) * FPS);
  for (let i = 0; i < n; i++) {
    const dt = Math.round(((i + 1) * 1000) / FPS) - Math.round((i * 1000) / FPS);
    await page.clock.runFor(dt);
    await page.evaluate((m) => (window as never as { __step: (ms: number) => void }).__step(m), dt);
    const shot = await cdp.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 92,
      optimizeForSpeed: true,
    });
    if (!ff.stdin!.write(Buffer.from(shot.data, "base64")))
      await new Promise((r) => ff.stdin!.once("drain", r));
    if (i === 0 || i === n - 1)
      writeFileSync(
        `${OUT}/${screen}-${i ? "last" : "first"}.png`,
        Buffer.from((await cdp.send("Page.captureScreenshot", { format: "png" })).data, "base64"),
      );
  }
  const done = new Promise((r) => ff.on("close", r));
  ff.stdin!.end();
  await done;
  await context.close();
  console.log(screen);
}
await browser.close();
await server.close();
process.exit(0);
