/**
 * Every tile name's fit on the Games page (a design tool, not a check): for each card, its lines, scale and stretch,
 * and whether a word broke (its drawn hyphen on), at 375×667 and 390×844, on the shelves (132 px) and All (104 px).
 *
 *   bun scripts/shots/tile-name-probe.ts [names…]
 */
import { existsSync } from "node:fs";
import { chromium } from "playwright";

import { allThemeScreens } from "../area-screens";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../theme-screens";

const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((s) => s.toUpperCase());
const screens = await allThemeScreens();
const screen = screens.find((s) => s.name === "games: catalogue")!;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tile-name-probe", buildId: "tile-name-probe" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const vp of [{ name: "375x667", w: 375, h: 667 }, { name: "390x844", w: 390, h: 844 }]) {
    for (const all of [false, true]) {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, { ...vp, scale: 1 });
      if (all) await page.getByRole("radio", { name: "All" }).first().click().catch(() => page.getByText("All", { exact: true }).first().click());
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      const rows = await page.$$eval(".jz-tile-name", (els) =>
        els.map((el) => {
          const e = el as HTMLElement;
          const hy = [...e.querySelectorAll<HTMLElement>(".jz-tile-hy")].some((h) => "on" in h.dataset);
          return {
            name: (e.textContent ?? "").replace(/⁠/g, "").trim(),
            lines: e.dataset["lines"],
            scale: e.style.getPropertyValue("--tile-name-scale"),
            stretch: e.style.getPropertyValue("--tile-name-stretch") || "125%",
            px: getComputedStyle(e).fontSize,
            tile: Math.round(e.closest("[data-jz='game-tile']")?.getBoundingClientRect().width ?? 0),
            hy,
          };
        }),
      );
      const seen = new Set<string>();
      for (const r of rows) {
        if (seen.has(r.name)) continue;
        seen.add(r.name);
        if (ONLY.length && !ONLY.some((o) => r.name.toUpperCase().includes(o))) continue;
        if (!ONLY.length && !process.argv.includes("--every") && r.lines === "1") continue;
        console.log(`${vp.name} ${all ? "all" : "shelves"} ${r.tile}px  ${r.name}: ${r.lines} line(s), scale ${r.scale}, stretch ${r.stretch}, ${r.px}${r.hy ? ", word broken" : ""}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
