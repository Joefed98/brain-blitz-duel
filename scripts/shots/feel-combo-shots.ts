/**
 * Game-feel C2 review shots (lane C, 29 Nov 2026; a design tool, not a check): the milestone callouts and the charging
 * frame on a live practice round, with the game's header in view. For each game and size it opens the round, sets
 * the pilot's combo to each milestone through the feel kit's own store (src/lib/feel/combo.ts) and shoots the screen with
 * the callout held at the top of its burst and the crackle's strikes held lit. Before setting it, the game's frame loop
 * is stopped (requestAnimationFrame no longer runs it), so the game's own observer, which reports its real (small)
 * combo each frame, doesn't drain the charge between shots; the picture is the game as it was. Also records, per
 * shot, the callout's box against the play area and the header (report-<tag>.json).
 *
 *   bun scripts/shots/feel-combo-shots.ts [--url=<origin>] [--tag=after|before] [--out=<dir>]
 *     [--games=breaker,skyline] [--sizes=375x667,390x844,1366x768] [--themes=dark,light] [--reduced]
 *
 * "before" (run against main in a separate worktree) shoots the same screens with no combo moment to set.
 *
 * --video: instead of stills, a short recording per game: the combo set to ×8 and held for CLIP_S seconds, then to ×12
 * for as long, as <game>-<w>x<h>-<theme>-x8.mp4 and -x12.mp4: the browser's own screencast frames (Chrome DevTools
 * Protocol), encoded by the system ffmpeg at their measured rate (the game's frame loop stopped, as for the stills; the
 * crackle, the glow and the callout run live).
 *
 * --levels (30 Nov 2026): one clip per game, <game>-<w>x<h>-<theme>-<tag>-levels.mp4, of the four callout levels in turn
 * (×3, ×5, ×8, ×12, 1.6 s apart). --at=<ms> holds each still that far into its burst.
 *
 * --timings (29 Nov 2026, Joe's notes from the live build: the effects lengthened, lib/feel/timings.ts): one clip per game,
 * <game>-<w>x<h>-<theme>-timings.mp4, of every timing in the table, through the kit's own calls: ×3 (CHARGED, about 1.2 s),
 * ×5 then ×8 0.6 s later (OVERLOAD replacing SUPERCHARGED), the break (the drain over about a second), then the 10 s mark's
 * gold edge flash (about 1.8 s) and a red beat a second later, as the Surge plays them.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { rmSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel-combo";
const GAMES = (arg("games") ?? "breaker,skyline").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844,1366x768").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const VIDEO = process.argv.includes("--video");
const TIMINGS = process.argv.includes("--timings");
/** --at=<ms>: how far into the burst each still is held (150 by default; 500 shows the level effects mid-hold). */
const AT_MS = Number(arg("at") ?? 150);
/** --levels: one clip per game stepping through the four callout levels (×3, ×5, ×8, ×12, 1.6 s apart). */
const LEVELS = process.argv.includes("--levels");
const CLIP_S = 3.5;
const PORT = Number(arg("port") ?? 5262);
const STEPS = (arg("steps") ?? "3,5,8,12").split(",").map(Number);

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

