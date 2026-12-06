/**
 * The breakdown sheet (answer reveal PR 4, 5 Dec 2026): "See breakdown" opened on a room's puzzle reveal (Box Six, the
 * band's score line as the tap) and arcade reveal (Gemstone, standard part lines as a live run stores them), and a
 * Meteor run with Overcharge and the cap at 200, dark and light at every size. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const GEM = {
  axis: { value: 112, max: 150, label: "Gems" },
  lines: ["Gems: 112 gems cleared → 100 of 108", "Treasure: 4 of 6 found → 24 of 36", "Goals: 6 of 6 met → 36 of 36", "Ice: 10 of 10 broken → 10 of 10", "Big lines: 3 big lines → 6 of 10", "Total → 176 of 200"],
  tiles: [{ label: "Moves", value: "41" }],
};
const METEOR = {
  axis: { value: 34, max: 40, label: "Stars" },
  lines: ["Stars: 34 stars (6 in Overcharge) → 156 of 140", "Combos: 9 combos → 38 of 40", "Warps: 4 of 4 → 20 of 20", "Total → 200 of 200"],
  tiles: [{ label: "Longest tail", value: "48" }],
};

/** Opens the sheet from the reveal's tap and waits for it to settle. */
const openSheet = async (page: Page): Promise<void> => {
  const run = page.getByRole("radio", { name: "Your run" });
  if (await run.count()) await run.click();
  await page.locator("[data-reveal-parts-tap], [data-reveal-summary]").first().click();
  // Changed with Joe's approval, 6 Dec 2026 (answer reveal PR 5): on a computer the parts open in place, not in a sheet.
  await page.waitForSelector(":is([data-breakdown-sheet], [data-reveal-parts-in-place]) [data-reveal-breakdown]", { timeout: 10_000 });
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

export default function breakdownSheetScreens(): ThemeScreen[] {
  const light = { __harnessTheme: "light" };
  const screens: ThemeScreen[] = [];
  for (const [theme, globals] of [["dark", {}], ["light", light]] as const) {
    screens.push(
      { name: `breakdown sheet ${theme}: puzzle`, mode: "room", plain: true, globals, room: puzzleRoom(), waitMs: 1500, sizes: ALL_SIZES, go: openSheet },
      { name: `breakdown sheet ${theme}: arcade`, mode: "room", plain: true, globals, room: room("in_progress", "reveal", { arcade: true, players: 6, revealParts: true, reveal: GEM, scores: (s) => (s === 1 ? 176 : 150 - s) }), waitMs: 1500, sizes: ALL_SIZES, go: openSheet },
      { name: `breakdown sheet ${theme}: Overcharge and the cap`, mode: "room", plain: true, globals, room: room("in_progress", "reveal", { arcade: true, arcadeType: "snake", players: 6, revealParts: true, reveal: METEOR, scores: (s) => (s === 1 ? 200 : 150 - s) }), waitMs: 1500, sizes: ALL_SIZES, go: openSheet },
    );
  }
  return screens;
}
