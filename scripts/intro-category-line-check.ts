/**
 * intro-category-line-check (look fix G2, Dec 2026; games audit G2, journeys B15): the round intro's category line
 * ("Arcade, Practice" / "Attention, Round 2 of 6", beside the level badge) is never cut with "…": it shrinks to fit
 * (never under 10 px) and takes two lines only past that. Practice's round intro (the longest line: "…, Practice" beside
 * the level badge, the back arrow and the best with its stars), at 360x640, 375x667 and 390x844: the line's text lies
 * inside its box and the screen, its size is 10 px or more, nothing is drawn with an ellipsis, and the name above it is
 * untouched (still on its row, not overlapped by the line).
 *
 *   bun scripts/intro-category-line-check.ts [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
// The harness has one game's practice intro (Box Six, "Logic, Practice"); at 360 it is as crowded as the audit's Arcade,
// Attention, Number and Pattern games are at 375 (a longer category name, one more word).
const SIZES: ThemeViewport[] = [
  { name: "360x640", w: 360, h: 640 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const CASES = [{ type: "sudoku", arcade: false }];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "intro-category-line-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;
try {
  for (const viewport of SIZES)
    for (const c of CASES) {
      const key = `${c.type} ${viewport.name}`;
      // Practice's intro is the long one: the back arrow, "Arcade, Practice", the level badge and the best with its stars.
      const screen: ThemeScreen = {
        name: "practice round intro",
        mode: "practice",
        search: { game: c.type },
        go: async (page) => {
          await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 40_000 });
        },
        waitMs: 300,
      };
      const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
      try {
        const found = await page.waitForSelector(".round-intro .game-frame-context-text", { timeout: 15_000 }).then(() => true, () => false);
        if (!found) {
          failures.push(`${key}: no intro drawn`);
          continue;
        }
        const m = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>(".round-intro .game-frame-context-text")!;
          const name = document.querySelector<HTMLElement>(".round-intro .game-frame-name, .round-intro .round-intro-title")!;
          const cs = getComputedStyle(el);
          const range = document.createRange();
          range.selectNodeContents(el);
          const tr = range.getBoundingClientRect();
          const er = el.getBoundingClientRect();
          const nr = name?.getBoundingClientRect();
          return {
            text: el.textContent ?? "",
            size: parseFloat(cs.fontSize),
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
            ellipsis: cs.textOverflow === "ellipsis" && cs.overflow !== "visible",
            tl: tr.left,
            tr: tr.right,
            tb: tr.bottom,
            boxR: er.right,
            w: window.innerWidth,
            nameBottom: nr ? nr.bottom : 0,
            lineTop: tr.top,
          };
        });
        drawn++;
        if (m.ellipsis && m.scrollW > m.clientW + 0.5) failures.push(`${key}: the category line is cut with an ellipsis: "${m.text}"`);
        if (m.scrollW > m.clientW + 1) failures.push(`${key}: the category line is wider than its box (${m.scrollW} against ${m.clientW}): "${m.text}"`);
        if (m.tr > m.w + 0.5 || m.tl < -0.5) failures.push(`${key}: the category line runs past the screen's edge`);
        if (m.size < 10) failures.push(`${key}: the category line is ${m.size}px, under 10 px`);
        if (m.lineTop < m.nameBottom - 1) failures.push(`${key}: the category line is drawn over the game's name`);
        if (shots) await page.screenshot({ path: `${shots}/intro-${c.type}-${viewport.name}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 90 } });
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
  console.log(`FAIL intro-category-line-check: ${failures.length} problem(s) in ${drawn} intros`);
  process.exit(1);
}
console.log(`PASS intro-category-line-check: ${drawn} round intros (${CASES.map((c) => c.type).join(", ")} at 360x640, 375x667 and 390x844), the category line whole, never "…"`);
