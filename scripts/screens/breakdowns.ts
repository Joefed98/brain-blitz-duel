/**
 * Stage 4 PR 4.2 (4 Dec 2026): breakdowns that always add up. The three games with Overcharge today (Breaker, Gemstone,
 * High Rise), each a real stored run on its Overcharge stamp (scripts/fixtures/replay-runs.json, the "today's revision"
 * runs of 29 Nov 2026) scored as the server stored it, in a two-player room's answer reveal with "See breakdown"
 * opened: the part rows with their bars, Overcharge's own gold row and the total, so theme-check and no-wrap-check judge
 * the opened list. Found by scripts/area-screens.ts (name order).
 */
import { readFileSync } from "node:fs";
import type { Page } from "playwright";

import { room, type ThemeScreen } from "../theme-screens";
import { openYourRun } from "./reveals";
import type { PuzzleData } from "../../src/lib/duel/types";

/** The games whose stored core lines name "(N in Overcharge)". */
export const OVERCHARGE_GAMES = ["breaker", "matchup", "skyline"] as const;

/**
 * Each run's reveal exactly as the server's grade stores it (gradeAnswer on the run's puzzle and answer, the room's
 * extra.reveal; results-addup-check grades the same runs and proves their rows add up), so the harness's room carries
 * it without grading on every theme-check start.
 */
const STORED_REVEALS: Record<(typeof OVERCHARGE_GAMES)[number], { lines: string[]; tiles: { label: string; value: string }[] } & Record<string, unknown>> = {
  breaker: {"axis": {"value": 60, "max": 81, "label": "Bricks destroyed"}, "lines": ["60 / 81 bricks (3 in Overcharge) \u2192 111", "Gold 3 / 3 +30", "Total \u2192 141"], "tiles": [{"label": "Gold bricks", "value": "3 / 3"}, {"label": "Power-ups", "value": "1"}, {"label": "Balls lost", "value": "0"}, {"label": "Brick hits", "value": "91"}], "outcome": "time"},
  matchup: {"axis": {"value": 247, "max": 320, "label": "Gems cleared"}, "lines": ["Gems cleared: 247 gems (18 in Overcharge) \u2192 89 of 108", "Treasure: 0 of 6 treasures brought down \u2192 0 of 36", "Colour goals: 4 of 6 colours done \u2192 36 of 36", "Ice: 8 frozen cells broken \u2192 10 of 10", "Big lines: 1 line of 4 or 5 \u2192 5 of 10", "Total \u2192 140 of 200"], "tiles": [{"label": "Treasure", "value": "0 / 6"}, {"label": "Goals", "value": "4 / 6"}, {"label": "Ice", "value": "8"}, {"label": "Big lines", "value": "1"}], "outcome": "time"},
  skyline: {"axis": {"value": 54, "max": null, "label": "Blocks stacked"}, "lines": ["Floors: 54 floors (8 in Overcharge) \u2192 140 of 140", "Perfect drops: 18 perfect drops \u2192 22 of 30", "Perfect streak: best 2 in a row \u2192 4 of 10", "Gold blocks: 2 of 5 gold \u2192 20 of 20", "Total \u2192 186 of 200"], "tiles": [{"label": "Blocks", "value": "54"}, {"label": "Perfect drops", "value": "18"}, {"label": "Best streak", "value": "2"}, {"label": "Gold blocks", "value": "2 / 5"}, {"label": "Lives lost", "value": "0 / 3"}], "outcome": "time"},
};

/** Opens a room reveal's "Your run" view, then its breakdown ("See breakdown"), and waits for its bars to fill. */
export const openBreakdown = async (page: Page): Promise<void> => {
  await openYourRun(page);
  await page.getByRole("button", { name: /See breakdown/ }).click();
  await page.locator("[data-reveal-breakdown]").evaluate((el) => el.scrollIntoView({ block: "end" }));
  await page.waitForTimeout(1200);
};

export default function breakdownScreens(): ThemeScreen[] {
  const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string; score: number }[] }).runs;
  const out: ThemeScreen[] = [];
  for (const type of OVERCHARGE_GAMES) {
    const run = runs.filter((r) => r.type === type).at(-1);
    if (!run) continue;
    out.push({
      name: `breakdown: ${type} with Overcharge, opened`,
      mode: "room",
      room: room("in_progress", "reveal", { arcade: true, arcadeType: type, arcadeRun: run, reveal: STORED_REVEALS[type], players: 2, scores: (slot) => (slot === 1 ? run.score : Math.max(1, run.score - 23)) }),
      waitMs: 1600,
      plain: true,
      go: openBreakdown,
    });
  }
  return out;
}
