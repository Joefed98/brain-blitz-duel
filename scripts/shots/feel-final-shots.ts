/**
 * The final round's ambience, review shots (lane C, Joe 30 Nov 2026; a design tool, not a check): a live practice round
 * of a pilot with lane B's signal sent as a room's final round would send it (`setFinalRound({ mode: "room", game })`,
 * lib/feel/finalRound.ts; practice itself never shows it), then:
 *
 *  - stills: <game>-<w>x<h>-<theme>[-reduced]-<tag>.png, every animation and the embers' loop running, 3.2 s after the
 *    signal (the embers rising, the spotlight in place); "before" shoots the same moment with no signal;
 *  - with --video: 8 s from the signal (the browser's screencast, encoded by the system ffmpeg), …-final.mp4.
 *
 *  - with --combo=N: a combo of N set (lib/feel/combo.ts) 400 ms before the still, or 2 s into the clip, so the final
 *    round's embers and vignette are seen with the combo's edge glow and crackle (lib/feel/crackle.ts); --signal sends the
 *    final round's signal whatever the tag (to compare crackle before and after on the same ambience).
 *
 *   bun scripts/shots/feel-final-shots.ts [--url=<origin>] [--tag=after|before] [--out=<dir>] [--games=breaker,matchup]
 *     [--sizes=375x667,390x844] [--themes=dark,light] [--reduced] [--video] [--combo=12] [--signal]
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel-final";
const GAMES = (arg("games") ?? "breaker,matchup").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const VIDEO = process.argv.includes("--video");
const PORT = Number(arg("port") ?? 5267);
const COMBO = Number(arg("combo") ?? 0);
const SIGNAL = TAG !== "before" || process.argv.includes("--signal");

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

const signal = (page: Page, game: string) =>
  page.evaluate(async (game) => {
    const store = (await import(/* @vite-ignore */ "/src/lib/feel/finalRound.ts")) as { setFinalRound: (s: { mode: string; game: string } | null) => void };
    store.setFinalRound({ mode: "room", game });
  }, game);

const combo = (page: Page, game: string, n: number) =>
  page.evaluate(
    async ({ game, n }) => {
      const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
      store.setCombo(game, n);
    },
    { game, n },
  );

const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
mkdirSync(OUT, { recursive: true });
try {
  for (const game of GAMES)
    for (const size of SIZES)
      for (const theme of THEMES) {
        const name = `${game}-${size[0]}x${size[1]}-${theme}${REDUCED ? "-reduced" : ""}${COMBO ? `-x${COMBO}` : ""}-${TAG}`;
        const context = await browser.newContext({
          viewport: { width: size[0], height: size[1] },
          deviceScaleFactor: 2,
          colorScheme: theme === "light" ? "light" : "dark",
          reducedMotion: REDUCED ? "reduce" : "no-preference",
          hasTouch: true,
          isMobile: true,
        });
        if (theme === "light") await context.addInitScript(`document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
        const page = await context.newPage();
        try {
          await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
          await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await page.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 30_000 });
          await page.waitForTimeout(4500);
          if (VIDEO) {
            const cdp = await context.newCDPSession(page);
            const frames: Buffer[] = [];
            cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number }) => {
              frames.push(Buffer.from(f.data, "base64"));
              void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
            });
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, everyNthFrame: 1 });
            const began = Date.now();
            if (SIGNAL) await signal(page, game);
            if (COMBO) {
              await page.waitForTimeout(2000);
              await combo(page, game, COMBO);
              await page.waitForTimeout(6000);
            } else await page.waitForTimeout(8000);
            await cdp.send("Page.stopScreencast");
            const secs = (Date.now() - began) / 1000;
            const dir = join(OUT, `frames-${name}`);
            mkdirSync(dir, { recursive: true });
            frames.forEach((buf, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), buf));
            const out = join(OUT, `${name}-final.mp4`);
            const rate = Math.max(5, Math.round(frames.length / secs));
            spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
            rmSync(dir, { recursive: true, force: true });
            console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            continue;
          }
          if (SIGNAL) await signal(page, game);
          if (COMBO) {
            await page.waitForTimeout(2800);
            await combo(page, game, COMBO);
            await page.waitForTimeout(400);
          } else await page.waitForTimeout(3200);
          await page.screenshot({ path: join(OUT, `${name}.png`) });
          console.log(name);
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
