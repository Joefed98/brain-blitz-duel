/**
 * Overcharge review shots (lane C, set 2, 29 Nov 2026; a design tool, not a check): a live practice round of an
 * Overcharge game left to run until its seeded 8 s window, the whole sequence photographed from the shared feel layer's
 * own markup (the edge's held glow, `.feel-edge-hold[data-mode]`; no in-game pill since Joe's decision of 29 Nov 2026):
 *
 *  - <game>-<w>x<h>-<theme>[-reduced]-<tag>-1-build.png   the edge building, 1.2 s into the warning (1.5 s before it)
 *  - …-2-on.png                                            the window, 2 s in: the steady gold edge
 *  - …-3-end-bright.png / -4-end-dim.png                   the end's second slow pulse, bright then dim
 *  - …-5-after.png                                         1 s after it ends: nothing left
 *  - with --video: the sequence recorded (the browser's screencast, encoded by the system ffmpeg), …-overcharge.mp4
 *
 * Every animation on the page is paused for each still, so the frame is exactly that moment. A round with no
 * window (an older stamp, "before") records only "-none.png" at the same point in the run.
 *
 *   bun scripts/shots/overcharge-shots.ts [--url=<origin>] [--tag=after|before] [--out=<dir>] [--games=breaker]
 *     [--sizes=375x667,390x844] [--themes=dark,light] [--reduced] [--video] [--bot[=near]]
 *
 * --bot (stage 12 O1, 3 Dec 2026): the round is the game's intro example deal, played by its skill-band bot through the
 * dev-only audit hook (src/lib/arcade/auditInput.ts, as the screenshot audit plays it), so games that end in seconds
 * without input (Hover, Fission, Wavefront) reach their window.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";
import { auditBotLog } from "../audit/botLog";
import type { SkillLevel } from "../arcade-skill-bands/human";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/overcharge";
const GAMES = (arg("games") ?? "breaker").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const VIDEO = process.argv.includes("--video");
const PORT = Number(arg("port") ?? 5264);
const BOT = process.argv.find((a) => a === "--bot" || a.startsWith("--bot="));
const BOT_LEVEL = (BOT?.includes("=") ? BOT.slice(6) : "near") as SkillLevel;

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

/** Waits until `selector` matches (up to `timeoutMs`), then `ms` later pauses every animation; true when it matched. */
async function freezeOn(page: Page, selector: string, ms: number, timeoutMs: number): Promise<boolean> {
  return page.evaluate(
    ({ selector, ms, timeoutMs }) =>
      new Promise<boolean>((done) => {
        const go = () =>
          setTimeout(() => {
            for (const a of document.getAnimations()) a.pause();
            done(true);
          }, ms);
        if (document.querySelector(selector)) return go();
        const watch = new MutationObserver(() => {
          if (!document.querySelector(selector)) return;
          watch.disconnect();
          clearTimeout(give);
          go();
        });
        const give = setTimeout(() => {
          watch.disconnect();
          done(false);
        }, timeoutMs);
        watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-mode", "data-phase"] });
      }),
    { selector, ms, timeoutMs },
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
        if (BOT) {
          const log = await auditBotLog(game, BOT_LEVEL);
          if (!log) throw new Error(`${game}: no skill-band bot`);
          await context.addInitScript((input) => {
            (window as unknown as { __DUELZ_AUDIT_INPUT__?: unknown }).__DUELZ_AUDIT_INPUT__ = input;
          }, { events: log.events, taps: log.taps });
        }
        const page = await context.newPage();
        if (BOT) {
          // The intro example deal (the audit's rewrite of practice's deal request), so the bot's log is for this round.
          await page.route("**/_serverFn/**", (route) => {
            const body = route.request().postData() ?? "";
            const id = route.request().url().split("/_serverFn/")[1]?.split("?")[0] ?? "";
            let name = id;
            try {
              name = Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
            } catch {
              /* not base64 */
            }
            if (!/practiceGenerate/.test(name)) return route.continue();
            return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
          });
        }
        try {
          await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
          await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await page.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 30_000 });
          // The window opens between 22.5 s and 50.5 s into a 90 s run, after the 3-2-1.
          const WAIT = 75_000;
          if (VIDEO) {
            if (!(await freezeOn(page, '.feel-edge-hold[data-mode="build"]', 0, WAIT))) throw new Error("no Overcharge window in this round");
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
            const out = join(OUT, `${name}-overcharge.mp4`);
            const rate = Math.max(5, Math.round(frames.length / secs));
            spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
            rmSync(dir, { recursive: true, force: true });
            console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            continue;
          }
          const steps: [string, string, number][] = [
            ["1-build", '.feel-edge-hold[data-mode="build"]', 1200],
            ["2-on", '.feel-edge-hold[data-mode="on"]', 2000],
            ["3-end-bright", '.feel-edge-hold[data-mode="ending"]', 500],
            ["4-end-dim", '.feel-edge-hold[data-mode="ending"]', 750],
            ["5-after", '.feel-edge-hold[data-mode="off"]', 1000],
          ];
          let first = true;
          for (const [label, selector, ms] of steps) {
            // The dim frame is the same pulse a quarter-second later: resume from the bright still and wait again.
            const hit = await freezeOn(page, selector, label === "4-end-dim" ? ms - 500 : ms, first ? WAIT : 20_000);
            if (!hit) {
              if (first) {
                await page.screenshot({ path: join(OUT, `${name}-none.png`) });
                console.log(`${name}: no Overcharge window in ${WAIT / 1000} s (none.png)`);
              } else console.log(`${name} ${label}: not reached`);
              break;
            }
            first = false;
            await page.screenshot({ path: join(OUT, `${name}-${label}.png`) });
            console.log(`${name} ${label}`);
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
