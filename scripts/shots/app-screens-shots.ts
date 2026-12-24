/**
 * Review screenshots of the round intro and its 3-2-1 as a ROOM shows them (app screens, 24 Dec 2026; a design tool, not a
 * check): the real room screen through scripts/safe-area-harness.tsx with a second player and the game's saved demo, the page
 * clock held, so each frame is exactly where it says. Frames: the intro 4 s in ("26" on the ring), 3, 2 and 1 half a second
 * into each, GO 120 ms into play and 485 ms after GO.
 *
 *   bun scripts/shots/app-screens-shots.ts --tag=after [--out=.shots/app-screens] [--games=chargebank,swerve,shikaku]
 *     [--sizes=375x667,390x844] [--themes=dark] [--round=1] [--levels=shikaku:easy] [--frames=intro,count] [--reduced]
 *
 * Run it at the base commit with `--tag=before` for the "today" side of a sheet.
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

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
const OUT = `${arg("out") ?? ".shots/app-screens"}/${TAG}`;
const GAMES = (arg("games") ?? "chargebank,swerve,shikaku").split(",") as PuzzleType[];
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark").split(",");
const ROUND = Number(arg("round") ?? 1);
const FRAMES = (arg("frames") ?? "intro,count").split(",");
const REDUCED = process.argv.includes("--reduced");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const deal = (type: PuzzleType) => pub(withSeededRandom(41, () => generatePuzzle(type)));
function demoRow(type: PuzzleType): unknown {
  if (ARCADE_REVEAL_RENDERERS[type]) {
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
const iso = (ms: number) => new Date(ms).toISOString();
function room(type: PuzzleType, startedAt: number) {
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-count", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: ROUND - 1,
    intro_ready_round: ROUND - 1, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(startedAt + 600_000), status: "active", joined_at: iso(startedAt - 60_000),
  });
  return {
    duel: {
      id: "duel-count", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(deal(type)),
      current_round: ROUND, phase: "intro", phase_started_at: iso(startedAt), round_started_at: iso(startedAt), next_duel_id: null, created_at: iso(startedAt - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}

interface Harness {
  update: (f: (r: { duel: { phase_started_at: string; phase: string; round_started_at: string } }) => void) => void;
}
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-app-screens-${TAG}`, buildId: `app-screens-${TAG}` });
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [w, h] of SIZES)
    for (const theme of THEMES)
      for (const game of GAMES) {
        const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: REDUCED ? "reduce" : "no-preference", hasTouch: true, isMobile: true });
        await context.addInitScript(DEVICE_INIT);
        await context.addInitScript(
          (r) => {
            Object.assign(window, { __DUELZ_ALLOW_COUNTDOWN_PREVIEW__: true, __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room, demos: r.demos, demoDelayMs: 100 } });
            localStorage.setItem(r.key, "1");
            if (r.theme === "light") document.documentElement?.setAttribute("data-theme", "light");
          },
          { room: room(game, Date.now()), demos: { [game]: demoRow(game) }, key: ONBOARDING_KEY, theme },
        );
        const page = await context.newPage();
        page.on("pageerror", (e) => console.log(`  ${game}: ${e.message.split("\n")[0]}`));
        const shot = (frame: string) => page.screenshot({ path: `${OUT}/${w}x${h}-${theme}${REDUCED ? "-reduced" : ""}-${game}-r${ROUND}-${frame}.png` });
        const startAt = (ago: number) =>
          page.evaluate((ms) => {
            const at = new Date(Date.now() - ms).toISOString();
            (window as unknown as { __harness: Harness }).__harness.update((r) => {
              r.duel.phase_started_at = at;
            });
          }, ago);
        try {
          await page.clock.install();
          await page.goto(`${server.origin}/safe-area.html?mode=room`, { timeout: 180_000 });
          await page.locator(".round-intro").waitFor({ timeout: 120_000 });
          if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
          if (FRAMES.includes("intro")) {
            await page.waitForFunction(() => document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-demo") === "playing", undefined, { timeout: 15_000 }).catch(() => undefined);
            await page.waitForTimeout(1500);
            await startAt(4_000);
            await page.waitForTimeout(400);
            await shot("intro");
            const box = await page.evaluate(() => {
              const b = (s: string) => {
                const r = document.querySelector(s)?.getBoundingClientRect();
                return r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null;
              };
              return { stage: b("[data-intro-stage]"), demo: b("[data-intro-demo-slot]"), footer: b(".intro-footer"), compact: document.querySelector(".round-intro")?.getAttribute("data-compact") };
            });
            console.log(`${w}x${h} ${game}`, JSON.stringify(box));
          }
          if (FRAMES.includes("count")) {
            // The last seconds of the intro run for real (the board behind the count is taken in them), then the clock is held.
            await startAt(26_500);
            await page.waitForTimeout(3_300);
            await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
            await startAt(29_900);
            await page.clock.runFor(400);
            await page.locator(".intro-countdown-number").waitFor({ timeout: 10_000 });
            for (const [frame, advance] of [["3", 0], ["2", 1000], ["1", 1000]] as const) {
              if (advance) await page.clock.runFor(advance);
              await page.waitForTimeout(150);
              await page.evaluate(() => {
                for (const a of document.getAnimations()) {
                  a.pause();
                  a.currentTime = 500;
                }
              });
              await shot(`count-${frame}`);
            }
            await page.clock.runFor(705);
            await page.evaluate(() => {
              (window as unknown as { __harness: Harness }).__harness.update((r) => {
                r.duel.phase = "puzzle";
                r.duel.phase_started_at = r.duel.round_started_at = new Date(Date.now()).toISOString();
              });
            });
            await page.clock.runFor(60);
            await page.waitForTimeout(500);
            await page.evaluate(() => {
              // The burst runs on real time, not the held clock: played again and stopped at 120 ms.
              const go = document.querySelector("[data-go-release]");
              go?.setAttribute("data-phase", "0");
              void (go as HTMLElement | null)?.offsetWidth;
              go?.setAttribute("data-phase", "1");
              for (const a of document.getAnimations()) {
                a.pause();
                a.currentTime = 120;
              }
            });
            await shot("go");
            await page.clock.runFor(500);
            await page.waitForTimeout(200);
            await shot("play");
          }
        } catch (e) {
          console.log(`${w}x${h} ${theme} ${game}: ${(e as Error).message.split("\n")[0]}`);
        }
        await context.close();
      }
} finally {
  await browser.close();
  await server.close();
}
