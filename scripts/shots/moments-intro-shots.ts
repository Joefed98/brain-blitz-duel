/**
 * Review screenshots and measures of the round intro (lane B, 29 Nov 2026; a design tool, not a check): the real practice
 * intro through scripts/safe-area-harness.tsx with the game's saved demo playing (the demo-intro-check's own fixtures), at
 * each size, dark and light. Prints, per game, the demo box's size, the demo's own size and where the text and READY end,
 * so "bigger" is a number. Run it in a worktree at the base commit with `--tag=before` and in the branch with `--tag=after`.
 *
 *   bun scripts/shots/moments-intro-shots.ts --tag=after [--out=.shots/moments-intro] [--games=sudoku,swing,…]
 *     [--sizes=375x667,390x844,1366x768] [--themes=dark,light] [--reduced]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { DEVICE_INIT } from "../device-emulation";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { bankedIntroExample } from "../../src/lib/duel/puzzleBank.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { GAME_COLUMN_LAYOUT, INTRO_EXAMPLE_SEED } from "../../src/lib/duel/puzzleDemo";
import { puzzlePresentation } from "../../src/components/puzzles/wordInput";
import { ARCADE_REVEAL_RENDERERS } from "../../src/lib/arcade/revealRenderers";
import { bundledIntroDemo } from "../../src/lib/duel/bundledDemos";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = `${arg("out") ?? ".shots/moments-intro"}/${TAG}`;
const GAMES = (arg("games") ?? "sudoku,wordsmith,swing,breaker,bomb,tilt,minesweeper,reaction,pinball,kakuro,freecell,cross").split(",") as PuzzleType[];
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark").split(",");
const REDUCED = process.argv.includes("--reduced");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const engine = (type: PuzzleType) => Boolean(ARCADE_REVEAL_RENDERERS[type]);
const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const practicePuzzle = (type: PuzzleType) => pub(withSeededRandom(41, () => generatePuzzle(type)));
function demoRow(type: PuzzleType): unknown {
  if (engine(type)) {
    const puzzle = pub(withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type)));
    const seed = "seed" in puzzle ? Number((puzzle as { seed: number }).seed) : 1;
    return { game_type: type, seed, puzzle, input_log: { run: `${seed}|0||0|` }, start_tick: 0, length_ticks: 480 };
  }
  const bundled = bundledIntroDemo(type);
  if (bundled) return bundled;
  const example = bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type));
  const t = (ms: number, x: number, y: number) => ({ t: ms, action: "tap", args: { at: { x, y } } });
  return {
    game_type: type, seed: 0, puzzle: pub(example),
    input_log: { actions: [t(500, 0.5, 0.45), t(1100, 0.35, 0.55), t(1700, 0.65, 0.35)], w: 390, h: 600, layout: GAME_COLUMN_LAYOUT, presentation: puzzlePresentation(type) },
    start_tick: 0, length_ticks: 0,
  };
}

const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const ready = [...document.querySelectorAll(".round-intro button")].find((b) => /ready|loading/i.test(b.textContent || ""));
    const r = ready?.getBoundingClientRect();
    return {
      stage: box("[data-intro-stage]"),
      demo: box("[data-intro-demo-slot]"),
      goal: box(".intro-goal"),
      how: box(".intro-how"),
      score: box(".intro-score"),
      time: box(".round-intro-time"),
      readyBottom: r ? Math.round(r.bottom) : null,
      row: document.querySelector("[data-intro-score-row]")?.outerHTML.slice(0, 400) ?? null,
      state: document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-demo") ?? null,
      compact: document.querySelector(".round-intro")?.getAttribute("data-compact") ?? null,
      overflow: (() => {
        const c = document.querySelector(".round-intro-content");
        return c ? c.scrollHeight - c.clientHeight : null;
      })(),
    };
  });

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-moments-intro-${TAG}`, buildId: `moments-intro-${TAG}` });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const report: Record<string, unknown> = {};
try {
  for (const [w, h] of SIZES) {
    for (const theme of THEMES) {
      for (const game of GAMES) {
        const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: REDUCED ? "reduce" : "no-preference", hasTouch: w < 700, isMobile: w < 700 });
        await context.addInitScript(DEVICE_INIT);
        await context.addInitScript(
          (r) => {
            (window as unknown as { __harness: unknown }).__harness = r.harness;
            localStorage.setItem(r.key, "1");
            if (r.theme === "light") document.documentElement?.setAttribute("data-theme", "light");
          },
          {
            key: ONBOARDING_KEY,
            theme,
            harness: { puzzles: { [game]: practicePuzzle(game) }, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game }, demos: { [game]: demoRow(game) }, demoDelayMs: 300 },
          },
        );
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
        try {
          await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
          await page.locator(".round-intro").waitFor({ timeout: 120_000 });
          if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
          await page.waitForFunction(() => document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-demo") === "playing", undefined, { timeout: 20_000 }).catch(() => undefined);
          await page.waitForTimeout(REDUCED ? 600 : 1200);
          const key = `${w}x${h}-${theme}${REDUCED ? "-reduced" : ""}-${game}`;
          report[key] = { ...(await measure(page)), errors };
          await page.screenshot({ path: `${OUT}/${key}.png` });
          console.log(key, JSON.stringify(report[key]));
        } catch (e) {
          console.log(`${w}x${h} ${theme} ${game}: ${(e as Error).message.split("\n")[0]}`);
        }
        await context.close();
      }
    }
  }
} finally {
  writeFileSync(`${OUT}/measures.json`, JSON.stringify(report, null, 1));
  await browser.close();
  await server.close();
}
