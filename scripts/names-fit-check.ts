/**
 * No name is ever cut with "…" (Joe's rule, 4 Dec 2026): in headless Chromium, every Stage 7 screen (the five
 * `scripts/screens/*s7*.ts` area files: rating, Daily, category and hill boards, and the rated result) at 375×667 and
 * 390×844, dark and light. On each screen, every player name a board draws (slim and full rows, the small top three,
 * the full-card podium, the category's 1st, yesterday's winners, a card opened from a row) and the rated result's
 * "Sam wins" title (fitted as a whole, so "wins" keeps the name's size), and, on a friend's result, the "Challenge Sam"
 * button and, once tapped, its share label with the full name:
 *
 *  1. is whole: nothing past its box across (scrollWidth), nor down when it takes two lines;
 *  2. is drawn at 10 px or more (FIT_NAME_MIN_PX), and in at most two lines;
 *  3. shows the full name (the text is the player's whole username, never a shortened one).
 *
 * The fixtures carry 16-character usernames (the longest a username can be: "Quintessential_1", "Supercalifragil_",
 * "Electromagnetic9", "WarMachineMMXXVI", "Sam_Speedrunner1"); the check fails unless each size drew some. Reports the
 * smallest size a name was drawn at and how many took two lines. Uses theme-check's harness (fixed clock).
 *
 *   bun scripts/names-fit-check.ts [screen name filter…] [--part=k/n]
 */
import { existsSync } from "node:fs";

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
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const AREAS = /^(leaderboards s7|daily s7|hills s7|rated s7):/;
const LONGEST = 16;

type NameReport = { where: string; text: string; cut: boolean; px: number; lines: number; ellipsis: boolean };

// Arguments narrow it to screens whose name includes one of them (a whole run checks every Stage 7 screen);
// --part=k/n takes every n-th screen from the k-th (CI runs it in sixths, ~100 s each, under run-checks' 300 s).
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith("--"));
const part = /^--part=(\d+)\/(\d+)$/.exec(args.find((a) => a.startsWith("--part=")) ?? "");
// A friend's rated result (rated-fixture's "result-won": Sam_Speedrunner1, a friend), here only, for its "Challenge Sam"
// button and share label; the Stage 7 tier screens are strangers' results, with no Challenge.
const friendResult = (light: boolean): ThemeScreen => ({
  name: `rated s7: a friend's result (names-fit-check)${light ? ", light" : ""}`,
  mode: "rated",
  plain: true,
  globals: { __harnessRated: { screen: "result-won" }, ...(light ? { __harnessTheme: "light" } : {}) },
  waitMs: 1600,
});
const stage7 = [...(await allThemeScreens()), friendResult(false), friendResult(true)].filter(
  (s) => AREAS.test(s.name) && (only.length === 0 || only.some((o) => s.name.includes(o))),
);
check(only.length > 0 ? stage7.length > 0 : stage7.length >= 50, `the Stage 7 screens, dark and light (${stage7.length})`);
const screens = part ? stage7.filter((_, i) => i % Number(part[2]) === Number(part[1]) - 1) : stage7;
if (part) check(screens.length > 0, `part ${part[1]} of ${part[2]}: ${screens.length} screens`);

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-theme", buildId: "theme-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => existsSync(p)) });

try {
  for (const viewport of SIZES) {
    let names = 0;
    let longest = 0;
    let twoLines = 0;
    let smallest = Infinity;
    let challenges = 0;
    for (const screen of screens as ThemeScreen[]) {
      const where = `${screen.name} (${viewport.name})`;
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: undefined }, viewport);
      try {
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.waitForTimeout(300);
        const measure = () => page.evaluate(() => {
          // The board's names, and the rated result's title name (the rated screens' other cards are not boards).
          const SEL = [
            ".lb-slim-text",
            ".lb-top3-name",
            ".lb-yest-name",
            "[data-card-name]",
            ".nameplate-name",
            ".rt-result-title .rt-title-fit",
            "[data-rated-challenge] .jz-fit-label",
            "[data-share-button] .jz-fit-label",
          ].join(", ");
          const rated = !!document.querySelector(".rt-screen");
          const out: NameReport[] = [];
          for (const el of document.querySelectorAll<HTMLElement>(SEL)) {
            if (rated && !el.closest(".rt-result-title, [data-rated-challenge], [data-share-button]")) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            const text = el.querySelector<HTMLElement>("[data-fit-text]") ?? el;
            const style = getComputedStyle(text);
            const px = parseFloat(style.fontSize) || 0;
            // Lines: the distinct line boxes the text's characters sit on.
            const range = document.createRange();
            range.selectNodeContents(text);
            const lines = new Set([...range.getClientRects()].filter((c) => c.width > 0).map((c) => Math.round(c.top))).size || 1;
            out.push({
              where: el.className || el.tagName,
              text: (el.textContent ?? "").trim(),
              cut: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
              px,
              lines,
              ellipsis: getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1,
            });
          }
          return out;
        });
        const found: NameReport[] = await measure();
        // A friend's rated result: "Challenge Sam…" on the button, then, once made, the share button's
        // "Challenge Sam_Speedrunner1" (the full name since 4 Dec 2026), both fitted whole.
        if (await page.locator("[data-rated-challenge]").count()) {
          await page.evaluate(() => (document.querySelector("[data-rated-challenge]") as HTMLElement).click());
          const made = await page.locator("[data-share-button] .jz-fit-label").first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
          check(made, `${where}: the Challenge made, its share label drawn`);
          await page.waitForTimeout(200);
          found.push(...(await measure()).filter((n) => n.where.includes("jz-fit-label")));
          challenges++;
        }
        for (const n of found) {
          names++;
          const bare = n.text.replace(/ \((you|friend)\)$/, "");
          if (bare.length >= LONGEST) longest++;
          if (n.lines >= 2) twoLines++;
          smallest = Math.min(smallest, n.px);
          check(!n.cut, `${where}: “${n.text}” (${n.where}) is whole, not cut`);
          check(!n.ellipsis, `${where}: “${n.text}” (${n.where}) never ends in “…”`);
          check(n.px >= 10 - 0.01, `${where}: “${n.text}” drawn at 10 px or more (${n.px.toFixed(1)} px)`);
          check(n.lines <= 2, `${where}: “${n.text}” in at most two lines (${n.lines})`);
          check(!/…|\.\.\.$/.test(n.text), `${where}: “${n.text}” is the whole name`);
        }
      } finally {
        await context.close();
      }
    }
    check(longest > 0, `${viewport.name}: 16-character names drawn (${longest})`);
    if (!part && screens.some((s) => s.name.includes("a friend's result"))) check(challenges > 0, `${viewport.name}: a friend's Challenge and share labels measured (${challenges})`);
    console.log(`${viewport.name}: ${names} names, ${longest} of 16 characters, smallest ${smallest.toFixed(1)} px, ${twoLines} on two lines`);
  }
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  console.log(`FAIL names-fit-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`names-fit-check: ${checks} passed, 0 failed`);
console.log("PASS");
