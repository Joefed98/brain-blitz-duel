/**
 * answer-board-size-check (stage 4 PR 4.1, 1 Dec 2026; Joe's hard rule: nothing may make a game's board smaller,
 * answer boards included). Every active puzzle's room answer reveal (the room harness, the game's deal at seed 41, an
 * empty stored answer) is drawn at 375x667 and 390x844, and its answer board measured as drawn: the largest board
 * (found as AnswerReveal's fit finds them: [data-reveal-board], a canvas / svg / img, or a grid of short cells, at least
 * 56 px, outermost only) after the fit's transform, and each cell's measured --puzzle-cell-radius where the game sets
 * one. It fails if any board is narrower or shorter than on main e295fed3, or any cell radius smaller, by more than
 * 0.5 px (radius 0.05 px), or the answer stage's own box (the space the answer gets, which also covers the reveals
 * that draw a list or numbers rather than a board) is smaller, against scripts/fixtures/answer-board-sizes-main.json, recorded on main with --record (copy
 * this file into a worktree of main and run it there).
 *
 * Changed with Joe's approval, 4 Dec 2026 (reveal PR 2: Laser figure was read mid-fit): "laser 390x844 low" re-recorded on
 * main a76405ca after the fit settled (three readings in a row agreeing): cell radius 4.921–4.923, was 5.003–5.005.
 *
 *   bun scripts/answer-board-size-check.ts [types…] [--record] [--part=k/n]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, partOf, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";
import { pinFloodPreWide } from "../src/lib/duel/floodWide";
// Compared with boards recorded on main: Colour Flood's board shape changed on floodWideRev 1 (14 Dec 2026, proved by
// flood-wide-check), so its deal is pinned to the boards before it. Changed with Joe's approval, 15 Dec 2026.
pinFloodPreWide(true);

const FIXTURE = "scripts/fixtures/answer-board-sizes-main.json";
const args = process.argv.slice(2);
const RECORD = args.includes("--record");
const only = args.filter((a) => !a.startsWith("--"));
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];

interface Measure {
  /** The largest answer board's drawn box (px, after the fit's transform), or 0 when the reveal draws none. */
  w: number;
  h: number;
  boards: number;
  /** The cells' measured --puzzle-cell-radius (px), smallest and largest, or null where the game sets none. */
  rMin: number | null;
  rMax: number | null;
  /** The answer stage's own box (the space the answer gets; every game, those that draw a list or numbers too). */
  sw: number;
  sh: number;
}

/**
 * Each reveal is measured at two stored scores (answer reveal redesign, 4 Dec 2026): the room harness's 176 (a hero
 * moment earned, so main reserves the Captain's strip above the verdict) and a low 92 (no hero strip: main's score rows
 * at their smallest), so a score band above the board can't take more room than main's rows did in either case.
 */
const SCENARIOS: { tag: string; score: number | null }[] = [
  { tag: "", score: null },
  { tag: " low", score: 92 },
];
const types = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade" && (!only.length || only.includes(t)));
const draws = partOf(
  types.flatMap((type) => SIZES.flatMap((viewport) => SCENARIOS.map((scenario) => ({ type, viewport, scenario })))),
  args,
);

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "answer-board-size-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });

const measured: Record<string, Measure> = {};
const failures: string[] = [];

