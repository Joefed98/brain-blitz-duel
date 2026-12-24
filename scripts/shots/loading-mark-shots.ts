/**
 * The loading mark in the real app (app screens, 24 Dec 2026; a design tool, not a check): a built app's pages with their
 * server calls held open, so the leaderboards' wait stays on screen.
 *
 *   bun scripts/shots/loading-mark-shots.ts --origin=http://127.0.0.1:4173 --tag=after [--out=.shots/loading-mark]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { ONBOARDING_KEY } from "../../src/lib/onboarding";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("origin") ?? "http://127.0.0.1:4173";
const OUT = `${arg("out") ?? ".shots/loading-mark"}/${arg("tag") ?? "after"}`;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
try {
  for (const theme of ["dark", "light"] as const)
    for (const [width, height] of [[375, 667], [390, 844]] as const) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme });
      await context.addInitScript(([key]) => {
        localStorage.setItem(key!, "done");
        localStorage.setItem("duel-name", "Joe");
      }, [ONBOARDING_KEY]);
      const page = await context.newPage();
      await page.route(/_serverFn|supabase\.co/, () => undefined); // held: never answered
      const shoot = async (name: string) => {
        if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
        await page.waitForTimeout(350);
        await page.screenshot({ path: `${OUT}/${width}x${height}-${theme}-${name}.png` });
      };
      await page.goto(`${ORIGIN}/leaderboards`);
      await page.waitForTimeout(1800);
      await shoot("leaderboards");
      await context.close();
    }
} finally {
  await browser.close();
}
console.log("shot");
