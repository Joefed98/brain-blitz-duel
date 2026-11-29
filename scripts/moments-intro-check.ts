/**
 * moments-intro-check (lane B, PR 2, 29 Nov 2026; display only; headless Chromium, about 1.5 min). The round intro with the
 * demo as the hero, on the real practice intro through scripts/safe-area-harness.tsx (the demo-intro-check's own fixtures):
 *  - at 375 × 667 the demo box is at least half the screen's height, for the longest-text games and a spread of the rest
 *    (it was 285–311 px, now 373–399); at 320 × 568 it keeps the minimum the text steps down for (170 px) with nothing cut;
 *  - READY ends between 12 px and 60 px above the bottom, nothing scrolls, nothing inside the intro overflows;
 *  - the time limit is a chip (`.round-intro-time`, a timer icon, "N s", the sentence for screen readers) on the score line's
 *    row, and that row is one line;
 *  - the demo box is still one box with a demo and without (the demo-intro-check judges the zero shift; this only reads the box).
 *
 *   bun scripts/moments-intro-check.ts [games…] [--verbose]
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

/** The games to draw: the ten with the longest intro text (the worst case for the box), then every seventh of the rest. */
const textLength = (t: PuzzleType) => {
  const s = INTRO_SHORT[t];
  const base = PUZZLE_INSTRUCTIONS[t];
  return (s?.goal ?? base?.goal ?? "").length + (s?.how ?? base?.how?.[0]?.detail ?? "").length;
};
const active = [...ACTIVE_PUZZLE_TYPES] as PuzzleType[];
const longest = [...active].sort((a, b) => textLength(b) - textLength(a)).slice(0, 10);
const GAMES: PuzzleType[] = named.length ? named : [...new Set([...longest, ...active.filter((_, i) => i % 7 === 0)])];
const SMALL_GAMES = longest.slice(0, 4);

const HALF = 0.5;
const SMALL_MIN_PX = 170;
const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;

const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const ready = [...document.querySelectorAll(".round-intro button")].find((b) => /ready|loading/i.test(b.textContent || ""));
    const content = document.querySelector(".round-intro-content");
    const row = document.querySelector("[data-intro-score-row]");
    const chip = document.querySelector(".round-intro-time");
    return {
      stage: box("[data-intro-stage]"),
      ready: ready ? ready.getBoundingClientRect().bottom : null,
      overflow: content ? content.scrollHeight - content.clientHeight : null,
      scrollY: window.scrollY + (document.scrollingElement?.scrollTop ?? 0),
      row: box("[data-intro-score-row]"),
      chipInRow: Boolean(row && chip && row.contains(chip)),
      chipText: chip?.textContent ?? "",
      chipIcon: Boolean(chip?.querySelector("svg[data-icon='timer']")),
      chipSr: chip?.querySelector(".sr-only")?.textContent ?? "",
      chipShown: chip?.querySelector("[aria-hidden='true']:not(svg)")?.textContent ?? "",
      compact: document.querySelector(".round-intro")?.getAttribute("data-compact"),
    };
  });

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-moments-intro-check", buildId: "moments-intro-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [w, h, games] of [[375, 667, GAMES], [320, 568, SMALL_GAMES]] as const) {
    for (const game of games) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await context.addInitScript(DEVICE_INIT);
      await context.addInitScript(
        (r) => {
          (window as unknown as { __harness: unknown }).__harness = r.harness;
          localStorage.setItem(r.key, "1");
        },
        {
          key: ONBOARDING_KEY,
          harness: { puzzles: { [game]: pub(withSeededRandom(41, () => generatePuzzle(game))) }, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game }, demos: {} },
        },
      );
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
      try {
        await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
        await page.locator(".round-intro").waitFor({ timeout: 120_000 });
        await page.waitForTimeout(900);
        const m = await measure(page);
        const at = `${game} at ${w}×${h}`;
        if (VERBOSE) console.log(at, JSON.stringify(m));
        check(!!m.stage, `${at}: the demo box is there`);
        if (m.stage) {
          if (w === 375) check(m.stage.h >= h * HALF, `${at}: the demo box is ${m.stage.h.toFixed(0)} px tall, under half the screen (${(h * HALF).toFixed(0)})`);
          else check(m.stage.h >= SMALL_MIN_PX - 1, `${at}: the demo box is ${m.stage.h.toFixed(0)} px tall, under ${SMALL_MIN_PX}`);
        }
        check(m.ready !== null && m.ready <= h - 12 && m.ready >= h - 60, `${at}: READY ends ${m.ready === null ? "nowhere" : (h - m.ready).toFixed(0)} px above the bottom (12–60)`);
        check(m.scrollY === 0, `${at}: the page scrolled ${m.scrollY} px`);
        check(m.overflow !== null && m.overflow <= 1, `${at}: the text overflows its box by ${m.overflow} px`);
        check(m.chipInRow && m.chipIcon, `${at}: the time limit is a chip with a timer icon on the score line's row`);
        check(/^\d+ s$/.test(m.chipShown) && /^You have \d+ seconds$/.test(m.chipSr), `${at}: the chip reads "N s" and says "You have N seconds" to a screen reader (${m.chipShown} / ${m.chipSr})`);
        check(!!m.row && m.row.h <= 26, `${at}: the score line is one line (${m.row?.h.toFixed(0)} px)`);
        check(errors.length === 0, `${at}: page errors ${errors.join("; ")}`);
      } catch (e) {
        check(false, `${game} at ${w}×${h}: ${(e as Error).message.split("\n")[0]}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${failures.length ? "FAIL" : "PASS"} moments-intro-check: ${passes} checks passed, ${failures.length} failed (${GAMES.length} games at 375×667, ${SMALL_GAMES.length} at 320×568)`);
process.exit(failures.length ? 1 : 0);
