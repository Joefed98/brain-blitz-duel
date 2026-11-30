/**
 * Review screenshots of the final round's stakes line (stage 3 PR 3; a design tool, not a check): the real room's final
 * round title and its intro's 3-2-1 through scripts/safe-area-harness.tsx, in each wording (chasing, leading, level, too
 * far behind) and with no line (a room the rule hides it in: an Arena duel), the page clock held. It also measures the
 * title block, the heading and the countdown with and without the line and writes `report.json`: none may move or change
 * size, and the line may not overlap them or leave the screen.
 *
 *   bun scripts/shots/stakes-shots.ts [--out=.shots/stakes] [--sizes=375x667,390x844] [--themes=dark,light] [--reduced]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { DEVICE_INIT } from "../device-emulation";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? ".shots/stakes";
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const REDUCED = process.argv.includes("--reduced");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const ROUNDS = 6;
const PUZZLE = splitPuzzle(withSeededRandom(41, () => generatePuzzle("sudoku"))).pub as PuzzleData;
const iso = (ms: number) => new Date(ms).toISOString();

/** Totals through round 5 for Ana (this phone, slot 1), Sam and Bea; `kind` is what the server would say the room is. */
const SCENES = [
  { name: "none", kind: "arena", totals: [600, 612, 380] },
  { name: "chase", kind: "room", totals: [600, 612, 380] },
  { name: "lead", kind: "room", totals: [612, 600, 380] },
  { name: "level", kind: "room", totals: [600, 600, 380] },
  { name: "behind", kind: "room", totals: [300, 530, 280] },
] as const;

function room(startedAt: number, phase: "intro" | "round_title", totals: readonly number[]) {
  const names = ["Ana", "Sam", "Bea"];
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "duel-stakes", player_slot: slot, display_name: names[slot - 1], user_id: `u${slot}`, ready_round: ROUNDS,
    intro_ready_round: ROUNDS, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(startedAt), status: "active", joined_at: iso(startedAt - 60_000),
  });
  const results = totals.flatMap((total, i) =>
    Array.from({ length: ROUNDS - 1 }, (_, r) => ({
      id: `r${i}-${r}`, duel_id: "duel-stakes", player_slot: i + 1, round_number: r + 1,
      score: r < ROUNDS - 2 ? Math.floor(total / (ROUNDS - 1)) : total - Math.floor(total / (ROUNDS - 1)) * (ROUNDS - 2),
      is_correct: true, ms_remaining: 20_000, answer: null, submitted_at: iso(startedAt - 600_000 + r * 60_000),
    })),
  );
  return {
    duel: {
      id: "duel-stakes", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: ROUNDS, round_order: Array(ROUNDS).fill("sudoku"), no_maths: false,
      puzzles_public: Array(ROUNDS).fill(PUZZLE), current_round: ROUNDS, phase, phase_started_at: iso(startedAt),
      round_started_at: iso(startedAt), next_duel_id: null, created_at: iso(startedAt - 900_000),
    },
    players: [player(1), player(2), player(3)],
    results,
  };
}

