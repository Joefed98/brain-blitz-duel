/**
 * The answer reveal on a computer and a tablet (answer reveal PR 5, 5 Dec 2026; src/lib/results/revealLayout.ts): a
 * room's puzzle reveal on its board (the score column beside the board on a computer and a sideways tablet, the large
 * arc above it upright), its parts opened in place on a computer, and an arcade reveal with its parts opened in place,
 * dark and light, at the tablet and computer sizes and the sideways tablet. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { DESKTOP_LAYOUT_QUERY } from "../../src/lib/layoutMode";
import { ALL_SIZES, TABLET_LANDSCAPE, room, type ThemeScreen } from "../theme-screens";

const WIDE_SIZES = [...ALL_SIZES.filter((s) => s.w >= 700), TABLET_LANDSCAPE];
/** The parts open in place on a computer only. */
const COMPUTER_SIZES = ALL_SIZES.filter((s) => s.desktop);

const GEM = {
  axis: { value: 112, max: 150, label: "Gems" },
  lines: ["Gems: 112 gems cleared → 100 of 108", "Treasure: 4 of 6 found → 24 of 36", "Goals: 6 of 6 met → 36 of 36", "Ice: 10 of 10 broken → 10 of 10", "Big lines: 3 big lines → 6 of 10", "Total → 176 of 200"],
  tiles: [{ label: "Moves", value: "41" }],
};

/** The board, not the room's lanes: turns "Who's ahead" off when the reveal has slid to it. */
const showBoard = async (page: Page): Promise<void> => {
  const lanes = page.locator('[data-race-lanes-toggle][aria-pressed="true"]');
  if (await lanes.count()) await lanes.click();
  await page.waitForTimeout(900);
};

/** The parts opened in place on a computer (theme-check also draws every screen on a phone, which keeps the sheet). */
const openInPlace = async (page: Page): Promise<void> => {
  await showBoard(page);
  if (!(await page.evaluate((q) => matchMedia(q).matches, DESKTOP_LAYOUT_QUERY))) return;
  const run = page.getByRole("radio", { name: "Your run" });
  if (await run.count()) await run.click();
  await page.locator("[data-reveal-parts-tap], [data-reveal-summary]").first().click();
  await page.waitForSelector("[data-reveal-parts-in-place] [data-reveal-breakdown]", { timeout: 10_000 });
  await page.waitForTimeout(900);
};

/** Box Six with my stored finish parts (150 + 4 par + 22 speed). */
const puzzleRoom = () => {
  const base = room("in_progress", "reveal", { players: 6, revealParts: true, scores: (s) => (s === 1 ? 176 : 150 - s) });
  return () => {
    const r = base();
    for (const row of r.results as { player_slot: number; is_correct: boolean; ms_remaining: number; extra: unknown }[])
      if (row.player_slot === 1) Object.assign(row, { is_correct: true, ms_remaining: 52_000, extra: { parts: { kind: "finish", base: 150, efficiency: 4, measure: "par", speed: 22 } } });
    return r;
  };
};

export default function revealWideScreens(): ThemeScreen[] {
  const screens: ThemeScreen[] = [];
  for (const [theme, globals] of [["dark", {}], ["light", { __harnessTheme: "light" }]] as const) {
    screens.push(
      { name: `reveal wide ${theme}: puzzle board`, mode: "room", plain: true, globals, room: puzzleRoom(), waitMs: 1500, sizes: WIDE_SIZES, go: showBoard },
      { name: `reveal wide ${theme}: puzzle parts in place`, mode: "room", plain: true, globals, room: puzzleRoom(), waitMs: 1500, sizes: COMPUTER_SIZES, go: openInPlace },
      { name: `reveal wide ${theme}: arcade parts in place`, mode: "room", plain: true, globals, room: room("in_progress", "reveal", { arcade: true, players: 6, revealParts: true, reveal: GEM, scores: (s) => (s === 1 ? 176 : 150 - s) }), waitMs: 1500, sizes: COMPUTER_SIZES, go: openInPlace },
    );
  }
  return screens;
}
