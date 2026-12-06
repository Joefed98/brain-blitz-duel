/**
 * Stage 7, PR 2 follow-up (4 Dec 2026, Joe): on a tight row the name comes first. In headless Chromium, on the Daily
 * board's screens (scripts/screens/leaderboards-s7-daily.ts) at 390×844 and 375×667, dark and light:
 *
 *  1. Every nameplate strip in a list row keeps its badges inside the strip, and nothing in the strip reaches the score:
 *     each shown badge ends inside its strip and the strip ends before the row's score. A strip that shows a badge never
 *     cuts the name short (CardStrip drops its badges, last first, until the name fits).
 *  2. Yesterday's joint winners: the full line ("Juniper, Fen and Ivy") when it fits, otherwise "Juniper and 2 others",
 *     with "and 2 others" whole inside the line; shortened exactly when the full line would not fit.
 *  3. A tap on joint winners opens one sheet with every winner (a hidden one as "Hidden player" with no card).
 *
 * Reports how many badges each size dropped. Uses theme-check's harness (scripts/theme-screens.ts, fixed clock).
 */
import { existsSync } from "node:fs";

import type { Page } from "playwright";

import { allThemeScreens } from "./area-screens";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen } from "./theme-screens";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const SIZES = [
  { name: "390x844", w: 390, h: 844 },
  { name: "375x667", w: 375, h: 667 },
];
const WANTED = ["daily s7: opened on you", "daily s7: joint winners yesterday", "daily s7: the top 100", "daily s7: friends"];

type StripReport = { strips: number; shown: number; dropped: number; problems: string[] };

/** Every list row's strip: badges inside it, the strip clear of the score, the name whole while a badge shows. */
async function strips(page: Page): Promise<StripReport> {
  return page.evaluate(() => {
    const problems: string[] = [];
    let strips = 0;
    let shown = 0;
    let dropped = 0;
    for (const row of document.querySelectorAll<HTMLElement>(".lb-row, .lb-slim")) {
      const value = row.querySelector<HTMLElement>(".lb-value");
      // Changed with Joe's approval, 4 Dec 2026 (stage 7: the card band on every board row): the band, or a strip.
      for (const strip of row.querySelectorAll<HTMLElement>("[data-card-size='band'], [data-card-strip]")) {
        strips++;
        const s = strip.getBoundingClientRect();
        if (value && s.right > value.getBoundingClientRect().left - 1)
          problems.push(`row ${row.getAttribute("data-board-row")}: the strip reaches the score`);
        const badges = [...strip.querySelectorAll<HTMLElement>("[data-card-badge]")];
        const visible = badges.filter((b) => b.getBoundingClientRect().width > 0);
        shown += visible.length;
        dropped += badges.length - visible.length;
        for (const b of visible) {
          const r = b.getBoundingClientRect();
          if (r.right > s.right + 0.5) problems.push(`row ${row.getAttribute("data-board-row")}: a badge past the strip`);
          if (value && r.right > value.getBoundingClientRect().left - 1) problems.push(`row ${row.getAttribute("data-board-row")}: a badge on the score`);
        }
        const name = strip.querySelector<HTMLElement>("[data-card-name]");
        if (visible.length > 0 && name && name.scrollWidth > name.clientWidth + 1)
          problems.push(`row ${row.getAttribute("data-board-row")}: the name is cut while a badge shows`);
      }
    }
    return { strips, shown, dropped, problems };
  });
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-theme", buildId: "theme-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => existsSync(p)) });
const screens = (await allThemeScreens()).filter((s) => WANTED.some((w) => s.name === w || s.name === `${w}, light`));
check(screens.length === WANTED.length * 2, `the Daily screens, dark and light (${screens.length})`);

try {
  for (const viewport of SIZES) {
    let dropped = 0;
    let shown = 0;
    for (const screen of screens as ThemeScreen[]) {
      const where = `${screen.name} (${viewport.name})`;
      const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
      try {
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.waitForTimeout(300);
        const r = await strips(page);
        dropped += r.dropped;
        shown += r.shown;
        check(r.strips > 0 || screen.name.includes("opened on you") || screen.name.includes("joint"), `${where}: card bands or strips drawn (${r.strips})`);
        check(r.problems.length === 0, `${where}: badges inside the strip, nothing on the score, the name first (${r.problems.slice(0, 3).join("; ")})`);

        if (screen.name.includes("joint winners")) {
          const line = await page.evaluate(() => {
            const name = document.querySelector<HTMLElement>("[data-daily-yesterday] .lb-yest-name");
            const probe = document.querySelector<HTMLElement>("[data-daily-yesterday] .lb-yest-probe");
            const more = document.querySelector<HTMLElement>("[data-daily-yesterday] .lb-yest-more");
            if (!name || !probe) return null;
            const n = name.getBoundingClientRect();
            return {
              short: name.hasAttribute("data-names-short"),
              wouldOverflow: probe.scrollWidth > name.clientWidth + 1,
              text: name.textContent ?? "",
              moreInside: more ? more.getBoundingClientRect().right <= n.right + 0.5 && more.getBoundingClientRect().width > 0 : null,
            };
          });
          check(!!line, `${where}: the joint winners' line`);
          if (line) {
            check(line.short === line.wouldOverflow, `${where}: shortened exactly when the full line wouldn't fit (short ${line.short}, full too wide ${line.wouldOverflow})`);
            if (line.short) check(/ and \d+ others?$/.test(line.text) && line.moreInside === true, `${where}: “… and 2 others”, whole inside the line (${line.text})`);
          }
          await page.locator("[data-daily-yesterday] [data-open-card]").click();
          await page.locator("[data-winners-sheet] [data-winner]").first().waitFor({ timeout: 10_000 });
          await page.waitForTimeout(400);
          const sheet = await page.evaluate(() => {
            const items = [...document.querySelectorAll<HTMLElement>("[data-winners-sheet] [data-winner]")];
            return {
              count: items.length,
              cards: items.filter((i) => !!i.querySelector("[data-player-card]")).length,
              hiddenOk: items.filter((i) => i.hasAttribute("data-hidden-player")).every((i) => (i.textContent ?? "").includes("Hidden player") && !i.querySelector("[data-player-card]")),
            };
          });
          check(sheet.count === 3 && sheet.cards >= 2 && sheet.hiddenOk, `${where}: a tap opens every joint winner (${sheet.count}, ${sheet.cards} cards)`);
        }
      } finally {
        await context.close();
      }
    }
    console.log(`${viewport.name}: ${shown} badges shown, ${dropped} dropped so the names fit`);
  }
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  console.log(`FAIL leaderboards-daily-fit-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`leaderboards-daily-fit-check: ${checks} passed, 0 failed`);
console.log("PASS");