type Box = { x: number; y: number; w: number; h: number } | null;
const report: Record<string, Record<string, Box | string | null>> = {};
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-stakes-shots", buildId: "stakes-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [w, h] of SIZES)
    for (const theme of THEMES)
      for (const scene of SCENES)
        for (const screen of ["title", "count"] as const) {
          const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: REDUCED ? "reduce" : "no-preference", hasTouch: true, isMobile: true });
          await context.addInitScript(DEVICE_INIT);
          await context.addInitScript(
            (r) => {
              const win = window as unknown as Record<string, unknown>;
              win.__harness = { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
              win.__DUELZ_ROOM_KIND__ = r.kind;
              localStorage.setItem(r.key, "1");
              if (r.theme === "light") {
                localStorage.setItem("duelz-appearance:v1", "light");
                document.documentElement?.setAttribute("data-theme", "light");
              }
            },
            { room: room(Date.now() + 600_000, screen === "title" ? "round_title" : "intro", scene.totals), key: ONBOARDING_KEY, theme, kind: scene.kind },
          );
          const page = await context.newPage();
          await page.clock.install();
          await page.goto(`${server.origin}/safe-area.html?mode=room`, { timeout: 180_000 });
          await page.locator(screen === "title" ? ".duel-start-screen" : ".round-intro").waitFor({ timeout: 120_000 });
          if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
          const now = await page.evaluate(() => Date.now());
          await page.clock.pauseAt(now + 500);
          // The title shot 1.9 s into its 3 s; the 3-2-1 at its "2" (the intro began 31 s before).
          await page.evaluate(
            (at) => {
              const hh = (window as unknown as { __harness: { update: (f: (r: { duel: { phase_started_at: string } }) => void) => void } }).__harness;
              hh.update((r) => {
                r.duel.phase_started_at = new Date(at).toISOString();
              });
            },
            now + 500 - (screen === "title" ? 1_900 : 31_000),
          );
          await page.clock.runFor(600);
          await page.waitForTimeout(1_200); // the line's own arrival, light and pulse (about 900 ms) run to their end
          await page.evaluate(() => {
            for (const a of document.getAnimations()) {
              const el = (a.effect as KeyframeEffect | null)?.target as Element | null;
              if (el?.closest(".stakes-line")) a.finish();
              else if (document.querySelector(".round-intro")) {
                a.pause();
                a.currentTime = 500; // the 3-2-1's digit, bolt and rings held as lane B's shots hold them
              }
            }
          });
          await page.waitForTimeout(100);
          const key = `${w}x${h}-${theme}${REDUCED ? "-reduced" : ""}-${scene.name}-${screen}`;
          await page.screenshot({ path: `${OUT}/${key}.png` });
          report[key] = await page.evaluate(() => {
            const box = (sel: string) => {
              const el = document.querySelector(sel);
              if (!el) return null;
              const b = el.getBoundingClientRect();
              return { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 };
            };
            return {
              heading: box(".round-title-heading"),
              lines: box(".round-title-lines"),
              countdown: box("[data-countdown-stage], .intro-countdown-number"),
              stakes: box(".stakes-line"),
              text: document.querySelector(".stakes-line")?.getAttribute("aria-label") ?? null,
            };
          });
          console.log(key, report[key]!.text ?? "(no line)");
          await context.close();
        }
} finally {
  await browser.close();
  await server.close();
}

// Judge: with a line, the title block, heading and countdown are exactly where and as big as without one; the line stays on
// screen and clear of them.
const problems: string[] = [];
const same = (a: Box | string | null | undefined, b: Box | string | null | undefined) =>
  JSON.stringify(a) === JSON.stringify(b);
const overlap = (a: Box, b: Box) => !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
for (const [key, r] of Object.entries(report)) {
  if (key.includes("-none-")) continue;
  const base = report[key.replace(/-(chase|lead|level|behind)-/, "-none-")];
  if (!base) continue;
  for (const part of ["heading", "lines", "countdown"] as const) if (!same(r[part], base[part])) problems.push(`${key}: ${part} moved or resized (${JSON.stringify(base[part])} → ${JSON.stringify(r[part])})`);
  const s = r.stakes as Box;
  if (!s) problems.push(`${key}: no stakes line`);
  else {
    const [vw, vh] = key.split("-")[0]!.split("x").map(Number);
    if (s.x < 0 || s.y < 0 || s.x + s.w > vw! || s.y + s.h > vh!) problems.push(`${key}: the line leaves the screen ${JSON.stringify(s)}`);
    for (const part of ["heading", "countdown"] as const) if (r[part] && overlap(s, r[part] as Box)) problems.push(`${key}: the line overlaps the ${part}`);
  }
}
writeFileSync(`${OUT}/report${REDUCED ? "-reduced" : ""}.json`, JSON.stringify({ report, problems }, null, 1));
console.log(problems.length ? `PROBLEMS:\n  ${problems.join("\n  ")}` : `No movement: the title and the 3-2-1 keep their places and sizes in every shot (${Object.keys(report).length} shots).`);
process.exit(0);
