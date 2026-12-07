/**
 * Review shots for stage 6 PR 8's Friends rows (Joe, 5 Dec 2026: rows show the card art band): the Friends list and a
 * friend's profile from theme-check's own screens (scripts/theme-screens.ts, the harness's fixture friends), drawn at
 * 375 × 667 and 390 × 844, dark and light, whole page. A design tool, not a check (friends-ui-check, theme-check and
 * no-wrap-check judge them).
 *
 *   bun scripts/shots/friends-band-shots.ts [--out=screenshots/friends-band-dec-2026]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { allThemeScreens, lightScreens } from "../area-screens";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? "screenshots/friends-band-dec-2026";
mkdirSync(OUT, { recursive: true });

const NAMES = ["friends, list", "friends, a friend's profile"];
const SIZES = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];

const dark = (await allThemeScreens()).filter((s) => NAMES.includes(s.name));
const screens = [...dark.map((s) => ({ theme: "dark", s })), ...lightScreens(dark).map((s) => ({ theme: "light", s }))];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-theme", buildId: "theme-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
let n = 0;
try {
  for (const { theme, s } of screens)
    for (const size of SIZES) {
      const { context, page } = await openThemeScreen(browser, server.origin, s, { ...size, scale: 2 });
      const file = `${OUT}/${s.name.replace(/^light: /, "").replace(/\W+/g, "-").replace(/-+$/, "")}-${size.name}-${theme}.jpg`;
      await page.screenshot({ path: file, type: "jpeg", quality: 88, fullPage: true });
      await context.close();
      n++;
    }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${n} shots in ${OUT}`);
