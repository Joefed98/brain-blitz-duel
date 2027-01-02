/**
 * moments-intro-check (lane B, PR 2, 29 Nov 2026; display only; headless Chromium, about 1.5 min). The round intro with the
 * demo as the hero, on the real practice intro through scripts/safe-area-harness.tsx (the demo-intro-check's own fixtures):
 *  - at 375 × 667 the demo box is at least 47 % of the screen's height (313 px; the base's best was 311, the rest 285), for the
 *    longest-text games and a spread of the rest; at 320 × 568 it keeps the minimum the text steps down for (170 px) with nothing cut;
 *  - READY ends between 12 px and 60 px above the bottom, nothing scrolls, nothing inside the intro overflows;
 *  - the time limit is a chip (`.round-intro-time`, a timer icon, "N s", the sentence for screen readers) beside "Up to N
 *    points" on one line, with the icon score row under it (PR 3): one to four chips, each an icon, the part's name and its
 *    amount, on ONE line always (Joe, 29 Nov 2026): where they do not fit, chips drop their word (the smallest parts first, the largest keep their word longest) and keep the icon and number; "Up to N" is the game's real round maximum;
 *  - the demo's frame hugs its content (PR 2 follow-up): for the puzzle demos below, no empty band is left along any of the
 *    four edges of the framed demo (painted pixels start within 20 px of each edge: the black strip above Box Six's board and
 *    the gaps round Nucleus and Flash were 30–110 px), and the frame's corners are rounded on the demo's own edge;
 *  - the demo box is still one box with a demo and without (the demo-intro-check judges the zero shift; this only reads the box).
 *
 *   bun scripts/moments-intro-check.ts [games…] [--part=k/n] [--verbose]   (in halves since 2 Jan 2027: every game is in exactly one part)
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { roundMaxFor } from "../src/lib/duel/roundMax";
import { bankedIntroExample } from "../src/lib/duel/puzzleBank.server";
import { GAME_COLUMN_LAYOUT, INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import { puzzlePresentation } from "../src/components/puzzles/wordInput";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const [part, parts] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
/** This part's share of a list of games. */
const mine = (games: readonly PuzzleType[]) => games.filter((_, i) => i % parts === part - 1);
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


