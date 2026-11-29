/**
 * Game-feel C4 review shots (lane C, 29 Nov 2026; a design tool, not a check): the last ten seconds' Surge on a live
 * practice round, the header and lane A's timer in view. For each game and size it lets the round run down and:
 *
 *  - stills: at the 10 s mark (the gold edge flash at its peak, 160 ms in) and at 7 s and 2 s (the beat's peak, 180 ms
 *    after the timer moves to that second), every animation on the page paused at that instant so the timer's own red pulse and the edge's
 *    beat are seen together: <game>-<w>x<h>-<theme>-<tag>-s10.png, -s7.png, -s2.png;
 *  - with --video: the last eleven seconds recorded (the browser's screencast frames, encoded by the system ffmpeg):
 *    <game>-<w>x<h>-<theme>-last10.mp4.
 *
 *   bun scripts/shots/feel-surge-shots.ts [--url=<origin>] [--tag=after|before] [--out=<dir>] [--games=skyline,tripeaks]
 *     [--sizes=375x667,390x844,1366x768] [--themes=dark,light] [--reduced] [--video]
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel-surge";
const GAMES = (arg("games") ?? "skyline,tripeaks").split(",");
const SIZES = (arg("sizes") ?? "375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark").split(",");
const REDUCED = process.argv.includes("--reduced");
const VIDEO = process.argv.includes("--video");
const PORT = 5263;

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  const url = arg("url");
  if (url) return { origin: url.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, NODE_OPTIONS: `${process.env["NODE_OPTIONS"] ?? ""} --max-old-space-size=5120`.trim() },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 180; i++) {
    try {
      if ((await fetch(`${origin}/practice`)).ok) return { origin, proc };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}

/** Waits for the timer to move to `seconds`, then `ms` later pauses every animation on the page (returns its label). */
async function freezeAt(page: Page, seconds: number, ms: number): Promise<string | null> {
  return page.evaluate(
    ({ seconds, ms }) =>
      new Promise<string | null>((done) => {
        const timer = document.querySelector('[role="timer"]');
        if (!timer) return done(null);
        const hit = () => (timer.getAttribute("aria-label") ?? "").startsWith(`${seconds} second`);
        const go = () =>
          setTimeout(() => {
            for (const a of document.getAnimations()) a.pause();
            done(timer.getAttribute("aria-label"));
          }, ms);
        if (hit()) return go();
        const watch = new MutationObserver(() => {
          if (!hit()) return;
          watch.disconnect();
          go();
        });
        watch.observe(timer, { attributes: true, attributeFilter: ["aria-label"] });
      }),
    { seconds, ms },
  );
}

const resume = (page: Page) => page.evaluate(() => document.getAnimations().forEach((a) => a.play()));

const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
mkdirSync(OUT, { recursive: true });
try {
  for (const game of GAMES)
    for (const size of SIZES)
      for (const theme of THEMES) {
        const desktop = size[0] >= 1024;
        if (desktop && theme === "light") continue;
        const name = `${game}-${size[0]}x${size[1]}-${theme}${REDUCED ? "-reduced" : ""}-${TAG}`;
        const context = await browser.newContext({
          viewport: { width: size[0], height: size[1] },
          deviceScaleFactor: desktop ? 1 : 2,
          colorScheme: theme === "light" ? "light" : "dark",
          reducedMotion: REDUCED ? "reduce" : "no-preference",
          ...(desktop ? {} : { hasTouch: true, isMobile: true }),
        });
        if (theme === "light") await context.addInitScript(`document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
        const page = await context.newPage();
        try {
          await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
          await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await page.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 30_000 });
          if (VIDEO) {
            await freezeAt(page, 12, 0);
            await resume(page);
            const cdp = await context.newCDPSession(page);
            const frames: Buffer[] = [];
            cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number }) => {
              frames.push(Buffer.from(f.data, "base64"));
              void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
            });
            const began = Date.now();
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 });
            await page.waitForTimeout(12_500);
            await cdp.send("Page.stopScreencast");
            const secs = (Date.now() - began) / 1000;
            const dir = join(OUT, `frames-${name}`);
            mkdirSync(dir, { recursive: true });
            frames.forEach((buf, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), buf));
            const out = join(OUT, `${name}-last10.mp4`);
            const rate = Math.max(5, Math.round(frames.length / secs));
            spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
            rmSync(dir, { recursive: true, force: true });
            console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            continue;
          }
          for (const [s, ms] of [[10, 160], [7, 180], [2, 180]] as const) {
            const label = await freezeAt(page, s, ms);
            await page.screenshot({ path: join(OUT, `${name}-s${s}.png`) });
            console.log(`${name} s${s}: ${label}`);
            await resume(page);
          }
        } catch (error) {
          console.log(`${name}: ${String(error).split("\n")[0]}`);
        } finally {
          await context.close();
        }
      }
} finally {
  await browser.close();
  if (proc?.pid) {
    try {
      process.kill(-proc.pid);
    } catch {
      /* already gone */
    }
  }
}
