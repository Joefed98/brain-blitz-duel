/**
 * score-chips-fit-check (G5 follow-up, 11 Dec 2026; Joe: "every chip must show its part's name and its points ... shrink the
 * text, never below 10 px, never cut with an ellipsis and never drop a name"): the round intro's score chips at 320x568,
 * 375x667 and 390x844 on the real intro (practice mode). For the games with an "Other" chip (all 11), the games whose four
 * chips are widest and a spread of puzzles: ONE line of at most four chips, every chip showing its own name (the label is drawn,
 * whole, not cut and not dropped: no chip is `data-bare`) and its points, the last chip of a game with more than four parts
 * reading "Other N", the chips adding up to the round's total, every text at 10 px or more, and the row inside its box.
 *
 *   bun scripts/score-chips-fit-check.ts [--verbose] [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { bankedIntroExample } from "../src/lib/duel/puzzleBank.server";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
import { SCORE_ROW } from "../src/components/moments/scoreRowParts.data";
import { chipsOf, MAX_CHIPS, OTHER_LABEL } from "../src/components/moments/scoreRowParse";
import { CHROMIUM_PATHS, fixThemeClock, type ThemeViewport } from "./theme-screens";

const verbose = process.argv.includes("--verbose");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "320x568", w: 320, h: 568 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];

// The games to draw: every game with an "Other" chip, the widest chip rows of the rest (by characters), and puzzles.
const rows = (ACTIVE_PUZZLE_TYPES as readonly string[]).map((t) => {
  const chips = chipsOf(SCORE_ROW[t]!);
  return { t, other: SCORE_ROW[t]!.more > 0, width: chips.reduce((n, c) => n + c.short.length + String(c.amount).length, 0), chips: chips.length };
});
const widest = rows.filter((r) => !r.other).sort((a, b) => b.width - a.width).slice(0, 7).map((r) => r.t);
const PUZZLES = ["chain", "sudoku", "numpyramid"];
const ALL_GAMES = [...new Set([...rows.filter((r) => r.other).map((r) => r.t), ...widest, ...PUZZLES])] as PuzzleType[];

// `--games=orbit,bastion` draws only those (for tuning).
const named = process.argv.find((a) => a.startsWith("--games="))?.slice(8).split(",") as PuzzleType[] | undefined;
const GAMES = named ?? ALL_GAMES;

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const pub = (p: PuzzleData) => splitPuzzle(p).pub as PuzzleData;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "score-chips-fit-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;
let smallest = 99;
try {
  for (const viewport of SIZES)
    for (const type of GAMES) {
      const key = `${type} ${viewport.name}`;
      const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      try {
        await context.addInitScript(DEVICE_INIT);
        const example = bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type));
        const bundled = bundledIntroDemo(type);
        await context.addInitScript(
          (r) => {
            (window as unknown as { __harness: unknown }).__harness = r.harness;
            localStorage.setItem(r.key, "1");
          },
          {
            key: ONBOARDING_KEY,
            harness: {
              puzzles: { [type]: pub(withSeededRandom(41, () => generatePuzzle(type))) },
              verdict: { isCorrect: true, score: 150 },
              latencyMs: 50,
              submissions: [],
              verdictAt: null,
              room: null,
              search: { game: type },
              demos: bundled ? { [type]: bundled } : {},
              demoDelayMs: 200,
              example: pub(example),
            },
          },
        );
        const page = await context.newPage();
        await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
        await page.locator(".round-intro .score-chip").first().waitFor({ timeout: 120_000 });
        await page.waitForTimeout(600);
        const m = await page.evaluate(() => {
          const list = document.querySelector<HTMLElement>(".round-intro .score-row-chips")!;
          const chips = [...list.querySelectorAll<HTMLElement>(".score-chip")];
          return {
            fitsList: list.scrollWidth <= list.clientWidth + 1,
            rows: new Set(chips.map((c) => Math.round(c.getBoundingClientRect().top))).size,
            tight: list.hasAttribute("data-tight"),
            condensed: list.hasAttribute("data-condensed"),
            noIcons: list.hasAttribute("data-no-icons"),
            clippers: (() => {
              // Every ancestor that clips (overflow other than visible), nearest first, with its box.
              const out: string[] = [];
              for (let el = list.parentElement; el && el !== document.documentElement; el = el.parentElement) {
                const cs = getComputedStyle(el);
                if (cs.overflowX !== "visible") out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 2).join(".")} ${Math.round(el.getBoundingClientRect().left)}→${Math.round(el.getBoundingClientRect().right)}`);
              }
              return out;
            })(),
            widths: `list ${list.clientWidth}/${list.scrollWidth}, row ${list.parentElement!.getBoundingClientRect().width}, column ${list.parentElement!.parentElement!.getBoundingClientRect().width}`,
            chips: chips.map((c) => {
              const label = c.querySelector<HTMLElement>(".score-chip-label")!;
              const amount = c.querySelector<HTMLElement>(".score-chip-amount")!;
              const ls = getComputedStyle(label);
              const r = c.getBoundingClientRect();
              const row = list.getBoundingClientRect();
              return {
                label: label.textContent ?? "",
                amount: Number(amount.textContent),
                bare: c.hasAttribute("data-bare"),
                shown: ls.display !== "none" && label.getBoundingClientRect().width > 0,
                whole: label.scrollWidth <= label.clientWidth + 0.5 && ls.textOverflow !== "ellipsis",
                size: parseFloat(ls.fontSize),
                inside: r.left >= row.left - 1 && r.right <= row.right + 1,
                // Not cut by any ancestor that clips sideways (a chip can be inside its row and still be cut by the page).
                clipped: (() => {
                  for (let el = list.parentElement; el && el !== document.documentElement; el = el.parentElement) {
                    if (getComputedStyle(el).overflowX === "visible") continue;
                    const box = el.getBoundingClientRect();
                    if (r.left < box.left - 0.5 || r.right > box.right + 0.5) return true;
                  }
                  return r.left < 0 || r.right > window.innerWidth;
                })(),
                icon: !!c.querySelector("svg"),
              };
            }),
          };
        });
        drawn++;
        const entry = SCORE_ROW[type]!;
        const want = chipsOf(entry);
        smallest = Math.min(smallest, ...m.chips.map((c) => c.size));
        if (verbose) console.log(key, m.chips.map((c) => `${c.label} ${c.amount} ${c.size}px`).join(" | "), `${m.tight ? "(tight)" : ""}${m.condensed ? "(condensed)" : ""}${m.noIcons ? "(no icons)" : ""}`, m.widths, m.clippers.join(" | "));
        if (m.chips.length < 1 || m.chips.length > MAX_CHIPS) failures.push(`${key}: ${m.chips.length} chips (1–${MAX_CHIPS})`);
        if (m.rows !== 1) failures.push(`${key}: the chips are on ${m.rows} lines (one, always)`);
        if (!m.fitsList) failures.push(`${key}: the chips are wider than their row`);
        m.chips.forEach((c, i) => {
          if (c.bare || !c.shown) failures.push(`${key}: chip ${i + 1} "${c.label}" ${c.amount} lost its name`);
          if (!c.whole) failures.push(`${key}: chip ${i + 1} "${c.label}" is cut off`);
          if (c.size < 10) failures.push(`${key}: chip ${i + 1} "${c.label}" is ${c.size}px, under 10 px`);
          if (c.clipped) failures.push(`${key}: chip ${i + 1} "${c.label}" is cut off by the page's edge`);
          if (!c.inside) failures.push(`${key}: chip ${i + 1} "${c.label}" runs outside its row`);
          if (!c.icon && !m.noIcons) failures.push(`${key}: chip ${i + 1} "${c.label}" has no icon`);
          if (want[i] && (c.label !== want[i]!.short || c.amount !== want[i]!.amount)) failures.push(`${key}: chip ${i + 1} reads "${c.label} ${c.amount}", expected "${want[i]!.short} ${want[i]!.amount}"`);
        });
        if (entry.more > 0) {
          const last = m.chips[m.chips.length - 1];
          if (!last || last.label !== OTHER_LABEL) failures.push(`${key}: the last chip reads "${last?.label}", not "${OTHER_LABEL}"`);
        }
        const sum = m.chips.reduce((n, c) => n + c.amount, 0);
        if (type !== "reaction" && sum !== entry.total) failures.push(`${key}: the chips add to ${sum}, the total is ${entry.total}`);
        if (shots) await page.screenshot({ path: `${shots}/chips-${type}-${viewport.name}.png` });
        if (verbose) {
          // How far over its row the names-all-shown line runs at the smallest step (for tuning).
          const over = await page.evaluate(() => {
            const list = document.querySelector<HTMLElement>(".round-intro .score-row-chips")!;
            list.querySelectorAll("[data-bare]").forEach((c) => c.removeAttribute("data-bare"));
            return list.scrollWidth - list.clientWidth;
          });
          console.log(`   ${key}: ${over}px over with every name shown (row ${await page.evaluate(() => document.querySelector<HTMLElement>(".round-intro .score-row-chips")!.clientWidth)}px)`);
        }
      } catch (e) {
        failures.push(`${key}: ${(e as Error).message.split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL score-chips-fit-check: ${failures.length} problem(s) in ${drawn} intros`);
  process.exit(1);
}
console.log(`PASS score-chips-fit-check: ${drawn} round intros (${GAMES.length} games at 320x568, 375x667 and 390x844): one line, every chip named and whole, the leftover chip "Other N", the chips add to the total, smallest text ${smallest}px`);
