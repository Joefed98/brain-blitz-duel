/**
 * balance-nudge-check (look fix G20, Dec 2026; games audit G20): Counterweight's answer to a tap on an empty hole with no
 * weight picked covers nothing that is drawn. It was a note over the pills row; the signed December look has no pills and no
 * note, so the shared count itself shakes. Real taps in the room harness's round at 375x667 and 390x844.
 * Changed under Joe's standing rule for the signed looks, 24 Dec 2026: read on the count (`.play-count`) instead of the pills.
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
      await page.waitForSelector("[data-puzzle-play]:has([data-balance-look]) .play-count [data-move-limit]", { timeout: 15_000 });
      await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
      const read = () =>
        page.evaluate(() => {
          const box = (el: Element) => {
            const r = el.getBoundingClientRect();
            return { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height };
          };
          const row = document.querySelector<HTMLElement>("[data-puzzle-play]:has([data-balance-look]) .play-count")!;
          const count = row.querySelector<HTMLElement>("[data-move-limit]")!;
          return {
            row: box(row),
            note: count.classList.contains("nl-refused") ? box(count) : null,
            // What is drawn round the count: its own neighbours and the first scale's holes.
            drawn: [...row.children].filter((el) => !el.contains(count) && getComputedStyle(el).visibility !== "hidden").concat([...document.querySelectorAll("[data-shared-scale='0'] .balance-notch")]).map(box),
            w: window.innerWidth,
          };
        });
      const before = await read();
      await page.locator("[data-shared-scale='0'] .balance-notch[aria-disabled='true']").first().click({ force: true });
      await page.waitForTimeout(120);
      if (shots) await page.screenshot({ path: `${shots}/balance-nudge-${viewport.name}.png` });
      const during = await read();
      const note = during.note;
      if (!note) failures.push(`${at}: no answer to the refused tap`);
      else {
        const hit = during.drawn.filter((p) => note.l < p.r && note.r > p.l && note.t < p.b && note.b > p.t);
        if (hit.length) failures.push(`${at}: the refusal covers ${hit.length} thing(s) that are drawn`);
        else ok++;
        if (note.l < 0 || note.r > during.w || note.t < 0) failures.push(`${at}: the refusal leaves the screen (${note.l.toFixed(0)}–${note.r.toFixed(0)}, top ${note.t.toFixed(0)})`);
        else ok++;
        // It stands in the count's band: not above it by more than a few pixels (it must not climb over the header).
        if (note.t < during.row.t - 8) failures.push(`${at}: the refusal rises ${(during.row.t - note.t).toFixed(0)} px above the count`);
        else ok++;
      }
      if (Math.abs(during.row.t - before.row.t) > 0.5 || Math.abs(during.row.h - before.row.h) > 0.5) failures.push(`${at}: the count moved or changed height at a refused tap`);
      else ok++;
      await page.waitForTimeout(1200);
      const after = await read();
      if (after.drawn.length !== before.drawn.length || after.drawn.length === 0) failures.push(`${at}: what stood round the count is not back (${after.drawn.length} of ${before.drawn.length})`);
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
