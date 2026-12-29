/**
 * No wrapping or overflow on the skinned screens (19 Oct 2026, display only; polish-layout/theme.css).
 *
 * Headless Chromium draws every screen in the page skin's scope (scripts/theme-screens.ts: the four
 * tab screens, the settings sheet, the lobby and its confirm dialog, link join, the answer reveal,
 * the round leaderboard, standings, final results and podium, with the longest player names) at
 * 414×896 as an iPhone 11 home-screen app, at 375×667, and on a 1440×900 desktop (#109's centred
 * column). In every [data-skin] screen, each piece of text whose element is a single-line element
 * (a heading, button, link, label, chip, category pill, kicker, player name, score, time, code,
 * tab, anything in the display or mono fonts) must:
 *  - sit on one line (its text's line boxes all on one line), and
 *  - not overflow: not clipped by its own box (scrollWidth past clientWidth), unless it is a
 * Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*).
 *    player name (.jz-name, or a line listing names, [data-names]) or a leaderboard row's
 *    time · verdict · summary line ([data-ellipsis]), which truncate with an ellipsis, and never
 *    past the screen's edge (but inside a horizontally scrolling row, [data-scroll-x], whose items
 *    scroll into view).
 * Body paragraphs (descriptions, notes) may wrap; text in a game's own art (data-skin-off) and the
 * tapped-open detail of a leaderboard row (whitespace-normal) are not judged.
 * A row with an on/off switch (`.jz-switch`, 11 Nov 2026, Joe's phone check: Friends' "Show when I'm online" ran its
 * description under the switch): every piece of the row's text, wrapping or not, must end at least 8 px left of the
 * switch (or sit wholly above or below it) and must not be cut off by any box inside the row.
 *
 *   bun scripts/no-wrap-check.tsx [screen name filter…] [--part=k/n] [--verbose] [--list]
 */
import { existsSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, VIEWPORTS, fixThemeClock, openThemeScreen, partOf, themeDraws } from "./theme-screens";
import { allThemeScreens } from "./area-screens";

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const ONLY = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
// The core screens, then every area file's in scripts/screens/ (scripts/area-screens.ts, 14 Nov 2026).
const THEME_SCREENS = await allThemeScreens();
const SCREENS = ONLY.length
  ? THEME_SCREENS.filter((s) => ONLY.some((o) => s.name.includes(o)))
  : THEME_SCREENS;
// Every screen at VIEWPORTS, then the extra sizes of the screens that have them (ThemeScreen.sizes) after them all.
const DRAWS = partOf(themeDraws(SCREENS, VIEWPORTS), args);

// Changed with Joe's approval, 14 Nov 2026 (no-wrap-check in eighths): --list prints the draws this run (or part) would
// make, without a browser, so the eighths can be proved to draw exactly what the sixths did. Nothing is judged.
if (args.includes("--list")) {
  for (const d of DRAWS) console.log(`DRAW ${JSON.stringify(d, (k, v) => (typeof v === "function" ? undefined : k === "screen" ? (v as { name: string }).name : v))}`);
  process.exit(0);
}

