/**
 * Review frames for stage 10 PR 10.4 (4 Dec 2026): Compete's standing, the tier's wash and the Tournaments section,
 * as scripts/screens/compete-s10.ts draws them (a Volt player with the strip, the week's schedule open, a Storm
 * player's wash, placement, and a player neither ranked play nor tournaments are open to), full page, dark and light.
 *
 *   bun scripts/shots/compete-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<view>-<theme>-<size>.png, the page from the top down to stage 7's boards (unchanged here), and
 * prints, for each frame, any text cut short (a leaf element whose text is wider than its box) and any "…" above them.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import competeS10 from "../screens/compete-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/compete";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = competeS10();
const byName = (name: string): ThemeScreen => {
  const found = screens.find((s) => s.name === name);
  if (!found) throw new Error(`no screen named ${name}`);
  return found;
};
const themed = (s: ThemeScreen, theme: "dark" | "light"): ThemeScreen => {
  const { __harnessTheme: _theme, ...globals } = (s.globals ?? {}) as Record<string, unknown>;
  return { ...s, globals: theme === "light" ? { ...globals, __harnessTheme: "light" } : globals };
};
const base: [string, ThemeScreen][] = [
  ["1-volt-strip", byName("compete s10: the standing, its wash and the strip")],
  ["2-schedule-open", byName("compete s10: the week's schedule under the strip")],
  ["3-storm-wash", byName("compete s10: a Storm player's wash")],
  ["4-placement", byName("compete s10: placement, no wash")],
  ["5-not-open", byName("compete s10: not open, the calm panel and card")],
];
const frames: [string, ThemeScreen][] = base.flatMap(([file, s]) => (["dark", "light"] as const).map((t): [string, ThemeScreen] => [`${file}-${t}`, themed(s, t)]));

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-compete-shots", buildId: "compete-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const report = await page.evaluate(() => {
        // Down to stage 7's boards (unchanged here, and their fixture's long names end in an ellipsis by design).
        const boards = document.querySelector("[data-compete-boards]");
        const end = boards ? boards.getBoundingClientRect().top + window.scrollY - 8 : document.documentElement.scrollHeight;
        const above = (el: Element) => !boards?.contains(el) && el.getBoundingClientRect().top + window.scrollY < end;
        const cut = [...document.querySelectorAll(".cp-page *, header *")]
          .filter((el) => above(el) && el.children.length === 0 && !el.closest(".sr-only") && (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
          .map((el) => el.textContent?.trim())
          .filter(Boolean);
        const text = [...document.querySelectorAll(".cp-page *, header *")].filter((el) => above(el) && el.children.length === 0).map((el) => el.textContent ?? "").join(" ");
        const dots = /…|\.\.\./.test(text);
        return { cut, dots, end: Math.ceil(end) };
      });
      await page.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width: viewport.w, height: report.end } });
      console.log(`${path} (cut: ${report.cut.length ? report.cut.join(" | ") : "none"}; "…": ${report.dots ? "YES" : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