/** A saved puzzle demo as getIntroDemoFn returns it: the game's bundled demo, or taps over its intro example (demo-intro-check's). */
function demoRow(type: PuzzleType): unknown {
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
/** The puzzle demos whose frames are judged: the three from Joe's note and a spread of others. */
const HUG_GAMES = ["sudoku", "wordsmith", "reaction", "kakuro", "tents", "trail", "codeword", "equation", "strikeout", "numhunt"].filter((g) => (ACTIVE_PUZZLE_TYPES as readonly string[]).includes(g)) as PuzzleType[];

/** The demo box's least share of the screen's height at 375 × 667: 47 % is 313 px, above the best of the base intro (311 px, the
 *  rest 285). PR 2 gave 373–399; the icon score row is one line. */
const HALF = 0.47;
/** The deepest empty band tolerated along a framed demo's edge (a label's line-height, a board's own margin). */
const MAX_BAND_PX = 20;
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
    const top = document.querySelector(".score-row-top")?.getBoundingClientRect();
    const chipEls = [...document.querySelectorAll(".score-chip")];
    const chipRows = new Set(chipEls.map((c) => Math.round(c.getBoundingClientRect().top))).size;
    const rowBox = row?.getBoundingClientRect();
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
      topH: top?.height ?? 0,
      chips: chipEls.length,
      chipRows,
      bare: chipEls.filter((c) => c.hasAttribute("data-bare")).length,
      bareOk: chipEls.every((c) => !c.hasAttribute("data-bare") || (!!c.querySelector("svg") && /^\d+$/.test(c.querySelector(".score-chip-amount")?.textContent ?? "") && getComputedStyle(c.querySelector(".score-chip-label")!).display === "none")),
      bareOrder: (() => { const a = chipEls.map((c) => ({ bare: c.hasAttribute("data-bare"), n: Number(c.querySelector(".score-chip-amount")?.textContent ?? 0) })); const bareMax = Math.max(0, ...a.filter((x) => x.bare).map((x) => x.n)); const fullMin = Math.min(Infinity, ...a.filter((x) => !x.bare).map((x) => x.n)); return !a.some((x) => x.bare) || bareMax <= fullMin; })(),
      listFits: (() => { const l = document.querySelector(".score-row-chips") as HTMLElement | null; return !l || l.scrollWidth <= l.clientWidth + 1; })(),
      chipsInside: chipEls.every((c) => { const r = c.getBoundingClientRect(); return !!rowBox && r.left >= rowBox.left - 1 && r.right <= rowBox.right + 1; }),
      chipIcons: chipEls.every((c) => !!c.querySelector("svg")),
      chipSrs: chipEls.map((c) => c.querySelector(".sr-only")?.textContent ?? ""),
      upTo: document.querySelector("[data-intro-score-short]")?.textContent ?? "",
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
  for (const [w, h, games] of [[375, 667, mine(GAMES)], [320, 568, mine(SMALL_GAMES)]] as const) {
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
          if (w === 375) check(m.stage.h >= h * HALF, `${at}: the demo box is ${m.stage.h.toFixed(0)} px tall, under ${(HALF * 100).toFixed(0)} % of the screen (${(h * HALF).toFixed(0)}, the base's best was 311)`);
          else check(m.stage.h >= SMALL_MIN_PX - 1, `${at}: the demo box is ${m.stage.h.toFixed(0)} px tall, under ${SMALL_MIN_PX}`);
        }
        check(m.ready !== null && m.ready <= h - 12 && m.ready >= h - 60, `${at}: READY ends ${m.ready === null ? "nowhere" : (h - m.ready).toFixed(0)} px above the bottom (12–60)`);
        check(m.scrollY === 0, `${at}: the page scrolled ${m.scrollY} px`);
        check(m.overflow !== null && m.overflow <= 1, `${at}: the text overflows its box by ${m.overflow} px`);
        check(m.chipInRow && m.chipIcon, `${at}: the time limit is a chip with a timer icon on the score line's row`);
        check(/^\d+ s$/.test(m.chipShown) && /^You have \d+ seconds$/.test(m.chipSr), `${at}: the chip reads "N s" and says "You have N seconds" to a screen reader (${m.chipShown} / ${m.chipSr})`);
        check(m.topH > 0 && m.topH <= 26, `${at}: "Up to N points" and the time chip are one line (${m.topH.toFixed(0)} px)`);
        check(!!m.row && m.row.h <= 56, `${at}: the score row is the top line and ONE line of chips (${m.row?.h.toFixed(0)} px)`);
        check(m.chips >= 1 && m.chips <= 4 && m.chipRows === 1 && m.chipsInside && m.chipIcons && m.listFits, `${at}: ${m.chips} score chips on ${m.chipRows} line(s) (one, always), each an icon with its amount, all inside the row (${m.bare} without their word)`);
        check(m.bareOk && m.bareOrder, `${at}: chips that drop their word keep the icon and the number, the smallest parts first`);
        check(m.upTo === `Up to ${roundMaxFor(game as never)} points`, `${at}: the row says "${m.upTo}", the game's real maximum is ${roundMaxFor(game as never)}`);
        check(m.chipSrs.every((t) => /^[A-Z].*: (up to )?\d+$/.test(t)), `${at}: every chip names its part and amount to a screen reader (${m.chipSrs.join(" | ")})`);
        // Squeezed hard (the row 230 px wide, the way a very narrow window or a long game name would): still one line, the chips
        // dropping their words, the smallest parts first, every chip keeping its icon and number.
        if (w === 375 && m.chips >= 3) {
          await page.evaluate(() => {
            (document.querySelector("[data-intro-score-row]") as HTMLElement).style.width = "230px";
          });
          await page.waitForTimeout(150);
          const n = await measure(page);
          // Changed with Joe's approval, 13 Dec 2026 (G5): chips shrink to fit, never drop their name.
          check(n.chipRows === 1 && n.listFits && n.bare === 0 && n.bareOk && n.bareOrder, `${at}: squeezed to 230 px the chips stay on one line (${n.chipRows}), none of the ${n.chips} drops its word (the text shrinks to fit)`);
        }
        check(errors.length === 0, `${at}: page errors ${errors.join("; ")}`);
      } catch (e) {
        check(false, `${game} at ${w}×${h}: ${(e as Error).message.split("\n")[0]}`);
      }
      await context.close();
    }
  }
  // The demo's frame hugs its content: every edge of the framed demo holds painted pixels.
  for (const game of mine(HUG_GAMES)) {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await context.addInitScript(DEVICE_INIT);
    await context.addInitScript(
      (r) => {
        (window as unknown as { __harness: unknown }).__harness = r.harness;
        localStorage.setItem(r.key, "1");
      },
      {
        key: ONBOARDING_KEY,
        harness: { puzzles: { [game]: pub(withSeededRandom(41, () => generatePuzzle(game))) }, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game }, demos: { [game]: demoRow(game) }, demoDelayMs: 200 },
      },
    );
    const page = await context.newPage();
    const at = `${game} demo at 375×667`;
    try {
      await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
      await page.locator(".round-intro").waitFor({ timeout: 120_000 });
      await page.waitForFunction(() => document.querySelector("[data-intro-stage]")?.getAttribute("data-intro-demo") === "playing", undefined, { timeout: 30_000 });
      await page.waitForTimeout(500);
      const slot = page.locator("[data-intro-demo-slot] .intro-demo").first();
      const info = await slot.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { bg: cs.backgroundColor, radius: parseFloat(cs.borderTopLeftRadius), border: parseFloat(cs.borderTopWidth) };
      });
      // The demo's own tag and its finger are drawn over the frame, not part of what it frames: left out of the picture.
      await page.addStyleTag({ content: "[data-intro-demo-slot] .intro-demo > span, [data-intro-demo-slot] .intro-demo > canvas.pointer-events-none { visibility: hidden !important; }" });
      const png = await slot.screenshot({ animations: "disabled" });
      const img = await loadImage(png);
      const canvas = createCanvas(img.width, img.height);
      const g = canvas.getContext("2d");
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, img.width, img.height).data;
      const bgm = info.bg.match(/\d+(\.\d+)?/g)?.map(Number) ?? [0, 0, 0];
      const differs = (x: number, y: number) => {
        const i = (y * img.width + x) * 4;
        return Math.abs(data[i]! - bgm[0]!) + Math.abs(data[i + 1]! - bgm[1]!) + Math.abs(data[i + 2]! - bgm[2]!) > 36;
      };
      // How deep the empty band along each edge is: lines in from the edge (past the border, clear of the rounded corners) until
      // 2 % of a line differs from the demo's background.
      const inset = Math.ceil(info.radius) + 2;
      const bandDepth = (side: "top" | "bottom" | "left" | "right") => {
        const horizontal = side === "top" || side === "bottom";
        const lines = horizontal ? img.height : img.width;
        for (let d = 1; d < lines / 2; d++) {
          let n = 0;
          let total = 0;
          if (horizontal) for (let x = inset; x < img.width - inset; x++) { total++; if (differs(x, side === "top" ? d : img.height - 1 - d)) n++; }
          else for (let y = inset; y < img.height - inset; y++) { total++; if (differs(side === "left" ? d : img.width - 1 - d, y)) n++; }
          if (n / Math.max(1, total) >= 0.02) return d;
        }
        return Math.round(lines / 2);
      };
      for (const side of ["top", "bottom", "left", "right"] as const) {
        const depth = bandDepth(side);
        if (VERBOSE) console.log(at, side, depth);
        check(depth <= MAX_BAND_PX, `${at}: an empty band ${depth} px deep along the ${side} edge of the framed demo (over ${MAX_BAND_PX})`);
      }
      check(info.radius >= 8 && info.border >= 1, `${at}: the rounded corners (${info.radius} px) and the border are on the demo's own edge`);
    } catch (e) {
      check(false, `${at}: ${(e as Error).message.split("\n")[0]}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${failures.length ? "FAIL" : "PASS"} moments-intro-check: ${passes} checks passed, ${failures.length} failed (${GAMES.length} games at 375×667, ${SMALL_GAMES.length} at 320×568, ${HUG_GAMES.length} demo frames)`);
process.exit(failures.length ? 1 : 0);
