/**
 * Review frames for the Number looks (December 2026, docs/build-dec-2026/README.md): the six games' signed play screen at
 * every level, their finishes frozen at a chosen moment, and their performance boxes, at 375×667 and 390×844.
 *
 *   bun scripts/shots/number-looks-shots.ts --serve                         (a harness server; prints its origin)
 *   bun scripts/shots/number-looks-shots.ts balance --origin=<url> --out=<dir> \
 *       --states=easy,normal,hard,expert,win@0.45,loss@0.45,winbox,lossbox [--sizes=…] [--seed=41] [--dpr=2] [--level=normal]
 *
 * `easy` … `expert` are mid-play at that level; `win@p` / `loss@p` the finish at share p of its length (1 = settled) on a
 * `--level` deal; `winbox` / `lossbox` the box over the settled finish (`@ms` freezes its arrival). Frames are
 * <out>/<game>-<state>-<w>x<h>.png. The finish and the box are shown by setting the round end's own live moment
 * (src/lib/roundEnd/moment.ts), as the shared sequence does. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room } from "../theme-screens";
import { BOX_SAMPLES, LOOK_DRIVERS, REVEAL_ANSWERS } from "./number-looks/drivers";

// --css=<selector> prints that element's box settings; --probe and --tree its size and the stage's boxes.
const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

if (args.includes("--serve")) {
  const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-number-looks", buildId: "number-looks" });
  console.log(server.origin);
  await new Promise(() => undefined);
}

const OUT = opt("out") ?? ".shots/number-looks";
const SEED = Number(opt("seed") ?? 41);
const DPR = Number(opt("dpr") ?? 2);
const LEVEL = opt("level") ?? "normal";
// --waiting="Score pending": the boxes as they stand with no score yet.
const WAITING = opt("waiting");
const STATES = (opt("states") ?? "easy,normal,hard,expert").split(",");
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named.length ? named : Object.keys(LOOK_DRIVERS);
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const own = opt("origin") ? null : await startSafeAreaServer({ cacheDir: "node_modules/.vite-number-looks", buildId: "number-looks" });
const origin = opt("origin") ?? own!.origin;
if (!args.includes("--live-clock")) fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; puzzle: PuzzleData; close: () => Promise<void> }> {
  const puzzle = withSeededRandom(SEED, () => generatePuzzle(game as never, level === "normal" ? {} : { level: level as never }));
  const pub = splitPuzzle(puzzle).pub;
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
        await p.waitForTimeout(1500);
      },
    },
    { name: `${w}x${h}`, w, h, scale: DPR, ...(args.includes("--reduced-motion") ? { reducedMotion: true } : {}) },
    async (ctx) => {
      await ctx.addInitScript(
        ([g, p]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
            },
          });
        },
        [game, pub] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`${game}: page error ${e.message.split("\n")[0]}`));
  return { page, puzzle, close: () => context.close() };
}

/** The answer reveal of a round (`reveal`: an unfinished one, `revealwin`: a solved one; `@easy` its level). */
async function shootReveal(game: string, state: string, w: number, h: number): Promise<void> {
  const [name, level = LEVEL] = state.split("@") as [string, string | undefined];
  const puzzle = withSeededRandom(SEED, () => generatePuzzle(game as never, level === "normal" ? {} : { level: level as never }));
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    { name: game, mode: "room", room: room("in_progress", "reveal", ((answer) => ({ puzzle: { pub: puzzle, answer }, answer }))(REVEAL_ANSWERS[game]!(puzzle, name === "revealwin"))), waitMs: 2600, plain: true },
    { name: `${w}x${h}`, w, h, scale: DPR },
  );
  await page.screenshot({ path: `${OUT}/${game}-${state.replace("@", "-")}-${w}x${h}.png` });
  console.log(`${game} ${state} ${w}x${h}`);
  await context.close();
}

