/**
 * Review frames for stage 10 PR 10.9 (5 Dec 2026): a game's page as a poster, as scripts/screens/games-s10.ts draws it
 * (Box Six as the screen opens and as the whole page, Box Six on Hard scrolled to the pips, Spacewalk, the longest name,
 * a game with nothing played yet), at each phone size, dark and light.
 *
 *   bun scripts/shots/games-s10-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2] [--only=1,3]
 *
 * Writes <out>/<n>-<state>-<theme>-<size>.png. Prints, for each frame, any text cut short and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import gamesS10 from "../screens/games-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/games-s10";
const dpr = Number(opt("dpr") ?? 2);
const only = opt("only");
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
const base: [string, ThemeScreen, boolean][] = [
  ["1-poster", byName("games s10: poster, Box Six"), false],
  ["2-poster-whole", byName("games s10: poster, Box Six"), true],
  ["3-hard-pips", byName("games s10: poster, Box Six on Hard, scrolled to the pips"), false],
  ["4-spacewalk", byName("games s10: poster, Spacewalk"), false],
  ["5-longest-name", byName("games s10: poster, the longest name"), false],
  ["6-nothing-yet", byName("games s10: poster, nothing played yet"), false],
];
const frames = base
  .filter(([file]) => !only || only.split(",").some((o) => file.startsWith(o)))
  .flatMap(([file, s, whole]) => (["dark", "light"] as const).map((t): [string, ThemeScreen, boolean] => [`${file}-${t}`, themed(s, t), whole]));

const report = () => {
  const leaves = [...document.querySelectorAll("body *")].filter((el) => el.children.length === 0 && !el.closest(".sr-only") && (el as HTMLElement).offsetParent !== null);
  const cut = leaves
    .filter((el) => getComputedStyle(el).overflowX !== "auto" && (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
    .map((el) => el.textContent?.trim())
    .filter(Boolean);
  const dots = /…|\.\.\./.test(leaves.map((el) => el.textContent ?? "").join(" "));
  return { cut, dots, height: document.documentElement.scrollHeight };
};

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-games-s10-shots", buildId: "games-s10-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen, whole] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      await page.waitForTimeout(500);
      const path = join(out, `${file}-${viewport.name}.png`);
      const r = await page.evaluate(report);
      if (whole) {
        // The whole page: grown to its content's height, so everything below the fold is in the frame.
        // Twice: the page grows a little once its viewport does, and the sticky Play rests at the viewport's bottom.
        for (let i = 0; i < 2; i++) {
          const h = i === 0 ? r.height : await page.evaluate(() => document.documentElement.scrollHeight);
          await page.setViewportSize({ width: viewport.w, height: Math.max(viewport.h, h) });
          await page.waitForTimeout(400);
        }
      }
      await page.screenshot({ path, fullPage: whole });
      console.log(`${path} (cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