/** Sets the combo, then holds the callout at `ms` into its burst (and the drain, if any, done). */
async function moment(page: Page, game: string, combo: number, ms: number) {
  return page.evaluate(
    async ({ game, combo, ms }) => {
      const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
      document.querySelectorAll("[data-shot-strike]").forEach((n) => n.remove());
      store.setCombo(game, combo);
      // At the crackle levels, until a strike is lit (at most 1 s).
      await new Promise((r) => setTimeout(r, 160));
      for (let i = 0; i < 25 && combo >= 8 && !document.querySelector(".feel-strike"); i++) await new Promise((r) => setTimeout(r, 40));
      const callout = document.querySelector<HTMLElement>(".feel-callout");
      // The callout and its level's own effects (the shimmer, the heat, the embers), all held at `ms` into the burst.
      for (const a of callout?.getAnimations({ subtree: true }) ?? []) {
        a.pause();
        a.currentTime = ms;
      }
      // A strike lives for 150–270 ms and is then removed; the shot keeps a lit copy of each one on screen.
      for (const g of document.querySelectorAll<SVGGElement>(".feel-strike")) {
        const copy = g.cloneNode(true) as SVGGElement;
        copy.removeAttribute("class");
        copy.setAttribute("data-shot-strike", "");
        copy.style.opacity = "1";
        g.parentNode?.appendChild(copy);
      }
      await new Promise((r) => setTimeout(r, 50));
      const box = (el: Element | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const word = callout?.querySelector(".feel-callout-word");
      return {
        word: word?.textContent ?? null,
        callout: box(word ?? null),
        arena: box(document.querySelector("[data-game-stage] [data-game-arena]")),
        frame: box(document.querySelector(".feel-frame")),
        strikes: document.querySelectorAll("[data-shot-strike]").length,
        level: document.querySelector<HTMLElement>(".feel-frame")?.dataset["level"] ?? null,
      };
    },
    { game, combo, ms },
  );
}

const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
mkdirSync(OUT, { recursive: true });
const report: Record<string, unknown> = {};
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
          await page.waitForTimeout(4500); // the countdown, then a few seconds of play
          // Stop the game's frame loop (and with it its combo observer): the shots set the combo themselves.
          await page.evaluate(() => {
            window.requestAnimationFrame = () => 0;
          });
          await page.waitForTimeout(100);
          if (LEVELS) {
            const cdp = await context.newCDPSession(page);
            const frames: Buffer[] = [];
            cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number }) => {
              frames.push(Buffer.from(f.data, "base64"));
              void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
            });
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, everyNthFrame: 1 });
            const began = Date.now();
            await page.waitForTimeout(300);
            for (const n of [3, 5, 8, 12]) {
              await page.evaluate(async ({ game, n }) => {
                const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
                store.setCombo(game, n);
              }, { game, n });
              await page.waitForTimeout(1600);
            }
            await cdp.send("Page.stopScreencast");
            const secs = (Date.now() - began) / 1000;
            const dir = join(OUT, `frames-${game}-levels`);
            mkdirSync(dir, { recursive: true });
            frames.forEach((buf, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), buf));
            const out = join(OUT, `${game}-${size[0]}x${size[1]}-${theme}${REDUCED ? "-reduced" : ""}-${TAG}-levels.mp4`);
            const rate = Math.max(5, Math.round(frames.length / secs));
            spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
            rmSync(dir, { recursive: true, force: true });
            console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            continue;
          }
          if (TIMINGS) {
            const cdp = await context.newCDPSession(page);
            const frames: Buffer[] = [];
            cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number }) => {
              frames.push(Buffer.from(f.data, "base64"));
              void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
            });
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 });
            const began = Date.now();
            const combo = (n: number) =>
              page.evaluate(async ({ game, n }) => {
                const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
                store.setCombo(game, n);
              }, { game, n });
            const edge = (tone: string, kind: string, surge: boolean) =>
              page.evaluate(async ({ tone, kind, surge }) => {
                const e = (await import(/* @vite-ignore */ "/src/lib/feel/edge.ts")) as { edgeFlash: (t: string, k: string, ms?: number) => void };
                const s = (await import(/* @vite-ignore */ "/src/lib/feel/surge.ts")) as { SURGE_FLASH_MS: number };
                e.edgeFlash(tone, kind, surge ? s.SURGE_FLASH_MS : undefined);
              }, { tone, kind, surge });
            await page.waitForTimeout(300);
            await combo(3);
            await page.waitForTimeout(1700);
            await combo(5);
            await page.waitForTimeout(600);
            await combo(8);
            await page.waitForTimeout(1700);
            await combo(0);
            await page.waitForTimeout(1500);
            await edge("gold", "flash", true);
            await page.waitForTimeout(1000);
            await edge("red", "beat", false);
            await page.waitForTimeout(1500);
            await cdp.send("Page.stopScreencast");
            const secs = (Date.now() - began) / 1000;
            const dir = join(OUT, `frames-${game}-timings`);
            mkdirSync(dir, { recursive: true });
            frames.forEach((buf, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), buf));
            const out = join(OUT, `${game}-${size[0]}x${size[1]}-${theme}${REDUCED ? "-reduced" : ""}-timings.mp4`);
            const rate = Math.max(5, Math.round(frames.length / secs));
            spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
            rmSync(dir, { recursive: true, force: true });
            console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            continue;
          }
          if (VIDEO) {
            const cdp = await context.newCDPSession(page);
            for (const n of [8, 12]) {
              const frames: Buffer[] = [];
              const onFrame = (f: { data: string; sessionId: number }) => {
                frames.push(Buffer.from(f.data, "base64"));
                void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
              };
              cdp.on("Page.screencastFrame", onFrame);
              await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 });
              const began = Date.now();
              await page.evaluate(async ({ game, n }) => {
                const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
                store.setCombo(game, n);
              }, { game, n });
              await page.waitForTimeout(CLIP_S * 1000);
              await cdp.send("Page.stopScreencast");
              cdp.off("Page.screencastFrame", onFrame);
              const secs = (Date.now() - began) / 1000;
              const dir = join(OUT, `frames-${game}-${n}`);
              mkdirSync(dir, { recursive: true });
              frames.forEach((buf, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), buf));
              const out = join(OUT, `${game}-${size[0]}x${size[1]}-${theme}-x${n}.mp4`);
              const rate = Math.max(5, Math.round(frames.length / secs));
              spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(dir, "%04d.jpg"), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", out]);
              rmSync(dir, { recursive: true, force: true });
              console.log(`${out}: ${frames.length} frames over ${secs.toFixed(1)} s (${rate} fps)`);
            }
            continue;
          }
          if (TAG === "before") {
            await page.screenshot({ path: join(OUT, `${name}.png`) });
            console.log(name);
            continue;
          }
          for (const n of STEPS) {
            const info = await moment(page, game, n, AT_MS);
            report[`${name}-x${n}`] = info;
            await page.screenshot({ path: join(OUT, `${name}-x${n}.png`) });
            console.log(`${name} ×${n}: ${JSON.stringify(info)}`);
          }
          // The break: the drain's fizz part-way.
          await page.evaluate(async () => {
            const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
            store.setCombo(new URLSearchParams(location.search).get("game") ?? "", 0);
          });
          await page.waitForTimeout(120);
          await page.screenshot({ path: join(OUT, `${name}-break.png`) });
        } catch (error) {
          console.log(`${name}: ${String(error).split("\n")[0]}`);
        } finally {
          await context.close();
        }
      }
} finally {
  writeFileSync(join(OUT, `report-${TAG}${REDUCED ? "-reduced" : ""}.json`), JSON.stringify(report, null, 2));
  await browser.close();
  if (proc?.pid) {
    try {
      process.kill(-proc.pid);
    } catch {
      /* already gone */
    }
  }
}
