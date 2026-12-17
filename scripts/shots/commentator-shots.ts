/**
 * Review shots of the commentator's captions (stage 9 PR 6): Standings with the perfect round and the new leader,
 * the podium's comeback, and Settings' Commentator switch, at 375×667 and 390×844, dark and light, drawn on the
 * theme harness. Writes screenshots/stage9-commentator-dec-2026/.
 *
 *   bun scripts/shots/commentator-shots.ts
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const OUT = "screenshots/stage9-commentator-dec-2026";
mkdirSync(OUT, { recursive: true });
const LONG = "Isabella Fitzroy";
const named = (status: "in_progress" | "finished", phase: string, rounds: number) => () => {
  const r = room(status, phase, { players: 6, rounds })();
  return { ...r, players: r.players.map((p) => (p.player_slot === 1 ? { ...p, display_name: LONG } : p)) };
};
type Part = string | { slot: number; name: string };
const caption = (parts: Part[]) => async (page: import("playwright").Page) => {
  await page.evaluate((detail) => window.dispatchEvent(new CustomEvent("duelz-commentary-caption", { detail })), { parts, holdMs: 600_000 });
  await page.locator("[data-commentary-caption]").waitFor({ timeout: 10_000 });
};

const shots: [string, ThemeScreen][] = [];
for (const [theme, globals] of [["dark", {}], ["light", { __harnessTheme: "light" }]] as const) {
  shots.push(
    [`standings-perfect-${theme}`, { name: "s", mode: "room", room: named("in_progress", "standings", 3), globals, waitMs: 900, go: caption([{ slot: 1, name: LONG }, " scores a perfect 200"]) }],
    [`standings-new-leader-${theme}`, { name: "s", mode: "room", room: named("in_progress", "standings", 3), globals, waitMs: 900, go: caption([{ slot: 2, name: "Sam" }, " takes the lead"]) }],
    [`podium-comeback-${theme}`, { name: "p", mode: "room", room: named("finished", "result", 6), globals, waitMs: 900, go: caption([{ slot: 1, name: LONG }, " wins from 4th after round 2"]) }],
    [`settings-${theme}`, { name: "x", mode: "settings", globals, waitMs: 1200 }],
  );
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-theme", buildId: "commentator-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const executablePath = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
const browser = await chromium.launch({ executablePath });
try {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    for (const [name, screen] of shots) {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: `${w}x${h}`, w, h, scale: 2 });
      if (name.startsWith("settings")) {
        const row = page.getByText("Commentator", { exact: true }).first();
        await row.scrollIntoViewIfNeeded().catch(() => {});
        await page.waitForTimeout(300);
      }
      await page.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
      console.log(`${OUT}/${name}-${w}x${h}.png`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
