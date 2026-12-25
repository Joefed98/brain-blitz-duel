/**
 * No text cut with "…" on a computer (24 Dec 2026, the fix list sweep; Joe's rule of 4 Dec 2026: "No text is ever cut
 * with '…'"). no-wrap-check lets a name or a [data-ellipsis] line end in "…"; this check allows neither.
 *
 * Headless Chromium draws the app's screens through the safe-area harness at 1440×900 with a mouse, then resizes the same
 * page to 1024×768. Every visible element that draws text and would cut it (`text-overflow: ellipsis`, or a line clamp)
 * must hold the whole of it. By default: the screens in CORE (the tabs, the panels round a round, a room's live round of
 * each desktop mode); `--full` (or CHECKS_FULL=1) draws every core and area screen (about 300: give it --part=k/n).
 *
 *   bun scripts/desktop-no-cut-check.ts [screen name filter…] [--full] [--part=k/n] [--list] [--json=<path>]
 */
import { existsSync, writeFileSync } from "node:fs";

import { allThemeScreens } from "./area-screens";
import { roomRound } from "./desktop-layout-screens";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, partOf, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const args = process.argv.slice(2);
/** The default screens: where names, titles and the panels round a round meet the least room. */
const CORE = [
  "play",
  "practice list",
  "lobby, 16 players",
  "lobby, guest's settings summary",
  "answer reveal (puzzle)",
  "answer reveal (arcade), 16 players, four part lines",
  "round leaderboard after an arcade round, 16 players",
  "standings, 16 players",
  "podium, 16 players",
  "final results, 2 players",
  "identity: chat with mini cards",
  "leaderboards, joulz rating",
  "friends, list",
  "profile",
  "challenge, standings",
  "daily, board after playing",
  "rated, reveal",
  "nav: shop",
  "games: catalogue",
  "desktop: home, jump back in",
];
const only = args.filter((a) => !a.startsWith("--"));
const jsonPath = args.find((a) => a.startsWith("--json="))?.slice(7);
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

const FIRST: ThemeViewport = { name: "1440x900", w: 1440, h: 900, desktop: true };
const SIZES = [FIRST, { name: "1024x768", w: 1024, h: 768 }];

const FULL = args.includes("--full") || process.env.CHECKS_FULL === "1";
/** A practice round being played: its side panel names the category, which it once cut ("Arcade, Pra…"). */
const practiceRound = (type: string): ThemeScreen => ({
  name: `practice round, ${type}`,
  mode: "practice",
  plain: true,
  search: { game: type },
  go: async (page) => {
    await page.getByRole("button", { name: /^Ready/ }).first().click({ timeout: 45_000 });
    // Changed with Joe's approval, 25 Dec 2026: the desktop frame's side board stands where the old panel did.
    await page.locator('.game-frame-context-text, [data-desk-board="left"]').first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(600);
  },
});
const live = [practiceRound("sudoku"), roomRound("racing", true), roomRound("pool", true), roomRound("freecell", true), roomRound("sudoku", false)];
const all = [...(await allThemeScreens()), ...live];
const missing = CORE.filter((name) => !all.some((s) => s.name === name));
if (missing.length) {
  console.log(`FAIL: no such screen: ${missing.join(", ")}`);
  process.exit(1);
}
const screens = all.filter((s) => (only.length ? only.some((o) => s.name.includes(o)) : FULL || CORE.includes(s.name) || live.includes(s)));
const draws = partOf(screens, args);
if (args.includes("--list")) {
  for (const d of draws) console.log(d.name);
  process.exit(0);
}

interface Cut {
  who: string;
  text: string;
  by: string;
  over: number;
}