async function measure(type: string, viewport: ThemeViewport, scenario: (typeof SCENARIOS)[number]): Promise<void> {
  const key = `${type} ${viewport.name}${scenario.tag}`;
  const low = scenario.score;
  const opts = low === null ? { puzzleType: type, answer: "" } : { puzzleType: type, answer: "", scores: (slot: number) => (slot === 1 ? low : 120 - slot) };
  const screen: ThemeScreen = { name: `${type} answer reveal`, mode: "room", room: room("in_progress", "reveal", opts), waitMs: 1200, plain: true };
  try {
    const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
    try {
      // The board arrives (no "Revealing" hold), then the fit settles: measure every 250 ms until three readings in a row
      // agree (the board, its cells' radius and the fit's scale; 4 Dec 2026: one reading taken mid-fit recorded Laser's
      // radius high).
      await page.waitForFunction(() => !document.querySelector("[data-reveal-waiting]"), null, { timeout: 15_000 }).catch(() => undefined);
      const read = () =>
        page.evaluate(() => {
          const card = document.querySelector<HTMLElement>(".answer-reveal-content");
          if (!card) return null;
          const shown = (el: Element) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
          };
          const shortCells = (el: Element) => {
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? "").split(/\s+/).some((run) => run.length > 3)) return false;
            return true;
          };
          const boards: DOMRect[] = [];
          const walk = (el: Element) => {
            for (const child of Array.from(el.children)) {
              if (!shown(child)) continue;
              const r = child.getBoundingClientRect();
              const cs = getComputedStyle(child);
              const big = r.width >= 56 && r.height >= 56;
              const board =
                child.hasAttribute("data-reveal-board") ||
                (/^(CANVAS|svg|IMG)$/i.test(child.tagName) && r.height >= 56) ||
                (big && (cs.display === "grid" || cs.display === "inline-grid") && shortCells(child));
              if (board) boards.push(r);
              else walk(child);
            }
          };
          walk(card);
          const largest = boards.reduce<DOMRect | null>((a, b) => (!a || b.width * b.height > a.width * a.height ? b : a), null);
          const radii = Array.from(card.querySelectorAll<HTMLElement>("[style*='--puzzle-cell-radius']"))
            .map((el) => parseFloat(el.style.getPropertyValue("--puzzle-cell-radius")))
            .filter((v) => Number.isFinite(v));
          const stage = card.getBoundingClientRect();
          return {
            sw: Math.round(card.clientWidth * 100) / 100,
            sh: Math.round(stage.height * 100) / 100,
            w: largest ? Math.round(largest.width * 100) / 100 : 0,
            h: largest ? Math.round(largest.height * 100) / 100 : 0,
            boards: boards.length,
            rMin: radii.length ? Math.round(Math.min(...radii) * 1000) / 1000 : null,
            rMax: radii.length ? Math.round(Math.max(...radii) * 1000) / 1000 : null,
            fit: `${card.getAttribute("data-fit") ?? ""}/${card.getAttribute("data-grown") ?? ""}`,
          };
        });
      let last = await read();
      let same = 0;
      for (let i = 0; i < 20 && same < 2; i++) {
        await page.waitForTimeout(250);
        const next = await read();
        same = JSON.stringify(next) === JSON.stringify(last) ? same + 1 : 0;
        last = next;
      }
      if (!last) failures.push(`${key}: no answer reveal drawn`);
      else {
        const { fit: _fit, ...figures } = last;
        measured[key] = figures;
      }
    } finally {
      await context.close();
    }
  } catch (error) {
    failures.push(`${key}: ${(error as Error).message.split("\n")[0]}`);
  }
}

try {
  const queue = [...draws];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await measure(next.type, next.viewport, next.scenario);
    }),
  );
} finally {
  await browser.close();
  await server.close();
}

const keys = draws.map((d) => `${d.type} ${d.viewport.name}${d.scenario.tag}`);
if (RECORD) {
  const before = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Measure>) : {};
  const out = { ...before, ...Object.fromEntries(keys.filter((k) => measured[k]).map((k) => [k, measured[k]!])) };
  writeFileSync(FIXTURE, `${JSON.stringify(Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]])), null, 1)}\n`);
  for (const f of failures) console.log(`  ${f}`);
  console.log(`${failures.length ? "FAIL" : "PASS"}: recorded ${Object.keys(measured).length} answer boards to ${FIXTURE}`);
  process.exit(failures.length ? 1 : 0);
}

const main = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Measure>) : null;
if (!main) failures.push(`${FIXTURE} missing (record it on main with --record)`);
const rows: string[] = [];
for (const key of keys) {
  const now = measured[key];
  const was = main?.[key];
  if (!now) continue;
  if (!was) {
    failures.push(`${key}: no figure recorded on main`);
    continue;
  }
  const fmt = (m: Measure) => `board ${m.w}×${m.h}${m.rMin !== null ? ` r ${m.rMin}–${m.rMax}` : ""}, stage ${m.sw}×${m.sh}`;
  rows.push(`  ${key}: main ${fmt(was)} · now ${fmt(now)}`);
  if (now.sw < was.sw - 0.5 || now.sh < was.sh - 0.5) failures.push(`${key}: the answer's space is smaller than on main (${now.sw}×${now.sh}, main ${was.sw}×${was.sh})`);
  if (now.w < was.w - 0.5 || now.h < was.h - 0.5) failures.push(`${key}: the answer board is smaller than on main (${fmt(now)}, main ${fmt(was)})`);
  if (was.rMin !== null && (now.rMin === null || now.rMin < was.rMin - 0.05)) failures.push(`${key}: the cells' radius is smaller than on main (${now.rMin}, main ${was.rMin})`);
  if (was.boards > 0 && now.boards === 0) failures.push(`${key}: no answer board found (main had ${was.boards})`);
}
if (args.includes("--report")) for (const r of rows) console.log(r);
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL answer-board-size-check: ${failures.length} problem(s) in ${keys.length} answer reveals`);
  process.exit(1);
}
console.log(`PASS answer-board-size-check: ${keys.length} answer reveals (${types.length} puzzles at 375x667 and 390x844, at a stored 176 and a low 92), every answer board at least main's size`);
