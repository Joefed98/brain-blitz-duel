/**
 * Review shots for stage 6 PR 7 (rooms and results on the player card): the room identity screens (lobby, round
 * leaderboard, standings, podium, the two-player final, chat, a card opened from standings) at 375 × 667 and 390 × 844,
 * dark and light, through the screen harness (scripts/safe-area-harness.tsx; the theme screens' fixtures, long names
 * of up to 16 characters). A design tool, not a check.
 *
 *   bun scripts/shots/room-cards-shots.ts [--out=screenshots/room-cards-dec-2026] [--tag=after]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

import { lightScreens } from "../area-screens";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, ROOM_IDENTITY_SCREENS, type ThemeViewport } from "../theme-screens";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? "screenshots/room-cards-dec-2026";
const TAG = arg("tag") ?? "after";
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667, scale: 2 },
  { name: "390x844", w: 390, h: 844, scale: 2 },
];
const dark = ROOM_IDENTITY_SCREENS().filter((s) => !s.name.includes("profile"));
const screens = [...dark.map((s) => ({ ...s, sizes: undefined })), ...lightScreens(dark)];
const slug = (s: string) => s.replace(/^identity: /, "").replace(/^light: identity: /, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").toLowerCase();

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-room-cards-shots", buildId: "room-cards-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
let n = 0;
try {
  for (const screen of screens) {
    for (const size of SIZES) {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, size);
      try {
        const theme = screen.name.startsWith("light: ") ? "light" : "dark";
        const file = `${OUT}/${slug(screen.name)}-${size.name}-${theme}-${TAG}.jpg`;
        writeFileSync(file, await page.screenshot({ type: "jpeg", quality: 88 }));
        n++;
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${n} shots in ${OUT}`);
