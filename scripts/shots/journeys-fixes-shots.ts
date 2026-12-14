/**
 * Before and after pictures for the journeys fixes (Dec 2026; a design tool, not a check): each screen the fixes change, at
 * 375×667 and 390×844, on the real screens with only the network edge stubbed (scripts/safe-area-harness.tsx), drawn from
 * scripts/screens/journeys-fixes.ts and the existing screens the fixes reword. Run it in the tree you want to see; for
 * "before", in a git worktree of the commit before the fixes with this file, scripts/screens/journeys-fixes.ts and the
 * harness's failure flags copied in.
 *
 *   bun scripts/shots/journeys-fixes-shots.ts --tag=before|after [--out=screenshots/fixes-dec-2026/journeys] [name filter…]
 */
import { existsSync, mkdirSync } from "node:fs";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { allThemeScreens } from "../area-screens";
import { CHROMIUM_PATHS, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = arg("out") ?? "screenshots/fixes-dec-2026/journeys";
const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
mkdirSync(OUT, { recursive: true });

const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667, scale: 2 },
  { name: "390x844", w: 390, h: 844, scale: 2 },
];
/** The screens drawn: every journeys screen, and the existing ones whose words or layout the fixes change. */
const WANTED = [
  /^journeys: /,
  /^account, sign-in warning$/,
  /^leaderboards, no ratings yet$/,
  /^profile page: an account without rated play$/,
  /^profile page: an account, rated$/,
];

const all = await allThemeScreens();
const screens = all.filter((s) => WANTED.some((re) => re.test(s.name)) && (!ONLY.length || ONLY.some((o) => s.name.includes(o))));
const server = await startSafeAreaServer({ cacheDir: process.env["JOURNEYS_SHOTS_CACHE"] ?? "node_modules/.vite-journeys-shots", buildId: "journeys-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const slug = (name: string) => name.replace(/^journeys: /, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
try {
  for (const screen of screens as ThemeScreen[]) {
    for (const size of SIZES) {
      const file = `${OUT}/${slug(screen.name)}-${size.name}-${TAG}.jpg`;
      try {
        const { context, page } = await openThemeScreen(browser, server.origin, screen, size);
        try {
          await page.screenshot({ path: file, type: "jpeg", quality: 80 });
          console.log(`wrote ${file}`);
        } finally {
          await context.close();
        }
      } catch (err) {
        console.log(`FAILED ${file}: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