async function shoot(game: string, state: string, w: number, h: number): Promise<void> {
  if (state.startsWith("reveal")) return shootReveal(game, state, w, h);
  const [name, at] = state.split("@") as [string, string | undefined];
  const end = /^(win|loss)(box)?$/.exec(name);
  const { page, puzzle, close } = await open(game, end ? LEVEL : name, w, h);
  try {
    // A win's submit starts the walk to the reveal: hold its timers so the play screen stays to be photographed.
    if (end)
      await page.evaluate(() => {
        const real = window.setTimeout.bind(window);
        window.setTimeout = ((f: TimerHandler, ms?: number, ...rest: unknown[]) => (document.querySelector("[data-board-finished]") && (ms ?? 0) >= 250 ? 0 : real(f, ms, ...rest))) as typeof window.setTimeout;
      });
    await LOOK_DRIVERS[game]!(page, puzzle, end ? (end[1] as "win" | "loss") : "mid");
    await page.waitForTimeout(400);
    if (end) {
      const share = end[2] ? 1 : Number(at ?? 1);
      await page.evaluate(
        async ([type, result, box, p, sample, boxAt]) => {
          const url = "/scripts/shots/number-looks/preview.tsx";
          const preview = (await import(/* @vite-ignore */ url)) as typeof import("./number-looks/preview");
          await preview.showRoundEnd(type, result, box, p, sample, boxAt);
        },
        [game, end[1] as "win" | "loss", Boolean(end[2]), share, WAITING ? { score: 0, parts: [], line: opt("line") ?? "", waiting: WAITING } : BOX_SAMPLES[game]![end[1] as "win" | "loss"], end[2] && at ? Number(at) : null] as const,
      );
      await page.waitForTimeout(350);
    }
    const probe = opt("probe");
    if (probe)
      console.log(
        await page.evaluate(
          (q) =>
            q
              .split(";")
              .flatMap((sel) =>
                [...document.querySelectorAll<HTMLElement>(sel)].slice(0, 12).map((e) => {
                  const r = e.getBoundingClientRect();
                  return `${sel} ${e.className?.toString().slice(0, 60)} ${r.left.toFixed(1)},${r.top.toFixed(1)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}`;
                }),
              )
              .join("\n"),
          probe,
        ),
      );
    const css = opt("css");
    if (css)
      console.log(
        await page.evaluate((sel) => {
          const c = getComputedStyle(document.querySelector(sel)!);
          return ["boxShadow", "outline", "border", "background", "margin", "padding", "maxHeight", "minHeight", "flex", "gap", "transform", "boxSizing"].map((k) => `${k}: ${c[k as never]}`).join("; ");
        }, css),
      );
    if (args.includes("--tree"))
      console.log(
        await page.evaluate(() => {
          const out: string[] = [];
          const walk = (e: Element, d: number) => {
            const r = e.getBoundingClientRect();
            const attrs = [...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => (a.value ? `${a.name}=${a.value.slice(0, 18)}` : a.name)).join(" ");
            out.push(`${"  ".repeat(d)}${e.tagName.toLowerCase()}.${(e.getAttribute("class") ?? "").slice(0, 70)} [${attrs}] ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
            if (d < 9 && e.tagName !== "svg") for (const c of e.children) walk(c, d + 1);
          };
          walk(document.querySelector("[data-game-stage]")?.closest("[data-puzzle-play]") ?? document.body, 0);
          return out.join("\n");
        }),
      );
    await page.screenshot({ path: `${OUT}/${game}-${state.replace("@", "-")}-${w}x${h}.png` });
    console.log(`${game} ${state} ${w}x${h}`);
  } finally {
    await close();
  }
}

// A few pages at once: each its own context on the one server.
const jobs = GAMES.flatMap((game) => STATES.flatMap((state) => SIZES.map(([w, h]) => [game, state, w, h] as const)));
let failed = 0;
await Promise.all(
  Array.from({ length: Number(opt("workers") ?? 3) }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [game, state, w, h] = job;
      await shoot(game, state, w, h).catch((e: Error) => {
        failed++;
        console.log(`${game} ${state} ${w}x${h}: ${e.message.split("\n").slice(0, 3).join(" | ")}`);
      });
    }
  }),
);
await browser.close();
await own?.close();
process.exit(failed ? 1 : 0);
