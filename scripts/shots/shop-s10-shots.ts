/**
 * Review frames for stage 10 PR 10.8 (5 Dec 2026): the bulked-out Shop as scripts/screens/shop-s10.ts draws it (the
 * front from top to bottom, try-on of a frame on your own card, try-on of a game skin, the set on your card, a themed
 * set, some owned with too few coins), at each phone size, dark and light.
 *
 *   bun scripts/shots/shop-s10-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<state>-<theme>-<size>.png (the front as the whole page). Prints, for each frame, any text cut short
 * and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import shopS10 from "../screens/shop-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/shop-s10";
const dpr = Number(opt("dpr") ?? 2);
const only = opt("only");
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = shopS10();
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
  ["1-front", byName("shop s10: the front, the set, Today and every shelf"), true],
  ["2-tryon-frame", byName("shop s10: try-on, a frame on your own card"), false],
  ["3-tryon-skin", byName("shop s10: try-on, a game skin shown large"), false],
  ["4-set", byName("shop s10: the set on your own card, every item"), false],
  ["5-themed-set", byName("shop s10: a themed set from another week"), false],
  ["6-owned-short", byName("shop s10: some owned, too few coins"), true],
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
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-shop-s10-shots", buildId: "shop-s10-shots" });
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
        // The whole front: the page grown to its content's height, so the shelves below the fold are in the frame.
        await page.setViewportSize({ width: viewport.w, height: Math.max(viewport.h, r.height) });
        await page.waitForTimeout(400);
      }
      await page.screenshot({ path, fullPage: whole });
      console.log(`${path} (cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
