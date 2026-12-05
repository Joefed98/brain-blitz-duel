/**
 * Review frames for stage 10 PR 10.5 (4 Dec 2026): You's card with the quiet Customise, the lit trophy shelf, the badges
 * four across and stars by game, as scripts/screens/you-s10.ts draws them (an account with nine badges and four
 * families, the same with Retro chosen, and a newer account), the whole page, dark and light, plus a computer view.
 *
 *   bun scripts/shots/you-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<view>-<theme>-<size>.png. The window is made as tall as the page before the shot, so the tab bar
 * sits at the page's foot. Prints, for each frame, any text cut short (a leaf element wider than its box) and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import youS10 from "../screens/you-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/you";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = youS10();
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
  ["1-you", byName("you s10: stars by game")],
  ["2-retro-chosen", byName("you s10: stars by game, Retro chosen")],
  ["3-newer", byName("you s10: a newer account, two badges, one family")],
];
const frames: [string, ThemeScreen][] = base.flatMap(([file, s]) => (["dark", "light"] as const).map((t): [string, ThemeScreen] => [`${file}-${t}`, themed(s, t)]));

const report = () => {
  const leaves = [...document.querySelectorAll(".pf-page *, header *")].filter((el) => el.children.length === 0 && !el.closest(".sr-only"));
  const cut = leaves
    .filter((el) => (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
    .map((el) => el.textContent?.trim())
    .filter(Boolean);
  const dots = /…|\.\.\./.test(leaves.map((el) => el.textContent ?? "").join(" "));
  return { cut, dots };
};

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-you-shots", buildId: "you-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const r = await page.evaluate(report);
      await page.evaluate(() => window.scrollTo(0, 0));
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: viewport.w, height });
      await page.waitForTimeout(400);
      await page.screenshot({ path });
      console.log(`${path} (cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);
      await context.close();
    }
  // A computer: the card in the side column beside the page, the screen as it opens (a full-page capture would pin
  // the rail and the side column halfway down).
  for (const theme of ["dark", "light"] as const) {
    const viewport: ThemeViewport = { name: "desktop 1366x768", w: 1366, h: 768, desktop: true, scale: 1 };
    const { context, page } = await openThemeScreen(browser, server.origin, { ...themed(byName("you s10: stars by game"), theme), sizes: [] }, viewport);
    const path = join(out, `4-computer-${theme}-1366x768.png`);
    const r = await page.evaluate(report);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path });
    console.log(`${path} (cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
