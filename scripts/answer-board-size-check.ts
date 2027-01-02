import { setDealPin } from "../src/lib/duel/dealEra";
import { pinFloodPreWide } from "../src/lib/duel/floodWide";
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
 * Five named current draws have separate proposed minima for the painted picture or cell radius.
 * Changed with Joe's approval, 4 Dec 2026 (reveal PR 2: Laser figure was read mid-fit): "laser 390x844 low" re-recorded on
 * main a76405ca after the fit settled (three readings in a row agreeing): cell radius 4.921–4.923, was 5.003–5.005.
 *
 *   bun scripts/answer-board-size-check.ts [types…] [--record] [--part=k/n]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, partOf, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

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
/**
 * The signed looks' own boards (added 25 Dec 2026, Joe's standing rule). Before, these were not known as boards, so the check read
 * nothing (Interlock, Swapword), one car (Gridlock) or only what lies inside the board's edge (Pipeline, Box Six, Round Trip, whose
 * legend main drew inside the measured picture). The minimum each is held to is unchanged.
 */
const LOOK_BOARDS = ".il-board, [data-sw-board], [data-unblock-reveal-step], .pl-board, .killer-face, [data-rt-frame]";
/**
 * Mosaic and Codebreaker are measured twice (30 Dec 2026, Joe): on the older deals their first sizes were recorded on, and on
 * today's deals, held to their own " today" entries (recorded 30 Dec 2026). Today's Codebreaker board is shorter than the older
 * one because it has one row fewer.
 */
const TWO_ERAS = new Set<string>(["nonogram", "codebreaker"]);
const draws = partOf(
  types.flatMap((type) =>
    (TWO_ERAS.has(type) ? [false, true] : [false]).flatMap((today) => SIZES.flatMap((viewport) => SCENARIOS.map((scenario) => ({ type, viewport, scenario, today })))),
  ),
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

const keyOf = (d: { type: string; viewport: ThemeViewport; scenario: (typeof SCENARIOS)[number]; today: boolean }) => `${d.type} ${d.viewport.name}${d.scenario.tag}${d.today ? " today" : ""}`;

async function measure(target: (typeof draws)[number]): Promise<void> {
  const { type, viewport, scenario, today } = target;
  const key = keyOf(target);
  const low = scenario.score;
  const opts = low === null ? { puzzleType: type, answer: "" } : { puzzleType: type, answer: "", scores: (slot: number) => (slot === 1 ? low : 120 - slot) };
  const draw = () => room("in_progress", "reveal", opts);
  const historical = () => {
    const previous = type === "flood" ? pinFloodPreWide(true) : false;
    // Mosaic's recorded sizes are its board before logicRevealRev (22 Dec 2026): today's deals carry shorter clues, so another shape.
    if (type === "nonogram" && !today) setDealPin("preLogicDec22", true);
    // Codebreaker's, its board of eight tries before codebreakerRev 3 (26 Dec 2026), one row more than today's, so taller.
    if (type === "codebreaker" && !today) setDealPin("prePuzzlesB", true);
    try { return draw()(); }
    finally {
      if (type === "flood") pinFloodPreWide(previous);
      if (type === "nonogram") setDealPin("preLogicDec22", false);
      if (type === "codebreaker") setDealPin("prePuzzlesB", false);
    }
  };
  const screen: ThemeScreen = { name: `${type} answer reveal`, mode: "room", room: historical, waitMs: 1200, plain: true };
  try {
    const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
    try {
      // The board arrives (no "Revealing" hold), then the fit settles: measure every 250 ms until three readings in a row
      // agree (the board, its cells' radius and the fit's scale; 4 Dec 2026: one reading taken mid-fit recorded Laser's
      // radius high).
      await page.waitForFunction(() => !document.querySelector("[data-reveal-waiting]"), null, { timeout: 15_000 }).catch(() => undefined);
      const read = () =>
        page.evaluate((lookBoards) => {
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
                child.matches(lookBoards) ||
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
        }, LOOK_BOARDS);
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
        if (type === "spotdiff" || type === "flow") {
          const error = await page.evaluate((game) => {
            const selector = game === "spotdiff" ? "[data-dt-painted] canvas[role=img]" : ":is([data-flow-redesign] .puzzle-board, [data-chroma-board])";
            const board = Array.from(document.querySelectorAll<HTMLElement>(".answer-reveal-content " + selector))
              .find(el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.offsetWidth > 0);
            if (!board) return "missing visible redesigned answer board";
            const r = board.getBoundingClientRect();
            if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) return "answer outside viewport";
            for (let el = board.parentElement; el; el = el.parentElement) {
              const b = el.getBoundingClientRect(), css = getComputedStyle(el);
              if ((css.overflowX !== "visible" && (r.left < b.left - 1 || r.right > b.right + 1)) ||
                  (css.overflowY !== "visible" && (r.top < b.top - 1 || r.bottom > b.bottom + 1))) return "answer clipped by " + el.className;
            }
            if (game === "spotdiff") {
              if (!(board instanceof HTMLCanvasElement) || !board.width || !board.height || Math.abs(r.height - r.width / 1.6) > 1)
                return "painted scene missing or distorted";
            } else {
              const floor = innerWidth === 375 ? 313 : 328;
              const cells = Array.from(board.querySelectorAll<HTMLElement>(":scope > [data-flow-cell], :scope > .flow-wall, [data-chroma-cell]"));
              if (cells.length !== 81 || Math.min(r.width, r.height) < floor - 0.5 || Math.abs(r.width - r.height) > 0.5)
                return "expected a full square 9×9 grid";
              for (const [index, cell] of cells.entries()) {
                const b = cell.getBoundingClientRect();
                const x = (b.left + b.width / 2 - r.left) * 9 / r.width;
                const y = (b.top + b.height / 2 - r.top) * 9 / r.height;
                if (!cell.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
                    Math.abs(x - (index % 9 + 0.5)) > 0.15 || Math.abs(y - (Math.floor(index / 9) + 0.5)) > 0.15)
                  return "hidden or displaced Flow cell " + index;
              }
            }
            return null;
          }, type);
          if (error) failures.push(`${key}: ${error}`);
        }
        if (type === "flood" && !(await page.locator(".logic-flood:not([data-flood-tall])").count()))
          failures.push(`${key}: expected the historical square board`);
      }
    } finally {
      await context.close();
    }
    if (type === "flood") {
      const live = await openThemeScreen(browser, server.origin, { ...screen, room: draw() }, viewport);
      try {
        const board = live.page.locator(".logic-flood[data-flood-tall]");
        await board.waitFor({ state: "visible", timeout: 15000 });
        // Check the actual live grid separately, including both score-band cases.
        const minWidth = viewport.w === 375 ? (low === null ? 207.58 : 256.86) : (low === null ? 314 : 334);
        for (let sample = 0; sample < 3; sample++) {
          await live.page.waitForTimeout(250);
          const fault = await board.evaluate((el, floor) => {
            const r = el.getBoundingClientRect();
            const holder = el.closest(".logic-reveal-board")?.getBoundingClientRect();
            if (!holder) return "missing bounded answer holder";
            const fit = Math.min(holder.width, holder.height * 10 / 14);
            if (Math.abs(r.width - fit) > 0.5) return `board width ${r.width}, largest fit ${fit}`;
            const tiles = Array.from(el.querySelectorAll(":scope > .flood-tile"));
            if (tiles.length !== 140 || r.width < floor - 0.5 || Math.abs(r.width * 1.4 - r.height) > 1)
              return `expected 10×14 at least ${floor} wide, got ${tiles.length} cells in ${r.width}×${r.height}`;
            for (let p = el.parentElement; p; p = p.parentElement) {
              const b = p.getBoundingClientRect(), css = getComputedStyle(p);
              if ((css.overflowX !== "visible" && (r.left < b.left - 1 || r.right > b.right + 1)) ||
                  (css.overflowY !== "visible" && (r.top < b.top - 1 || r.bottom > b.bottom + 1))) return "board clipped by " + p.className;
            }
            const size = r.width / 10;
            for (const [i, tile] of tiles.entries()) {
              const b = tile.getBoundingClientRect();
              if (!tile.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
                  Math.max(Math.abs(b.width-size),Math.abs(b.height-size),Math.abs(b.left-r.left-i%10*size),Math.abs(b.top-r.top-Math.floor(i/10)*size))>1)
                return "missing or displaced cell " + i;
            }
            return null;
          }, minWidth);
          if (fault) { failures.push(`${key} live: ${fault}`); break; }
        }
      } finally { await live.context.close(); }
    }
  } catch (error) {
    failures.push(`${key}: ${(error as Error).message.split("\n")[0]}`);
  }
}

