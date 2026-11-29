/**
 * Game-feel review frames (lane C, 29 Nov 2026; a design tool, not a check). Plays each canvas pilot (Breaker,
 * Gemstone, High Rise, Summit) in practice on the fixed intro example with its Near-perfect skill-band bot's input
 * (the dev-only audit hook, src/lib/arcade/auditInput.ts), and around the first big moment records:
 *
 *  - <game>-<w>x<h>-<theme>-<tag>-strip.png: ten consecutive drawn frames of the play canvas, each labelled with the
 *    sim tick it was drawn on (and HELD while a hit-stop holds the picture);
 *  - <game>-<w>x<h>-<theme>-<tag>-page.png: the whole screen just after the moment (header, burst, controls).
 *
 * Ascend (page elements) is tapped in order quickly by this script; its page shot is taken just after the tenth fast
 * tap (the second combo step: streaks and the hold).
 *
 * "after" (this tree) finds the first frame a hit-stop holds; "before" (run against main in a separate worktree, with
 * --at=<file> from the after run's report) records the same ticks.
 *
 *   bun scripts/shots/feel-shots.ts [--url=<origin>] [--tag=after|before] [--at=<report.json>] [--out=<dir>]
 *     [--games=breaker,matchup,skyline,tripeaks,numhunt] [--sizes=375x667,390x844] [--themes=dark,light]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium, type Browser, type Page } from "playwright";

import { auditBotLog } from "../audit/botLog";
import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel";
const GAMES = (arg("games") ?? "breaker,matchup,skyline,tripeaks,numhunt").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const AT: Record<string, number> = arg("at") ? JSON.parse(readFileSync(arg("at")!, "utf8")).at : {};
const PORT = 5260;
const FRAMES = 10;

const SEED_RANDOM = `(() => { let s = 0x2f6b1a3; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();`;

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

async function openGame(browser: Browser, origin: string, game: string, size: [number, number], theme: string, input: unknown) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2, colorScheme: theme === "light" ? "light" : "dark" });
  await context.addInitScript(SEED_RANDOM);
  if (theme === "light") await context.addInitScript(`document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  if (input) await context.addInitScript((log) => ((window as unknown as { __DUELZ_AUDIT_INPUT__?: unknown }).__DUELZ_AUDIT_INPUT__ = log), input);
  const page = await context.newPage();
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    if (/practiceGenerate/.test(route.request().url())) {
      return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    }
    return route.continue();
  });
  await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
  return { page, close: () => context.close() };
}

/** Arms the in-page recorder: ten frames from the first hold (after) or from tick `at` (before). */
async function arm(page: Page, game: string, at: number | null) {
  await page.evaluate(
    async ({ game, at, frames }) => {
      const tree = (await import(/* @vite-ignore */ "/src/lib/arcade/arcadeFx.renderer.ts")) as {
        arcadeFxHoldStats?: (ctx: object, game: string) => { holding: boolean };
      };
      const w = window as unknown as Record<string, unknown>;
      const rec: { tick: number; held: boolean; url: string }[] = [];
      w["__feelRec"] = rec;
      let started = false;
      const canvasOf = () => {
        let best: HTMLCanvasElement | null = null;
        for (const c of document.querySelectorAll<HTMLCanvasElement>("[data-game-stage] canvas"))
          if (!best || c.width * c.height > best.width * best.height) best = c;
        return best;
      };
      (globalThis as { __arcadeProbe?: (s: { tick: number }) => void }).__arcadeProbe = (state) => {
        if (rec.length >= frames) return;
        const tick = state.tick;
        setTimeout(() => {
          if (rec.length >= frames) return;
          const canvas = canvasOf();
          const ctx = canvas?.getContext("2d");
          if (!canvas || !ctx) return;
          const held = tree.arcadeFxHoldStats?.(ctx, game).holding ?? false;
          if (!started) started = at !== null ? tick >= at : held;
          if (!started) return;
          rec.push({ tick, held, url: canvas.toDataURL("image/png") });
        }, 0);
      };
    },
    { game, at, frames: FRAMES },
  );
}

