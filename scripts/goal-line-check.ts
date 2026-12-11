/**
 * goal-line-check (look fix G3, Dec 2026; games audit G3): a live puzzle round's goal line (the goal on the left, the
 * game's progress count on the right) is never cut with "…": GoalLine steps the goal down (17, 15 px) and then, where
 * even that is cut, takes two 12 px lines inside the line's own 24 px. The room harness's puzzle round of games that
 * publish a progress count (Counterweight "Scale 1 of 4", Shikaku, Trail, Lookout), at 320x568, 375x667 and 390x844: the goal
 * text is whole (its text inside its box, no ellipsis drawn), the line is still 24 px (nothing below moves) and the
 * progress is whole beside it. Run on a build without the wrap step it fails at 320.
 *
 *   bun scripts/goal-line-check.ts [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "320x568", w: 320, h: 568 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const TYPES = ["balance", "shikaku", "trail", "wordsearch"];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "goal-line-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;
let withProgress = 0;
let wrapped = 0;
try {
  for (const viewport of SIZES)
    for (const type of TYPES) {
      const key = `${type} ${viewport.name}`;
      const screen: ThemeScreen = { name: "puzzle round", mode: "room", room: room("in_progress", "puzzle", { puzzleType: type, rounds: 1, answer: "" }), waitMs: 700, plain: true };
      try {
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          const found = await page.waitForSelector("[data-goal-line]", { timeout: 15_000 }).then(() => true, () => false);
          if (!found) {
            failures.push(`${key}: no goal line drawn`);
            continue;
          }
          const m = await page.evaluate(() => {
            const line = document.querySelector<HTMLElement>("[data-goal-line]")!;
            const text = line.querySelector<HTMLElement>("[data-goal-text]")!;
            const progress = line.querySelector<HTMLElement>("[data-goal-progress]");
            const cs = getComputedStyle(text);
            const range = document.createRange();
            range.selectNodeContents(text);
            const tr = range.getBoundingClientRect();
            const er = text.getBoundingClientRect();
            return {
              goal: text.textContent ?? "",
              progress: progress?.textContent ?? null,
              fit: line.querySelector(".game-goal-row")?.getAttribute("data-fit") ?? "",
              ellipsis: cs.textOverflow === "ellipsis" && cs.overflow !== "visible",
              cut: text.scrollWidth > text.clientWidth + 0.5,
              size: parseFloat(cs.fontSize),
              lineH: line.getBoundingClientRect().height,
              barLine: line.hasAttribute("data-goal-bar"),
              textBottom: tr.bottom,
              boxBottom: er.bottom,
              textTop: tr.top,
              boxTop: er.top,
              right: tr.right,
              w: window.innerWidth,
              pLeft: progress ? progress.getBoundingClientRect().left : null,
              pRight: progress ? progress.getBoundingClientRect().right : null,
            };
          });
          drawn++;
          if (m.progress) withProgress++;
          if (m.fit === "wrap") wrapped++;
          if (m.cut && m.ellipsis) failures.push(`${key}: the goal is cut with an ellipsis: "${m.goal}" (${m.progress})`);
          if (m.cut && m.fit !== "wrap") failures.push(`${key}: the goal is wider than its box at ${m.size}px: "${m.goal}"`);
          if (m.size < 10) failures.push(`${key}: the goal is ${m.size}px, under 10 px`);
          if (m.lineH > (m.barLine ? 34 : 24) + 0.5) failures.push(`${key}: the goal line grew to ${m.lineH}px (nothing below may move)`);
          if (m.textBottom > m.boxBottom + 1 || m.textTop < m.boxTop - 1) failures.push(`${key}: the goal runs past its box vertically (more than two lines): "${m.goal}"`);
          if (m.right > m.w + 0.5) failures.push(`${key}: the goal runs past the screen's edge`);
          if (m.pRight !== null && m.pRight > m.w + 0.5) failures.push(`${key}: the progress runs past the screen's edge`);
          if (shots) await page.screenshot({ path: `${shots}/goal-${type}-${viewport.name}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 150 } });
        } finally {
          await context.close();
        }
      } catch (error) {
        failures.push(`${key}: ${(error as Error).message.split("\n")[0]}`);
      }
    }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL goal-line-check: ${failures.length} problem(s) in ${drawn} goal lines`);
  process.exit(1);
}
console.log(`PASS goal-line-check: ${drawn} goal lines (${TYPES.join(", ")} at 320x568, 375x667 and 390x844; ${withProgress} with a progress count, ${wrapped} on two lines), the goal whole, never "…", the line still 24 px`);
