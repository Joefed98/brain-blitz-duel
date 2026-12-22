/**
 * Puck Rush (puckRev 1, Dec 2026): the deal's own proved shots (prOracleEvents) played through the dev audit hook
 * (ArcadeCanvasStage reads it). The mid-play frame: the first four shots; the solve: every shot, so the target is
 * reached, the finish plays and the run is sent to be graded. The "full" reveal swaps in the same run.
 */
import { STAGE, isPracticeGrade, type Driver } from "../driver";
import { prLevelOf, prOracleEvents } from "../../../src/lib/arcade/puckrush";
import { puckRushOracleRun } from "../../puckrush-oracle";

/* eslint-disable @typescript-eslint/no-explicit-any */
const eventsOf = (puzzle: any) => prOracleEvents(Number(puzzle.seed), prLevelOf(puzzle.level), Number(puzzle.puckRev ?? 1)).map((e) => ({ ...e, d: e.d ?? 0 }));

export const puckrushDriver: Driver = {
  board: `${STAGE} canvas`,
  solveFromStart: true,
  // PUCKRUSH_SHOT_START=1: the mid-play frame is the untouched start (the mockup's first frame), no shots played.
  audit: (puzzle, part) => (part === "mid" && process.env.PUCKRUSH_SHOT_START ? null : { events: part === "mid" ? eventsOf(puzzle).slice(0, 4) : eventsOf(puzzle) }),
  solve: async ({ page }) => {
    await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 180_000 });
  },
  solveShotsMs: [150, 900, 1800],
  answer: (puzzle) => puckRushOracleRun(Number(puzzle.seed), prLevelOf(puzzle.level), Number(puzzle.puckRev ?? 1)).raw,
};
