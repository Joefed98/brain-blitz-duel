/**
 * Review frames for stage 10 PR 10.7 (5 Dec 2026): Home's rival line as scripts/screens/rival-s10.ts draws it (a friend
 * above you on today's Daily, the player above you on the Daily top 100, the nudge before you've played, no line), the
 * top of Home at each phone size, dark and light.
 *
 *   bun scripts/shots/rival-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<state>-<theme>-<size>.png. Prints, for each frame, any text cut short and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import rivalS10 from "../screens/rival-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/rival";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = rivalS10();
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
  ["1-friend", byName("home s10: rival line, a friend above you on today's Daily")],
  ["2-near", byName("home s10: rival line, the player above you on the Daily top 100")],
  ["3-nudge", byName("home s10: rival line, a nudge before today's Daily")],
  ["4-none", byName("home s10: rival line, none")],
];
const frames: [string, ThemeScreen][] = base.flatMap(([file, s]) => (["dark", "light"] as const).map((t): [string, ThemeScreen] => [`${file}-${t}`, themed(s, t)]));

const report = () => {
  const leaves = [...document.querySelectorAll("[data-home] *, header *")].filter((el) => el.children.length === 0 && !el.closest(".sr-only"));
  const cut = leaves
    .filter((el) => (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
    .map((el) => el.textContent?.trim())
    .filter(Boolean);
  const dots = /…|\.\.\./.test(leaves.map((el) => el.textContent ?? "").join(" "));
  const rival = document.querySelector("[data-rival]");
  return { cut, dots, rival: rival ? `${rival.getAttribute("data-rival")}: ${rival.getAttribute("aria-label")}` : "no line" };
};

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-rival-shots", buildId: "rival-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  // The top of Home: header, hero, the rival line and today's three (the phone's first screen).
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      await page.waitForTimeout(400);
      const path = join(out, `${file}-${viewport.name}.png`);
      const r = await page.evaluate(report);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path });
      console.log(`${path} (${r.rival}; cut: ${r.cut.length ? r.cut.join(" | ") : "none"}; "…": ${r.dots ? "YES" : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