/** In-page: every visible element whose text is cut with "…". */
function cutProbe(): { judged: number; cuts: Cut[] } {
  const cuts: Cut[] = [];
  let judged = 0;
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    }
    return true;
  };
  for (const el of document.querySelectorAll<HTMLElement>("body *")) {
    const cs = getComputedStyle(el);
    const ellipsis = cs.textOverflow === "ellipsis" && cs.overflowX !== "visible";
    const clamp = cs.webkitLineClamp !== "none" && cs.webkitLineClamp !== "" && cs.overflowY !== "visible";
    if ((!ellipsis && !clamp) || !(el.textContent ?? "").trim() || !shown(el)) continue;
    judged++;
    const wide = ellipsis ? el.scrollWidth - el.clientWidth : 0;
    const tall = clamp ? el.scrollHeight - el.clientHeight : 0;
    if (wide <= 1 && tall <= 1) continue;
    const cls = (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).slice(0, 3).join(".");
    cuts.push({ who: `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}`, text: (el.textContent ?? "").trim().slice(0, 80), by: wide > 1 ? "width" : "lines", over: Math.max(wide, tall) });
  }
  return { judged, cuts };
}

const { chromium } = await import("playwright");
const partName = (args.find((a) => a.startsWith("--part=")) ?? "all").replace(/\W+/g, "-");
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-desktop-no-cut-${partName}`, buildId: "desktop-no-cut-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: { where: string; cut: Cut }[] = [];
let judged = 0;
let drawn = 0;
try {
  // The probe itself: a line cut by width and one cut by a clamp are both caught, one that fits is not.
  const proof = await browser.newPage();
  const css = "display:block;width:60px;overflow:hidden;font:16px sans-serif";
  await proof.setContent(
    `<b style="${css};white-space:nowrap;text-overflow:ellipsis">Arcade, Practice</b><i style="${css};display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1">Arcade, Practice</i><u style="${css};white-space:nowrap;text-overflow:ellipsis">Arc</u>`,
  );
  const caught = (await proof.evaluate(cutProbe)).cuts.map((c) => c.who).join(",");
  await proof.close();
  if (caught !== "b,i") failures.push({ where: "the probe", cut: { who: "probe", text: `caught ${caught || "nothing"}, not b,i`, by: "proof", over: 0 } });
  for (const screen of draws) {
    if (++drawn % 10 === 0) console.log(`  ${drawn} of ${draws.length} screens drawn, ${failures.length} cut`);
    try {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, FIRST);
      try {
        for (const size of SIZES) {
          if (size !== FIRST) {
            await page.setViewportSize({ width: size.w, height: size.h });
            // Fitted text is measured again by its ResizeObserver, a frame or two after the resize.
            await page.waitForTimeout(250);
          }
          const r = await page.evaluate(cutProbe);
          judged += r.judged;
          for (const cut of r.cuts) {
            failures.push({ where: `${screen.name} at ${size.name}`, cut });
            console.log(`  FAIL ${screen.name} at ${size.name}: "${cut.text}" (${cut.who}) is cut by ${cut.over} px of ${cut.by}`);
          }
        }
      } finally {
        await context.close();
      }
    } catch (err) {
      failures.push({ where: screen.name, cut: { who: "harness", text: String((err as Error).message).split("\n")[0]!, by: "harness", over: 0 } });
      console.log(`  FAIL ${screen.name}: could not be drawn: ${String((err as Error).message).split("\n")[0]}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
if (jsonPath) writeFileSync(jsonPath, JSON.stringify(failures, null, 1));
if (draws.length === 0) failures.push({ where: "the filter", cut: { who: "", text: "no screens", by: "", over: 0 } });
console.log(
  failures.length
    ? `${failures.some((f) => f.where === "the probe") ? "the probe no longer sees a cut line\n" : ""}FAIL desktop-no-cut-check: ${failures.length} cut texts on ${draws.length} screens at two sizes`
    : `PASS desktop-no-cut-check: nothing cut with "…" on ${draws.length} screens at two sizes (${judged} texts that could be)`,
);
process.exit(failures.length ? 1 : 0);
