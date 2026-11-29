/**
 * Game-feel C2 review shots (lane C, 29 Nov 2026; a design tool, not a check): the milestone callouts and the charging
 * frame on a live practice round, with the game's header in view. For each game and size it opens the round, sets
 * a combo to each milestone through the feel kit's own store (src/lib/feel/combo.ts) and shoots the screen with the
 * callout held at the top of its burst. The combo is set under its own name ("feel-shots"), so the running game's
 * observer, which reports its real (small) combo every frame, doesn't drain it between shots. Also records, per
 * shot, the callout's box against the play area and the header (report-<tag>.json).
 *
 *   bun scripts/shots/feel-combo-shots.ts [--url=<origin>] [--tag=after|before] [--out=<dir>]
 *     [--games=breaker,skyline] [--sizes=375x667,390x844,1366x768] [--themes=dark,light] [--reduced]
 *
 * "before" (run against main in a separate worktree) shoots the same screens with no combo moment to set.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? ".shots/feel-combo";
const GAMES = (arg("games") ?? "breaker,skyline").split(",");
const SIZES = (arg("sizes") ?? "375x667,390x844,1366x768").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const PORT = 5262;
const STEPS = [3, 5, 8, 12];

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
      store.setCombo("feel-shots", combo);
      void game;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const callout = document.querySelector<HTMLElement>(".feel-callout");
      for (const a of callout?.getAnimations() ?? []) {
        a.pause();
        a.currentTime = ms;
      }
      await new Promise((r) => requestAnimationFrame(r));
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
        level: document.querySelector<HTMLElement>(".feel-frame")?.dataset["level"] ?? null,
        arcs: document.querySelectorAll(".feel-frame .jz-arc").length,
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
          if (TAG === "before") {
            await page.screenshot({ path: join(OUT, `${name}.png`) });
            console.log(name);
            continue;
          }
          for (const n of STEPS) {
            const info = await moment(page, game, n, 150);
            report[`${name}-x${n}`] = info;
            await page.screenshot({ path: join(OUT, `${name}-x${n}.png`) });
            console.log(`${name} ×${n}: ${JSON.stringify(info)}`);
          }
          // The break: the drain's fizz part-way.
          await page.evaluate(async () => {
            const store = (await import(/* @vite-ignore */ "/src/lib/feel/combo.ts")) as { setCombo: (g: string, n: number) => void };
            store.setCombo("feel-shots", 0);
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