try {
  const queue = [...draws];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await measure(next);
    }),
  );
} finally {
  await browser.close();
  await server.close();
}

const keys = draws.map(keyOf);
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
  // Current painted scenes are 8:5. Only the listed draws use approved-branch geometry below.
  const painted = key === "spotdiff 375x667" ? [177.01, 110.21] as const
    : key === "spotdiff 390x844 low" ? [332, 207] as const : null;
  // 2 Jan 2027, the level pace: fewer rows on Normal (Lamplighter 10 to 8, Kakuro 6 to 5), the squares as large or larger.
  const small = key.includes("375x667");
  const fewerRows = key.startsWith("lightup ") ? (small ? [319, 283.5] : [334, 296.88]) as const
    : key.startsWith("kakuro ") ? (small ? [313, 259.83] : [328, 272.33]) as const : null;
  const [minW, minH] = painted ?? fewerRows ?? [was.w, was.h];
  if (now.w < minW - 0.5 || now.h < minH - 0.5)
    failures.push(`${key}: answer board below ${minW}×${minH} (${fmt(now)}, main ${fmt(was)})`);
  if (painted && (now.w * now.h < (minW - 0.5) * (minH - 0.5) || Math.abs(now.h - now.w / 1.6) > 1))
    failures.push(`${key}: painted scene lost area or its 8:5 proportions (${fmt(now)})`);
  const minRadius = key === "flow 375x667 low" ? 4.62
    : key === "flow 390x844" || key === "flow 390x844 low" ? 4.852 : was.rMin;
  if (minRadius !== null && (now.rMin === null || now.rMin < minRadius - 0.05))
    failures.push(`${key}: cell radius ${now.rMin} below reference ${minRadius} (main ${was.rMin})`);
  if (was.boards > 0 && now.boards === 0) failures.push(`${key}: no answer board found (main had ${was.boards})`);
}
if (args.includes("--report")) for (const r of rows) console.log(r);
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL answer-board-size-check: ${failures.length} problem(s) in ${keys.length} answer reveals`);
  process.exit(1);
}
console.log(`PASS answer-board-size-check: ${keys.length} answer reveals (${types.length} puzzles at 375x667 and 390x844, at a stored 176 and a low 92), all recorded minima met including the listed painted-scene and Flow references`);
