/**
 * Review frames for stage 10 PR 10.3 (4 Dec 2026): the Games page's Shelves (the game of the week, the personal
 * shelves and the eight moods) and All on each side, as scripts/screens/games-s10.ts draws them, full page, in the dark
 * and light themes.
 *
 *   bun scripts/shots/games-moods-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<view>-<theme>-<size>.png and prints, for each frame, any text cut short (a leaf element whose
 * text is wider than its box) and any "…" in the page's text.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import gamesS10 from "../screens/games-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/games-moods";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = gamesS10();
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
  ["1-shelves", { ...byName("games s10: shelves, the week's game and the personal shelves") }],
  ["2-all-puzzles", byName("games s10: All, puzzles by category")],
  ["3-all-arcade", byName("games s10 light: All, arcade by group")],
];
const frames: [string, ThemeScreen][] = base.flatMap(([file, s]) => (["dark", "light"] as const).map((t): [string, ThemeScreen] => [`${file}-${t}`, themed(s, t)]));

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-games-moods-shots", buildId: "games-moods-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const report = await page.evaluate(() => {
        const cut = [...document.querySelectorAll("[data-games-catalogue] *, header *")]
          .filter((el) => el.children.length === 0 && !el.closest(".sr-only") && (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
          .map((el) => el.textContent?.trim())
          .filter(Boolean);
        const dots = /…|\.\.\./.test(document.body.innerText);
        return { cut, dots };
      });
      await page.screenshot({ path, fullPage: true });
      console.log(`${path} (cut: ${report.cut.length ? report.cut.join(" | ") : "none"}; "…": ${report.dots ? "YES" : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
