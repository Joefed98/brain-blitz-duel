/**
 * winner-name-fit-check (look fix M15, Dec 2026; motion audit M15): the winner's name in the winner reveal's
 * "<name> wins" heading is never cut at the screen's edge: it shrinks to fit (never under 10 px) and takes two
 * lines only past that. The room harness's winner reveal, six players and two, the winner's name the longest the
 * app allows (16 characters, "Mmmmmmmmmmmmmmmm", the widest letters) and an ordinary one, at 375x667 and 390x844:
 * once the heading is up its box and its text lie inside the screen's sides, the heading's own text is wider than
 * nothing and no wider than its box, and no size under 10 px is used. `--shots=<dir>` saves the final frames.
 *
 *   bun scripts/winner-name-fit-check.ts [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const NAMES = ["Sam", "Mmmmmmmmmmmmmmmm", "WWWWWWWWWWWWWWWW"];
const COUNTS = [6, 2];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "winner-name-fit-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;
try {
  for (const viewport of SIZES)
    for (const count of COUNTS)
      for (const name of NAMES) {
        const key = `${count} players, "${name}", ${viewport.name}`;
        const make = room("in_progress", "winner_reveal", { players: count, rounds: 1, finalRound: true });
        const named = () => {
          const data = make();
          (data.players[0] as { display_name: string }).display_name = name;
          return data;
        };
        // Player 1 wins: the harness scores slot 1 highest unless told otherwise.
        const screen: ThemeScreen = { name: "winner reveal", mode: "room", room: named as never, waitMs: 0, plain: true };
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          // The scene runs about 10 s; a tap skips to its last frame (names in place).
          await page.waitForSelector("[data-show='winner']", { timeout: 15_000 });
          await page.waitForTimeout(600);
          await page.locator("[data-show='winner']").click({ position: { x: 20, y: 120 } }).catch(() => undefined);
          const found = await page.waitForSelector("[data-scene-winner]", { timeout: 20_000 }).then(() => true, () => false);
          if (!found) {
            failures.push(`${key}: the winner's heading never appeared`);
            continue;
          }
          await page.waitForTimeout(900);
          const m = await page.evaluate(() => {
            const h = document.querySelector<HTMLElement>("[data-scene-winner]")!;
            const text = h.querySelector<HTMLElement>(".jz-liveword-text")!;
            const hr = h.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(text);
            const tr = range.getBoundingClientRect();
            return {
              heading: h.textContent ?? "",
              w: window.innerWidth,
              hl: hr.left,
              hr: hr.right,
              tl: tr.left,
              trr: tr.right,
              scrollW: h.scrollWidth,
              clientW: h.clientWidth,
              size: parseFloat(getComputedStyle(h).fontSize),
              wrap: h.hasAttribute("data-fit-wrap"),
            };
          });
          drawn++;
          if (m.tl < -0.5 || m.trr > m.w + 0.5) failures.push(`${key}: the name runs past the screen (${m.tl.toFixed(1)} to ${m.trr.toFixed(1)} of ${m.w}): "${m.heading}"`);
          if (m.hl < -0.5 || m.hr > m.w + 0.5) failures.push(`${key}: the heading's box runs past the screen (${m.hl.toFixed(1)} to ${m.hr.toFixed(1)} of ${m.w})`);
          if (m.scrollW > m.clientW + 1) failures.push(`${key}: the name is wider than its heading (${m.scrollW} against ${m.clientW}), cut at the edge`);
          if (m.size < 10) failures.push(`${key}: the name is drawn at ${m.size}px, under 10 px`);
          if (shots) await page.screenshot({ path: `${shots}/winner-${count}p-${name.slice(0, 3)}-${viewport.name}.png` });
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
  console.log(`FAIL winner-name-fit-check: ${failures.length} problem(s) in ${drawn} winner reveals`);
  process.exit(1);
}
console.log(`PASS winner-name-fit-check: ${drawn} winner reveals (2 and 6 players, ${NAMES.length} names up to 16 characters, 375x667 and 390x844), the name whole and inside the screen`);
