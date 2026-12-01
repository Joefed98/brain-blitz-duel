/**
 * Review screenshots of the round intro's 3-2-1 and GO (lane B, 29 Nov 2026; a design tool, not a check): the real room
 * intro through scripts/safe-area-harness.tsx, the page clock held so each frame is exactly where it says (3, 2, 1, then GO
 * at 120 and 300 ms, the CSS transitions set to those times). Run it in a worktree at the base commit with
 * `--tag=before` and in the branch with `--tag=after`.
 *
 *   bun scripts/shots/moments-countdown-shots.ts --tag=after [--out=.shots/moments-countdown]
 *     [--sizes=375x667,390x844,1366x768,1920x1080] [--themes=dark,light] [--reduced] [--round=6] [--title|--play]
 *
 * `--round=N` plays the intro of round N of 6 (6 is the final round: crackling bolt, heavier rings, the full GO surge, "Final
 * round" in the header); `--title` shoots that round's title screen with its pip strip, and `--play` its live round (the in-round header: gold
 * "FINAL ROUND" and the fine gold line on the final round), instead of the countdown (PR 4).
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { DEVICE_INIT } from "../device-emulation";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = `${arg("out") ?? ".shots/moments-countdown"}/${TAG}`;
const SIZES = (arg("sizes") ?? "375x667,390x844,1366x768,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const ROUND = Number(arg("round") ?? 1);
const TITLE = process.argv.includes("--title");
const PLAY = process.argv.includes("--play");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const PUZZLE = splitPuzzle(withSeededRandom(41, () => generatePuzzle("sudoku"))).pub as PuzzleData;
const iso = (ms: number) => new Date(ms).toISOString();
function room(startedAt: number, phase: "intro" | "round_title" | "puzzle" = "intro") {
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-count", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: ROUND,
    intro_ready_round: ROUND, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(startedAt), status: "active", joined_at: iso(startedAt - 60_000),
  });
  return {
    duel: {
      id: "duel-count", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill("sudoku"), no_maths: false, puzzles_public: Array(6).fill(PUZZLE),
      current_round: ROUND, phase, phase_started_at: iso(startedAt), round_started_at: iso(startedAt), next_duel_id: null, created_at: iso(startedAt - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-moments-${TAG}`, buildId: `moments-${TAG}` });
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [w, h] of SIZES) {
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 2,
        reducedMotion: REDUCED ? "reduce" : "no-preference",
        hasTouch: w < 700,
        isMobile: w < 700,
      });
      await context.addInitScript(DEVICE_INIT);
      await context.addInitScript(
        (r) => {
          (window as unknown as { __harness: unknown }).__harness = { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
          localStorage.setItem(r.key, "1");
          if (r.theme === "light") document.documentElement?.setAttribute("data-theme", "light");
        },
        { room: room(Date.now() + 600_000, TITLE ? "round_title" : PLAY ? "puzzle" : "intro"), key: ONBOARDING_KEY, theme },
      );
      const page = await context.newPage();
      await page.clock.install();
      await page.goto(`${server.origin}/safe-area.html?mode=room`, { timeout: 180_000 });
      await page.locator(TITLE ? ".duel-start-screen" : PLAY ? "[data-game-region]" : ".round-intro").waitFor({ timeout: 120_000 });
      if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(now + 500);
      // The intro began 29.9 s ago: the countdown (the last 3 s of 33) starts a tenth of a second on.
      await page.evaluate((at) => {
        const hh = (window as unknown as { __harness: { update: (f: (r: { duel: { phase_started_at: string } }) => void) => void } }).__harness;
        hh.update((r) => {
          r.duel.phase_started_at = new Date(at).toISOString();
        });
      }, now + 500 - 29_900);
      const name = (frame: string) => `${OUT}/${w}x${h}-${theme}${REDUCED ? "-reduced" : ""}-${frame}.png`;
      if (PLAY) {
        // The live round, 6 s in: the frame's header (the gold tag and the line on the final round).
        await page.evaluate((at) => {
          const hh = (window as unknown as { __harness: { update: (f: (r: { duel: { phase_started_at: string } }) => void) => void } }).__harness;
          hh.update((r) => {
            r.duel.phase_started_at = new Date(at).toISOString();
          });
        }, now + 500 - 6_000);
        await page.clock.runFor(600);
        await page.waitForTimeout(250);
        await page.screenshot({ path: name(`play-${ROUND}`) });
        console.log(`${w}x${h} ${theme}${REDUCED ? " reduced" : ""}: round ${ROUND} play`);
        await context.close();
        continue;
      }
      if (TITLE) {
        // The title (3 s from phase_started_at): shot 1.9 s in, the heading and the category line shown.
        await page.evaluate((at) => {
          const hh = (window as unknown as { __harness: { update: (f: (r: { duel: { phase_started_at: string } }) => void) => void } }).__harness;
          hh.update((r) => {
            r.duel.phase_started_at = new Date(at).toISOString();
          });
        }, now + 500 - 1_900);
        await page.clock.runFor(600);
        await page.waitForTimeout(150);
        await page.screenshot({ path: name(`title-${ROUND}`) });
        console.log(`${w}x${h} ${theme}${REDUCED ? " reduced" : ""}: round ${ROUND} title`);
        await context.close();
        continue;
      }
      await page.clock.runFor(400); // elapsed 30.3 s: "3"
      await page.locator(".intro-countdown-number").waitFor({ timeout: 10_000 });
      const rich = await page.locator("[data-countdown-stage]").count();
      for (const [frame, advance] of [["3", 0], ["2", 1000], ["1", 1000]] as const) {
        if (advance) await page.clock.runFor(advance);
        await page.waitForTimeout(150); // the bolt's fill, the rings and the digit run on the compositor's clock, not the page's:
        // hold each at 500 ms into its second (the digit is fully shown from 150 ms to 850 ms; the bolt's fill is nearly in)
        await page.evaluate(() => {
          for (const a of document.getAnimations()) {
            a.pause();
            a.currentTime = 500;
          }
        });
        await page.screenshot({ path: name(`count-${frame}`) });
      }
      // GO: elapsed 33.0 s. The release's timer fires; its layer is shot at 120, 300, 700 and 1000 ms of its life (no surge on a normal round; the edge flash is the green band).
      await page.clock.runFor(705); // elapsed 33.005 s: GO fires, and its removal timers (280 and 480 ms on) have not
      if (process.env.SHOTS_DEBUG) console.log(await page.evaluate(() => ({ layers: document.querySelectorAll("[data-go-release]").length, count: document.querySelector(".intro-countdown-number")?.textContent, surge: document.querySelectorAll(".jz-surge").length, elapsed: Date.now() - Date.parse((window as unknown as { __harness: { room: { duel: { phase_started_at: string } } } }).__harness.room.duel.phase_started_at) })));
      if (rich) {
        await page.locator("[data-go-release]").waitFor({ timeout: 5_000 });
        for (const ms of REDUCED ? [100] : [120, 300, 700, 1000]) {
          // From 700 ms the word is gone and lane C's green edge flash (its own WAAPI animation, started at GO) is half faded (the word's out transition starts at
          // 280 ms), the bolt's burst is long finished.
          if (ms >= 700) await page.evaluate(() => document.querySelector("[data-go-release]")?.setAttribute("data-phase", "2"));
          await page.evaluate((t) => {
            for (const a of document.getAnimations()) {
              a.pause();
              const el = (a.effect as KeyframeEffect | null)?.target as Element | null;
              const fading = t >= 700 && !!el?.matches?.(".go-release-word");
              a.currentTime = fading ? t - 280 : t;
            }
          }, ms);
          await page.screenshot({ path: name(`go-${ms}ms`) });
        }
      }
      console.log(`${w}x${h} ${theme}${REDUCED ? " reduced" : ""}: ${rich ? "rich" : "plain"} countdown`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