async function strip(file: string, rec: { tick: number; held: boolean; url: string }[]) {
  const images = await Promise.all(rec.map((r) => loadImage(Buffer.from(r.url.split(",")[1]!, "base64"))));
  const w = 220;
  const h = Math.round((images[0]!.height / images[0]!.width) * w);
  const c = createCanvas(w * images.length + 8 * (images.length + 1), h + 44);
  const g = c.getContext("2d");
  g.fillStyle = "#070709";
  g.fillRect(0, 0, c.width, c.height);
  images.forEach((img, i) => {
    const x = 8 + i * (w + 8);
    g.drawImage(img, x, 36, w, h);
    g.fillStyle = rec[i]!.held ? "#F2C75C" : "#F5F5F7";
    g.font = "600 15px sans-serif";
    g.fillText(`tick ${rec[i]!.tick}${rec[i]!.held ? "  HELD" : ""}`, x, 24);
  });
  writeFileSync(file, c.toBuffer("image/png"));
}

async function playAscend(page: Page, shot: string) {
  await page.getByRole("button", { name: /^Ready/ }).first().click();
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  for (let n = 1; n <= 10; n++) {
    await page.getByRole("button", { name: `Circle ${n}`, exact: true }).first().click({ timeout: 5000 });
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(40);
  await page.screenshot({ path: shot });
}

const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
mkdirSync(OUT, { recursive: true });
const report: { at: Record<string, number>; notes: string[] } = { at: { ...AT }, notes: [] };
try {
  // Warm the dev server once (its first deal compiles the generators).
  {
    const warm = await openGame(browser, origin, GAMES.find((g) => g !== "numhunt") ?? "breaker", SIZES[0]!, "dark", null).catch(() => null);
    await warm?.close();
  }
  for (const game of GAMES) {
    const log = game === "numhunt" ? null : await auditBotLog(game, "near");
    if (game !== "numhunt" && !log) {
      report.notes.push(`${game}: no bot log`);
      continue;
    }
    for (const size of SIZES)
      for (const theme of THEMES) {
        const name = `${game}-${size[0]}x${size[1]}-${theme}-${TAG}`;
        const run = await openGame(browser, origin, game, size, theme, log ? { events: log.events, taps: log.taps } : null);
        try {
          if (game === "numhunt") {
            await playAscend(run.page, join(OUT, `${name}-page.png`));
            console.log(`${name}: page shot`);
            continue;
          }
          await arm(run.page, game, TAG === "before" ? (AT[`${game}-${size.join("x")}`] ?? null) : null);
          await run.page.getByRole("button", { name: /^Ready/ }).first().click();
          let rec: { tick: number; held: boolean; url: string }[] = [];
          for (let i = 0; i < 240; i++) {
            rec = (await run.page.evaluate(() => (window as unknown as { __feelRec: never[] }).__feelRec)) ?? [];
            if (rec.length >= 3) break;
            await run.page.waitForTimeout(500);
          }
          if (!rec.length) {
            report.notes.push(`${name}: no moment within 2 min`);
            continue;
          }
          await run.page.screenshot({ path: join(OUT, `${name}-page.png`) });
          for (let i = 0; i < 20 && rec.length < FRAMES; i++) {
            await run.page.waitForTimeout(100);
            rec = await run.page.evaluate(() => (window as unknown as { __feelRec: never[] }).__feelRec);
          }
          if (TAG !== "before") report.at[`${game}-${size.join("x")}`] = rec[0]!.tick - 1;
          await strip(join(OUT, `${name}-strip.png`), rec);
          console.log(`${name}: ${rec.length} frames from tick ${rec[0]!.tick}, ${rec.filter((r) => r.held).length} held`);
        } catch (error) {
          report.notes.push(`${name}: ${String(error).split("\n")[0]}`);
        } finally {
          await run.close();
        }
      }
  }
} finally {
  writeFileSync(join(OUT, `report-${TAG}.json`), JSON.stringify(report, null, 2));
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
}
console.log(report.notes.join("\n"));