/** In-page: every single-line text that wraps or overflows. */
function wrapProbe() {
  const SINGLE =
    // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
    "h1, h2, h3, button, a, label, summary, [role='button'], .jz-kicker, .jz-cat-pill, .jz-name, .jz-score, .jz-medal, .font-display, .font-mono, [data-practice-filter], [data-tab], [data-category-pill], [data-one-line]"; // [data-one-line] (12 Nov 2026): any element meant to stay on one line
  const NOT_JUDGED = "[data-skin-off], .whitespace-normal, .line-clamp-2, [data-wrap-ok], .sr-only"; // .sr-only: visually hidden, never seen (approved, 7 Nov 2026)
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0 || cs.clipPath === "inset(50%)")
        return false;
    }
    return true;
  };
  const describe = (el: Element) => {
    const cls = (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).slice(0, 4).join(".");
    return `<${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}>`;
  };
  const problems: string[] = [];
  let judged = 0;
  const seen = new Set<Node>();
  for (const root of document.querySelectorAll("[data-skin]")) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (seen.has(node)) continue;
      seen.add(node);
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = node.parentElement;
      if (!text || !el || el.closest(NOT_JUDGED)) continue;
      const owner = el.closest(SINGLE);
      if (!owner || !root.contains(owner) || !visible(el)) continue;
      judged++;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      const tops: number[] = [];
      for (const r of rects) if (!tops.some((t) => Math.abs(t - r.top) < 4)) tops.push(r.top);
      // Changed with Joe's approval, 7 Dec 2026 (the no-"…" rule, first part): a name or title in FitText (.jz-fit) shrinks to
      // 10 px, then may take two lines.
      const fit = el.closest(".jz-fit");
      if (tops.length > (fit ? 2 : 1))
        problems.push(`"${text}" wraps onto ${tops.length} lines in ${describe(el)}`);
      if (fit && parseFloat(getComputedStyle(fit).fontSize) < 10)
        problems.push(`"${text}" shrinks below 10px in ${describe(fit)}`);
      // Clipped: the text's own box, up to its single-line element, cuts it.
      let clipped: Element | null = null;
      for (let n: Element | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.overflowX !== "visible" && n.scrollWidth > n.clientWidth + 1) {
          clipped = n;
          break;
        }
        if (n === owner) break;
      }
      // Player names (and a line listing them, [data-names]) truncate with an ellipsis.
      if (
        clipped &&
        // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
        !clipped.closest(".jz-name, [data-names], [data-ellipsis]") &&
        !clipped.querySelector?.(".jz-name")
      )
        problems.push(
          `"${text}" is cut off by ${describe(clipped)} (${clipped.scrollWidth}px of text in ${clipped.clientWidth}px)`,
        );
      const right = Math.max(...rects.map((r) => r.right));
      const left = Math.min(...rects.map((r) => r.left));
      // A horizontally scrolling row ([data-scroll-x]: Practice's category chips, Prompt R) holds
      // whole one-line items past the screen's edge that scroll into view; wrapping and clipping
      // inside each item are still judged above.
      if (rects.length && !clipped && !el.closest("[data-scroll-x]") && (right > window.innerWidth + 0.5 || left < -0.5))
        problems.push(
          `"${text}" runs off the screen (${Math.round(left)}–${Math.round(right)}px of ${window.innerWidth}px)`,
        );
    }
  }
  // Switch rows: no text under the switch, none cut off (the description may wrap, in the space left of the switch).
  for (const sw of document.querySelectorAll("[data-skin] .jz-switch")) {
    if (!visible(sw)) continue;
    const row = sw.closest(".jz-row") ?? sw.parentElement;
    if (!row) continue;
    const s = sw.getBoundingClientRect();
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = node.parentElement;
      if (!text || !el || sw.contains(el) || !visible(el)) continue;
      judged++;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5)) {
        const besideVertically = r.bottom > s.top + 0.5 && r.top < s.bottom - 0.5;
        if (besideVertically && r.right > s.left - 8 + 0.5)
          problems.push(`"${text}" runs under its switch (text to ${Math.round(r.right)}px, switch from ${Math.round(s.left)}px) in ${describe(el)}`);
      }
      for (let n: Element | null = el; n && n !== row.parentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if ((cs.overflowX !== "visible" && n.scrollWidth > n.clientWidth + 1) || (cs.overflowY !== "visible" && n.scrollHeight > n.clientHeight + 1)) {
          problems.push(`"${text}" beside a switch is cut off by ${describe(n)}`);
          break;
        }
      }
    }
  }
  return { problems, judged, skins: document.querySelectorAll("[data-skin]").length };
}

const server = await startSafeAreaServer({
  cacheDir: "node_modules/.vite-no-wrap",
  buildId: "no-wrap-check",
});
// A fixed clock (scripts/fixed-clock.ts): the Play tab's and Tournaments' dates, day names and lobby lines
// are the same text on any day, so a line that fits today can't wrap on a public-game day.
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
const passed: string[] = [];
try {
  for (const { viewport, screen } of DRAWS) {
    {
      const where = `${screen.name} (${viewport.name})`;
      let problems: string[] = [];
      let judged = 0;
      try {
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          const result = await page.evaluate(wrapProbe);
          judged = result.judged;
          problems = result.problems;
          if (result.skins === 0) problems.push("no skinned screen ([data-skin]) drawn");
          // Changed with approval, 24 Dec 2026 (Joe's adviser): the signed launch screen has no words to judge.
          if (judged === 0 && screen.mode !== "launch") problems.push("no single-line text found to judge");
        } finally {
          await context.close();
        }
      } catch (error) {
        problems.push(String((error as Error).message ?? error).split("\n")[0]!);
      }
      for (const p of problems) failures.push(`${where}: ${p}`);
      if (!problems.length) passed.push(where);
      console.log(
        `${problems.length ? "FAIL" : "PASS"} ${where}: ${problems.length ? `${problems.length} problem(s), first: ${problems[0]}` : `${judged} single-line texts on one line, none cut off`}`,
      );
      if (VERBOSE) for (const p of problems.slice(1)) console.log(`    ${p}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}

for (const f of failures.slice(0, 80)) console.log(`  ${f}`);
if (failures.length) {
  console.log(
    `FAIL: ${failures.length} single-line text(s) wrap or overflow on the skinned screens`,
  );
  process.exit(1);
}
console.log(
  `PASS: ${passed.length} screen draws (this run's share of ${SCREENS.length} screens × ${VIEWPORTS.length} viewports): every heading, button, label, chip, name, score and time on one line, nothing cut off but long names (ellipsis)`,
);
