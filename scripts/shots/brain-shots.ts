/**
 * Review frames for stage 10 PR 10.6 (5 Dec 2026): You's Brain profile (puzzles) and Game profile (arcade) as
 * scripts/screens/brain-s10.ts draws them (each side with every UK median, the Game profile with two still to come, none
 * yet), the switch and the profile at each phone size, dark and light; the whole You page once; and a computer view
 * with both side by side.
 *
 *   bun scripts/shots/brain-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<view>-<theme>-<size>.png. Prints, for each frame, any text cut short and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import brainS10 from "../screens/brain-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/brain";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = brainS10();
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
  ["1-brain-profile", byName("brain s10: the brain profile's radar, every UK median")],
  ["2-game-profile", byName("brain s10: the game profile's radar, two families still to show")],
  ["3-game-some-medians", byName("brain s10: the game profile, two medians still to come")],
  ["4-no-median", byName("brain s10: no UK median yet")],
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
const line = (path: string, r: { cut: (string | undefined)[]; dots: boolean }) =>
  console.log(`${path} (cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-brain-shots", buildId: "brain-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  // The section itself, padded by the page round it.
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const r = await page.evaluate(report);
      const section = page.locator(".yu-profiles");
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const box = (await section.boundingBox())!;
      await page.screenshot({ path, clip: { x: 0, y: Math.max(0, box.y - 12), width: viewport.w, height: Math.min(box.height + 24, viewport.h) } });
      line(path, r);
      await context.close();
    }
  // The whole You page once, with the window as tall as the page (the tab bar at its foot).
  for (const theme of ["dark", "light"] as const) {
    const viewport = sizes[0]!;
    const { context, page } = await openThemeScreen(browser, server.origin, { ...themed(byName("brain s10: the brain profile's radar, every UK median"), theme), sizes: [] }, viewport);
    const path = join(out, `5-page-${theme}-${viewport.name}.png`);
    const r = await page.evaluate(report);
    await page.evaluate(() => window.scrollTo(0, 0));
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: viewport.w, height });
    await page.waitForTimeout(400);
    await page.screenshot({ path });
    line(path, r);
    await context.close();
  }
  // A computer: both profiles side by side, scrolled into view.
  for (const theme of ["dark", "light"] as const) {
    const viewport: ThemeViewport = { name: "desktop 1366x768", w: 1366, h: 768, desktop: true, scale: 1 };
    const { context, page } = await openThemeScreen(browser, server.origin, { ...themed(byName("brain s10: the brain profile's radar, every UK median"), theme), sizes: [] }, viewport);
    const path = join(out, `6-computer-${theme}-1366x768.png`);
    const r = await page.evaluate(report);
    await page.locator(".yu-profiles").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(400);
    await page.screenshot({ path });
    line(path, r);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
