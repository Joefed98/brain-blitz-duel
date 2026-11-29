/**
 * The badge collection with every badge earned (S5 PR B), so each rarity's finish shows: a shots-only fixture. The
 * harness's own badges screen (scripts/screens/profile.ts, dark and light) with its badges answer's `earned` set to
 * all 54 badges; nothing in the app, the screen lists or any check changes. Not a check.
 *
 *   bun scripts/shots/badges-earned-shots.ts --tag=before|after [--out=<dir>]
 *
 * Writes <out>/<tag>/badges-all-earned.png and badges-all-earned-light.png (375 × 667, DPR 2, full page).
 */
import { existsSync, mkdirSync } from "node:fs";

import { BADGES } from "../../src/lib/badges/catalogue";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import { PROFILE_SCREENS } from "../screens/profile";

const args = process.argv.slice(2);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const tag = opt("tag") ?? "shot";
const out = opt("out") ?? ".shots/identity";
const PHONE: ThemeViewport = { name: "375x667", w: 375, h: 667, scale: 2 };

const all = (screen: ThemeScreen): ThemeScreen => {
  const globals = { ...(screen.globals as Record<string, unknown>) };
  const profile = { ...(globals.__harnessProfile as Record<string, unknown>) };
  const badges = { ...(profile.badges as Record<string, unknown>) };
  badges.earned = BADGES.map((b, i) => ({
    slug: b.slug,
    earnedAt: new Date(Date.UTC(2026, 10, 10, 12, i)).toISOString(),
    number: b.slug === "founding-player" ? 42 : null,
    seen: true,
  }));
  profile.badges = badges;
  globals.__harnessProfile = profile;
  return { ...screen, globals };
};

const screens = PROFILE_SCREENS().filter((s) => s.name === "profile page: badges" || s.name === "profile page light: badges");
if (screens.length !== 2) throw new Error(`the badges screens (${screens.length})`);
const exe = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-identity-shots", buildId: "identity-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
mkdirSync(`${out}/${tag}`, { recursive: true });
for (const screen of screens) {
  const { context, page } = await openThemeScreen(browser, server.origin, all(screen), PHONE);
  await page.waitForTimeout(screen.waitMs ?? 1000);
  const file = `${out}/${tag}/badges-all-earned${screen.name.includes("light") ? "-light" : ""}.png`;
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
  await context.close();
}
await browser.close();
await server.close();
process.exit(0);
