/**
 * goal-line-check (look fix G3, Dec 2026; games audit G3): a live puzzle round's goal line (the goal on the left, the
 * game's progress count on the right) is never cut with "…": GoalLine steps the goal down (17, 15 px) and then, where
 * even that is cut, takes two 12 px lines inside the line's own 24 px. The room harness's puzzle round of games that
 * publish a progress count (Shikaku, Trail, Tents and Trees), at 320x568, 375x667 and 390x844: the goal
 * text is whole (its text inside its box, no ellipsis drawn), the line is still 24 px (nothing below moves) and the
 * progress is whole beside it. Run on a build without the wrap step it fails at 320.
 * Lamplighter's signed look (24 Dec 2026) has one count straight on the background instead: no goal line, that count whole.
 *
 *   bun scripts/goal-line-check.ts [--shots=<dir>] [--part=k/3]   (part k is one of the three sizes)
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
const SIZES: ThemeViewport[] = [
  { name: "320x568", w: 320, h: 568 },
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
].filter((_, i) => !part || i % part[1]! === part[0]! - 1);
const TYPES = ["lightup", "shikaku", "trail", "tents"];
/** Signed looks with their own count in place of the goal line (src/puzzles/logicB/kit.css). */
const OWN_COUNT = ["lightup"];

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
let counts = 0;
let withProgress = 0;
let wrapped = 0;
try {
  for (const viewport of SIZES)
    for (const type of TYPES) {
      const key = `${type} ${viewport.name}`;
      const screen: ThemeScreen = { name: "puzzle round", mode: "room", room: room("in_progress", "puzzle", { puzzleType: type, rounds: 1 }), waitMs: 700, plain: true };
      try {
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          // Changed 24 Dec 2026 (Joe's standing rule): Lamplighter's signed look replaces the goal line with its own count, which must be whole in its place; before: a goal line for all four games.
          if (OWN_COUNT.includes(type)) {
            await page.waitForSelector("[data-lb-count]", { timeout: 15_000 });
            const own = await page.evaluate(() => {
              const el = document.querySelector<HTMLElement>("[data-lb-count]")!;
              const range = document.createRange();
              range.selectNodeContents(el);
              const r = range.getBoundingClientRect();
              const line = document.querySelector<HTMLElement>("[data-goal-line]");
              return { text: el.textContent ?? "", size: parseFloat(getComputedStyle(el).fontSize), cut: el.scrollWidth > el.clientWidth + 0.5, left: r.left, right: r.right, w: window.innerWidth, line: !!line && line.getBoundingClientRect().height > 0 };
            });
            counts++;
            if (!/\d/.test(own.text)) failures.push(`${key}: its own count shows no figure ("${own.text}")`);
            if (own.cut || own.left < -0.5 || own.right > own.w + 0.5) failures.push(`${key}: its own count is cut: "${own.text}"`);
            if (own.size < 10) failures.push(`${key}: its own count is ${own.size}px, under 10 px`);
            if (own.line) failures.push(`${key}: a goal line is drawn beside its own count`);
            continue;
          }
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
console.log(`PASS goal-line-check: ${drawn} goal lines and ${counts} own count(s) (${TYPES.join(", ")} at ${SIZES.map((s) => s.name).join(", ")}; ${withProgress} with a progress count, ${wrapped} on two lines), the goal whole, never "…", the line still 24 px`);
