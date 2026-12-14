/**
 * balance-nudge-check (look fix G20, Dec 2026; games audit G20): Counterweight's "Pick a weight first" note, while it
 * shows, covers no pill that is drawn: the pills row keeps its place and size and is hidden under the note (visibility), the
 * note stays on the screen and inside the row's band, and once it goes the pills are back. The room harness's Counterweight
 * round at 375x667 and 390x844; the note is the game's own markup, put into the rack as the game does (a tap on an empty notch
 * sets it in React state; this check puts the same span there so it tests the stylesheet, not the tap).
 *
 *   bun scripts/balance-nudge-check.ts [--shots=<dir>]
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
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "balance-nudge-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let ok = 0;
try {
  for (const viewport of SIZES) {
    const screen: ThemeScreen = { name: "puzzle round", mode: "room", room: room("in_progress", "puzzle", { puzzleType: "balance", rounds: 1 }), waitMs: 700, plain: true };
    const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
    const at = `balance ${viewport.name}`;
    try {
      await page.waitForSelector("[data-hud-pills='balance'] .hud-pill", { timeout: 15_000 });
      await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
      const read = () =>
        page.evaluate(() => {
          const row = document.querySelector<HTMLElement>("[data-hud-pills='balance']")!;
          const rr = row.getBoundingClientRect();
          const note = document.querySelector<HTMLElement>(".bal-nudge");
          const nr = note?.getBoundingClientRect() ?? null;
          const drawn = [...row.querySelectorAll<HTMLElement>(".hud-pill")]
            .filter((p) => getComputedStyle(p).visibility !== "hidden")
            .map((p) => p.getBoundingClientRect())
            .map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom }));
          return {
            row: { t: rr.top, h: rr.height, l: rr.left, w: rr.width },
            note: nr ? { l: nr.left, r: nr.right, t: nr.top, b: nr.bottom } : null,
            drawn,
            w: window.innerWidth,
          };
        });
      const before = await read();
      await page.evaluate(() => {
        const rack = document.querySelector<HTMLElement>(".bal-rack")!;
        const span = document.createElement("span");
        span.className = "bal-nudge";
        span.setAttribute("role", "status");
        span.textContent = "Pick a weight first";
        rack.appendChild(span);
      });
      if (shots) await page.screenshot({ path: `${shots}/balance-nudge-${viewport.name}.png` });
      const during = await read();
      const note = during.note;
      if (!note) failures.push(`${at}: no note`);
      else {
        const hit = during.drawn.filter((p) => note.l < p.r && note.r > p.l && note.t < p.b && note.b > p.t);
        if (hit.length) failures.push(`${at}: the note covers ${hit.length} pill(s) that are drawn`);
        else ok++;
        if (note.l < 0 || note.r > during.w || note.t < 0) failures.push(`${at}: the note leaves the screen (${note.l.toFixed(0)}–${note.r.toFixed(0)}, top ${note.t.toFixed(0)})`);
        else ok++;
        // The note stands in the pills' band: not above it by more than a few pixels (it must not climb over the board).
        if (note.t < during.row.t - 8) failures.push(`${at}: the note rises ${(during.row.t - note.t).toFixed(0)} px above the pills row`);
        else ok++;
      }
      if (Math.abs(during.row.t - before.row.t) > 0.5 || Math.abs(during.row.h - before.row.h) > 0.5) failures.push(`${at}: the pills row moved or changed height while the note shows`);
      else ok++;
      await page.evaluate(() => document.querySelector(".bal-nudge")?.remove());
      const after = await read();
      if (after.drawn.length !== before.drawn.length || after.drawn.length === 0) failures.push(`${at}: the pills are not back once the note goes (${after.drawn.length} of ${before.drawn.length})`);
      else ok++;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  console.log(`FAIL balance-nudge-check: ${failures.length} problem(s)`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log(`PASS balance-nudge-check: ${ok} checks at ${SIZES.length} sizes`);
