/** Draws the v4 tile scenes over the app's CSS in headless Chromium at DPR 2 -> out-v4/<id>.png (416 px). bun docs/design/game-tile-mockups-v3/v4/run.ts */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../../../../scripts/safe-area-server";
import { CHROMIUM_PATHS, THEME_SCREENS, VIEWPORTS, openThemeScreen } from "../../../../scripts/theme-screens";

const OUT = join(import.meta.dir, "..", "out-v4");
mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tile-v4", buildId: "tile-v4" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const errors: string[] = [];
try {
  const practice = THEME_SCREENS.find((s) => s.name === "practice list")!;
  const { context, page } = await openThemeScreen(browser, server.origin, practice, { ...VIEWPORTS[0]!, scale: 2 });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.emulateMedia({ reducedMotion: "reduce" });
  const ids = await page.evaluate(async () => {
    const mod = await import(/* @vite-ignore */ "/docs/design/game-tile-mockups-v3/v4/harness.tsx");
    return (mod as { mountScenes: () => Promise<string[]> }).mountScenes();
  });
  for (const id of ids) writeFileSync(join(OUT, `${id}.png`), await page.locator(`[data-v4="${id}"]`).screenshot({ animations: "disabled" }));
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
if (errors.length) console.log("page errors:\n  " + errors.join("\n  "));
console.log("done");
process.exit(0);
